from app.core.constants import VAI_TRO_LABELS
from app.core.exceptions import ApiError
from app.core.security import create_access_token, hash_password, verify_password
from app.core.validators import (
    optional_str,
    parse_email,
    parse_phone,
    require_non_empty_str,
)
from app.extensions import db
from app.models import NhanVien


def serialize_staff(user: NhanVien) -> dict:
    return {
        "MaNhanVien": user.MaNhanVien,
        "HoTen": user.HoTen,
        "SDT": user.SDT,
        "email": user.email,
        "SoCCCD": user.SoCCCD,
        "VaiTro": user.VaiTro,
        "VaiTroLabel": VAI_TRO_LABELS.get(user.VaiTro, "Khác"),
        "TrangThai": bool(user.TrangThai),
        "AnhDaiDien": user.AnhDaiDien,
        "TenTaiKhoan": user.TenTaiKhoan,
    }


def login_staff(payload: dict) -> dict:
    if not isinstance(payload, dict):
        raise ApiError("Dữ liệu đăng nhập không hợp lệ.", status_code=400, code="VALIDATION_ERROR")

    username = require_non_empty_str(payload, "TenTaiKhoan", "tên tài khoản", max_length=100)
    password = require_non_empty_str(payload, "MatKhau", "mật khẩu", max_length=255)

    user = NhanVien.query.filter(NhanVien.TenTaiKhoan == username).first()
    if user is None or not verify_password(user.MatKhau, password):
        raise ApiError(
            "Tên tài khoản hoặc mật khẩu không đúng.",
            status_code=401,
            code="INVALID_CREDENTIALS",
        )
    if not user.TrangThai:
        raise ApiError(
            "Tài khoản của bạn đã bị khóa.",
            status_code=403,
            code="ACCOUNT_LOCKED",
        )

    token = create_access_token(user)
    return {
        "access_token": token,
        "token_type": "Bearer",
        "user": serialize_staff(user),
    }


def update_profile(user: NhanVien, payload: dict) -> dict:
    if not isinstance(payload, dict):
        raise ApiError("Dữ liệu gửi lên không hợp lệ.", status_code=400, code="VALIDATION_ERROR")

    if "HoTen" in payload:
        user.HoTen = require_non_empty_str(payload, "HoTen", "họ và tên", max_length=100)
    if "SDT" in payload:
        user.SDT = parse_phone(payload, "SDT", "số điện thoại")
    if "email" in payload:
        raw_email = payload.get("email")
        if raw_email is None or (isinstance(raw_email, str) and not raw_email.strip()):
            user.email = None
        else:
            user.email = parse_email(payload, "email")
    if "AnhDaiDien" in payload:
        user.AnhDaiDien = optional_str(payload, "AnhDaiDien", "ảnh đại diện", max_length=255)

    db.session.commit()
    return serialize_staff(user)


def change_password(user: NhanVien, payload: dict) -> None:
    if not isinstance(payload, dict):
        raise ApiError("Dữ liệu gửi lên không hợp lệ.", status_code=400, code="VALIDATION_ERROR")

    old_pw = require_non_empty_str(payload, "MatKhauCu", "mật khẩu hiện tại", max_length=255)
    new_pw = require_non_empty_str(payload, "MatKhauMoi", "mật khẩu mới", max_length=255)

    if not verify_password(user.MatKhau, old_pw):
        raise ApiError("Mật khẩu hiện tại không đúng.", status_code=400, code="INVALID_PASSWORD")
    if len(new_pw) < 6:
        raise ApiError(
            "Mật khẩu mới phải có ít nhất 6 ký tự.",
            status_code=400,
            code="VALIDATION_ERROR",
        )

    user.MatKhau = hash_password(new_pw)
    db.session.commit()
