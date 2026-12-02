# Chính Sách Bảo Mật (Security Policy)

## Phiên Bản Đang Hỗ Trợ

| Phiên bản / Nhánh | Trạng thái hỗ trợ |
| :--- | :--- |
| `main` (đang phát triển) | Được hỗ trợ cập nhật bản vá |
| Các nhánh tính năng cũ | Không hỗ trợ |

---

## Báo Cáo Lỗ Hổng Bảo Mật

Nếu bạn phát hiện lỗ hổng bảo mật trong dự án (ví dụ: lộ thông tin xác thực, vượt quyền truy cập Nhân viên/BQL, SQL Injection, lỗi kiểm soát thanh toán hóa đơn hoặc lộ dữ liệu cá nhân sinh viên):

1. **Không công khai chi tiết khai thác** trên Issue công khai trước khi có bản vá.
2. Liên hệ trực tiếp qua tính năng **GitHub Security Advisories** (*Security → Advisories → Report a vulnerability*) trên repository hoặc gửi thông tin mô tả chi tiết cho người phụ trách dự án.
3. Trong báo cáo vui lòng đính kèm:
   - Mô tả ngắn gọn loại lỗ hổng và mức độ ảnh hưởng.
   - Các bước tái hiện (endpoint, payload mẫu hoặc màn hình liên quan).
   - Đề xuất hướng khắc phục (nếu có).

Chúng tôi cam kết phản hồi xác nhận tiếp nhận trong vòng **48 giờ** và xử lý bản vá ưu tiên cho các lỗi nghiêm trọng.

---

## Quy Chuẩn An Toàn Khi Phát Triển

- **Quản lý bí mật:** `SECRET_KEY`, `JWT_SECRET_KEY`, `DATABASE_URL` và `SMTP_PASSWORD` chỉ lưu trong file `.env` cục bộ hoặc biến môi trường trên server (Render), tuyệt đối không hardcode trong mã nguồn.
- **Mật khẩu & Xác thực:** Mật khẩu tài khoản nhân viên/BQL luôn được băm một chiều (password hashing) trước khi lưu cơ sở dữ liệu và xác thực API quản trị bằng JWT Bearer token.
- **Truy vấn dữ liệu:** Sử dụng ORM SQLAlchemy tham số hóa để phòng tránh SQL Injection; kiểm tra chặt chẽ dữ liệu đầu vào trước khi ghi vào CSDL.
- **Dữ liệu cá nhân:** Không đẩy file backup chứa dữ liệu thật của sinh viên (CCCD, SĐT, email cá nhân) lên repository công khai.
