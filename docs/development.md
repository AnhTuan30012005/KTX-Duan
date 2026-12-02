# Tài Liệu Phát Triển (Developer Guide)

## 1. Kiến Trúc Tổng Thể

```text
React 19 SPA (Vite 8 + Tailwind CSS v4)
   │  HTTP JSON (Vite /api proxy ở dev, VITE_API_BASE_URL ở production)
   ▼
Flask 3.1 REST API (Blueprints: public, auth, staff, bql)
   │  SQLAlchemy 2.1 ORM
   ▼
Database (MySQL qua PyMySQL / PostgreSQL qua Psycopg 3 / SQLite cho pytest)
```

---

## 2. Thiết Kế Cơ Sở Dữ Liệu (12 Bảng)

Schema giữ nguyên 100% cấu trúc bảng và cột theo bản chuẩn `ktxdhhue.sql`:

| Bảng | Khóa chính | Vai trò |
| :--- | :--- | :--- |
| `KTX` | `MaKTX` | Danh mục khu ký túc xá |
| `LoaiPhong` | `MaLoai` | Loại phòng, đơn giá tháng (`Gia`), `SoLuongToiDa` |
| `Phong` | `MaPhong` | Phòng ở thuộc `KTX` và `LoaiPhong`, `TrangThai` (True: hoạt động, False: bảo trì) |
| `SinhVien` | `Id` | Hồ sơ sinh viên nội trú (`MaSinhVien`, CCCD, học tập, địa chỉ, gia đình) |
| `NhanVien` | `MaNhanVien` | Tài khoản quản trị (`VaiTro`: `1` = Nhân viên, `2` = BQL, `TrangThai`: True/False) |
| `dottuyen` | `madottuyen` | Đợt đăng ký tuyển sinh viên nội trú (`trangthai`: True đang mở) |
| `PhieuDangKy` | `MaPhieu` | Phiếu đăng ký (`TrangThai`: `0` Chờ duyệt, `1` Đã duyệt, `2` Từ chối) |
| `HopDong` | `MaHopDong` | Hợp đồng nội trú (`TrangThaiHopDong`, `TrangThaiTienCoc`) |
| `HoaDonPhong` | `MaHoaDon` | Hóa đơn tiền phòng theo hợp đồng & tháng/năm |
| `CauHinhDienNuoc` | `ID` | Bảng đơn giá điện (`GiaDien`) và nước (`GiaNuoc`) |
| `HoaDonDienNuoc` | `MaHoaDon` | Hóa đơn điện nước theo phòng, chỉ số tiêu thụ & đơn giá áp dụng |
| `ThongBao` | `MaThongBao` | Tin tức thông báo từ nhân viên / BQL |

### Quy ước trạng thái Hợp đồng & Tiền cọc (không cần thay đổi schema)
- `TrangThaiHopDong = True`, `TrangThaiTienCoc = False`: Hợp đồng hiệu lực, chưa đóng cọc.
- `TrangThaiHopDong = True`, `TrangThaiTienCoc = True`: Hợp đồng hiệu lực, đã đóng cọc.
- `TrangThaiHopDong = False`, `TrangThaiTienCoc = False`: Đã thanh lý & **hoàn trả tiền cọc**.
- `TrangThaiHopDong = False`, `TrangThaiTienCoc = True`: Đã thanh lý & **không hoàn tiền cọc** (giữ lại).

---

## 3. Đặc Tả REST API Endpoints

Tất cả endpoint trả về cấu trúc JSON thống nhất:
- Thành công: `{"status": "success", "message": "...", "data": ...}`
- Lỗi: `{"status": "error", "code": "...", "message": "..."}`

### Public / Sinh viên (`/api/public`) — Không yêu cầu JWT
- `GET /api/health`: Kiểm tra trạng thái backend & kết nối CSDL.
- `GET /api/public/dot-tuyen/active`: Đợt đăng ký đang mở.
- `GET /api/public/loai-phong`: Danh sách loại phòng & số chỗ trống.
- `GET /api/public/thong-bao?limit=20`: Danh sách thông báo công khai.
- `POST /api/public/dang-ky`: Nộp phiếu đăng ký (chỉ nhận khi có đợt mở).
- `GET /api/public/dang-ky/tra-cuu?msv=...`: Tra cứu trạng thái phiếu theo MSV.
- `GET /api/public/hoa-don-phong?msv=...` & `POST /api/public/hoa-don-phong/<id>/thanh-toan`
- `GET /api/public/hoa-don-dien-nuoc?ten_phong=...` & `POST /api/public/hoa-don-dien-nuoc/<id>/thanh-toan`
- `GET /api/public/tien-coc?msv=...` & `POST /api/public/tien-coc/<ma_hop_dong>/thanh-toan`

### Xác thực (`/api/auth`)
- `POST /api/auth/login`: Trả về JWT Bearer token + thông tin user.
- `POST /api/auth/logout`, `GET /api/auth/me`, `PUT /api/auth/me`, `PUT /api/auth/change-password`.

### Nhân viên (`/api/staff`) — Yêu cầu JWT (`VaiTro` 1 hoặc 2)
- Đợt tuyển: `GET / POST /api/staff/dot-tuyen`, `PATCH /api/staff/dot-tuyen/<id>/trang-thai`
- Phiếu đăng ký: `GET /api/staff/dang-ky`, `POST /api/staff/dang-ky/<id>/duyet`, `POST /api/staff/dang-ky/<id>/tu-choi`
- Sinh viên: `GET / POST /api/staff/sinh-vien`, `GET / PUT /api/staff/sinh-vien/<id>`
- Phòng & Hợp đồng & Cọc: `GET /api/staff/ktx`, `GET /api/staff/phong`, `GET / POST /api/staff/hop-dong`, `POST /api/staff/hop-dong/<id>/tien-coc`
- Hóa đơn: `GET / POST /api/staff/hoa-don-phong`, `POST /api/staff/hoa-don-phong/tao-hang-loat`, `POST /api/staff/hoa-don-phong/<id>/thanh-toan`, `GET / POST /api/staff/hoa-don-dien-nuoc`, `POST /api/staff/hoa-don-dien-nuoc/<id>/thanh-toan`
- Quá hạn & SMTP Email: `GET /api/staff/qua-han/tien-phong`, `POST /api/staff/qua-han/tien-phong/gui-email`, `GET /api/staff/qua-han/dien-nuoc`, `POST /api/staff/qua-han/dien-nuoc/gui-email`
- Thông báo: `GET / POST /api/staff/thong-bao`

### Ban Quản Lý (`/api/bql`) — Yêu cầu JWT (`VaiTro == 2`)
- `GET /api/bql/thong-ke`
- `GET / PUT /api/bql/gia-dien-nuoc`
- `GET / PUT /api/bql/loai-phong`, `PUT /api/bql/loai-phong/<ma_loai>`
- `GET / POST /api/bql/nhan-vien`, `PATCH /api/bql/nhan-vien/<id>/trang-thai`
- `PATCH /api/bql/phong/<ma_phong>/bao-tri`

---

## 4. Khởi Tạo Dữ Liệu & Chạy Kiểm Thử

```bash
# 1. Tạo dữ liệu mẫu (tài khoản mẫu, phòng, KTX, đợt tuyển, hóa đơn)
cd backend
python -m scripts.seed

# 2. Kiểm tra lint & test coverage (yêu cầu >= 60%)
ruff check .
pytest --cov=app --cov-report=term-missing

# 3. Kiểm tra Frontend
cd ../frontend
npm run lint
npm run build
```
