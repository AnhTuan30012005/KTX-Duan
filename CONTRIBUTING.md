# Hướng Dẫn Đóng Góp (Contributing Guide)

Cảm ơn bạn đã quan tâm và đóng góp cho dự án **Hệ thống Quản lý Ký túc xá Đại học Huế (KTX)**. Để giữ mã nguồn sạch sẽ và quy trình CI luôn ổn định, vui lòng tuân thủ các quy ước dưới đây.

---

## 1. Quy Trình Làm Việc Với Git

1. **Không commit trực tiếp lên `main`.** Mọi thay đổi đều bắt đầu từ một nhánh mới tách ra từ `main`:
   ```bash
   git checkout main
   git pull origin main
   git checkout -b feature/<ten-tinh-nang>
   ```
   Các tiền tố nhánh khuyến nghị: `feature/`, `fix/`, `refactor/`, `docs/`, `chore/`, `test/`.
2. **Commit nguyên tử (Atomic Commits):** Mỗi commit chỉ giải quyết một việc rõ ràng, không gộp nhiều thay đổi không liên quan vào một commit.
3. **Mở Pull Request (PR):** Đẩy nhánh lên GitHub, tạo PR nhắm vào `main`, mô tả rõ phạm vi thay đổi và đảm bảo toàn bộ kiểm tra CI (Backend `pytest` + Frontend `lint` & `build`) đều xanh trước khi merge.

---

## 2. Quy Ước Đặt Tên Commit (Conventional Commits)

Sử dụng cấu trúc:

```text
<type>(<phạm_vi>): <mô_tả_ngắn>
```

| Type | Mục đích | Ví dụ |
| :--- | :--- | :--- |
| `feat` | Thêm tính năng mới | `feat(api): thêm API tra cứu hóa đơn phòng theo MSV` |
| `fix` | Sửa lỗi | `fix(model): sửa kiểu khóa ngoại IdSinhVien trên MySQL` |
| `test` | Thêm hoặc cập nhật test | `test(auth): bổ sung unit test đăng nhập nhân viên` |
| `refactor` | Tối ưu code không đổi hành vi | `refactor(service): tách logic tính tiền điện nước` |
| `docs` | Cập nhật tài liệu | `docs(readme): bổ sung hướng dẫn cấu hình MySQL` |
| `style` | Sửa định dạng, CSS | `style(ui): căn chỉnh khoảng cách bảng danh sách phòng` |
| `chore` | Cấu hình, build, CI, dependencies | `chore(ci): thêm workflow GitHub Actions` |

---

## 3. Kiểm Tra Trước Khi Tạo Pull Request

### Backend
```bash
cd backend
ruff check .
pytest --cov=app --cov-report=term-missing
```

### Frontend
```bash
cd frontend
npm run lint
npm run build
```

---

## 4. Quy Chuẩn Code & Bảo Mật

- **Không commit thông tin nhạy cảm:** Tuyệt đối không đưa `.env`, mật khẩu database, khóa JWT hoặc thông tin SMTP vào repository.
- **Bảo toàn Schema:** Không tự ý thay đổi tên bảng hoặc tên cột trong `backend/app/models/` nếu chưa được thống nhất với schema chuẩn của dự án.
- **Ngôn ngữ giao diện:** Toàn bộ nội dung hiển thị cho người dùng cuối sử dụng tiếng Việt rõ ràng, có dấu.
