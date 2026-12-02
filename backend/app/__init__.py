from flask import Flask
from flask_cors import CORS
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from .config import Config
from .core import register_error_handlers
from .extensions import db, migrate
from .modules import auth_bp, bql_bp, public_bp, staff_bp


def create_app(test_config: dict | None = None) -> Flask:
    app = Flask(__name__)
    app.config.from_object(Config)

    if test_config:
        app.config.update(test_config)

    CORS(
        app,
        resources={
            r"/*": {
                "origins": app.config.get("CORS_ORIGINS", ["http://localhost:5173"]),
            }
        },
    )

    db.init_app(app)
    migrate.init_app(app, db)

    # Đăng ký toàn bộ SQLAlchemy models vào metadata
    from . import models  # noqa: F401

    register_error_handlers(app)
    app.register_blueprint(public_bp)
    app.register_blueprint(auth_bp)
    app.register_blueprint(staff_bp)
    app.register_blueprint(bql_bp)

    @app.get("/")
    def home():
        return {
            "message": "KTX Backend is running!",
            "status": "success",
        }

    @app.get("/api/health")
    def health():
        try:
            db.session.execute(text("SELECT 1"))
            return {"status": "ok", "database": "connected"}, 200
        except SQLAlchemyError:
            return {"status": "error", "database": "disconnected"}, 503

    return app
