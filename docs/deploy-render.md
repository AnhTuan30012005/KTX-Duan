# Hướng Dẫn Triển Khai Render & Đóng Gói Release

## 1. Triển Khai Chạy Thật Trên Render

Repository đã tích hợp sẵn file cấu hình [render.yaml](../render.yaml), [backend/Dockerfile](../backend/Dockerfile) và [backend/wsgi.py](../backend/wsgi.py).

### Cách 1: Triển khai tự động qua Blueprint (`render.yaml`)
1. Đăng nhập [Render](https://render.com) bằng tài khoản GitHub `AnhTuan30012005`.
2. Chọn **New + → Blueprint** và kết nối tới repository `AnhTuan30012005/KTX-Duan`.
3. Render sẽ tự tạo 3 tài nguyên:
   - **PostgreSQL Database (`ktx-dhhue-db`)**
   - **Backend Web Service (`ktx-dhhue-backend`)** chạy Gunicorn (`wsgi:app`) và tự chạy `python -m scripts.init_db` khi build.
   - **Frontend Static Site (`ktx-dhhue-frontend`)** chạy `npm ci && npm run build` và cấu hình rewrite `/* -> /index.html` cho React Router.
4. Sau khi 2 service có URL chính thức, cập nhật 2 biến môi trường chéo:
   - Trên **`ktx-dhhue-backend`**: đặt `CORS_ORIGINS=https://<ten-frontend>.onrender.com` (và điền `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` nếu dùng gửi email thật).
   - Trên **`ktx-dhhue-frontend`**: đặt `VITE_API_BASE_URL=https://<ten-backend>.onrender.com`, rồi bấm **Manual Deploy → Clear build cache & deploy** cho frontend nhận biến mới.

### Kiểm tra sau khi deploy
- Mở `https://<ten-backend>.onrender.com/api/health` → trả về `{"status": "ok", "database": "connected"}`.
- Mở `https://<ten-frontend>.onrender.com/tong-quan` → bảng loại phòng và thông báo tải từ backend Render.
- Đăng nhập thử tại `/admin/login` bằng tài khoản seed (`bql_ktx` / `BqlKtx@2026`), sau đó đổi mật khẩu ngay trên `/admin/tai-khoan`.

---

## 2. Đóng Gói Bản Phát Hành (GitHub Release)

Workflow [release.yml](../.github/workflows/release.yml) tự động kiểm thử, build frontend, đóng gói thành tệp `ktx-dhhue-<tag>.tar.gz` và tạo **GitHub Release** mỗi khi có tag `v*`:

```bash
git checkout main
git pull origin main
git tag -a v1.0.0 -m "Release v1.0.0 - Hệ thống quản lý KTX Đại học Huế"
git push origin v1.0.0
```
