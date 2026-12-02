import os

from app import create_app
from app.extensions import db
from scripts.seed import seed_demo_data


def init_database() -> None:
    """Tạo bảng CSDL nếu chưa tồn tại và khởi tạo dữ liệu ban đầu khi trống."""
    app = create_app()
    with app.app_context():
        db.create_all()
        if os.getenv("SEED_DEMO_ON_INIT", "true").strip().lower() in {"1", "true", "yes"}:
            seed_demo_data()


if __name__ == "__main__":
    init_database()
    print("Khởi tạo CSDL thành công.")
