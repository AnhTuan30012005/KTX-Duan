from flask import Blueprint, request

from app.core.response import success_response
from app.modules.public import service

public_bp = Blueprint("public", __name__, url_prefix="/api/public")


@public_bp.get("/dot-tuyen/active")
def get_active_recruitment_rounds():
    data = service.get_active_recruitment_rounds()
    return success_response(data=data)


@public_bp.get("/loai-phong")
def list_room_types():
    data = service.list_public_room_types()
    return success_response(data=data)


@public_bp.get("/thong-bao")
def list_notifications():
    limit = request.args.get("limit", default=20, type=int) or 20
    data = service.list_public_notifications(limit=limit)
    return success_response(data=data)


@public_bp.post("/dang-ky")
def submit_registration():
    payload = request.get_json(silent=True)
    data = service.submit_registration(payload)
    return success_response(
        data=data,
        message="Nộp phiếu đăng ký ở ký túc xá thành công.",
        status_code=201,
    )


@public_bp.get("/dang-ky/tra-cuu")
def lookup_registration():
    msv = request.args.get("msv")
    data = service.lookup_registration_by_msv(msv)
    return success_response(data=data)


@public_bp.get("/hoa-don-phong")
def list_room_invoices():
    msv = request.args.get("msv")
    data = service.list_room_invoices_by_msv(msv)
    return success_response(data=data)


@public_bp.post("/hoa-don-phong/<int:ma_hoa_don>/thanh-toan")
def pay_room_invoice(ma_hoa_don: int):
    payload = request.get_json(silent=True)
    data = service.pay_room_invoice(ma_hoa_don, payload)
    return success_response(
        data=data,
        message="Thanh toán hóa đơn tiền phòng thành công.",
    )


@public_bp.get("/hoa-don-dien-nuoc")
def list_utility_invoices():
    ten_phong = request.args.get("ten_phong")
    data = service.list_utility_invoices_by_room(ten_phong)
    return success_response(data=data)


@public_bp.post("/hoa-don-dien-nuoc/<int:ma_hoa_don>/thanh-toan")
def pay_utility_invoice(ma_hoa_don: int):
    payload = request.get_json(silent=True) or {}
    data = service.pay_utility_invoice(ma_hoa_don, payload)
    return success_response(
        data=data,
        message="Thanh toán hóa đơn điện nước thành công.",
    )


@public_bp.get("/tien-coc")
def list_deposits():
    msv = request.args.get("msv")
    data = service.list_deposits_by_msv(msv)
    return success_response(data=data)


@public_bp.post("/tien-coc/<int:ma_hop_dong>/thanh-toan")
def pay_deposit(ma_hop_dong: int):
    payload = request.get_json(silent=True)
    data = service.pay_deposit(ma_hop_dong, payload)
    return success_response(
        data=data,
        message="Thanh toán tiền cọc nội trú thành công.",
    )
