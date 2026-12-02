from flask import Blueprint, g, request

from app.core.constants import VAI_TRO_BQL
from app.core.response import success_response
from app.core.security import require_roles
from app.modules.bql import service

bql_bp = Blueprint("bql", __name__, url_prefix="/api/bql")


@bql_bp.get("/thong-ke")
@require_roles(VAI_TRO_BQL)
def get_statistics():
    return success_response(data=service.get_statistics())


@bql_bp.get("/gia-dien-nuoc")
@require_roles(VAI_TRO_BQL)
def get_utility_pricing():
    return success_response(data=service.get_utility_pricing())


@bql_bp.put("/gia-dien-nuoc")
@require_roles(VAI_TRO_BQL)
def update_utility_pricing():
    data = service.update_utility_pricing(request.get_json(silent=True))
    return success_response(data=data, message="Cập nhật đơn giá điện nước thành công.")


@bql_bp.get("/loai-phong")
@require_roles(VAI_TRO_BQL)
def list_room_types():
    return success_response(data=service.list_room_types())


@bql_bp.put("/loai-phong/<int:ma_loai>")
@require_roles(VAI_TRO_BQL)
def update_room_type(ma_loai: int):
    data = service.update_room_type(ma_loai, request.get_json(silent=True))
    return success_response(data=data, message="Cập nhật loại phòng thành công.")


@bql_bp.get("/nhan-vien")
@require_roles(VAI_TRO_BQL)
def list_staff_accounts():
    return success_response(data=service.list_staff_accounts())


@bql_bp.post("/nhan-vien")
@require_roles(VAI_TRO_BQL)
def create_staff_account():
    data = service.create_staff_account(request.get_json(silent=True))
    return success_response(
        data=data, message="Tạo tài khoản nhân viên thành công.", status_code=201
    )


@bql_bp.patch("/nhan-vien/<int:ma_nv>/trang-thai")
@require_roles(VAI_TRO_BQL)
def toggle_staff_status(ma_nv: int):
    data = service.toggle_staff_status(ma_nv, g.current_user, request.get_json(silent=True))
    return success_response(data=data, message="Cập nhật trạng thái tài khoản thành công.")


@bql_bp.patch("/phong/<int:ma_phong>/bao-tri")
@require_roles(VAI_TRO_BQL)
def update_room_maintenance(ma_phong: int):
    data = service.update_room_maintenance(ma_phong, request.get_json(silent=True))
    return success_response(data=data, message="Cập nhật trạng thái bảo trì phòng thành công.")
