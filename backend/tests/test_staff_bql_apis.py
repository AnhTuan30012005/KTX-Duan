import smtplib
from datetime import date

from app.core.constants import (
    PHIEU_CHO_DUYET,
    PHIEU_DA_DUYET,
    PHIEU_TU_CHOI,
    VAI_TRO_BQL,
    VAI_TRO_NHAN_VIEN,
)
from app.core.security import hash_password
from app.extensions import db
from app.models import (
    KTX,
    CauHinhDienNuoc,
    DotTuyen,
    LoaiPhong,
    NhanVien,
    PhieuDangKy,
    Phong,
    SinhVien,
)
from scripts.seed import seed_demo_data


def _auth_header(client, username: str, password: str) -> dict:
    res = client.post(
        "/api/auth/login",
        json={"TenTaiKhoan": username, "MatKhau": password},
    )
    assert res.status_code == 200
    token = res.get_json()["data"]["access_token"]
    return {"Authorization": f"Bearer {token}"}


def _seed_env():
    nv = NhanVien(
        HoTen="Trần Nhân Viên",
        SDT="0901000011",
        email="nv@hueuni.edu.vn",
        SoCCCD="046090000011",
        VaiTro=VAI_TRO_NHAN_VIEN,
        TrangThai=True,
        TenTaiKhoan="staff_test",
        MatKhau=hash_password("Pass1234"),
    )
    bql = NhanVien(
        HoTen="Nguyễn Quản Lý",
        SDT="0901000012",
        email="bql@hueuni.edu.vn",
        SoCCCD="046090000012",
        VaiTro=VAI_TRO_BQL,
        TrangThai=True,
        TenTaiKhoan="bql_test",
        MatKhau=hash_password("Pass1234"),
    )
    ktx = KTX(TenKTX="KTX Trường Bia")
    lp1 = LoaiPhong(TenLoaiPhong="Phòng 1 người thử nghiệm", Gia=500_000, SoLuongToiDa=1)
    lp2 = LoaiPhong(TenLoaiPhong="Phòng 4 người", Gia=350_000, SoLuongToiDa=4)
    cfg = CauHinhDienNuoc(GiaDien=3_500, GiaNuoc=12_000)
    dot = DotTuyen(namhoc="2026-2027", trangthai=True)
    db.session.add_all([nv, bql, ktx, lp1, lp2, cfg, dot])
    db.session.flush()

    p1 = Phong(TenPhong="P101", MaKTX=ktx.MaKTX, MaLoai=lp1.MaLoai, TrangThai=True)
    p_maint = Phong(TenPhong="P102", MaKTX=ktx.MaKTX, MaLoai=lp1.MaLoai, TrangThai=False)
    p2 = Phong(TenPhong="P201", MaKTX=ktx.MaKTX, MaLoai=lp2.MaLoai, TrangThai=True)
    db.session.add_all([p1, p_maint, p2])
    db.session.commit()
    return {
        "nv": nv,
        "bql": bql,
        "ktx": ktx,
        "lp1": lp1,
        "lp2": lp2,
        "cfg": cfg,
        "dot": dot,
        "p1": p1,
        "p_maint": p_maint,
        "p2": p2,
    }


def _student_payload(msv: str, cccd: str, email: str) -> dict:
    return {
        "MaSinhVien": msv,
        "HoTen": f"Sinh Viên {msv}",
        "NgaySinh": "2005-08-10",
        "SDT": "0912345678",
        "email": email,
        "Khoa": "CNTT",
        "Lop": "K47",
        "Nganh": "KTPM",
        "QuocGia": "Việt Nam",
        "Tinh": "Thừa Thiên Huế",
        "Phuong": "Phú Hội",
        "SoNha": "10 Lê Lợi",
        "SoCCCD": cccd,
        "GioiTinh": True,
        "Truong": "ĐH Khoa học",
    }


def test_staff_recruitment_and_registration_approval_flow(app, client):
    fx = _seed_env()
    headers = _auth_header(client, "staff_test", "Pass1234")

    # Mở đợt tuyển mới và đóng đợt cũ
    res_dot = client.post(
        "/api/staff/dot-tuyen",
        headers=headers,
        json={"NamHoc": "2026-2027 HK2", "TrangThai": True, "DongDotCu": True},
    )
    assert res_dot.status_code == 201
    new_dot_id = res_dot.get_json()["data"]["MaDotDangKy"]
    assert len(client.get("/api/staff/dot-tuyen", headers=headers).get_json()["data"]) == 2

    # Sinh viên 1 và 2 nộp phiếu đăng ký công khai
    s1_res = client.post(
        "/api/public/dang-ky",
        json={
            **_student_payload("23T1001", "046205000001", "sv1@hue.edu.vn"),
            "MaLoaiPhong": fx["lp1"].MaLoai,
        },
    )
    s2_res = client.post(
        "/api/public/dang-ky",
        json={
            **_student_payload("23T1002", "046205000002", "sv2@hue.edu.vn"),
            "MaLoaiPhong": fx["lp1"].MaLoai,
        },
    )
    assert s1_res.status_code == 201
    assert s2_res.status_code == 201
    p1_id = s1_res.get_json()["data"]["MaPhieu"]
    p2_id = s2_res.get_json()["data"]["MaPhieu"]

    res_list = client.get(
        f"/api/staff/dang-ky?trang_thai={PHIEU_CHO_DUYET}&ma_dot={new_dot_id}",
        headers=headers,
    )
    assert res_list.status_code == 200
    assert len(res_list.get_json()["data"]) == 2

    # Xếp vào phòng đang bảo trì -> 400
    assert (
        client.post(
            f"/api/staff/dang-ky/{p1_id}/duyet",
            headers=headers,
            json={"MaPhong": fx["p_maint"].MaPhong},
        ).status_code
        == 400
    )

    # Xếp sai loại phòng -> 400
    assert (
        client.post(
            f"/api/staff/dang-ky/{p1_id}/duyet",
            headers=headers,
            json={"MaPhong": fx["p2"].MaPhong},
        ).status_code
        == 400
    )

    # Duyệt phiếu 1 vào P101 (tối đa 1 người) -> tạo HopDong
    res_approve = client.post(
        f"/api/staff/dang-ky/{p1_id}/duyet",
        headers=headers,
        json={"MaPhong": fx["p1"].MaPhong},
    )
    assert res_approve.status_code == 200
    assert res_approve.get_json()["data"]["TrangThai"] == PHIEU_DA_DUYET

    # Duyệt phiếu 2 vào P101 đã đầy -> 409 ROOM_FULL
    res_full = client.post(
        f"/api/staff/dang-ky/{p2_id}/duyet",
        headers=headers,
        json={"MaPhong": fx["p1"].MaPhong},
    )
    assert res_full.status_code == 409
    assert res_full.get_json()["code"] == "ROOM_FULL"

    # Từ chối phiếu 2
    res_reject = client.post(f"/api/staff/dang-ky/{p2_id}/tu-choi", headers=headers)
    assert res_reject.status_code == 200
    assert res_reject.get_json()["data"]["TrangThai"] == PHIEU_TU_CHOI

    # Đóng đợt tuyển
    res_toggle = client.patch(
        f"/api/staff/dot-tuyen/{new_dot_id}/trang-thai",
        headers=headers,
        json={"TrangThai": False},
    )
    assert res_toggle.status_code == 200
    assert res_toggle.get_json()["data"]["TrangThai"] is False


def test_staff_students_contracts_deposits_and_bills(app, client):
    fx = _seed_env()
    headers = _auth_header(client, "staff_test", "Pass1234")

    # Tạo sinh viên thủ công & cập nhật
    res_sv = client.post(
        "/api/staff/sinh-vien",
        headers=headers,
        json=_student_payload("23T2001", "046205000201", "sv2001@hue.edu.vn"),
    )
    assert res_sv.status_code == 201
    sv_id = res_sv.get_json()["data"]["Id"]

    res_sv_list = client.get("/api/staff/sinh-vien?q=23T2001", headers=headers)
    assert len(res_sv_list.get_json()["data"]) == 1
    assert client.get(f"/api/staff/sinh-vien/{sv_id}", headers=headers).status_code == 200

    res_upd = client.put(
        f"/api/staff/sinh-vien/{sv_id}",
        headers=headers,
        json={
            **_student_payload("23T2001", "046205000201", "sv2001@hue.edu.vn"),
            "HoTen": "Nguyễn Văn Mới",
        },
    )
    assert res_upd.status_code == 200
    assert res_upd.get_json()["data"]["HoTen"] == "Nguyễn Văn Mới"

    # Danh sách KTX & Phòng
    assert len(client.get("/api/staff/ktx", headers=headers).get_json()["data"]) == 1
    assert len(client.get("/api/staff/phong", headers=headers).get_json()["data"]) == 3

    # Tạo hợp đồng thủ công vào P201
    res_hd = client.post(
        "/api/staff/hop-dong",
        headers=headers,
        json={"IdSinhVien": sv_id, "MaPhong": fx["p2"].MaPhong},
    )
    assert res_hd.status_code == 201
    hd_id = res_hd.get_json()["data"]["MaHopDong"]

    # Thu cọc trực tiếp -> hoàn cọc (kết thúc hợp đồng)
    res_thu = client.post(
        f"/api/staff/hop-dong/{hd_id}/tien-coc",
        headers=headers,
        json={"HanhDong": "thu_coc"},
    )
    assert res_thu.status_code == 200
    assert res_thu.get_json()["data"]["TrangThaiTienCoc"] is True

    res_hoan = client.post(
        f"/api/staff/hop-dong/{hd_id}/tien-coc",
        headers=headers,
        json={"HanhDong": "hoan_coc"},
    )
    assert res_hoan.status_code == 200
    assert res_hoan.get_json()["data"]["TrangThaiHopDong"] is False
    assert res_hoan.get_json()["data"]["TrangThaiTienCoc"] is False

    # Hợp đồng khác: tạo -> không hoàn cọc
    res_sv2 = client.post(
        "/api/staff/sinh-vien",
        headers=headers,
        json=_student_payload("23T2002", "046205000202", "sv2002@hue.edu.vn"),
    )
    sv2_id = res_sv2.get_json()["data"]["Id"]
    res_hd2 = client.post(
        "/api/staff/hop-dong",
        headers=headers,
        json={"IdSinhVien": sv2_id, "MaPhong": fx["p2"].MaPhong, "TrangThaiTienCoc": True},
    )
    hd2_id = res_hd2.get_json()["data"]["MaHopDong"]

    # Tạo hóa đơn phòng hàng loạt cho tháng 10/2026 & tháng 11/2026
    res_bulk = client.post(
        "/api/staff/hoa-don-phong/tao-hang-loat",
        headers=headers,
        json={"Thang": 10, "Nam": 2026},
    )
    assert res_bulk.status_code == 201
    assert res_bulk.get_json()["data"]["SoHoaDonTaoMoi"] == 1

    res_single = client.post(
        "/api/staff/hoa-don-phong",
        headers=headers,
        json={"MaHopDong": hd2_id, "Thang": 11, "Nam": 2026},
    )
    assert res_single.status_code == 201
    hd_phong_id = res_single.get_json()["data"]["MaHoaDon"]

    # Thanh toán trực tiếp hóa đơn phòng tháng 11
    res_pay_p = client.post(
        f"/api/staff/hoa-don-phong/{hd_phong_id}/thanh-toan",
        headers=headers,
        json={},
    )
    assert res_pay_p.status_code == 200
    assert res_pay_p.get_json()["data"]["HinhThucThanhToan"] == "Trực tiếp"

    # Tạo & thanh toán hóa đơn điện nước
    res_dn = client.post(
        "/api/staff/hoa-don-dien-nuoc",
        headers=headers,
        json={
            "MaPhong": fx["p2"].MaPhong,
            "Thang": 10,
            "Nam": 2026,
            "ChiSoDien": 80,
            "ChiSoNuoc": 4,
        },
    )
    assert res_dn.status_code == 201
    assert res_dn.get_json()["data"]["TongTien"] == 80 * 3_500 + 4 * 12_000

    res_dn2 = client.post(
        "/api/staff/hoa-don-dien-nuoc",
        headers=headers,
        json={
            "MaPhong": fx["p2"].MaPhong,
            "Thang": 11,
            "Nam": 2026,
            "ChiSoDien": 50,
            "ChiSoNuoc": 2,
        },
    )
    dn2_id = res_dn2.get_json()["data"]["MaHoaDon"]
    assert (
        client.post(
            f"/api/staff/hoa-don-dien-nuoc/{dn2_id}/thanh-toan",
            headers=headers,
            json={"HinhThucThanhToan": "Tiền mặt"},
        ).status_code
        == 200
    )

    # Thanh lý hợp đồng không hoàn cọc
    res_no_refund = client.post(
        f"/api/staff/hop-dong/{hd2_id}/tien-coc",
        headers=headers,
        json={"HanhDong": "khong_hoan_coc"},
    )
    assert res_no_refund.status_code == 200
    assert res_no_refund.get_json()["data"]["TrangThaiHopDong"] is False
    assert res_no_refund.get_json()["data"]["TrangThaiTienCoc"] is True

    # Đăng thông báo
    res_tb = client.post(
        "/api/staff/thong-bao",
        headers=headers,
        json={"NoiDung": "Lịch kiểm tra phòng định kỳ."},
    )
    assert res_tb.status_code == 201
    assert len(client.get("/api/staff/thong-bao", headers=headers).get_json()["data"]) == 1


def test_overdue_filtering_and_smtp_emails(app, client, monkeypatch):
    fx = _seed_env()
    headers = _auth_header(client, "staff_test", "Pass1234")

    # Tạo sinh viên & hợp đồng hiệu lực trong P201 + 2 hóa đơn quá hạn (phòng + điện nước)
    sv = SinhVien(
        **{
            **_student_payload("23T3001", "046205000301", "no1@hue.edu.vn"),
            "NgaySinh": date(2005, 8, 10),
        }
    )
    db.session.add(sv)
    db.session.commit()

    client.post(
        "/api/staff/hop-dong",
        headers=headers,
        json={"IdSinhVien": sv.Id, "MaPhong": fx["p2"].MaPhong},
    )
    client.post(
        "/api/staff/hoa-don-phong/tao-hang-loat",
        headers=headers,
        json={"Thang": 10, "Nam": 2026},
    )
    client.post(
        "/api/staff/hoa-don-dien-nuoc",
        headers=headers,
        json={
            "MaPhong": fx["p2"].MaPhong,
            "Thang": 10,
            "Nam": 2026,
            "ChiSoDien": 60,
            "ChiSoNuoc": 3,
        },
    )

    ov_room = client.get("/api/staff/qua-han/tien-phong?thang=10&nam=2026", headers=headers)
    assert len(ov_room.get_json()["data"]) == 1

    ov_dn = client.get("/api/staff/qua-han/dien-nuoc?thang=10&nam=2026", headers=headers)
    assert len(ov_dn.get_json()["data"]) == 1
    assert len(ov_dn.get_json()["data"][0]["SinhVienTrongPhong"]) == 1

    # Chưa cấu hình SMTP -> 503 SMTP_NOT_CONFIGURED
    res_no_smtp = client.post(
        "/api/staff/qua-han/tien-phong/gui-email",
        headers=headers,
        json={"Thang": 10, "Nam": 2026},
    )
    assert res_no_smtp.status_code == 503
    assert res_no_smtp.get_json()["code"] == "SMTP_NOT_CONFIGURED"

    # Cấu hình SMTP giả lập & mock smtplib.SMTP gửi thành công
    app.config.update(
        SMTP_HOST="smtp.example.com",
        SMTP_PORT=587,
        SMTP_USER="ktx@hueuni.edu.vn",
        SMTP_PASSWORD="app-password",
        SMTP_FROM="ktx@hueuni.edu.vn",
        SMTP_USE_TLS=True,
    )
    sent_messages = []

    class FakeSMTP:
        def __init__(self, host, port, timeout=15):
            self.host = host
            self.port = port

        def __enter__(self):
            return self

        def __exit__(self, exc_type, exc_val, exc_tb):
            return False

        def starttls(self):
            pass

        def login(self, user, password):
            pass

        def send_message(self, msg):
            sent_messages.append((msg["To"], msg["Subject"]))

    monkeypatch.setattr(smtplib, "SMTP", FakeSMTP)

    res_send_room = client.post(
        "/api/staff/qua-han/tien-phong/gui-email",
        headers=headers,
        json={"Thang": 10, "Nam": 2026},
    )
    assert res_send_room.status_code == 200
    assert res_send_room.get_json()["data"]["SoEmailDaGui"] == 1

    res_send_dn = client.post(
        "/api/staff/qua-han/dien-nuoc/gui-email",
        headers=headers,
        json={"Thang": 10, "Nam": 2026},
    )
    assert res_send_dn.status_code == 200
    assert res_send_dn.get_json()["data"]["SoEmailDaGui"] == 1
    assert len(sent_messages) == 2

    # Mock lỗi SMTPException -> 502 SMTP_SEND_FAILED
    class BrokenSMTP(FakeSMTP):
        def send_message(self, msg):
            raise smtplib.SMTPException("SMTP connection dropped")

    monkeypatch.setattr(smtplib, "SMTP", BrokenSMTP)
    res_fail = client.post(
        "/api/staff/qua-han/tien-phong/gui-email",
        headers=headers,
        json={"Thang": 10, "Nam": 2026},
    )
    assert res_fail.status_code == 502
    assert res_fail.get_json()["code"] == "SMTP_SEND_FAILED"


def test_bql_permissions_and_management_apis(app, client):
    fx = _seed_env()
    staff_headers = _auth_header(client, "staff_test", "Pass1234")
    bql_headers = _auth_header(client, "bql_test", "Pass1234")

    # Nhân viên thường gọi API BQL -> 403 FORBIDDEN
    assert client.get("/api/bql/thong-ke", headers=staff_headers).status_code == 403
    assert (
        client.put(
            "/api/bql/gia-dien-nuoc",
            headers=staff_headers,
            json={"GiaDien": 4000, "GiaNuoc": 15000},
        ).status_code
        == 403
    )

    # Sửa giá điện nước
    assert client.get("/api/bql/gia-dien-nuoc", headers=bql_headers).status_code == 200
    res_cfg = client.put(
        "/api/bql/gia-dien-nuoc",
        headers=bql_headers,
        json={"GiaDien": 4_000, "GiaNuoc": 15_000},
    )
    assert res_cfg.status_code == 200
    assert res_cfg.get_json()["data"]["GiaDien"] == 4_000

    # Sửa giá phòng
    assert len(client.get("/api/bql/loai-phong", headers=bql_headers).get_json()["data"]) == 2
    res_lp = client.put(
        f"/api/bql/loai-phong/{fx['lp2'].MaLoai}",
        headers=bql_headers,
        json={"Gia": 400_000, "SoLuongToiDa": 4},
    )
    assert res_lp.status_code == 200
    assert res_lp.get_json()["data"]["Gia"] == 400_000

    # Quản lý nhân viên: xem danh sách, tạo mới, khóa/mở khóa, chặn tự khóa
    assert len(client.get("/api/bql/nhan-vien", headers=bql_headers).get_json()["data"]) == 2
    res_new_nv = client.post(
        "/api/bql/nhan-vien",
        headers=bql_headers,
        json={
            "HoTen": "Nhân Viên Mới",
            "SDT": "0905123456",
            "email": "moi@hueuni.edu.vn",
            "SoCCCD": "046090000099",
            "VaiTro": VAI_TRO_NHAN_VIEN,
            "TenTaiKhoan": "nv_moi",
            "MatKhau": "MatKhau123",
        },
    )
    assert res_new_nv.status_code == 201
    new_nv_id = res_new_nv.get_json()["data"]["MaNhanVien"]

    # Chặn tự khóa chính mình -> 400
    assert (
        client.patch(
            f"/api/bql/nhan-vien/{fx['bql'].MaNhanVien}/trang-thai",
            headers=bql_headers,
            json={"TrangThai": False},
        ).status_code
        == 400
    )

    # Khóa tài khoản nhân viên mới
    res_lock = client.patch(
        f"/api/bql/nhan-vien/{new_nv_id}/trang-thai",
        headers=bql_headers,
        json={"TrangThai": False},
    )
    assert res_lock.status_code == 200
    assert res_lock.get_json()["data"]["TrangThai"] is False

    # Bảo trì phòng: phòng trống chuyển bảo trì OK; phòng có người -> 409
    res_maint = client.patch(
        f"/api/bql/phong/{fx['p1'].MaPhong}/bao-tri",
        headers=bql_headers,
        json={"TrangThai": False},
    )
    assert res_maint.status_code == 200
    assert res_maint.get_json()["data"]["TrangThai"] is False

    sv = SinhVien(
        **{
            **_student_payload("23T4001", "046205000401", "sv401@hue.edu.vn"),
            "NgaySinh": date(2005, 8, 10),
        }
    )
    db.session.add(sv)
    db.session.commit()
    client.post(
        "/api/staff/hop-dong",
        headers=bql_headers,
        json={"IdSinhVien": sv.Id, "MaPhong": fx["p2"].MaPhong},
    )
    res_maint_occupied = client.patch(
        f"/api/bql/phong/{fx['p2'].MaPhong}/bao-tri",
        headers=bql_headers,
        json={"TrangThai": False},
    )
    assert res_maint_occupied.status_code == 409
    assert res_maint_occupied.get_json()["code"] == "ROOM_OCCUPIED"

    # Thống kê tổng quan
    res_stats = client.get("/api/bql/thong-ke", headers=bql_headers)
    assert res_stats.status_code == 200
    stats = res_stats.get_json()["data"]
    assert stats["KTX"] == 1
    assert stats["Phong"]["TongSo"] == 3
    assert stats["SucChua"]["DangO"] == 1


def test_seed_demo_data_idempotent(app):
    seed_demo_data()
    first_count = PhieuDangKy.query.count()
    seed_demo_data()
    assert PhieuDangKy.query.count() == first_count
