from flask import Blueprint, g, request

from app.core.constants import VAI_TRO_BQL, VAI_TRO_NHAN_VIEN
from app.core.response import success_response
from app.core.security import require_roles
from app.modules.staff import service

staff_bp = Blueprint("staff", __name__, url_prefix="/api/staff")
_STAFF_ROLES = (VAI_TRO_NHAN_VIEN, VAI_TRO_BQL)


def _parse_bool_arg(name: str) -> bool | None:
    raw = request.args.get(name)
    if raw is None or raw == "":
        return None
    normalized = raw.strip().lower()
    if normalized in {"true", "1"}:
        return True
    if normalized in {"false", "0"}:
        return False
    return None


@staff_bp.get("/dot-tuyen")
@require_roles(*_STAFF_ROLES)
def list_dot_tuyen():
    return success_response(data=service.list_dot_tuyen())


@staff_bp.post("/dot-tuyen")
@require_roles(*_STAFF_ROLES)
def create_dot_tuyen():
    data = service.create_dot_tuyen(request.get_json(silent=True))
    return success_response(data=data, message="Mở đợt đăng ký thành công.", status_code=201)


@staff_bp.patch("/dot-tuyen/<int:ma_dot>/trang-thai")
@require_roles(*_STAFF_ROLES)
def update_dot_tuyen_status(ma_dot: int):
    data = service.update_dot_tuyen_status(ma_dot, request.get_json(silent=True))
    return success_response(data=data, message="Cập nhật trạng thái đợt đăng ký thành công.")


@staff_bp.get("/dang-ky")
@require_roles(*_STAFF_ROLES)
def list_registrations():
    trang_thai = request.args.get("trang_thai", type=int)
    ma_dot = request.args.get("ma_dot", type=int)
    return success_response(data=service.list_registrations(trang_thai=trang_thai, ma_dot=ma_dot))


@staff_bp.post("/dang-ky/<int:ma_phieu>/duyet")
@require_roles(*_STAFF_ROLES)
def approve_registration(ma_phieu: int):
    data = service.approve_registration(ma_phieu, g.current_user, request.get_json(silent=True))
    return success_response(data=data, message="Duyệt phiếu đăng ký và tạo hợp đồng thành công.")


@staff_bp.post("/dang-ky/<int:ma_phieu>/tu-choi")
@require_roles(*_STAFF_ROLES)
def reject_registration(ma_phieu: int):
    data = service.reject_registration(ma_phieu, g.current_user)
    return success_response(data=data, message="Đã từ chối phiếu đăng ký.")


@staff_bp.get("/sinh-vien")
@require_roles(*_STAFF_ROLES)
def list_students():
    return success_response(data=service.list_students(search=request.args.get("q")))


@staff_bp.get("/sinh-vien/<int:sv_id>")
@require_roles(*_STAFF_ROLES)
def get_student(sv_id: int):
    return success_response(data=service.get_student(sv_id))


@staff_bp.post("/sinh-vien")
@require_roles(*_STAFF_ROLES)
def create_student():
    data = service.create_student(request.get_json(silent=True))
    return success_response(data=data, message="Thêm sinh viên thành công.", status_code=201)


@staff_bp.put("/sinh-vien/<int:sv_id>")
@require_roles(*_STAFF_ROLES)
def update_student(sv_id: int):
    data = service.update_student(sv_id, request.get_json(silent=True))
    return success_response(data=data, message="Cập nhật sinh viên thành công.")


@staff_bp.get("/ktx")
@require_roles(*_STAFF_ROLES)
def list_ktx():
    return success_response(data=service.list_ktx())


@staff_bp.get("/phong")
@require_roles(*_STAFF_ROLES)
def list_rooms():
    ma_ktx = request.args.get("ma_ktx", type=int)
    ma_loai = request.args.get("ma_loai", type=int)
    return success_response(data=service.list_rooms(ma_ktx=ma_ktx, ma_loai=ma_loai))


@staff_bp.get("/hop-dong")
@require_roles(*_STAFF_ROLES)
def list_contracts():
    return success_response(data=service.list_contracts(trang_thai=_parse_bool_arg("trang_thai")))


@staff_bp.post("/hop-dong")
@require_roles(*_STAFF_ROLES)
def create_contract():
    data = service.create_contract(g.current_user, request.get_json(silent=True))
    return success_response(data=data, message="Lập hợp đồng nội trú thành công.", status_code=201)


@staff_bp.post("/hop-dong/<int:ma_hop_dong>/tien-coc")
@require_roles(*_STAFF_ROLES)
def process_deposit(ma_hop_dong: int):
    data = service.process_deposit(ma_hop_dong, g.current_user, request.get_json(silent=True))
    return success_response(data=data, message=data["KetQua"])


@staff_bp.get("/hoa-don-phong")
@require_roles(*_STAFF_ROLES)
def list_room_invoices():
    thang = request.args.get("thang", type=int)
    nam = request.args.get("nam", type=int)
    return success_response(
        data=service.list_room_invoices(
            thang=thang,
            nam=nam,
            trang_thai=_parse_bool_arg("trang_thai"),
        )
    )


@staff_bp.post("/hoa-don-phong")
@require_roles(*_STAFF_ROLES)
def create_room_invoice():
    data = service.create_room_invoice(g.current_user, request.get_json(silent=True))
    return success_response(
        data=data, message="Tạo hóa đơn tiền phòng thành công.", status_code=201
    )


@staff_bp.post("/hoa-don-phong/tao-hang-loat")
@require_roles(*_STAFF_ROLES)
def generate_monthly_room_invoices():
    data = service.generate_monthly_room_invoices(g.current_user, request.get_json(silent=True))
    return success_response(
        data=data, message="Tạo hóa đơn tiền phòng hàng loạt thành công.", status_code=201
    )


@staff_bp.post("/hoa-don-phong/<int:ma_hoa_don>/thanh-toan")
@require_roles(*_STAFF_ROLES)
def pay_room_invoice_direct(ma_hoa_don: int):
    data = service.pay_room_invoice_direct(
        ma_hoa_don, g.current_user, request.get_json(silent=True)
    )
    return success_response(
        data=data, message="Thanh toán hóa đơn tiền phòng trực tiếp thành công."
    )


@staff_bp.get("/hoa-don-dien-nuoc")
@require_roles(*_STAFF_ROLES)
def list_utility_invoices():
    thang = request.args.get("thang", type=int)
    nam = request.args.get("nam", type=int)
    ma_phong = request.args.get("ma_phong", type=int)
    return success_response(
        data=service.list_utility_invoices(
            thang=thang,
            nam=nam,
            trang_thai=_parse_bool_arg("trang_thai"),
            ma_phong=ma_phong,
        )
    )


@staff_bp.post("/hoa-don-dien-nuoc")
@require_roles(*_STAFF_ROLES)
def create_utility_invoice():
    data = service.create_utility_invoice(g.current_user, request.get_json(silent=True))
    return success_response(data=data, message="Tạo hóa đơn điện nước thành công.", status_code=201)


@staff_bp.post("/hoa-don-dien-nuoc/<int:ma_hoa_don>/thanh-toan")
@require_roles(*_STAFF_ROLES)
def pay_utility_invoice_direct(ma_hoa_don: int):
    data = service.pay_utility_invoice_direct(
        ma_hoa_don, g.current_user, request.get_json(silent=True)
    )
    return success_response(data=data, message="Thanh toán hóa đơn điện nước trực tiếp thành công.")


@staff_bp.get("/qua-han/tien-phong")
@require_roles(*_STAFF_ROLES)
def list_overdue_room():
    thang = request.args.get("thang", type=int)
    nam = request.args.get("nam", type=int)
    return success_response(data=service.list_overdue_room_invoices(thang=thang, nam=nam))


@staff_bp.post("/qua-han/tien-phong/gui-email")
@require_roles(*_STAFF_ROLES)
def send_overdue_room_emails():
    payload = request.get_json(silent=True) or {}
    data = service.send_overdue_room_emails(thang=payload.get("Thang"), nam=payload.get("Nam"))
    return success_response(data=data, message="Đã gửi email nhắc nợ tiền phòng quá hạn.")


@staff_bp.get("/qua-han/dien-nuoc")
@require_roles(*_STAFF_ROLES)
def list_overdue_utility():
    thang = request.args.get("thang", type=int)
    nam = request.args.get("nam", type=int)
    return success_response(data=service.list_overdue_utility_invoices(thang=thang, nam=nam))


@staff_bp.post("/qua-han/dien-nuoc/gui-email")
@require_roles(*_STAFF_ROLES)
def send_overdue_utility_emails():
    payload = request.get_json(silent=True) or {}
    data = service.send_overdue_utility_emails(thang=payload.get("Thang"), nam=payload.get("Nam"))
    return success_response(data=data, message="Đã gửi email nhắc nợ điện nước quá hạn.")


@staff_bp.get("/thong-bao")
@require_roles(*_STAFF_ROLES)
def list_notifications():
    return success_response(data=service.list_notifications())


@staff_bp.post("/thong-bao")
@require_roles(*_STAFF_ROLES)
def create_notification():
    data = service.create_notification(g.current_user, request.get_json(silent=True))
    return success_response(data=data, message="Đăng thông báo thành công.", status_code=201)
