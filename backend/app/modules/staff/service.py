from datetime import UTC, datetime
from decimal import Decimal, InvalidOperation

from sqlalchemy import and_, func, or_

from app.core.constants import (
    PHIEU_CHO_DUYET,
    PHIEU_DA_DUYET,
    PHIEU_STATUS_LABELS,
    PHIEU_TU_CHOI,
)
from app.core.exceptions import ApiError
from app.core.mailer import send_email_smtp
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


def _require_int(
    data: dict, field: str, label: str, min_val: int | None = None, max_val: int | None = None
) -> int:
    val = data.get(field)
    if not isinstance(val, int) or isinstance(val, bool):
        raise ApiError(
            f"{label.capitalize()} phải là số nguyên hợp lệ.",
            status_code=400,
            code="VALIDATION_ERROR",
        )
    if min_val is not None and val < min_val:
        raise ApiError(
            f"{label.capitalize()} phải >= {min_val}.", status_code=400, code="VALIDATION_ERROR"
        )
    if max_val is not None and val > max_val:
        raise ApiError(
            f"{label.capitalize()} phải <= {max_val}.", status_code=400, code="VALIDATION_ERROR"
        )
    return val


def _room_occupant_counts() -> dict[int, int]:
    rows = (
        db.session.query(HopDong.MaPhong, func.count(HopDong.MaHopDong))
        .filter(HopDong.TrangThaiHopDong.is_(True))
        .group_by(HopDong.MaPhong)
        .all()
    )
    return dict(rows)


def _serialize_student(sv: SinhVien) -> dict:
    return {
        "Id": sv.Id,
        "MaSinhVien": sv.MaSinhVien,
        "HoTen": sv.HoTen,
        "NgaySinh": sv.NgaySinh.isoformat() if sv.NgaySinh else None,
        "SDT": sv.SDT,
        "email": sv.email,
        "Khoa": sv.Khoa,
        "Lop": sv.Lop,
        "Nganh": sv.Nganh,
        "QuocGia": sv.QuocGia,
        "Tinh": sv.Tinh,
        "Phuong": sv.Phuong,
        "SoNha": sv.SoNha,
        "SoCCCD": sv.SoCCCD,
        "TenCha": sv.TenCha,
        "SDTCha": sv.SDTCha,
        "TenMe": sv.TenMe,
        "SDTMe": sv.SDTMe,
        "GioiTinh": bool(sv.GioiTinh),
        "Truong": sv.Truong,
    }


# --- Đợt tuyển ---


def list_dot_tuyen() -> list[dict]:
    items = DotTuyen.query.order_by(DotTuyen.madottuyen.desc()).all()
    return [
        {
            "MaDotDangKy": d.madottuyen,
            "NamHoc": d.namhoc,
            "TrangThai": bool(d.trangthai),
        }
        for d in items
    ]


def create_dot_tuyen(payload: dict) -> dict:
    if not isinstance(payload, dict):
        raise ApiError("Dữ liệu gửi lên không hợp lệ.", status_code=400, code="VALIDATION_ERROR")
    nam_hoc = require_non_empty_str(payload, "NamHoc", "năm học", max_length=50)
    trang_thai = (
        parse_bool_field(payload, "TrangThai", "trạng thái") if "TrangThai" in payload else True
    )
    if trang_thai and payload.get("DongDotCu", False):
        DotTuyen.query.filter(DotTuyen.trangthai.is_(True)).update({"trangthai": False})

    dot = DotTuyen(namhoc=nam_hoc, trangthai=trang_thai)
    db.session.add(dot)
    db.session.commit()
    return {
        "MaDotDangKy": dot.madottuyen,
        "NamHoc": dot.namhoc,
        "TrangThai": bool(dot.trangthai),
    }


def update_dot_tuyen_status(ma_dot: int, payload: dict) -> dict:
    if not isinstance(payload, dict):
        raise ApiError("Dữ liệu gửi lên không hợp lệ.", status_code=400, code="VALIDATION_ERROR")
    dot = db.session.get(DotTuyen, ma_dot)
    if dot is None:
        raise ApiError("Không tìm thấy đợt đăng ký.", status_code=404, code="NOT_FOUND")
    dot.trangthai = parse_bool_field(payload, "TrangThai", "trạng thái")
    db.session.commit()
    return {
        "MaDotDangKy": dot.madottuyen,
        "NamHoc": dot.namhoc,
        "TrangThai": bool(dot.trangthai),
    }


# --- Phiếu đăng ký ---


def list_registrations(trang_thai: int | None = None, ma_dot: int | None = None) -> list[dict]:
    query = (
        db.session.query(PhieuDangKy, SinhVien, DotTuyen, LoaiPhong, NhanVien)
        .join(SinhVien, SinhVien.Id == PhieuDangKy.IdSinhVien)
        .join(DotTuyen, DotTuyen.madottuyen == PhieuDangKy.MaDotDangKy)
        .outerjoin(LoaiPhong, LoaiPhong.MaLoai == PhieuDangKy.MaLoaiPhong)
        .outerjoin(NhanVien, NhanVien.MaNhanVien == PhieuDangKy.MaNhanVien)
    )
    if trang_thai is not None:
        query = query.filter(PhieuDangKy.TrangThai == trang_thai)
    if ma_dot is not None:
        query = query.filter(PhieuDangKy.MaDotDangKy == ma_dot)

    rows = query.order_by(PhieuDangKy.NgayLap.desc(), PhieuDangKy.MaPhieu.desc()).all()
    return [
        {
            "MaPhieu": p.MaPhieu,
            "TrangThai": p.TrangThai,
            "TrangThaiLabel": PHIEU_STATUS_LABELS.get(p.TrangThai, "Không xác định"),
            "NgayLap": p.NgayLap.isoformat() if p.NgayLap else None,
            "MaDotDangKy": d.madottuyen,
            "NamHoc": d.namhoc,
            "MaLoaiPhong": p.MaLoaiPhong,
            "TenLoaiPhong": lp.TenLoaiPhong if lp else None,
            "NguoiDuyet": nv.HoTen if nv else None,
            "SinhVien": _serialize_student(sv),
        }
        for p, sv, d, lp, nv in rows
    ]


def approve_registration(ma_phieu: int, staff: NhanVien, payload: dict) -> dict:
    if not isinstance(payload, dict):
        raise ApiError("Dữ liệu gửi lên không hợp lệ.", status_code=400, code="VALIDATION_ERROR")

    phieu = db.session.get(PhieuDangKy, ma_phieu)
    if phieu is None:
        raise ApiError("Không tìm thấy phiếu đăng ký.", status_code=404, code="NOT_FOUND")
    if phieu.TrangThai != PHIEU_CHO_DUYET:
        raise ApiError(
            "Chỉ có thể duyệt phiếu đang ở trạng thái chờ duyệt.", status_code=409, code="CONFLICT"
        )

    existing_hd = HopDong.query.filter(
        HopDong.IdSinhVien == phieu.IdSinhVien,
        HopDong.TrangThaiHopDong.is_(True),
    ).first()
    if existing_hd is not None:
        raise ApiError(
            "Sinh viên đã có hợp đồng nội trú đang hiệu lực.", status_code=409, code="CONFLICT"
        )

    ma_phong = _require_int(payload, "MaPhong", "mã phòng")
    room_row = (
        db.session.query(Phong, LoaiPhong)
        .join(LoaiPhong, LoaiPhong.MaLoai == Phong.MaLoai)
        .filter(Phong.MaPhong == ma_phong)
        .first()
    )
    if room_row is None:
        raise ApiError("Không tìm thấy phòng được chọn.", status_code=404, code="NOT_FOUND")

    phong, lp = room_row
    if not phong.TrangThai:
        raise ApiError(
            "Phòng này đang bảo trì, không thể xếp sinh viên.",
            status_code=400,
            code="ROOM_MAINTENANCE",
        )
    if phieu.MaLoaiPhong is not None and phong.MaLoai != phieu.MaLoaiPhong:
        raise ApiError(
            "Phòng được chọn không khớp với loại phòng sinh viên đã đăng ký.",
            status_code=400,
            code="ROOM_TYPE_MISMATCH",
        )

    occupants = HopDong.query.filter(
        HopDong.MaPhong == phong.MaPhong,
        HopDong.TrangThaiHopDong.is_(True),
    ).count()
    if occupants >= lp.SoLuongToiDa:
        raise ApiError("Phòng đã đủ số lượng sinh viên tối đa.", status_code=409, code="ROOM_FULL")

    phieu.TrangThai = PHIEU_DA_DUYET
    phieu.MaNhanVien = staff.MaNhanVien

    hop_dong = HopDong(
        IdSinhVien=phieu.IdSinhVien,
        TrangThaiTienCoc=False,
        MaPhong=phong.MaPhong,
        NgayLap=datetime.now(UTC).replace(tzinfo=None),
        MaNhanVien=staff.MaNhanVien,
        TrangThaiHopDong=True,
    )
    db.session.add(hop_dong)
    db.session.commit()

    return {
        "MaPhieu": phieu.MaPhieu,
        "TrangThai": phieu.TrangThai,
        "TrangThaiLabel": PHIEU_STATUS_LABELS[phieu.TrangThai],
        "MaHopDong": hop_dong.MaHopDong,
        "MaPhong": phong.MaPhong,
        "TenPhong": phong.TenPhong,
    }


def reject_registration(ma_phieu: int, staff: NhanVien) -> dict:
    phieu = db.session.get(PhieuDangKy, ma_phieu)
    if phieu is None:
        raise ApiError("Không tìm thấy phiếu đăng ký.", status_code=404, code="NOT_FOUND")
    if phieu.TrangThai != PHIEU_CHO_DUYET:
        raise ApiError(
            "Chỉ có thể từ chối phiếu đang ở trạng thái chờ duyệt.",
            status_code=409,
            code="CONFLICT",
        )

    phieu.TrangThai = PHIEU_TU_CHOI
    phieu.MaNhanVien = staff.MaNhanVien
    db.session.commit()
    return {
        "MaPhieu": phieu.MaPhieu,
        "TrangThai": phieu.TrangThai,
        "TrangThaiLabel": PHIEU_STATUS_LABELS[phieu.TrangThai],
    }


# --- Sinh viên ---


def list_students(search: str | None = None) -> list[dict]:
    query = SinhVien.query
    if search and search.strip():
        kw = f"%{search.strip()}%"
        query = query.filter(
            or_(
                SinhVien.MaSinhVien.ilike(kw),
                SinhVien.HoTen.ilike(kw),
                SinhVien.SoCCCD.ilike(kw),
                SinhVien.Lop.ilike(kw),
            )
        )
    students = query.order_by(SinhVien.Id.desc()).all()
    return [_serialize_student(sv) for sv in students]


def get_student(sv_id: int) -> dict:
    sv = db.session.get(SinhVien, sv_id)
    if sv is None:
        raise ApiError("Không tìm thấy sinh viên.", status_code=404, code="NOT_FOUND")
    return _serialize_student(sv)


def _extract_student_fields(payload: dict) -> dict:
    return {
        "MaSinhVien": require_non_empty_str(
            payload, "MaSinhVien", "mã sinh viên", max_length=10
        ).upper(),
        "HoTen": require_non_empty_str(payload, "HoTen", "họ và tên", max_length=100),
        "NgaySinh": parse_iso_date(payload, "NgaySinh", "ngày sinh"),
        "SDT": parse_phone(payload, "SDT", "số điện thoại"),
        "email": parse_email(payload, "email"),
        "Khoa": require_non_empty_str(payload, "Khoa", "khoa", max_length=100),
        "Lop": require_non_empty_str(payload, "Lop", "lớp", max_length=50),
        "Nganh": require_non_empty_str(payload, "Nganh", "ngành học", max_length=50),
        "QuocGia": require_non_empty_str(payload, "QuocGia", "quốc gia", max_length=50),
        "Tinh": require_non_empty_str(payload, "Tinh", "tỉnh/thành phố", max_length=50),
        "Phuong": require_non_empty_str(payload, "Phuong", "phường/xã", max_length=50),
        "SoNha": require_non_empty_str(payload, "SoNha", "số nhà", max_length=60),
        "SoCCCD": parse_cccd(payload, "SoCCCD"),
        "TenCha": optional_str(payload, "TenCha", "tên cha", max_length=100),
        "SDTCha": parse_optional_phone(payload, "SDTCha", "số điện thoại cha"),
        "TenMe": optional_str(payload, "TenMe", "tên mẹ", max_length=100),
        "SDTMe": parse_optional_phone(payload, "SDTMe", "số điện thoại mẹ"),
        "GioiTinh": parse_bool_field(payload, "GioiTinh", "giới tính"),
        "Truong": require_non_empty_str(payload, "Truong", "trường thành viên", max_length=100),
    }


def create_student(payload: dict) -> dict:
    if not isinstance(payload, dict):
        raise ApiError("Dữ liệu gửi lên không hợp lệ.", status_code=400, code="VALIDATION_ERROR")
    fields = _extract_student_fields(payload)

    if SinhVien.query.filter(func.upper(SinhVien.MaSinhVien) == fields["MaSinhVien"]).first():
        raise ApiError("Mã sinh viên đã tồn tại.", status_code=409, code="CONFLICT")
    if SinhVien.query.filter(SinhVien.SoCCCD == fields["SoCCCD"]).first():
        raise ApiError("Số CCCD đã tồn tại.", status_code=409, code="CONFLICT")

    sv = SinhVien(**fields)
    db.session.add(sv)
    db.session.commit()
    return _serialize_student(sv)


def update_student(sv_id: int, payload: dict) -> dict:
    if not isinstance(payload, dict):
        raise ApiError("Dữ liệu gửi lên không hợp lệ.", status_code=400, code="VALIDATION_ERROR")
    sv = db.session.get(SinhVien, sv_id)
    if sv is None:
        raise ApiError("Không tìm thấy sinh viên.", status_code=404, code="NOT_FOUND")

    fields = _extract_student_fields(payload)
    dup_msv = SinhVien.query.filter(
        func.upper(SinhVien.MaSinhVien) == fields["MaSinhVien"],
        SinhVien.Id != sv.Id,
    ).first()
    if dup_msv is not None:
        raise ApiError("Mã sinh viên đã thuộc về hồ sơ khác.", status_code=409, code="CONFLICT")

    dup_cccd = SinhVien.query.filter(
        SinhVien.SoCCCD == fields["SoCCCD"],
        SinhVien.Id != sv.Id,
    ).first()
    if dup_cccd is not None:
        raise ApiError("Số CCCD đã thuộc về hồ sơ khác.", status_code=409, code="CONFLICT")

    for key, val in fields.items():
        setattr(sv, key, val)
    db.session.commit()
    return _serialize_student(sv)


# --- Phòng & Hợp đồng & Tiền cọc ---


def list_ktx() -> list[dict]:
    items = KTX.query.order_by(KTX.MaKTX.asc()).all()
    return [{"MaKTX": k.MaKTX, "TenKTX": k.TenKTX} for k in items]


def list_rooms(ma_ktx: int | None = None, ma_loai: int | None = None) -> list[dict]:
    query = (
        db.session.query(Phong, KTX, LoaiPhong)
        .join(KTX, KTX.MaKTX == Phong.MaKTX)
        .join(LoaiPhong, LoaiPhong.MaLoai == Phong.MaLoai)
    )
    if ma_ktx is not None:
        query = query.filter(Phong.MaKTX == ma_ktx)
    if ma_loai is not None:
        query = query.filter(Phong.MaLoai == ma_loai)

    rows = query.order_by(Phong.MaKTX.asc(), Phong.TenPhong.asc()).all()
    counts = _room_occupant_counts()

    return [
        {
            "MaPhong": p.MaPhong,
            "TenPhong": p.TenPhong,
            "MaKTX": k.MaKTX,
            "TenKTX": k.TenKTX,
            "MaLoai": lp.MaLoai,
            "TenLoaiPhong": lp.TenLoaiPhong,
            "Gia": lp.Gia,
            "SoLuongToiDa": lp.SoLuongToiDa,
            "SoDangO": counts.get(p.MaPhong, 0),
            "SoChoTrong": max(0, lp.SoLuongToiDa - counts.get(p.MaPhong, 0)) if p.TrangThai else 0,
            "TrangThai": bool(p.TrangThai),
        }
        for p, k, lp in rows
    ]


def list_contracts(trang_thai: bool | None = None) -> list[dict]:
    query = (
        db.session.query(HopDong, SinhVien, Phong, KTX, LoaiPhong)
        .join(SinhVien, SinhVien.Id == HopDong.IdSinhVien)
        .join(Phong, Phong.MaPhong == HopDong.MaPhong)
        .join(KTX, KTX.MaKTX == Phong.MaKTX)
        .join(LoaiPhong, LoaiPhong.MaLoai == Phong.MaLoai)
    )
    if trang_thai is not None:
        query = query.filter(HopDong.TrangThaiHopDong.is_(trang_thai))

    rows = query.order_by(HopDong.NgayLap.desc(), HopDong.MaHopDong.desc()).all()
    return [
        {
            "MaHopDong": hd.MaHopDong,
            "IdSinhVien": sv.Id,
            "MaSinhVien": sv.MaSinhVien,
            "HoTen": sv.HoTen,
            "MaPhong": p.MaPhong,
            "TenPhong": p.TenPhong,
            "TenKTX": k.TenKTX,
            "TenLoaiPhong": lp.TenLoaiPhong,
            "SoTienCoc": lp.Gia,
            "TrangThaiTienCoc": bool(hd.TrangThaiTienCoc),
            "TrangThaiHopDong": bool(hd.TrangThaiHopDong),
            "NgayLap": hd.NgayLap.isoformat() if hd.NgayLap else None,
        }
        for hd, sv, p, k, lp in rows
    ]


def create_contract(staff: NhanVien, payload: dict) -> dict:
    if not isinstance(payload, dict):
        raise ApiError("Dữ liệu gửi lên không hợp lệ.", status_code=400, code="VALIDATION_ERROR")

    id_sv = _require_int(payload, "IdSinhVien", "ID sinh viên")
    ma_phong = _require_int(payload, "MaPhong", "mã phòng")
    sv = db.session.get(SinhVien, id_sv)
    if sv is None:
        raise ApiError("Không tìm thấy sinh viên.", status_code=404, code="NOT_FOUND")

    existing_hd = HopDong.query.filter(
        HopDong.IdSinhVien == sv.Id,
        HopDong.TrangThaiHopDong.is_(True),
    ).first()
    if existing_hd is not None:
        raise ApiError(
            "Sinh viên đã có hợp đồng nội trú đang hiệu lực.", status_code=409, code="CONFLICT"
        )

    room_row = (
        db.session.query(Phong, LoaiPhong)
        .join(LoaiPhong, LoaiPhong.MaLoai == Phong.MaLoai)
        .filter(Phong.MaPhong == ma_phong)
        .first()
    )
    if room_row is None:
        raise ApiError("Không tìm thấy phòng.", status_code=404, code="NOT_FOUND")
    phong, lp = room_row

    if not phong.TrangThai:
        raise ApiError(
            "Phòng đang bảo trì, không thể lập hợp đồng.", status_code=400, code="ROOM_MAINTENANCE"
        )

    occupants = HopDong.query.filter(
        HopDong.MaPhong == phong.MaPhong,
        HopDong.TrangThaiHopDong.is_(True),
    ).count()
    if occupants >= lp.SoLuongToiDa:
        raise ApiError("Phòng đã đủ người.", status_code=409, code="ROOM_FULL")

    da_dong_coc = (
        parse_bool_field(payload, "TrangThaiTienCoc", "trạng thái tiền cọc")
        if "TrangThaiTienCoc" in payload
        else False
    )

    hd = HopDong(
        IdSinhVien=sv.Id,
        TrangThaiTienCoc=da_dong_coc,
        MaPhong=phong.MaPhong,
        NgayLap=datetime.now(UTC).replace(tzinfo=None),
        MaNhanVien=staff.MaNhanVien,
        TrangThaiHopDong=True,
    )
    db.session.add(hd)
    db.session.commit()

    return {
        "MaHopDong": hd.MaHopDong,
        "IdSinhVien": sv.Id,
        "MaSinhVien": sv.MaSinhVien,
        "HoTen": sv.HoTen,
        "MaPhong": phong.MaPhong,
        "TenPhong": phong.TenPhong,
        "TrangThaiTienCoc": bool(hd.TrangThaiTienCoc),
        "TrangThaiHopDong": True,
    }


def process_deposit(ma_hop_dong: int, staff: NhanVien, payload: dict) -> dict:
    if not isinstance(payload, dict):
        raise ApiError("Dữ liệu gửi lên không hợp lệ.", status_code=400, code="VALIDATION_ERROR")

    hd = db.session.get(HopDong, ma_hop_dong)
    if hd is None:
        raise ApiError("Không tìm thấy hợp đồng.", status_code=404, code="NOT_FOUND")

    action = require_non_empty_str(payload, "HanhDong", "hành động xử lý cọc").lower()
    if action == "thu_coc":
        if not hd.TrangThaiHopDong:
            raise ApiError("Hợp đồng đã kết thúc.", status_code=400, code="CONTRACT_INACTIVE")
        if hd.TrangThaiTienCoc:
            raise ApiError("Tiền cọc đã được đóng trước đó.", status_code=409, code="ALREADY_PAID")
        hd.TrangThaiTienCoc = True
        ket_qua = "Đã thu tiền cọc"
    elif action == "hoan_coc":
        if not hd.TrangThaiHopDong:
            raise ApiError("Hợp đồng đã được thanh lý trước đó.", status_code=409, code="CONFLICT")
        hd.TrangThaiHopDong = False
        hd.TrangThaiTienCoc = False
        ket_qua = "Thanh lý hợp đồng và hoàn tiền cọc"
    elif action == "khong_hoan_coc":
        if not hd.TrangThaiHopDong:
            raise ApiError("Hợp đồng đã được thanh lý trước đó.", status_code=409, code="CONFLICT")
        hd.TrangThaiHopDong = False
        ket_qua = "Thanh lý hợp đồng và không hoàn tiền cọc"
    else:
        raise ApiError(
            "Hành động không hợp lệ (chỉ chấp nhận: thu_coc, hoan_coc, khong_hoan_coc).",
            status_code=400,
            code="VALIDATION_ERROR",
        )

    hd.MaNhanVien = staff.MaNhanVien
    db.session.commit()
    return {
        "MaHopDong": hd.MaHopDong,
        "TrangThaiTienCoc": bool(hd.TrangThaiTienCoc),
        "TrangThaiHopDong": bool(hd.TrangThaiHopDong),
        "KetQua": ket_qua,
    }


# --- Hóa đơn phòng ---


def list_room_invoices(
    thang: int | None = None,
    nam: int | None = None,
    trang_thai: bool | None = None,
) -> list[dict]:
    query = (
        db.session.query(HoaDonPhong, HopDong, SinhVien, Phong, LoaiPhong)
        .join(HopDong, HopDong.MaHopDong == HoaDonPhong.MaHopDong)
        .join(SinhVien, SinhVien.Id == HopDong.IdSinhVien)
        .join(Phong, Phong.MaPhong == HopDong.MaPhong)
        .join(LoaiPhong, LoaiPhong.MaLoai == Phong.MaLoai)
    )
    if thang is not None:
        query = query.filter(HoaDonPhong.Thang == thang)
    if nam is not None:
        query = query.filter(HoaDonPhong.Nam == nam)
    if trang_thai is not None:
        query = query.filter(HoaDonPhong.TrangThai.is_(trang_thai))

    rows = query.order_by(
        HoaDonPhong.Nam.desc(), HoaDonPhong.Thang.desc(), HoaDonPhong.MaHoaDon.desc()
    ).all()
    return [
        {
            "MaHoaDon": hd.MaHoaDon,
            "MaHopDong": hop_dong.MaHopDong,
            "MaSinhVien": sv.MaSinhVien,
            "HoTen": sv.HoTen,
            "email": sv.email,
            "TenPhong": phong.TenPhong,
            "SoTien": lp.Gia,
            "Thang": hd.Thang,
            "Nam": hd.Nam,
            "TrangThai": bool(hd.TrangThai),
            "HinhThucThanhToan": hd.HinhThucThanhToan,
        }
        for hd, hop_dong, sv, phong, lp in rows
    ]


def create_room_invoice(staff: NhanVien, payload: dict) -> dict:
    if not isinstance(payload, dict):
        raise ApiError("Dữ liệu gửi lên không hợp lệ.", status_code=400, code="VALIDATION_ERROR")

    ma_hd = _require_int(payload, "MaHopDong", "mã hợp đồng")
    thang = _require_int(payload, "Thang", "tháng", min_val=1, max_val=12)
    nam = _require_int(payload, "Nam", "năm", min_val=2000, max_val=2100)

    hop_dong = db.session.get(HopDong, ma_hd)
    if hop_dong is None or not hop_dong.TrangThaiHopDong:
        raise ApiError(
            "Hợp đồng không tồn tại hoặc đã kết thúc.", status_code=404, code="NOT_FOUND"
        )

    dup = HoaDonPhong.query.filter_by(MaHopDong=ma_hd, Thang=thang, Nam=nam).first()
    if dup is not None:
        raise ApiError(
            f"Hóa đơn phòng tháng {thang}/{nam} cho hợp đồng này đã tồn tại.",
            status_code=409,
            code="CONFLICT",
        )

    inv = HoaDonPhong(
        MaHopDong=ma_hd,
        MaNhanVien=staff.MaNhanVien,
        Thang=thang,
        Nam=nam,
        TrangThai=False,
    )
    db.session.add(inv)
    db.session.commit()
    return {
        "MaHoaDon": inv.MaHoaDon,
        "MaHopDong": inv.MaHopDong,
        "Thang": inv.Thang,
        "Nam": inv.Nam,
        "TrangThai": False,
    }


def generate_monthly_room_invoices(staff: NhanVien, payload: dict) -> dict:
    if not isinstance(payload, dict):
        raise ApiError("Dữ liệu gửi lên không hợp lệ.", status_code=400, code="VALIDATION_ERROR")

    thang = _require_int(payload, "Thang", "tháng", min_val=1, max_val=12)
    nam = _require_int(payload, "Nam", "năm", min_val=2000, max_val=2100)

    active_contracts = HopDong.query.filter(HopDong.TrangThaiHopDong.is_(True)).all()
    existing_ids = {
        row[0]
        for row in db.session.query(HoaDonPhong.MaHopDong)
        .filter(HoaDonPhong.Thang == thang, HoaDonPhong.Nam == nam)
        .all()
    }

    created = 0
    for hd in active_contracts:
        if hd.MaHopDong in existing_ids:
            continue
        db.session.add(
            HoaDonPhong(
                MaHopDong=hd.MaHopDong,
                MaNhanVien=staff.MaNhanVien,
                Thang=thang,
                Nam=nam,
                TrangThai=False,
            )
        )
        created += 1

    db.session.commit()
    return {
        "Thang": thang,
        "Nam": nam,
        "SoHoaDonTaoMoi": created,
        "SoHopDongBoQua": len(active_contracts) - created,
    }


def pay_room_invoice_direct(ma_hoa_don: int, staff: NhanVien, payload: dict) -> dict:
    inv = db.session.get(HoaDonPhong, ma_hoa_don)
    if inv is None:
        raise ApiError("Không tìm thấy hóa đơn tiền phòng.", status_code=404, code="NOT_FOUND")
    if inv.TrangThai is True:
        raise ApiError(
            "Hóa đơn tiền phòng này đã được thanh toán trước đó.",
            status_code=409,
            code="ALREADY_PAID",
        )

    method = optional_str(
        payload or {}, "HinhThucThanhToan", "hình thức thanh toán", max_length=255
    )
    inv.TrangThai = True
    inv.MaNhanVien = staff.MaNhanVien
    inv.HinhThucThanhToan = method or "Trực tiếp"
    db.session.commit()
    return {
        "MaHoaDon": inv.MaHoaDon,
        "TrangThai": True,
        "MaNhanVien": inv.MaNhanVien,
        "HinhThucThanhToan": inv.HinhThucThanhToan,
    }


# --- Hóa đơn điện nước ---


def list_utility_invoices(
    thang: int | None = None,
    nam: int | None = None,
    trang_thai: bool | None = None,
    ma_phong: int | None = None,
) -> list[dict]:
    query = (
        db.session.query(HoaDonDienNuoc, Phong, CauHinhDienNuoc)
        .join(Phong, Phong.MaPhong == HoaDonDienNuoc.MaPhong)
        .join(CauHinhDienNuoc, CauHinhDienNuoc.ID == HoaDonDienNuoc.MaCauHinhDienNuoc)
    )
    if thang is not None:
        query = query.filter(HoaDonDienNuoc.Thang == thang)
    if nam is not None:
        query = query.filter(HoaDonDienNuoc.Nam == nam)
    if trang_thai is not None:
        query = query.filter(HoaDonDienNuoc.TrangThai.is_(trang_thai))
    if ma_phong is not None:
        query = query.filter(HoaDonDienNuoc.MaPhong == ma_phong)

    rows = query.order_by(
        HoaDonDienNuoc.Nam.desc(),
        HoaDonDienNuoc.Thang.desc(),
        HoaDonDienNuoc.MaHoaDon.desc(),
    ).all()
    result = []
    for hd, phong, cfg in rows:
        dien = hd.ChiSoDien or 0
        nuoc = float(hd.ChiSoNuoc) if hd.ChiSoNuoc is not None else 0.0
        result.append(
            {
                "MaHoaDon": hd.MaHoaDon,
                "MaPhong": phong.MaPhong,
                "TenPhong": phong.TenPhong,
                "ChiSoDien": dien,
                "ChiSoNuoc": nuoc,
                "GiaDien": cfg.GiaDien,
                "GiaNuoc": cfg.GiaNuoc,
                "TongTien": dien * cfg.GiaDien + round(nuoc * cfg.GiaNuoc),
                "Thang": hd.Thang,
                "Nam": hd.Nam,
                "TrangThai": bool(hd.TrangThai),
                "HinhThucThanhToan": hd.HinhThucThanhToan,
            }
        )
    return result


def create_utility_invoice(staff: NhanVien, payload: dict) -> dict:
    if not isinstance(payload, dict):
        raise ApiError("Dữ liệu gửi lên không hợp lệ.", status_code=400, code="VALIDATION_ERROR")

    ma_phong = _require_int(payload, "MaPhong", "mã phòng")
    thang = _require_int(payload, "Thang", "tháng", min_val=1, max_val=12)
    nam = _require_int(payload, "Nam", "năm", min_val=2000, max_val=2100)
    chi_so_dien = _require_int(payload, "ChiSoDien", "chỉ số điện", min_val=0)

    raw_nuoc = payload.get("ChiSoNuoc")
    try:
        chi_so_nuoc = Decimal(str(raw_nuoc))
    except (InvalidOperation, TypeError, ValueError) as exc:
        raise ApiError(
            "Chỉ số nước phải là số hợp lệ.", status_code=400, code="VALIDATION_ERROR"
        ) from exc
    if chi_so_nuoc < 0:
        raise ApiError("Chỉ số nước phải >= 0.", status_code=400, code="VALIDATION_ERROR")

    phong = db.session.get(Phong, ma_phong)
    if phong is None:
        raise ApiError("Không tìm thấy phòng.", status_code=404, code="NOT_FOUND")

    cfg = CauHinhDienNuoc.query.order_by(CauHinhDienNuoc.ID.desc()).first()
    if cfg is None:
        raise ApiError(
            "Chưa có cấu hình đơn giá điện nước.", status_code=400, code="MISSING_CONFIG"
        )

    dup = HoaDonDienNuoc.query.filter_by(MaPhong=ma_phong, Thang=thang, Nam=nam).first()
    if dup is not None:
        raise ApiError(
            f"Hóa đơn điện nước tháng {thang}/{nam} của phòng này đã tồn tại.",
            status_code=409,
            code="CONFLICT",
        )

    inv = HoaDonDienNuoc(
        MaPhong=ma_phong,
        ChiSoDien=chi_so_dien,
        ChiSoNuoc=chi_so_nuoc,
        MaNhanVien=staff.MaNhanVien,
        MaCauHinhDienNuoc=cfg.ID,
        Thang=thang,
        Nam=nam,
        TrangThai=False,
    )
    db.session.add(inv)
    db.session.commit()

    tong_tien = chi_so_dien * cfg.GiaDien + round(float(chi_so_nuoc) * cfg.GiaNuoc)
    return {
        "MaHoaDon": inv.MaHoaDon,
        "MaPhong": phong.MaPhong,
        "TenPhong": phong.TenPhong,
        "ChiSoDien": chi_so_dien,
        "ChiSoNuoc": float(chi_so_nuoc),
        "TongTien": tong_tien,
        "Thang": thang,
        "Nam": nam,
        "TrangThai": False,
    }


def pay_utility_invoice_direct(ma_hoa_don: int, staff: NhanVien, payload: dict) -> dict:
    inv = db.session.get(HoaDonDienNuoc, ma_hoa_don)
    if inv is None:
        raise ApiError("Không tìm thấy hóa đơn điện nước.", status_code=404, code="NOT_FOUND")
    if inv.TrangThai is True:
        raise ApiError(
            "Hóa đơn điện nước này đã được thanh toán trước đó.",
            status_code=409,
            code="ALREADY_PAID",
        )

    method = optional_str(payload or {}, "HinhThucThanhToan", "hình thức thanh toán", max_length=50)
    inv.TrangThai = True
    inv.MaNhanVien = staff.MaNhanVien
    inv.HinhThucThanhToan = method or "Trực tiếp"
    db.session.commit()
    return {
        "MaHoaDon": inv.MaHoaDon,
        "TrangThai": True,
        "MaNhanVien": inv.MaNhanVien,
        "HinhThucThanhToan": inv.HinhThucThanhToan,
    }


# --- Lọc quá hạn & Gửi email nhắc nợ ---


def _overdue_cutoff(thang: int | None, nam: int | None) -> tuple[int, int]:
    if thang is not None and nam is not None:
        return thang, nam
    now = datetime.now(UTC)
    if now.month == 1:
        return 12, now.year - 1
    return now.month - 1, now.year


def list_overdue_room_invoices(thang: int | None = None, nam: int | None = None) -> list[dict]:
    cutoff_thang, cutoff_nam = _overdue_cutoff(thang, nam)
    rows = (
        db.session.query(HoaDonPhong, HopDong, SinhVien, Phong, LoaiPhong)
        .join(HopDong, HopDong.MaHopDong == HoaDonPhong.MaHopDong)
        .join(SinhVien, SinhVien.Id == HopDong.IdSinhVien)
        .join(Phong, Phong.MaPhong == HopDong.MaPhong)
        .join(LoaiPhong, LoaiPhong.MaLoai == Phong.MaLoai)
        .filter(
            or_(HoaDonPhong.TrangThai.is_(False), HoaDonPhong.TrangThai.is_(None)),
            or_(
                HoaDonPhong.Nam < cutoff_nam,
                and_(HoaDonPhong.Nam == cutoff_nam, HoaDonPhong.Thang <= cutoff_thang),
            ),
        )
        .order_by(HoaDonPhong.Nam.asc(), HoaDonPhong.Thang.asc())
        .all()
    )
    return [
        {
            "MaHoaDon": hd.MaHoaDon,
            "MaHopDong": hop_dong.MaHopDong,
            "IdSinhVien": sv.Id,
            "MaSinhVien": sv.MaSinhVien,
            "HoTen": sv.HoTen,
            "email": sv.email,
            "SDT": sv.SDT,
            "TenPhong": phong.TenPhong,
            "SoTien": lp.Gia,
            "Thang": hd.Thang,
            "Nam": hd.Nam,
        }
        for hd, hop_dong, sv, phong, lp in rows
    ]


def send_overdue_room_emails(thang: int | None = None, nam: int | None = None) -> dict:
    overdue_items = list_overdue_room_invoices(thang=thang, nam=nam)
    if not overdue_items:
        return {"SoEmailDaGui": 0, "DanhSachEmail": []}

    grouped: dict[str, dict] = {}
    for item in overdue_items:
        email = item["email"]
        if email not in grouped:
            grouped[email] = {
                "HoTen": item["HoTen"],
                "MaSinhVien": item["MaSinhVien"],
                "TenPhong": item["TenPhong"],
                "HoaDon": [],
            }
        grouped[email]["HoaDon"].append(item)

    sent_list = []
    for email, info in grouped.items():
        lines = [
            f"- Tháng {hd['Thang']}/{hd['Nam']}: {hd['SoTien']:,} VNĐ" for hd in info["HoaDon"]
        ]
        tong = sum(hd["SoTien"] for hd in info["HoaDon"])
        body = (
            f"Xin chào {info['HoTen']} (MSV: {info['MaSinhVien']}),\n\n"
            f"Ký túc xá Đại học Huế thông báo bạn hiện có các hóa đơn tiền phòng "
            f"(Phòng {info['TenPhong']}) đã quá hạn thanh toán:\n"
            + "\n".join(lines)
            + f"\nTổng cộng: {tong:,} VNĐ.\n\n"
            "Vui lòng thanh toán trực tuyến qua cổng sinh viên hoặc trực tiếp tại văn phòng KTX."
        )
        send_email_smtp(
            to_email=email,
            subject="[KTX Đại học Huế] Nhắc nhở thanh toán tiền phòng quá hạn",
            body=body,
        )
        sent_list.append(email)

    return {"SoEmailDaGui": len(sent_list), "DanhSachEmail": sent_list}


def list_overdue_utility_invoices(thang: int | None = None, nam: int | None = None) -> list[dict]:
    cutoff_thang, cutoff_nam = _overdue_cutoff(thang, nam)
    rows = (
        db.session.query(HoaDonDienNuoc, Phong, CauHinhDienNuoc)
        .join(Phong, Phong.MaPhong == HoaDonDienNuoc.MaPhong)
        .join(CauHinhDienNuoc, CauHinhDienNuoc.ID == HoaDonDienNuoc.MaCauHinhDienNuoc)
        .filter(
            or_(HoaDonDienNuoc.TrangThai.is_(False), HoaDonDienNuoc.TrangThai.is_(None)),
            or_(
                HoaDonDienNuoc.Nam < cutoff_nam,
                and_(HoaDonDienNuoc.Nam == cutoff_nam, HoaDonDienNuoc.Thang <= cutoff_thang),
            ),
        )
        .order_by(HoaDonDienNuoc.Nam.asc(), HoaDonDienNuoc.Thang.asc())
        .all()
    )

    room_ids = list({phong.MaPhong for _, phong, _ in rows})
    residents_by_room: dict[int, list[dict]] = {}
    if room_ids:
        resident_rows = (
            db.session.query(HopDong.MaPhong, SinhVien.MaSinhVien, SinhVien.HoTen, SinhVien.email)
            .join(SinhVien, SinhVien.Id == HopDong.IdSinhVien)
            .filter(HopDong.MaPhong.in_(room_ids), HopDong.TrangThaiHopDong.is_(True))
            .all()
        )
        for ma_phong, msv, ho_ten, email in resident_rows:
            residents_by_room.setdefault(ma_phong, []).append(
                {"MaSinhVien": msv, "HoTen": ho_ten, "email": email}
            )

    result = []
    for hd, phong, cfg in rows:
        dien = hd.ChiSoDien or 0
        nuoc = float(hd.ChiSoNuoc) if hd.ChiSoNuoc is not None else 0.0
        result.append(
            {
                "MaHoaDon": hd.MaHoaDon,
                "MaPhong": phong.MaPhong,
                "TenPhong": phong.TenPhong,
                "Thang": hd.Thang,
                "Nam": hd.Nam,
                "TongTien": dien * cfg.GiaDien + round(nuoc * cfg.GiaNuoc),
                "SinhVienTrongPhong": residents_by_room.get(phong.MaPhong, []),
            }
        )
    return result


def send_overdue_utility_emails(thang: int | None = None, nam: int | None = None) -> dict:
    overdue_items = list_overdue_utility_invoices(thang=thang, nam=nam)
    if not overdue_items:
        return {"SoEmailDaGui": 0, "DanhSachEmail": []}

    sent_list = []
    sent_keys: set[tuple[str, int]] = set()
    for item in overdue_items:
        for sv in item["SinhVienTrongPhong"]:
            key = (sv["email"], item["MaPhong"])
            if key in sent_keys:
                continue
            sent_keys.add(key)
            room_bills = [x for x in overdue_items if x["MaPhong"] == item["MaPhong"]]
            lines = [f"- Tháng {b['Thang']}/{b['Nam']}: {b['TongTien']:,} VNĐ" for b in room_bills]
            tong = sum(b["TongTien"] for b in room_bills)
            body = (
                f"Xin chào {sv['HoTen']} (MSV: {sv['MaSinhVien']}),\n\n"
                f"Phòng {item['TenPhong']} hiện có hóa đơn điện nước quá hạn thanh toán:\n"
                + "\n".join(lines)
                + f"\nTổng cộng: {tong:,} VNĐ.\n\n"
                "Vui lòng đại diện phòng thanh toán qua cổng sinh viên hoặc văn phòng KTX."
            )
            send_email_smtp(
                to_email=sv["email"],
                subject=(
                    "[KTX Đại học Huế] Nhắc nhở tiền điện nước quá hạn - "
                    f"Phòng {item['TenPhong']}"
                ),
                body=body,
            )
            sent_list.append(sv["email"])

    return {"SoEmailDaGui": len(sent_list), "DanhSachEmail": sent_list}


# --- Thông báo ---


def list_notifications() -> list[dict]:
    rows = (
        db.session.query(ThongBao, NhanVien.HoTen)
        .outerjoin(NhanVien, NhanVien.MaNhanVien == ThongBao.MaNhanVien)
        .order_by(ThongBao.NgayDang.desc(), ThongBao.MaThongBao.desc())
        .all()
    )
    return [
        {
            "MaThongBao": tb.MaThongBao,
            "NoiDung": tb.NoiDung,
            "NgayDang": tb.NgayDang.isoformat() if tb.NgayDang else None,
            "MaNhanVien": tb.MaNhanVien,
            "NguoiDang": ho_ten,
        }
        for tb, ho_ten in rows
    ]


def create_notification(staff: NhanVien, payload: dict) -> dict:
    if not isinstance(payload, dict):
        raise ApiError("Dữ liệu gửi lên không hợp lệ.", status_code=400, code="VALIDATION_ERROR")
    noi_dung = require_non_empty_str(payload, "NoiDung", "nội dung thông báo")

    tb = ThongBao(NoiDung=noi_dung, MaNhanVien=staff.MaNhanVien)
    db.session.add(tb)
    db.session.commit()
    return {
        "MaThongBao": tb.MaThongBao,
        "NoiDung": tb.NoiDung,
        "NgayDang": tb.NgayDang.isoformat() if tb.NgayDang else None,
        "MaNhanVien": staff.MaNhanVien,
        "NguoiDang": staff.HoTen,
    }
