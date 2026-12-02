# Hệ Thống Quản Lý Ký Túc Xá — Đại Học Huế (KTX)

[![CI](https://github.com/AnhTuan30012005/KTX-Duan/actions/workflows/ci.yml/badge.svg)](https://github.com/AnhTuan30012005/KTX-Duan/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Ứng dụng web quản lý Ký túc xá Đại học Huế xây dựng theo kiến trúc tách biệt Frontend (**React + Vite + Tailwind CSS v4**) và Backend REST API (**Flask + SQLAlchemy**), hỗ trợ đa cơ sở dữ liệu (**MySQL**, **PostgreSQL**, **SQLite**).

---

## Tổng Quan Nghiệp Vụ (3 Nhóm Người Dùng)

| Vai trò | Xác thực | Chức năng chính |
| :--- | :--- | :--- |
| **Sinh viên** | Không đăng nhập | Đăng ký ở KTX theo đợt mở; tra cứu & thanh toán tiền phòng, tiền cọc theo **Mã sinh viên**; tra cứu & thanh toán tiền điện/nước theo **Tên phòng**; xem thông báo. |
| **Nhân viên** | Đăng nhập JWT | Duyệt/từ chối phiếu đăng ký và lập hợp đồng xếp phòng; quản lý sinh viên, phòng ở, tiền cọc (hoàn/không hoàn); quản lý hóa đơn phòng & điện nước; mở đợt tuyển; lọc quá hạn & gửi email nhắc nợ; đăng thông báo; đổi thông tin cá nhân. |
| **Ban Quản Lý (BQL)** | Đăng nhập JWT | Toàn bộ quyền theo dõi vận hành: xem thống kê; sửa đơn giá điện nước & giá loại phòng; quản lý tài khoản nhân viên (thêm/khóa); cập nhật trạng thái bảo trì phòng; đăng thông báo. |

---

## Kiến Trúc & Công Nghệ

- **Backend:** Python 3.11+, Flask 3.1, Flask-SQLAlchemy 3.1, Flask-Migrate (Alembic), PyJWT, PyMySQL, Psycopg 3, Gunicorn.
- **Frontend:** React 19, Vite 8, React Router 7, Tailwind CSS v4, Oxlint.
- **Database:** Hỗ trợ cấu hình qua `DATABASE_URL` cho **MySQL** (môi trường phát triển local), **PostgreSQL** (triển khai production trên Render) và **SQLite** (kiểm thử tự động `pytest`).
- **CI/CD & Kiểm thử:** Pytest + `pytest-cov` (mục tiêu độ bao phủ >= 60%), Ruff, Oxlint, Vite build qua GitHub Actions.

---

## Cấu Trúc Thư Mục

```text
ktx/
├── .github/workflows/   # Pipeline CI kiểm thử & build tự động
├── backend/             # Flask REST API, SQLAlchemy models, migrations, pytest
│   ├── app/
│   │   ├── models/      # 12 thực thể dữ liệu KTX
│   │   ├── config.py
│   │   ├── extensions.py
│   │   └── __init__.py
│   ├── tests/           # Bộ kiểm thử tự động (pytest + coverage)
│   ├── requirements.txt
│   └── run.py
├── frontend/            # Ứng dụng React + Vite + Tailwind CSS v4
│   └── src/
├── compose.yml          # Dựng nhanh MySQL cho môi trường dev bằng Docker
├── ktxdhhue.sql         # Bản sao lưu cấu trúc CSDL PostgreSQL gốc
├── LICENSE
├── CONTRIBUTING.md
├── CODE_OF_CONDUCT.md
└── SECURITY.md
```

---

## Hướng Dẫn Cài Đặt & Chạy Local

### 1. Chuẩn bị Cơ sở dữ liệu
Tạo file cấu hình từ mẫu:
```bash
cp backend/.env.example backend/.env
```
Cập nhật `DATABASE_URL` trong `backend/.env` theo môi trường bạn sử dụng:
- **MySQL local:** `mysql+pymysql://root:password@localhost:3306/ktx_db`
- **PostgreSQL:** `postgresql+psycopg://postgres:password@localhost:5432/ktx_db`
- **SQLite (chạy nhanh):** `sqlite:///ktx.db`

Hoặc dùng Docker để khởi chạy MySQL nhanh:
```bash
docker compose up -d
```

### 2. Chạy Backend (Flask)
```bash
cd backend
python -m venv venv
# Windows PowerShell:
.\venv\Scripts\Activate.ps1
# Linux/macOS:
# source venv/bin/activate

pip install -r requirements.txt -r requirements-dev.txt
python run.py
```
Backend mặc định chạy tại `http://127.0.0.1:5000`.

### 3. Chạy Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
Frontend mặc định chạy tại `http://localhost:5173`.

### 4. Chạy Kiểm Thử & Đo Độ Bao Phủ
```bash
cd backend
pytest --cov=app --cov-report=term-missing
```

---

## Giấy Phép & Lập Luận Lựa Chọn (MIT License)

Dự án phát hành theo giấy phép **[MIT License](LICENSE)**.

### Vì sao chọn MIT License?
1. **Phù hợp với sản phẩm học thuật & chuyển giao nội bộ:** Hệ thống hướng tới bài toán quản lý ký túc xá Đại học Huế; MIT cho phép nhà trường, các nhóm sinh viên khóa sau hoặc đơn vị vận hành tự do sử dụng, tùy biến, mở rộng và triển khai thương mại/nội bộ mà không gặp rào cản bản quyền phức tạp.
2. **Tương thích hoàn toàn với hệ sinh thái phụ thuộc:** Toàn bộ thư viện cốt lõi của dự án đều sử dụng giấy phép mở tương đồng và thoáng (Flask, Werkzeug, SQLAlchemy, React, Vite, Tailwind CSS đều dùng BSD/MIT). MIT không gây xung đột copyleft (như GPL) khi tích hợp hoặc đóng gói phân phối.
3. **Đơn giản, minh bạch trách nhiệm:** Văn bản giấy phép ngắn gọn, dễ hiểu, đồng thời bảo vệ tác giả thông qua điều khoản miễn trừ trách nhiệm (*AS IS*) khi phần mềm được đưa vào sử dụng thực tế.

---

## Tài Liệu Liên Quan

- [Tài liệu Người dùng (User Guide)](docs/user-guide.md)
- [Tài liệu Phát triển (Developer Guide)](docs/development.md)
- [Hướng dẫn Deploy Render & Release](docs/deploy-render.md)
- [Hướng dẫn đóng góp (CONTRIBUTING)](CONTRIBUTING.md)
- [Quy tắc ứng xử (CODE_OF_CONDUCT)](CODE_OF_CONDUCT.md)
- [Chính sách bảo mật (SECURITY)](SECURITY.md)

---

## Tác Giả

| Họ và tên | Mã sinh viên | Học phần |
| :--- | :--- | :--- |
| Nguyễn Anh Tuấn | `23T1080089` | Phần mềm mã nguồn mở — Trường ĐH Khoa học, ĐH Huế |
