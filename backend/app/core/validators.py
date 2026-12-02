import re
from datetime import date, datetime

from app.core.exceptions import ApiError

_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
_PHONE_RE = re.compile(r"^0\d{9}$")
_CCCD_RE = re.compile(r"^\d{12}$")


def require_non_empty_str(
    data: dict,
    field: str,
    label: str,
    max_length: int | None = None,
) -> str:
    value = data.get(field)
    if not isinstance(value, str) or not value.strip():
        raise ApiError(f"Vui lòng nhập {label}.", status_code=400, code="VALIDATION_ERROR")
    cleaned = value.strip()
    if max_length is not None and len(cleaned) > max_length:
        raise ApiError(
            f"{label} không được vượt quá {max_length} ký tự.",
            status_code=400,
            code="VALIDATION_ERROR",
        )
    return cleaned


def optional_str(
    data: dict,
    field: str,
    label: str,
    max_length: int | None = None,
) -> str | None:
    value = data.get(field)
    if value is None:
        return None
    if not isinstance(value, str):
        raise ApiError(f"{label} không đúng định dạng chuỗi.", status_code=400)
    cleaned = value.strip()
    if not cleaned:
        return None
    if max_length is not None and len(cleaned) > max_length:
        raise ApiError(
            f"{label} không được vượt quá {max_length} ký tự.",
            status_code=400,
            code="VALIDATION_ERROR",
        )
    return cleaned


def parse_email(data: dict, field: str = "email") -> str:
    email = require_non_empty_str(data, field, "email", max_length=100).lower()
    if not _EMAIL_RE.match(email):
        raise ApiError("Địa chỉ email không hợp lệ.", status_code=400, code="VALIDATION_ERROR")
    return email


def parse_phone(data: dict, field: str = "SDT", label: str = "số điện thoại") -> str:
    phone = require_non_empty_str(data, field, label, max_length=10)
    if not _PHONE_RE.match(phone):
        raise ApiError(
            f"{label.capitalize()} phải gồm đúng 10 chữ số và bắt đầu bằng 0.",
            status_code=400,
            code="VALIDATION_ERROR",
        )
    return phone


def parse_optional_phone(data: dict, field: str, label: str) -> str | None:
    phone = optional_str(data, field, label, max_length=10)
    if phone is not None and not _PHONE_RE.match(phone):
        raise ApiError(
            f"{label.capitalize()} phải gồm đúng 10 chữ số và bắt đầu bằng 0.",
            status_code=400,
            code="VALIDATION_ERROR",
        )
    return phone


def parse_cccd(data: dict, field: str = "SoCCCD") -> str:
    cccd = require_non_empty_str(data, field, "số CCCD", max_length=12)
    if not _CCCD_RE.match(cccd):
        raise ApiError(
            "Số CCCD phải gồm đúng 12 chữ số.",
            status_code=400,
            code="VALIDATION_ERROR",
        )
    return cccd


def parse_iso_date(data: dict, field: str = "NgaySinh", label: str = "ngày sinh") -> date:
    raw = data.get(field)
    if not isinstance(raw, str) or not raw.strip():
        raise ApiError(f"Vui lòng nhập {label}.", status_code=400, code="VALIDATION_ERROR")
    try:
        return datetime.strptime(raw.strip(), "%Y-%m-%d").date()
    except ValueError as exc:
        raise ApiError(
            f"{label.capitalize()} phải có định dạng YYYY-MM-DD.",
            status_code=400,
            code="VALIDATION_ERROR",
        ) from exc


def parse_bool_field(data: dict, field: str, label: str) -> bool:
    raw = data.get(field)
    if isinstance(raw, bool):
        return raw
    if isinstance(raw, int) and raw in (0, 1):
        return bool(raw)
    if isinstance(raw, str):
        normalized = raw.strip().lower()
        if normalized in {"true", "1", "nam"}:
            return True
        if normalized in {"false", "0", "nu", "nữ"}:
            return False
    raise ApiError(f"Giá trị {label} không hợp lệ.", status_code=400, code="VALIDATION_ERROR")
