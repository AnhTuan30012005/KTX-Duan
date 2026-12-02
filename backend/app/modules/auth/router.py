from flask import Blueprint, g, request

from app.core.response import success_response
from app.core.security import require_auth
from app.modules.auth import service

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@auth_bp.post("/login")
def login():
    payload = request.get_json(silent=True)
    data = service.login_staff(payload)
    return success_response(data=data, message="Đăng nhập thành công.")


@auth_bp.post("/logout")
@require_auth
def logout():
    return success_response(data=None, message="Đăng xuất thành công.")


@auth_bp.get("/me")
@require_auth
def get_me():
    return success_response(data=service.serialize_staff(g.current_user))


@auth_bp.put("/me")
@require_auth
def update_me():
    payload = request.get_json(silent=True)
    data = service.update_profile(g.current_user, payload)
    return success_response(data=data, message="Cập nhật thông tin cá nhân thành công.")


@auth_bp.put("/change-password")
@require_auth
def change_password():
    payload = request.get_json(silent=True)
    service.change_password(g.current_user, payload)
    return success_response(data=None, message="Đổi mật khẩu thành công.")
