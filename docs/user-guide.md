# Tài Liệu Hướng Dẫn Sử Dụng (User Guide)

Hệ thống phục vụ **3 nhóm người dùng** với phân quyền tách biệt rõ ràng: **Sinh viên** (không cần đăng nhập), **Nhân viên văn phòng KTX**, và **Ban Quản Lý (BQL)**.

---

## 1. Dành cho Sinh viên (Không cần đăng nhập)

Truy cập từ Trang chủ (`/`) → chọn **Truy cập cổng sinh viên** (`/tong-quan`).

### 1.1. Xem tổng quan & thông báo (`/tong-quan`)
- Xem trạng thái đợt đăng ký KTX (đang mở hay đã đóng).
- Tham khảo bảng mức phí và số chỗ trống thực tế theo từng loại phòng.
- Đọc thông báo mới nhất từ Ban Quản Lý và Nhân viên.

### 1.2. Đăng ký ở KTX & tra cứu phiếu (`/dang-ky-phong`)
- **Nộp phiếu đăng ký:** Chỉ khả dụng khi hệ thống đang có đợt tuyển mở (`Đang nhận hồ sơ`). Sinh viên chọn đợt tuyển, loại phòng mong muốn, điền đầy đủ thông tin cá nhân, học tập, địa chỉ thường trú và thông tin gia đình rồi bấm **Nộp phiếu đăng ký**. Hệ thống cấp mã phiếu (`#MaPhieu`) ở trạng thái **Chờ duyệt**.
- **Tra cứu kết quả:** Chuyển sang tab **Tra cứu trạng thái phiếu**, nhập **Mã sinh viên** để xem kết quả *Chờ duyệt / Đã duyệt / Từ chối*.

### 1.3. Thanh toán hóa đơn tiền phòng (`/thanh-toan-tien-phong`)
1. Nhập **Mã sinh viên (MSV)** và bấm **Xem lịch sử hóa đơn**.
2. Kiểm tra danh sách hóa đơn từng tháng/năm gắn với hợp đồng nội trú.
3. Với hóa đơn **Chưa thanh toán**, bấm **Thanh toán** → kiểm tra thông tin trên hộp thoại QR → chọn hình thức → bấm **Xác nhận đã thanh toán**.

### 1.4. Thanh toán hóa đơn điện nước (`/thanh-toan-dien-nuoc`)
1. Nhập **Tên phòng** (ví dụ `A101`) và bấm **Xem hóa đơn điện nước**.
2. Xem chi tiết chỉ số điện (kWh × đơn giá), chỉ số nước (m³ × đơn giá) và tổng tiền theo từng tháng.
3. Bấm **Thanh toán** và xác nhận tương tự như hóa đơn tiền phòng.

### 1.5. Thanh toán tiền cọc nội trú (`/thanh-toan-coc-noi-tru`)
1. Sau khi phiếu đăng ký được Nhân viên duyệt và tạo hợp đồng, nhập **Mã sinh viên** tại mục **Thanh toán cọc nội trú**.
2. Kiểm tra thông tin phòng, mức cọc và bấm **Nộp tiền cọc** → xác nhận thanh toán.

---

## 2. Dành cho Nhân viên KTX (Đăng nhập tại `/admin/login`)

Tài khoản mẫu phát triển: `nv_ktx` / `NvKtx@2026`.

1. **Đăng ký & Đợt tuyển (`/admin/ho-so-dang-ky`):**
   - Mở đợt tuyển mới (tùy chọn tự đóng các đợt cũ) hoặc đóng/mở lại đợt hiện có.
   - Lọc danh sách phiếu đăng ký theo trạng thái hoặc đợt tuyển.
   - Với phiếu **Chờ duyệt**: chọn phòng trống đúng loại phòng và bấm **Chấp nhận** (hệ thống tự lập `HopDong`), hoặc bấm **Từ chối** (có hộp thoại xác nhận).
2. **Quản lý sinh viên (`/admin/sinh-vien`):**
   - Tìm kiếm sinh viên theo MSV, họ tên, lớp, CCCD; thêm mới hoặc chỉnh sửa thông tin hồ sơ sinh viên.
3. **Phòng, Hợp đồng & Tiền cọc (`/admin/phong-hop-dong`):**
   - Theo dõi số sinh viên đang ở / sức chứa từng phòng.
   - Lập hợp đồng nội trú trực tiếp cho sinh viên.
   - Xử lý tiền cọc trên hợp đồng đang hiệu lực: **Thu cọc** trực tiếp tại quầy, **Hoàn cọc** (thanh lý hợp đồng và hoàn trả tiền cọc), hoặc **Không hoàn cọc** (thanh lý và giữ lại tiền cọc).
4. **Hóa đơn phòng & Điện nước (`/admin/hoa-don`):**
   - Sinh hóa đơn tiền phòng hàng loạt cho toàn bộ hợp đồng đang hiệu lực theo tháng/năm.
   - Ghi chỉ số điện (kWh) và nước (m³) để lập hóa đơn điện nước cho từng phòng.
   - Bấm **Thanh toán trực tiếp** khi sinh viên nộp tiền mặt/tại quầy.
5. **Lọc quá hạn & Gửi email nhắc nợ (`/admin/qua-han`):**
   - Chọn mốc tháng/năm để lọc sinh viên quá hạn tiền phòng và phòng quá hạn điện nước.
   - Bấm **Gửi email nhắc tiền phòng** hoặc **Gửi email nhắc phòng quá hạn ĐN** (gửi qua SMTP tới sinh viên quá hạn phòng hoặc toàn bộ sinh viên đang ở trong phòng quá hạn điện nước).
6. **Đăng thông báo (`/admin/thong-bao`) & Tài khoản (`/admin/tai-khoan`):**
   - Đăng thông báo công khai hiển thị trên Cổng sinh viên; cập nhật thông tin cá nhân và đổi mật khẩu.

---

## 3. Dành cho Ban Quản Lý — BQL (Đăng nhập tại `/admin/login`)

Tài khoản mẫu phát triển: `bql_ktx` / `BqlKtx@2026`. BQL có toàn bộ quyền vận hành của Nhân viên cộng thêm phân hệ quản trị:

1. **Thống kê KTX (`/admin/bql/thong-ke`):**
   - Theo dõi số khu KTX, số phòng hoạt động vs bảo trì, tổng sức chứa, tỷ lệ lấp đầy (%), số lượng phiếu theo trạng thái, doanh thu đã thu vs công nợ chưa thu.
2. **Đơn giá & Bảo trì phòng (`/admin/bql/gia-bao-tri`):**
   - Sửa đơn giá điện (VNĐ/kWh) và đơn giá nước (VNĐ/m³) — tự động tạo bản ghi cấu hình mới để bảo toàn số tiền của các hóa đơn đã phát hành trước đó.
   - Sửa tên, giá thuê tháng và sức chứa tối đa của từng loại phòng.
   - Bật/tắt trạng thái bảo trì phòng (hệ thống chặn chuyển bảo trì nếu phòng đang có sinh viên ở).
3. **Quản lý nhân viên (`/admin/bql/nhan-vien`):**
   - Xem danh sách toàn bộ tài khoản, tạo tài khoản Nhân viên / BQL mới, và khóa hoặc mở khóa tài khoản (chặn tự khóa chính mình).
