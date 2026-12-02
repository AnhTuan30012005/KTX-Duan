from sqlalchemy import func

from app.core.constants import (
    PHIEU_CHO_DUYET,
    PHIEU_DA_DUYET,
    PHIEU_TU_CHOI,
    VAI_TRO_BQL,
    VAI_TRO_LABELS,
    VAI_TRO_NHAN_VIEN,
)
from app.core.exceptions import ApiError
from app.core.security import hash_password
from app.core.validators import (
    optional_str,
    parse_bool_field,
    parse_cccd,
    parse_email,
    parse_phone,
    require_non_empty_str,
)
from app.extensions import db
from app.models import (
    KTX,
    CauHinhDienNuoc,
    HoaDonDienNuoc,
    HoaDonPhong,
    HopDong,
    LoaiPhong,
    NhanVien,
    PhieuDangKy,
    Phong,
)
from app.modules.auth.service import serialize_staff


def get_statistics() -> dict:
    tong_ktx = KTX.query.count()
    tong_phong = Phong.query.count()
    phong_hoat_dong = Phong.query.filter(Phong.TrangThai.is_(True)).count()
    phong_bao_tri = tong_phong - phong_hoat_dong

    tong_suc_chua = (
        db.session.query(func.coalesce(func.sum(LoaiPhong.SoLuongToiDa), 0))
        .join(Phong, Phong.MaLoai == LoaiPhong.MaLoai)
        .filter(Phong.TrangThai.is_(True))
        .scalar()
    ) or 0
    sinh_vien_dang_o = HopDong.query.filter(HopDong.TrangThaiHopDong.is_(True)).count()
    ty_le_lap_day = round((sinh_vien_dang_o / tong_suc_chua) * 100, 2) if tong_suc_chua > 0 else 0.0

    phieu_counts = dict(
        db.session.query(PhieuDangKy.TrangThai, func.count(PhieuDangKy.MaPhieu))
        .group_by(PhieuDangKy.TrangThai)
        .all()
    )

    room_inv_rows = (
        db.session.query(HoaDonPhong.TrangThai, LoaiPhong.Gia)
        .join(HopDong, HopDong.MaHopDong == HoaDonPhong.MaHopDong)
        .join(Phong, Phong.MaPhong == HopDong.MaPhong)
        .join(LoaiPhong, LoaiPhong.MaLoai == Phong.MaLoai)
        .all()
    )
    doanh_thu_phong_da_thu = sum(gia for tt, gia in room_inv_rows if tt is True)
    doanh_thu_phong_chua_thu = sum(gia for tt, gia in room_inv_rows if not tt)

    dn_rows = (
        db.session.query(
            HoaDonDienNuoc.TrangThai,
            HoaDonDienNuoc.ChiSoDien,
            HoaDonDienNuoc.ChiSoNuoc,
            CauHinhDienNuoc.GiaDien,
            CauHinhDienNuoc.GiaNuoc,
        )
        .join(CauHinhDienNuoc, CauHinhDienNuoc.ID == HoaDonDienNuoc.MaCauHinhDienNuoc)
        .all()
    )
    doanh_thu_dn_da_thu = 0
    doanh_thu_dn_chua_thu = 0
    for tt, dien, nuoc, gia_dien, gia_nuoc in dn_rows:
        tong = (dien or 0) * gia_dien + round(float(nuoc or 0) * gia_nuoc)
        if tt is True:
            doanh_thu_dn_da_thu += tong
        else:
            doanh_thu_dn_chua_thu += tong

    return {
        "KTX": tong_ktx,
        "Phong": {
            "TongSo": tong_phong,
            "HoatDong": phong_hoat_dong,
            "BaoTri": phong_bao_tri,
        },
        "SucChua": {
            "TongCho": int(tong_suc_chua),
            "DangO": sinh_vien_dang_o,
            "TyLeLapDay": ty_le_lap_day,
        },
        "PhieuDangKy": {
            "ChoDuyet": phieu_counts.get(PHIEU_CHO_DUYET, 0),
            "DaDuyet": phieu_counts.get(PHIEU_DA_DUYET, 0),
            "TuChoi": phieu_counts.get(PHIEU_TU_CHOI, 0),
        },
        "DoanhThu": {
            "TienPhongDaThu": doanh_thu_phong_da_thu,
            "TienPhongChuaThu": doanh_thu_phong_chua_thu,
            "DienNuocDaThu": doanh_thu_dn_da_thu,
            "DienNuocChuaThu": doanh_thu_dn_chua_thu,
            "TongDaThu": doanh_thu_phong_da_thu + doanh_thu_dn_da_thu,
        },
    }


def get_utility_pricing() -> dict:
    cfg = CauHinhDienNuoc.query.order_by(CauHinhDienNuoc.ID.desc()).first()
    if cfg is None:
        return {"ID": None, "GiaDien": 0, "GiaNuoc": 0}
    return {"ID": cfg.ID, "GiaDien": cfg.GiaDien, "GiaNuoc": cfg.GiaNuoc}


def update_utility_pricing(payload: dict) -> dict:
    if not isinstance(payload, dict):
        raise ApiError("Dữ liệu gửi lên không hợp lệ.", status_code=400, code="VALIDATION_ERROR")

    gia_dien = payload.get("GiaDien")
    gia_nuoc = payload.get("GiaNuoc")
    if not isinstance(gia_dien, int) or isinstance(gia_dien, bool) or gia_dien <= 0:
        raise ApiError(
            "Giá điện phải là số nguyên dương.", status_code=400, code="VALIDATION_ERROR"
        )
    if not isinstance(gia_nuoc, int) or isinstance(gia_nuoc, bool) or gia_nuoc <= 0:
        raise ApiError(
            "Giá nước phải là số nguyên dương.", status_code=400, code="VALIDATION_ERROR"
        )

    # Tạo cấu hình mới để giữ nguyên đơn giá lịch sử của các hóa đơn đã phát hành
    cfg = CauHinhDienNuoc(GiaDien=gia_dien, GiaNuoc=gia_nuoc)
    db.session.add(cfg)
    db.session.commit()
    return {"ID": cfg.ID, "GiaDien": cfg.GiaDien, "GiaNuoc": cfg.GiaNuoc}


def list_room_types() -> list[dict]:
    items = LoaiPhong.query.order_by(LoaiPhong.MaLoai.asc()).all()
    return [
        {
            "MaLoai": lp.MaLoai,
            "TenLoaiPhong": lp.TenLoaiPhong,
            "Gia": lp.Gia,
            "SoLuongToiDa": lp.SoLuongToiDa,
        }
        for lp in items
    ]


def update_room_type(ma_loai: int, payload: dict) -> dict:
    if not isinstance(payload, dict):
        raise ApiError("Dữ liệu gửi lên không hợp lệ.", status_code=400, code="VALIDATION_ERROR")

    lp = db.session.get(LoaiPhong, ma_loai)
    if lp is None:
        raise ApiError("Không tìm thấy loại phòng.", status_code=404, code="NOT_FOUND")

    if "TenLoaiPhong" in payload:
        lp.TenLoaiPhong = require_non_empty_str(
            payload, "TenLoaiPhong", "tên loại phòng", max_length=50
        )
    if "Gia" in payload:
        gia = payload.get("Gia")
        if not isinstance(gia, int) or isinstance(gia, bool) or gia <= 0:
            raise ApiError(
                "Giá phòng phải là số nguyên dương.", status_code=400, code="VALIDATION_ERROR"
            )
        lp.Gia = gia
    if "SoLuongToiDa" in payload:
        sl = payload.get("SoLuongToiDa")
        if not isinstance(sl, int) or isinstance(sl, bool) or sl <= 0:
            raise ApiError(
                "Số lượng tối đa phải là số nguyên dương.",
                status_code=400,
                code="VALIDATION_ERROR",
            )
        lp.SoLuongToiDa = sl

    db.session.commit()
    return {
        "MaLoai": lp.MaLoai,
        "TenLoaiPhong": lp.TenLoaiPhong,
        "Gia": lp.Gia,
        "SoLuongToiDa": lp.SoLuongToiDa,
    }


def list_staff_accounts() -> list[dict]:
    staff_list = NhanVien.query.order_by(NhanVien.MaNhanVien.asc()).all()
    return [serialize_staff(nv) for nv in staff_list]


def create_staff_account(payload: dict) -> dict:
    if not isinstance(payload, dict):
        raise ApiError("Dữ liệu gửi lên không hợp lệ.", status_code=400, code="VALIDATION_ERROR")

    ho_ten = require_non_empty_str(payload, "HoTen", "họ và tên", max_length=100)
    sdt = parse_phone(payload, "SDT", "số điện thoại")
    so_cccd = parse_cccd(payload, "SoCCCD")
    ten_tk = require_non_empty_str(payload, "TenTaiKhoan", "tên tài khoản", max_length=100)
    mat_khau = require_non_empty_str(payload, "MatKhau", "mật khẩu", max_length=255)
    if len(mat_khau) < 6:
        raise ApiError(
            "Mật khẩu phải có ít nhất 6 ký tự.", status_code=400, code="VALIDATION_ERROR"
        )

    raw_email = payload.get("email")
    email = (
        parse_email(payload, "email") if isinstance(raw_email, str) and raw_email.strip() else None
    )

    vai_tro = payload.get("VaiTro", VAI_TRO_NHAN_VIEN)
    if vai_tro not in VAI_TRO_LABELS:
        raise ApiError(
            (
                f"Vai trò không hợp lệ (chỉ chấp nhận {VAI_TRO_NHAN_VIEN}: Nhân viên, "
                f"{VAI_TRO_BQL}: BQL)."
            ),
            status_code=400,
            code="VALIDATION_ERROR",
        )

    if NhanVien.query.filter(NhanVien.TenTaiKhoan == ten_tk).first() is not None:
        raise ApiError("Tên tài khoản đã tồn tại.", status_code=409, code="CONFLICT")
    if NhanVien.query.filter(NhanVien.SoCCCD == so_cccd).first() is not None:
        raise ApiError("Số CCCD nhân viên đã tồn tại.", status_code=409, code="CONFLICT")

    nv = NhanVien(
        HoTen=ho_ten,
        SDT=sdt,
        email=email,
        SoCCCD=so_cccd,
        VaiTro=vai_tro,
        TrangThai=True,
        AnhDaiDien=optional_str(payload, "AnhDaiDien", "ảnh đại diện", max_length=255),
        TenTaiKhoan=ten_tk,
        MatKhau=hash_password(mat_khau),
    )
    db.session.add(nv)
    db.session.commit()
    return serialize_staff(nv)


def toggle_staff_status(ma_nv: int, current_user: NhanVien, payload: dict) -> dict:
    if not isinstance(payload, dict):
        raise ApiError("Dữ liệu gửi lên không hợp lệ.", status_code=400, code="VALIDATION_ERROR")
    if ma_nv == current_user.MaNhanVien:
        raise ApiError(
            "Không thể tự khóa tài khoản đang đăng nhập.", status_code=400, code="BAD_REQUEST"
        )

    nv = db.session.get(NhanVien, ma_nv)
    if nv is None:
        raise ApiError("Không tìm thấy nhân viên.", status_code=404, code="NOT_FOUND")

    nv.TrangThai = parse_bool_field(payload, "TrangThai", "trạng thái tài khoản")
    db.session.commit()
    return serialize_staff(nv)


def update_room_maintenance(ma_phong: int, payload: dict) -> dict:
    if not isinstance(payload, dict):
        raise ApiError("Dữ liệu gửi lên không hợp lệ.", status_code=400, code="VALIDATION_ERROR")

    phong = db.session.get(Phong, ma_phong)
    if phong is None:
        raise ApiError("Không tìm thấy phòng.", status_code=404, code="NOT_FOUND")

    trang_thai = parse_bool_field(payload, "TrangThai", "trạng thái phòng")
    if not trang_thai:
        active_residents = HopDong.query.filter(
            HopDong.MaPhong == phong.MaPhong,
            HopDong.TrangThaiHopDong.is_(True),
        ).count()
        if active_residents > 0:
            raise ApiError(
                "Phòng đang có sinh viên ở, không thể chuyển sang trạng thái bảo trì.",
                status_code=409,
                code="ROOM_OCCUPIED",
            )

    phong.TrangThai = trang_thai
    db.session.commit()
    return {
        "MaPhong": phong.MaPhong,
        "TenPhong": phong.TenPhong,
        "TrangThai": bool(phong.TrangThai),
        "TrangThaiLabel": "Hoạt động" if phong.TrangThai else "Đang bảo trì",
    }
