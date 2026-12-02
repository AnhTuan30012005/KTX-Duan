from sqlalchemy.dialects import mysql, postgresql, sqlite
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.schema import CreateTable

from app.config import _normalize_database_url, _parse_bool, _parse_origins
from app.extensions import db


def test_home_endpoint(client):
    res = client.get("/")
    assert res.status_code == 200
    assert res.get_json() == {
        "message": "KTX Backend is running!",
        "status": "success",
    }


def test_health_endpoint_ok(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.get_json() == {"status": "ok", "database": "connected"}


def test_health_endpoint_db_error(app, client, monkeypatch):
    def _raise(*_args, **_kwargs):
        raise SQLAlchemyError("connection failed")

    monkeypatch.setattr(db.session, "execute", _raise)
    res = client.get("/api/health")
    assert res.status_code == 503
    assert res.get_json() == {"status": "error", "database": "disconnected"}


def test_all_models_compile_across_dialects(app):
    expected_tables = {
        "SinhVien",
        "Phong",
        "NhanVien",
        "KTX",
        "LoaiPhong",
        "CauHinhDienNuoc",
        "HopDong",
        "HoaDonPhong",
        "HoaDonDienNuoc",
        "PhieuDangKy",
        "ThongBao",
        "dottuyen",
    }
    assert set(db.metadata.tables.keys()) == expected_tables

    for dialect in (mysql.dialect(), postgresql.dialect(), sqlite.dialect()):
        for table in db.metadata.sorted_tables:
            ddl = str(CreateTable(table).compile(dialect=dialect))
            assert table.name in ddl


def test_config_helpers():
    assert _parse_bool(None, default=True) is True
    assert _parse_bool("true") is True
    assert _parse_bool("0") is False
    assert _parse_origins(None) == ["http://localhost:5173"]
    assert _parse_origins("http://a.com, https://b.com") == [
        "http://a.com",
        "https://b.com",
    ]
    assert _normalize_database_url(None) == "sqlite:///ktx.db"
    assert _normalize_database_url("postgres://u:p@h:5432/db") == "postgresql+psycopg://u:p@h:5432/db"
    assert (
        _normalize_database_url("postgresql://u:p@h:5432/db")
        == "postgresql+psycopg://u:p@h:5432/db"
    )
    assert (
        _normalize_database_url("mysql+pymysql://u:p@h:3306/db")
        == "mysql+pymysql://u:p@h:3306/db"
    )
