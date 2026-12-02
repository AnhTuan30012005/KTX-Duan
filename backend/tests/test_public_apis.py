from datetime import UTC, date, datetime
from decimal import Decimal

from app.core.constants import PHIEU_CHO_DUYET, PHIEU_DA_DUYET, PHIEU_TU_CHOI, VAI_TRO_NHAN_VIEN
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


def _create_base_fixtures():
    nv = NhanVien(
        HoTen="Trần Thị Lan",
        SDT="0901112223",
        email="lan@hueuni.edu.vn",
        SoCCCD="046090111222",
        VaiTro=VAI_TRO_NHAN_VIEN,
        TrangThai=True,
        TenTaiKhoan="nv_lan",
        MatKhau="hashed",
    )
    ktx = KTX(TenKTX="KTX Trường Bia")
    lp = LoaiPhong(TenLoaiPhong="Phòng 4 giường", Gia=450_000, SoLuongToiDa=4)
    cfg = CauHinhDienNuoc(GiaDien=3_500, GiaNuoc=12_000)
    db.session.add_all([nv, ktx, lp, cfg])
    db.session.flush()

    phong = Phong(TenPhong="A101", MaKTX=ktx.MaKTX, MaLoai=lp.MaLoai, TrangThai=True)
    phong_bao_tri = Phong(TenPhong="A102", MaKTX=ktx.MaKTX, MaLoai=lp.MaLoai, TrangThai=False)
    dot_mo = DotTuyen(namhoc="2026-2027", trangthai=True)
    dot_dong = DotTuyen(namhoc="2025-2026", trangthai=False)
    db.session.add_all([phong, phong_bao_tri, dot_mo, dot_dong])
    db.session.flush()

    tb = ThongBao(NoiDung="Thông báo đóng tiền phòng tháng 11.", MaNhanVien=nv.MaNhanVien)
    sv = SinhVien(
        MaSinhVien="23T1080089",
        HoTen="Nguyễn Anh Tuấn",
        NgaySinh=date(2005, 1, 30),
        SDT="0912345678",
        email="tuan@hueuni.edu.vn",
        Khoa="CNTT",
        Lop="K47-CNTT",
        Nganh="KTPM",
        QuocGia="Việt Nam",
        Tinh="Thừa Thiên Huế",
        Phuong="Phú Hội",
        SoNha="42 Nguyễn Khánh Toàn",
        SoCCCD="046205000089",
        GioiTinh=True,
        Truong="ĐH Khoa học",
    )
    db.session.add_all([tb, sv])
    db.session.flush()

    hd = HopDong(
        IdSinhVien=sv.Id,
        TrangThaiTienCoc=False,
        MaPhong=phong.MaPhong,
        NgayLap=datetime.now(UTC).replace(tzinfo=None),
        MaNhanVien=nv.MaNhanVien,
        TrangThaiHopDong=True,
    )
    db.session.add(hd)
    db.session.flush()

    hd_phong = HoaDonPhong(
        MaHopDong=hd.MaHopDong,
        Thang=11,
        Nam=2026,
        TrangThai=False,
    )
    hd_dn = HoaDonDienNuoc(
        MaPhong=phong.MaPhong,
        ChiSoDien=100,
        ChiSoNuoc=Decimal("5.50"),
        MaNhanVien=nv.MaNhanVien,
        MaCauHinhDienNuoc=cfg.ID,
        Thang=11,
        Nam=2026,
        TrangThai=False,
    )
    db.session.add_all([hd_phong, hd_dn])
    db.session.commit()
    return {
        "nv": nv,
        "ktx": ktx,
        "lp": lp,
        "cfg": cfg,
        "phong": phong,
        "dot_mo": dot_mo,
        "dot_dong": dot_dong,
        "sv": sv,
        "hd": hd,
        "hd_phong": hd_phong,
        "hd_dn": hd_dn,
    }


def _valid_registration_payload(ma_loai: int, **overrides) -> dict:
    payload = {
        "MaSinhVien": "24T1020001",
        "HoTen": "Phạm Thị Minh Thư",
        "NgaySinh": "2006-03-15",
        "SDT": "0934567890",
        "email": "thu@hueuni.edu.vn",
        "Khoa": "Ngữ văn",
        "Lop": "K48-NV",
        "Nganh": "Văn học",
        "QuocGia": "Việt Nam",
        "Tinh": "Quảng Bình",
        "Phuong": "Đồng Phú",
        "SoNha": "12 Trần Hưng Đạo",
        "SoCCCD": "044306000001",
        "TenCha": "Phạm Văn An",
        "SDTCha": "0911223344",
        "GioiTinh": False,
        "Truong": "ĐH Khoa học",
        "MaLoaiPhong": ma_loai,
    }
    payload.update(overrides)
    return payload


def test_public_info_endpoints(app, client):
    fx = _create_base_fixtures()

    res_round = client.get("/api/public/dot-tuyen/active")
    assert res_round.status_code == 200
    body_round = res_round.get_json()
    assert body_round["data"]["dang_mo"] is True
    assert len(body_round["data"]["dot_tuyens"]) == 1
    assert body_round["data"]["dot_tuyens"][0]["MaDotDangKy"] == fx["dot_mo"].madottuyen

    res_room_types = client.get("/api/public/loai-phong")
    assert res_room_types.status_code == 200
    items = res_room_types.get_json()["data"]
    assert len(items) == 1
    assert items[0]["SoPhongHoatDong"] == 1
    assert items[0]["SoChoTrong"] == 3  # sức chứa 4 trừ 1 hợp đồng đang ở

    res_tb = client.get("/api/public/thong-bao")
    assert res_tb.status_code == 200
    tbs = res_tb.get_json()["data"]
    assert len(tbs) == 1
    assert tbs[0]["NguoiDang"] == "Trần Thị Lan"


def test_submit_and_lookup_registration_success(app, client):
    fx = _create_base_fixtures()
    payload = _valid_registration_payload(fx["lp"].MaLoai)

    res = client.post("/api/public/dang-ky", json=payload)
    assert res.status_code == 201
    data = res.get_json()["data"]
    assert data["MaSinhVien"] == "24T1020001"
    assert data["TrangThai"] == PHIEU_CHO_DUYET
    assert data["TrangThaiLabel"] == "Chờ duyệt"

    res_lookup = client.get("/api/public/dang-ky/tra-cuu?msv=24t1020001")
    assert res_lookup.status_code == 200
    lookup_data = res_lookup.get_json()["data"]
    assert lookup_data["SinhVien"]["HoTen"] == "Phạm Thị Minh Thư"
    assert len(lookup_data["PhieuDangKy"]) == 1


def test_submit_registration_rejected_when_no_open_round_or_closed_round(app, client):
    fx = _create_base_fixtures()
    # Chọn trực tiếp đợt đã đóng
    res_closed = client.post(
        "/api/public/dang-ky",
        json=_valid_registration_payload(fx["lp"].MaLoai, MaDotDangKy=fx["dot_dong"].madottuyen),
    )
    assert res_closed.status_code == 400
    assert res_closed.get_json()["code"] == "REGISTRATION_CLOSED"

    # Đóng tất cả các đợt
    fx["dot_mo"].trangthai = False
    db.session.commit()
    res_none = client.post(
        "/api/public/dang-ky",
        json=_valid_registration_payload(fx["lp"].MaLoai),
    )
    assert res_none.status_code == 400
    assert res_none.get_json()["code"] == "REGISTRATION_CLOSED"


def test_submit_registration_validation_and_conflicts(app, client):
    fx = _create_base_fixtures()

    # Thiếu / sai định dạng SĐT
    res_bad_phone = client.post(
        "/api/public/dang-ky",
        json=_valid_registration_payload(fx["lp"].MaLoai, SDT="12345"),
    )
    assert res_bad_phone.status_code == 400

    # Sai CCCD
    res_bad_cccd = client.post(
        "/api/public/dang-ky",
        json=_valid_registration_payload(fx["lp"].MaLoai, SoCCCD="123"),
    )
    assert res_bad_cccd.status_code == 400

    # Loại phòng không tồn tại
    res_bad_lp = client.post(
        "/api/public/dang-ky",
        json=_valid_registration_payload(9999),
    )
    assert res_bad_lp.status_code == 404

    # Sinh viên đang có hợp đồng hiệu lực
    res_active_hd = client.post(
        "/api/public/dang-ky",
        json=_valid_registration_payload(
            fx["lp"].MaLoai,
            MaSinhVien="23T1080089",
            SoCCCD="046205000089",
        ),
    )
    assert res_active_hd.status_code == 409

    # Trùng CCCD với sinh viên khác
    res_dup_cccd = client.post(
        "/api/public/dang-ky",
        json=_valid_registration_payload(
            fx["lp"].MaLoai,
            MaSinhVien="24T1020002",
            SoCCCD="046205000089",
        ),
    )
    assert res_dup_cccd.status_code == 409

    # Nộp lần 1 thành công, lần 2 cùng đợt bị chặn 409
    res_first = client.post(
        "/api/public/dang-ky",
        json=_valid_registration_payload(fx["lp"].MaLoai),
    )
    assert res_first.status_code == 201
    res_dup_reg = client.post(
        "/api/public/dang-ky",
        json=_valid_registration_payload(fx["lp"].MaLoai),
    )
    assert res_dup_reg.status_code == 409

    # Nếu phiếu cũ bị từ chối thì cho phép nộp lại và cập nhật hồ sơ sinh viên
    phieu = PhieuDangKy.query.order_by(PhieuDangKy.MaPhieu.desc()).first()
    phieu.TrangThai = PHIEU_TU_CHOI
    db.session.commit()
    res_resubmit = client.post(
        "/api/public/dang-ky",
        json=_valid_registration_payload(fx["lp"].MaLoai, HoTen="Phạm Minh Thư Updated"),
    )
    assert res_resubmit.status_code == 201
    assert res_resubmit.get_json()["data"]["HoTen"] == "Phạm Minh Thư Updated"


def test_room_invoices_lookup_and_payment(app, client):
    fx = _create_base_fixtures()

    res_missing = client.get("/api/public/hoa-don-phong")
    assert res_missing.status_code == 400

    res_not_found = client.get("/api/public/hoa-don-phong?msv=UNKNOWN99")
    assert res_not_found.status_code == 404

    res_list = client.get("/api/public/hoa-don-phong?msv=23t1080089")
    assert res_list.status_code == 200
    invoices = res_list.get_json()["data"]["HoaDon"]
    assert len(invoices) == 1
    assert invoices[0]["SoTien"] == 450_000
    assert invoices[0]["TrangThai"] is False

    # Sai MSV khi thanh toán -> 403
    res_forbidden = client.post(
        f"/api/public/hoa-don-phong/{fx['hd_phong'].MaHoaDon}/thanh-toan",
        json={"MaSinhVien": "23T1080000"},
    )
    assert res_forbidden.status_code == 403

    # Thanh toán thành công -> 200
    res_pay = client.post(
        f"/api/public/hoa-don-phong/{fx['hd_phong'].MaHoaDon}/thanh-toan",
        json={"MaSinhVien": "23T1080089", "HinhThucThanhToan": "Chuyển khoản VietQR"},
    )
    assert res_pay.status_code == 200
    assert res_pay.get_json()["data"]["TrangThai"] is True

    # Thanh toán lại lần 2 -> 409 ALREADY_PAID
    res_again = client.post(
        f"/api/public/hoa-don-phong/{fx['hd_phong'].MaHoaDon}/thanh-toan",
        json={"MaSinhVien": "23T1080089"},
    )
    assert res_again.status_code == 409
    assert res_again.get_json()["code"] == "ALREADY_PAID"


def test_utility_invoices_lookup_and_payment(app, client):
    fx = _create_base_fixtures()

    res_not_found = client.get("/api/public/hoa-don-dien-nuoc?ten_phong=Z999")
    assert res_not_found.status_code == 404

    res_list = client.get("/api/public/hoa-don-dien-nuoc?ten_phong=a101")
    assert res_list.status_code == 200
    data = res_list.get_json()["data"]
    assert data["Phong"]["TenPhong"] == "A101"
    inv = data["HoaDon"][0]
    assert inv["TienDien"] == 350_000  # 100 * 3500
    assert inv["TienNuoc"] == 66_000   # 5.5 * 12000
    assert inv["TongTien"] == 416_000

    # Sai tên phòng -> 403
    res_wrong_room = client.post(
        f"/api/public/hoa-don-dien-nuoc/{fx['hd_dn'].MaHoaDon}/thanh-toan",
        json={"TenPhong": "B202"},
    )
    assert res_wrong_room.status_code == 403

    # Thanh toán thành công -> 200
    res_pay = client.post(
        f"/api/public/hoa-don-dien-nuoc/{fx['hd_dn'].MaHoaDon}/thanh-toan",
        json={"TenPhong": "A101"},
    )
    assert res_pay.status_code == 200
    assert res_pay.get_json()["data"]["TrangThai"] is True
    assert res_pay.get_json()["data"]["TongTien"] == 416_000

    # Thanh toán trùng -> 409
    res_dup = client.post(
        f"/api/public/hoa-don-dien-nuoc/{fx['hd_dn'].MaHoaDon}/thanh-toan",
        json={},
    )
    assert res_dup.status_code == 409


def test_deposit_lookup_and_payment(app, client):
    fx = _create_base_fixtures()

    res_list = client.get("/api/public/tien-coc?msv=23T1080089")
    assert res_list.status_code == 200
    contracts = res_list.get_json()["data"]["HopDong"]
    assert len(contracts) == 1
    assert contracts[0]["TrangThaiTienCoc"] is False
    assert contracts[0]["SoTienCoc"] == 450_000

    # Sai MSV -> 403
    res_wrong = client.post(
        f"/api/public/tien-coc/{fx['hd'].MaHopDong}/thanh-toan",
        json={"MaSinhVien": "23T1080000"},
    )
    assert res_wrong.status_code == 403

    # Thanh toán cọc thành công -> 200
    res_pay = client.post(
        f"/api/public/tien-coc/{fx['hd'].MaHopDong}/thanh-toan",
        json={"MaSinhVien": "23T1080089"},
    )
    assert res_pay.status_code == 200
    assert res_pay.get_json()["data"]["TrangThaiTienCoc"] is True

    # Thanh toán lại -> 409
    res_dup = client.post(
        f"/api/public/tien-coc/{fx['hd'].MaHopDong}/thanh-toan",
        json={"MaSinhVien": "23T1080089"},
    )
    assert res_dup.status_code == 409

    # Hợp đồng đã kết thúc -> 400
    fx["hd"].TrangThaiHopDong = False
    fx["hd"].TrangThaiTienCoc = False
    db.session.commit()
    res_inactive = client.post(
        f"/api/public/tien-coc/{fx['hd'].MaHopDong}/thanh-toan",
        json={"MaSinhVien": "23T1080089"},
    )
    assert res_inactive.status_code == 400
    assert PHIEU_DA_DUYET == 1
