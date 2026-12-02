from datetime import UTC, datetime, timedelta

import jwt

from app.core.constants import VAI_TRO_BQL, VAI_TRO_NHAN_VIEN
from app.core.security import hash_password
from app.extensions import db
from app.models import NhanVien


def _seed_users():
    nv = NhanVien(
        HoTen="Trần Nhân Viên",
        SDT="0901000001",
        email="nv@hueuni.edu.vn",
        SoCCCD="046090000001",
        VaiTro=VAI_TRO_NHAN_VIEN,
        TrangThai=True,
        TenTaiKhoan="nhanvien1",
        MatKhau=hash_password("MatKhau123"),
    )
    locked = NhanVien(
        HoTen="Lê Bị Khóa",
        SDT="0901000002",
        email="locked@hueuni.edu.vn",
        SoCCCD="046090000002",
        VaiTro=VAI_TRO_NHAN_VIEN,
        TrangThai=False,
        TenTaiKhoan="nhanvien_khoa",
        MatKhau=hash_password("MatKhau123"),
    )
    bql = NhanVien(
        HoTen="Nguyễn Quản Lý",
        SDT="0901000003",
        email="bql@hueuni.edu.vn",
        SoCCCD="046090000003",
        VaiTro=VAI_TRO_BQL,
        TrangThai=True,
        TenTaiKhoan="bql1",
        MatKhau=hash_password("MatKhau123"),
    )
    db.session.add_all([nv, locked, bql])
    db.session.commit()
    return nv, locked, bql


def test_login_and_auth_guards(app, client):
    nv, locked, _bql = _seed_users()

    # Sai mật khẩu -> 401
    res_bad = client.post(
        "/api/auth/login",
        json={"TenTaiKhoan": "nhanvien1", "MatKhau": "sai"},
    )
    assert res_bad.status_code == 401

    # Tài khoản bị khóa -> 403
    res_locked = client.post(
        "/api/auth/login",
        json={"TenTaiKhoan": "nhanvien_khoa", "MatKhau": "MatKhau123"},
    )
    assert res_locked.status_code == 403
    assert res_locked.get_json()["code"] == "ACCOUNT_LOCKED"

    # Chưa gửi token -> 401
    assert client.get("/api/auth/me").status_code == 401

    # Token rác -> 401
    res_invalid_tok = client.get(
        "/api/auth/me",
        headers={"Authorization": "Bearer invalid.token.here"},
    )
    assert res_invalid_tok.status_code == 401

    # Token hết hạn -> 401 TOKEN_EXPIRED
    expired = jwt.encode(
        {
            "sub": str(nv.MaNhanVien),
            "role": nv.VaiTro,
            "exp": int((datetime.now(UTC) - timedelta(hours=1)).timestamp()),
        },
        app.config["JWT_SECRET_KEY"],
        algorithm="HS256",
    )
    res_exp = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {expired}"},
    )
    assert res_exp.status_code == 401
    assert res_exp.get_json()["code"] == "TOKEN_EXPIRED"

    # Đăng nhập thành công
    res_ok = client.post(
        "/api/auth/login",
        json={"TenTaiKhoan": "nhanvien1", "MatKhau": "MatKhau123"},
    )
    assert res_ok.status_code == 200
    token = res_ok.get_json()["data"]["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    res_me = client.get("/api/auth/me", headers=headers)
    assert res_me.status_code == 200
    assert res_me.get_json()["data"]["TenTaiKhoan"] == "nhanvien1"
    assert res_me.get_json()["data"]["VaiTroLabel"] == "Nhân viên"


def test_update_profile_change_password_and_logout(app, client):
    _seed_users()
    login_res = client.post(
        "/api/auth/login",
        json={"TenTaiKhoan": "nhanvien1", "MatKhau": "MatKhau123"},
    )
    token = login_res.get_json()["data"]["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    res_update = client.put(
        "/api/auth/me",
        headers=headers,
        json={
            "HoTen": "Trần Nhân Viên Mới",
            "SDT": "0911223344",
            "email": "nv.moi@hueuni.edu.vn",
            "AnhDaiDien": "https://example.com/avatar.png",
        },
    )
    assert res_update.status_code == 200
    assert res_update.get_json()["data"]["HoTen"] == "Trần Nhân Viên Mới"

    # Đổi mật khẩu sai mật khẩu cũ -> 400
    res_bad_pw = client.put(
        "/api/auth/change-password",
        headers=headers,
        json={"MatKhauCu": "SaiMatKhau", "MatKhauMoi": "MatKhauMoi123"},
    )
    assert res_bad_pw.status_code == 400

    # Mật khẩu mới quá ngắn -> 400
    res_short_pw = client.put(
        "/api/auth/change-password",
        headers=headers,
        json={"MatKhauCu": "MatKhau123", "MatKhauMoi": "123"},
    )
    assert res_short_pw.status_code == 400

    # Đổi mật khẩu thành công và đăng nhập lại bằng mật khẩu mới
    res_pw = client.put(
        "/api/auth/change-password",
        headers=headers,
        json={"MatKhauCu": "MatKhau123", "MatKhauMoi": "MatKhauMoi123"},
    )
    assert res_pw.status_code == 200

    assert client.post("/api/auth/logout", headers=headers).status_code == 200

    relogin = client.post(
        "/api/auth/login",
        json={"TenTaiKhoan": "nhanvien1", "MatKhau": "MatKhauMoi123"},
    )
    assert relogin.status_code == 200
