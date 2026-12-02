from datetime import UTC, datetime, timedelta
from functools import wraps

import jwt
from flask import current_app, g, request
from werkzeug.security import check_password_hash, generate_password_hash

from app.core.exceptions import ApiError
from app.extensions import db
from app.models import NhanVien


def hash_password(raw_password: str) -> str:
    return generate_password_hash(raw_password)


def verify_password(hashed_password: str, raw_password: str) -> bool:
    if not hashed_password or not raw_password:
        return False
    return check_password_hash(hashed_password, raw_password)


def create_access_token(user: NhanVien) -> str:
    now = datetime.now(UTC)
    expires_hours = int(current_app.config.get("JWT_EXPIRES_HOURS", 24))
    payload = {
        "sub": str(user.MaNhanVien),
        "role": user.VaiTro,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(hours=expires_hours)).timestamp()),
    }
    secret = current_app.config["JWT_SECRET_KEY"]
    return jwt.encode(payload, secret, algorithm="HS256")


def decode_access_token(token: str) -> dict:
    secret = current_app.config["JWT_SECRET_KEY"]
    try:
        return jwt.decode(token, secret, algorithms=["HS256"])
    except jwt.ExpiredSignatureError as exc:
        raise ApiError(
            "Phiên đăng nhập đã hết hạn.", status_code=401, code="TOKEN_EXPIRED"
        ) from exc
    except jwt.InvalidTokenError as exc:
        raise ApiError(
            "Token xác thực không hợp lệ.", status_code=401, code="INVALID_TOKEN"
        ) from exc


def _authenticate_request() -> NhanVien:
    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        raise ApiError("Vui lòng đăng nhập để tiếp tục.", status_code=401, code="UNAUTHORIZED")

    token = auth_header.split(" ", 1)[1].strip()
    if not token:
        raise ApiError("Token xác thực không hợp lệ.", status_code=401, code="UNAUTHORIZED")

    payload = decode_access_token(token)
    try:
        ma_nv = int(payload["sub"])
    except (KeyError, TypeError, ValueError) as exc:
        raise ApiError(
            "Token xác thực không hợp lệ.", status_code=401, code="INVALID_TOKEN"
        ) from exc

    user = db.session.get(NhanVien, ma_nv)
    if user is None:
        raise ApiError("Tài khoản không tồn tại.", status_code=401, code="UNAUTHORIZED")
    if not user.TrangThai:
        raise ApiError("Tài khoản đã bị khóa.", status_code=403, code="ACCOUNT_LOCKED")

    g.current_user = user
    return user


def require_auth(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        _authenticate_request()
        return func(*args, **kwargs)

    return wrapper


def require_roles(*allowed_roles: int):
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            user = _authenticate_request()
            if user.VaiTro not in allowed_roles:
                raise ApiError(
                    "Bạn không có quyền thực hiện thao tác này.",
                    status_code=403,
                    code="FORBIDDEN",
                )
            return func(*args, **kwargs)

        return wrapper

    return decorator
