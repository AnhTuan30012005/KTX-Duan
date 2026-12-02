from datetime import UTC, datetime

from sqlalchemy import func

from app.core.constants import (
    PHIEU_CHO_DUYET,
    PHIEU_DA_DUYET,
    PHIEU_STATUS_LABELS,
)
from app.core.exceptions import ApiError
from app.core.validators import (
    optional_str,
    parse_bool_field,
    parse_cccd,
    parse_email,
    parse_iso_date,
    parse_optional_phone,
    parse_phone,
    require_non_empty_str,
)
from app.extensions import db
from app.models import (
    KTX,
    CauHinhDienNuoc,
    DotTuyen,
    HoaDonDienNuoc,
    HoaDonPhong,
    HopDong,
    LoaiPhong,
    NhanVien,
    PhieuDangKy,
    Phong,
    SinhVien,
    ThongBao,
)


def _find_student_by_msv(raw_msv: str | None) -> SinhVien:
    if not isinstance(raw_msv, str) or not raw_msv.strip():
        raise ApiError("Vui lòng nhập mã sinh viên.", status_code=400, code="VALIDATION_ERROR")
    ma_sv = raw_msv.strip().upper()
    student = SinhVien.query.filter(func.upper(SinhVien.MaSinhVien) == ma_sv).first()
    if student is None:
        raise ApiError(
            f"Không tìm thấy sinh viên với mã số {ma_sv}.",
            status_code=404,
            code="NOT_FOUND",
        )
    return student


def get_active_recruitment_rounds() -> dict:
    rounds = (
        DotTuyen.query.filter(DotTuyen.trangthai.is_(True))
        .order_by(DotTuyen.madottuyen.desc())
        .all()
    )
    items = [
        {
            "MaDotDangKy": r.madottuyen,
            "NamHoc": r.namhoc,
            "TrangThai": bool(r.trangthai),
        }
        for r in rounds
    ]
    return {
        "dang_mo": len(items) > 0,
        "dot_tuyens": items,
    }


def list_public_room_types() -> list[dict]:
    room_types = LoaiPhong.query.order_by(LoaiPhong.MaLoai.asc()).all()
    active_rooms_rows = (
        db.session.query(Phong.MaLoai, func.count(Phong.MaPhong))
        .filter(Phong.TrangThai.is_(True))
        .group_by(Phong.MaLoai)
        .all()
    )
    active_rooms_by_type = dict(active_rooms_rows)

    occupants_rows = (
        db.session.query(Phong.MaLoai, func.count(HopDong.MaHopDong))
        .join(HopDong, HopDong.MaPhong == Phong.MaPhong)
        .filter(Phong.TrangThai.is_(True), HopDong.TrangThaiHopDong.is_(True))
        .group_by(Phong.MaLoai)
        .all()
    )
    occupants_by_type = dict(occupants_rows)

    result = []
    for lp in room_types:
        so_phong = active_rooms_by_type.get(lp.MaLoai, 0)
        tong_suc_chua = so_phong * lp.SoLuongToiDa
        dang_o = occupants_by_type.get(lp.MaLoai, 0)
        result.append(
            {
                "MaLoai": lp.MaLoai,
                "TenLoaiPhong": lp.TenLoaiPhong,
                "Gia": lp.Gia,
                "SoLuongToiDa": lp.SoLuongToiDa,
                "SoPhongHoatDong": so_phong,
                "SoChoTrong": max(0, tong_suc_chua - dang_o),
            }
        )
    return result


def list_public_notifications(limit: int = 20) -> list[dict]:
    bounded_limit = max(1, min(limit, 100))
    rows = (
        db.session.query(ThongBao, NhanVien.HoTen)
        .outerjoin(NhanVien, NhanVien.MaNhanVien == ThongBao.MaNhanVien)
        .order_by(ThongBao.NgayDang.desc(), ThongBao.MaThongBao.desc())
        .limit(bounded_limit)
        .all()
    )
    return [
        {
            "MaThongBao": tb.MaThongBao,
            "NoiDung": tb.NoiDung,
            "NgayDang": tb.NgayDang.isoformat() if tb.NgayDang else None,
            "NguoiDang": ho_ten or "Ban Quản Lý KTX",
        }
        for tb, ho_ten in rows
    ]


def submit_registration(payload: dict) -> dict:
    if not isinstance(payload, dict):
        raise ApiError("Dữ liệu gửi lên không hợp lệ.", status_code=400, code="VALIDATION_ERROR")

    ma_dot = payload.get("MaDotDangKy")
    if ma_dot is not None:
        if not isinstance(ma_dot, int) or isinstance(ma_dot, bool):
            raise ApiError("Mã đợt đăng ký không hợp lệ.", status_code=400, code="VALIDATION_ERROR")
        dot = db.session.get(DotTuyen, ma_dot)
        if dot is None or not dot.trangthai:
            raise ApiError(
                "Đợt đăng ký được chọn không tồn tại hoặc đã đóng.",
                status_code=400,
                code="REGISTRATION_CLOSED",
            )
    else:
        dot = (
            DotTuyen.query.filter(DotTuyen.trangthai.is_(True))
            .order_by(DotTuyen.madottuyen.desc())
            .first()
        )
        if dot is None:
            raise ApiError(
                "Hiện tại chưa có đợt đăng ký KTX nào đang mở.",
                status_code=400,
                code="REGISTRATION_CLOSED",
            )

    ma_loai = payload.get("MaLoaiPhong")
    if not isinstance(ma_loai, int) or isinstance(ma_loai, bool):
        raise ApiError("Vui lòng chọn loại phòng hợp lệ.", status_code=400, code="VALIDATION_ERROR")
    loai_phong = db.session.get(LoaiPhong, ma_loai)
    if loai_phong is None:
        raise ApiError("Loại phòng đã chọn không tồn tại.", status_code=404, code="NOT_FOUND")

    ma_sv = require_non_empty_str(payload, "MaSinhVien", "mã sinh viên", max_length=10).upper()
    ho_ten = require_non_empty_str(payload, "HoTen", "họ và tên", max_length=100)
    ngay_sinh = parse_iso_date(payload, "NgaySinh", "ngày sinh")
    sdt = parse_phone(payload, "SDT", "số điện thoại")
    email = parse_email(payload, "email")
    khoa = require_non_empty_str(payload, "Khoa", "khoa", max_length=100)
    lop = require_non_empty_str(payload, "Lop", "lớp", max_length=50)
    nganh = require_non_empty_str(payload, "Nganh", "ngành học", max_length=50)
    quoc_gia = require_non_empty_str(payload, "QuocGia", "quốc gia", max_length=50)
    tinh = require_non_empty_str(payload, "Tinh", "tỉnh/thành phố", max_length=50)
    phuong = require_non_empty_str(payload, "Phuong", "phường/xã", max_length=50)
    so_nha = require_non_empty_str(payload, "SoNha", "số nhà/thôn xóm", max_length=60)
    so_cccd = parse_cccd(payload, "SoCCCD")
    gioi_tinh = parse_bool_field(payload, "GioiTinh", "giới tính")
    truong = require_non_empty_str(payload, "Truong", "trường thành viên", max_length=100)

    ten_cha = optional_str(payload, "TenCha", "tên cha", max_length=100)
    sdt_cha = parse_optional_phone(payload, "SDTCha", "số điện thoại cha")
    ten_me = optional_str(payload, "TenMe", "tên mẹ", max_length=100)
    sdt_me = parse_optional_phone(payload, "SDTMe", "số điện thoại mẹ")

    cccd_owner = SinhVien.query.filter(SinhVien.SoCCCD == so_cccd).first()
    student = SinhVien.query.filter(func.upper(SinhVien.MaSinhVien) == ma_sv).first()
    if cccd_owner is not None and (student is None or cccd_owner.Id != student.Id):
        raise ApiError(
            "Số CCCD đã được sử dụng cho một mã sinh viên khác.",
            status_code=409,
            code="CONFLICT",
        )

    if student is not None:
        active_contract = HopDong.query.filter(
            HopDong.IdSinhVien == student.Id,
            HopDong.TrangThaiHopDong.is_(True),
        ).first()
        if active_contract is not None:
            raise ApiError(
                "Sinh viên hiện đang có hợp đồng nội trú còn hiệu lực.",
                status_code=409,
                code="CONFLICT",
            )

        existing_reg = PhieuDangKy.query.filter(
            PhieuDangKy.IdSinhVien == student.Id,
            PhieuDangKy.MaDotDangKy == dot.madottuyen,
            PhieuDangKy.TrangThai.in_([PHIEU_CHO_DUYET, PHIEU_DA_DUYET]),
        ).first()
        if existing_reg is not None:
            raise ApiError(
                "Sinh viên đã có phiếu đăng ký hợp lệ trong đợt tuyển này.",
                status_code=409,
                code="CONFLICT",
            )

        student.HoTen = ho_ten
        student.NgaySinh = ngay_sinh
        student.SDT = sdt
        student.email = email
        student.Khoa = khoa
        student.Lop = lop
        student.Nganh = nganh
        student.QuocGia = quoc_gia
        student.Tinh = tinh
        student.Phuong = phuong
        student.SoNha = so_nha
        student.SoCCCD = so_cccd
        student.TenCha = ten_cha
        student.SDTCha = sdt_cha
        student.TenMe = ten_me
        student.SDTMe = sdt_me
        student.GioiTinh = gioi_tinh
        student.Truong = truong
    else:
        student = SinhVien(
            MaSinhVien=ma_sv,
            HoTen=ho_ten,
            NgaySinh=ngay_sinh,
            SDT=sdt,
            email=email,
            Khoa=khoa,
            Lop=lop,
            Nganh=nganh,
            QuocGia=quoc_gia,
            Tinh=tinh,
            Phuong=phuong,
            SoNha=so_nha,
            SoCCCD=so_cccd,
            TenCha=ten_cha,
            SDTCha=sdt_cha,
            TenMe=ten_me,
            SDTMe=sdt_me,
            GioiTinh=gioi_tinh,
            Truong=truong,
        )
        db.session.add(student)
        db.session.flush()

    phieu = PhieuDangKy(
        IdSinhVien=student.Id,
        TrangThai=PHIEU_CHO_DUYET,
        NgayLap=datetime.now(UTC).replace(tzinfo=None),
        MaDotDangKy=dot.madottuyen,
        MaLoaiPhong=loai_phong.MaLoai,
    )
    db.session.add(phieu)
    db.session.commit()

    return {
        "MaPhieu": phieu.MaPhieu,
        "MaSinhVien": student.MaSinhVien,
        "HoTen": student.HoTen,
        "MaDotDangKy": dot.madottuyen,
        "NamHoc": dot.namhoc,
        "MaLoaiPhong": loai_phong.MaLoai,
        "TenLoaiPhong": loai_phong.TenLoaiPhong,
        "TrangThai": phieu.TrangThai,
        "TrangThaiLabel": PHIEU_STATUS_LABELS[phieu.TrangThai],
        "NgayLap": phieu.NgayLap.isoformat(),
    }


def lookup_registration_by_msv(raw_msv: str | None) -> dict:
    student = _find_student_by_msv(raw_msv)
    rows = (
        db.session.query(PhieuDangKy, DotTuyen, LoaiPhong)
        .join(DotTuyen, DotTuyen.madottuyen == PhieuDangKy.MaDotDangKy)
        .outerjoin(LoaiPhong, LoaiPhong.MaLoai == PhieuDangKy.MaLoaiPhong)
        .filter(PhieuDangKy.IdSinhVien == student.Id)
        .order_by(PhieuDangKy.NgayLap.desc(), PhieuDangKy.MaPhieu.desc())
        .all()
    )

    return {
        "SinhVien": {
            "MaSinhVien": student.MaSinhVien,
            "HoTen": student.HoTen,
            "Lop": student.Lop,
            "Truong": student.Truong,
        },
        "PhieuDangKy": [
            {
                "MaPhieu": p.MaPhieu,
                "MaDotDangKy": d.madottuyen,
                "NamHoc": d.namhoc,
                "MaLoaiPhong": p.MaLoaiPhong,
                "TenLoaiPhong": lp.TenLoaiPhong if lp else None,
                "TrangThai": p.TrangThai,
                "TrangThaiLabel": PHIEU_STATUS_LABELS.get(p.TrangThai, "Không xác định"),
                "NgayLap": p.NgayLap.isoformat() if p.NgayLap else None,
            }
            for p, d, lp in rows
        ],
    }


def list_room_invoices_by_msv(raw_msv: str | None) -> dict:
    student = _find_student_by_msv(raw_msv)
    rows = (
        db.session.query(HoaDonPhong, HopDong, Phong, KTX, LoaiPhong)
        .join(HopDong, HopDong.MaHopDong == HoaDonPhong.MaHopDong)
        .join(Phong, Phong.MaPhong == HopDong.MaPhong)
        .join(KTX, KTX.MaKTX == Phong.MaKTX)
        .join(LoaiPhong, LoaiPhong.MaLoai == Phong.MaLoai)
        .filter(HopDong.IdSinhVien == student.Id)
        .order_by(
            HoaDonPhong.Nam.desc(),
            HoaDonPhong.Thang.desc(),
            HoaDonPhong.MaHoaDon.desc(),
        )
        .all()
    )

    return {
        "SinhVien": {
            "MaSinhVien": student.MaSinhVien,
            "HoTen": student.HoTen,
            "Lop": student.Lop,
            "Truong": student.Truong,
        },
        "HoaDon": [
            {
                "MaHoaDon": hd.MaHoaDon,
                "MaHopDong": hop_dong.MaHopDong,
                "TenPhong": phong.TenPhong,
                "TenKTX": ktx.TenKTX,
                "TenLoaiPhong": lp.TenLoaiPhong,
                "SoTien": lp.Gia,
                "Thang": hd.Thang,
                "Nam": hd.Nam,
                "TrangThai": bool(hd.TrangThai),
                "HinhThucThanhToan": hd.HinhThucThanhToan,
            }
            for hd, hop_dong, phong, ktx, lp in rows
        ],
    }


def pay_room_invoice(ma_hoa_don: int, payload: dict) -> dict:
    if not isinstance(payload, dict):
        raise ApiError("Dữ liệu gửi lên không hợp lệ.", status_code=400, code="VALIDATION_ERROR")

    ma_sv = require_non_empty_str(payload, "MaSinhVien", "mã sinh viên", max_length=10).upper()
    row = (
        db.session.query(HoaDonPhong, HopDong, SinhVien, Phong, LoaiPhong)
        .join(HopDong, HopDong.MaHopDong == HoaDonPhong.MaHopDong)
        .join(SinhVien, SinhVien.Id == HopDong.IdSinhVien)
        .join(Phong, Phong.MaPhong == HopDong.MaPhong)
        .join(LoaiPhong, LoaiPhong.MaLoai == Phong.MaLoai)
        .filter(HoaDonPhong.MaHoaDon == ma_hoa_don)
        .first()
    )
    if row is None:
        raise ApiError("Không tìm thấy hóa đơn tiền phòng.", status_code=404, code="NOT_FOUND")

    hd, _hop_dong, student, phong, lp = row
    if student.MaSinhVien.upper() != ma_sv:
        raise ApiError(
            "Mã sinh viên không khớp với hóa đơn tiền phòng này.",
            status_code=403,
            code="FORBIDDEN",
        )
    if hd.TrangThai is True:
        raise ApiError(
            "Hóa đơn tiền phòng này đã được thanh toán trước đó.",
            status_code=409,
            code="ALREADY_PAID",
        )

    method = optional_str(payload, "HinhThucThanhToan", "hình thức thanh toán", max_length=255)
    hd.TrangThai = True
    hd.HinhThucThanhToan = method or "Trực tuyến (VietQR)"
    db.session.commit()

    return {
        "MaHoaDon": hd.MaHoaDon,
        "MaSinhVien": student.MaSinhVien,
        "TenPhong": phong.TenPhong,
        "SoTien": lp.Gia,
        "Thang": hd.Thang,
        "Nam": hd.Nam,
        "TrangThai": True,
        "HinhThucThanhToan": hd.HinhThucThanhToan,
    }


def list_utility_invoices_by_room(raw_ten_phong: str | None) -> dict:
    if not isinstance(raw_ten_phong, str) or not raw_ten_phong.strip():
        raise ApiError("Vui lòng nhập tên phòng.", status_code=400, code="VALIDATION_ERROR")
    ten_phong = raw_ten_phong.strip()

    room_row = (
        db.session.query(Phong, KTX, LoaiPhong)
        .join(KTX, KTX.MaKTX == Phong.MaKTX)
        .join(LoaiPhong, LoaiPhong.MaLoai == Phong.MaLoai)
        .filter(func.lower(Phong.TenPhong) == ten_phong.lower())
        .first()
    )
    if room_row is None:
        raise ApiError(
            f"Không tìm thấy phòng {ten_phong}.",
            status_code=404,
            code="NOT_FOUND",
        )

    phong, ktx, lp = room_row
    rows = (
        db.session.query(HoaDonDienNuoc, CauHinhDienNuoc)
        .join(CauHinhDienNuoc, CauHinhDienNuoc.ID == HoaDonDienNuoc.MaCauHinhDienNuoc)
        .filter(HoaDonDienNuoc.MaPhong == phong.MaPhong)
        .order_by(
            HoaDonDienNuoc.Nam.desc(),
            HoaDonDienNuoc.Thang.desc(),
            HoaDonDienNuoc.MaHoaDon.desc(),
        )
        .all()
    )

    invoices = []
    for hd, cfg in rows:
        chi_so_dien = hd.ChiSoDien or 0
        chi_so_nuoc = float(hd.ChiSoNuoc) if hd.ChiSoNuoc is not None else 0.0
        tien_dien = chi_so_dien * cfg.GiaDien
        tien_nuoc = round(chi_so_nuoc * cfg.GiaNuoc)
        invoices.append(
            {
                "MaHoaDon": hd.MaHoaDon,
                "Thang": hd.Thang,
                "Nam": hd.Nam,
                "ChiSoDien": chi_so_dien,
                "ChiSoNuoc": chi_so_nuoc,
                "GiaDien": cfg.GiaDien,
                "GiaNuoc": cfg.GiaNuoc,
                "TienDien": tien_dien,
                "TienNuoc": tien_nuoc,
                "TongTien": tien_dien + tien_nuoc,
                "TrangThai": bool(hd.TrangThai),
                "HinhThucThanhToan": hd.HinhThucThanhToan,
            }
        )

    return {
        "Phong": {
            "MaPhong": phong.MaPhong,
            "TenPhong": phong.TenPhong,
            "TenKTX": ktx.TenKTX,
            "TenLoaiPhong": lp.TenLoaiPhong,
        },
        "HoaDon": invoices,
    }


def pay_utility_invoice(ma_hoa_don: int, payload: dict) -> dict:
    if not isinstance(payload, dict):
        raise ApiError("Dữ liệu gửi lên không hợp lệ.", status_code=400, code="VALIDATION_ERROR")

    row = (
        db.session.query(HoaDonDienNuoc, Phong, CauHinhDienNuoc)
        .join(Phong, Phong.MaPhong == HoaDonDienNuoc.MaPhong)
        .join(CauHinhDienNuoc, CauHinhDienNuoc.ID == HoaDonDienNuoc.MaCauHinhDienNuoc)
        .filter(HoaDonDienNuoc.MaHoaDon == ma_hoa_don)
        .first()
    )
    if row is None:
        raise ApiError("Không tìm thấy hóa đơn điện nước.", status_code=404, code="NOT_FOUND")

    hd, phong, cfg = row
    ten_phong = optional_str(payload, "TenPhong", "tên phòng", max_length=100)
    if ten_phong is not None and phong.TenPhong.lower() != ten_phong.lower():
        raise ApiError(
            "Tên phòng không khớp với hóa đơn điện nước này.",
            status_code=403,
            code="FORBIDDEN",
        )
    if hd.TrangThai is True:
        raise ApiError(
            "Hóa đơn điện nước này đã được thanh toán trước đó.",
            status_code=409,
            code="ALREADY_PAID",
        )

    method = optional_str(payload, "HinhThucThanhToan", "hình thức thanh toán", max_length=50)
    hd.TrangThai = True
    hd.HinhThucThanhToan = method or "Trực tuyến (VietQR)"
    db.session.commit()

    chi_so_dien = hd.ChiSoDien or 0
    chi_so_nuoc = float(hd.ChiSoNuoc) if hd.ChiSoNuoc is not None else 0.0
    tong_tien = chi_so_dien * cfg.GiaDien + round(chi_so_nuoc * cfg.GiaNuoc)

    return {
        "MaHoaDon": hd.MaHoaDon,
        "TenPhong": phong.TenPhong,
        "Thang": hd.Thang,
        "Nam": hd.Nam,
        "TongTien": tong_tien,
        "TrangThai": True,
        "HinhThucThanhToan": hd.HinhThucThanhToan,
    }


def list_deposits_by_msv(raw_msv: str | None) -> dict:
    student = _find_student_by_msv(raw_msv)
    rows = (
        db.session.query(HopDong, Phong, KTX, LoaiPhong)
        .join(Phong, Phong.MaPhong == HopDong.MaPhong)
        .join(KTX, KTX.MaKTX == Phong.MaKTX)
        .join(LoaiPhong, LoaiPhong.MaLoai == Phong.MaLoai)
        .filter(HopDong.IdSinhVien == student.Id)
        .order_by(
            HopDong.TrangThaiHopDong.desc(),
            HopDong.NgayLap.desc(),
            HopDong.MaHopDong.desc(),
        )
        .all()
    )

    return {
        "SinhVien": {
            "MaSinhVien": student.MaSinhVien,
            "HoTen": student.HoTen,
            "Lop": student.Lop,
            "Truong": student.Truong,
        },
        "HopDong": [
            {
                "MaHopDong": hd.MaHopDong,
                "TenPhong": phong.TenPhong,
                "TenKTX": ktx.TenKTX,
                "TenLoaiPhong": lp.TenLoaiPhong,
                "SoTienCoc": lp.Gia,
                "TrangThaiTienCoc": bool(hd.TrangThaiTienCoc),
                "TrangThaiHopDong": bool(hd.TrangThaiHopDong),
                "NgayLap": hd.NgayLap.isoformat() if hd.NgayLap else None,
            }
            for hd, phong, ktx, lp in rows
        ],
    }


def pay_deposit(ma_hop_dong: int, payload: dict) -> dict:
    if not isinstance(payload, dict):
        raise ApiError("Dữ liệu gửi lên không hợp lệ.", status_code=400, code="VALIDATION_ERROR")

    ma_sv = require_non_empty_str(payload, "MaSinhVien", "mã sinh viên", max_length=10).upper()
    row = (
        db.session.query(HopDong, SinhVien, Phong, LoaiPhong)
        .join(SinhVien, SinhVien.Id == HopDong.IdSinhVien)
        .join(Phong, Phong.MaPhong == HopDong.MaPhong)
        .join(LoaiPhong, LoaiPhong.MaLoai == Phong.MaLoai)
        .filter(HopDong.MaHopDong == ma_hop_dong)
        .first()
    )
    if row is None:
        raise ApiError("Không tìm thấy hợp đồng nội trú.", status_code=404, code="NOT_FOUND")

    hop_dong, student, phong, lp = row
    if student.MaSinhVien.upper() != ma_sv:
        raise ApiError(
            "Mã sinh viên không khớp với hợp đồng này.",
            status_code=403,
            code="FORBIDDEN",
        )
    if not hop_dong.TrangThaiHopDong:
        raise ApiError(
            "Hợp đồng này đã kết thúc, không thể thanh toán tiền cọc.",
            status_code=400,
            code="CONTRACT_INACTIVE",
        )
    if hop_dong.TrangThaiTienCoc is True:
        raise ApiError(
            "Tiền cọc cho hợp đồng này đã được thanh toán trước đó.",
            status_code=409,
            code="ALREADY_PAID",
        )

    hop_dong.TrangThaiTienCoc = True
    db.session.commit()

    return {
        "MaHopDong": hop_dong.MaHopDong,
        "MaSinhVien": student.MaSinhVien,
        "TenPhong": phong.TenPhong,
        "SoTienCoc": lp.Gia,
        "TrangThaiTienCoc": True,
        "TrangThaiHopDong": bool(hop_dong.TrangThaiHopDong),
    }
