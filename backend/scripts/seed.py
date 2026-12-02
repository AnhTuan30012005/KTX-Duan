from datetime import UTC, date, datetime
from decimal import Decimal

from werkzeug.security import generate_password_hash

from app import create_app
from app.core.constants import PHIEU_CHO_DUYET, VAI_TRO_BQL, VAI_TRO_NHAN_VIEN
from app.extensions import db
from app.models import (
    KTX,
    CauHinhDienNuoc,
    DotTuyen,
    HoaDonDienNuoc,
    HoaDonPhong,
    HopDong,
    LoaiPhong,
    NhanVien,
    PhieuDangKy,
    Phong,
    SinhVien,
    ThongBao,
)


def seed_demo_data() -> None:
    """Khởi tạo dữ liệu mẫu phát triển (idempotent)."""
    db.create_all()

    if NhanVien.query.first() is None:
        bql = NhanVien(
            HoTen="Nguyễn Văn Quản Lý",
            SDT="0901000001",
            email="bql.ktx@hueuni.edu.vn",
            SoCCCD="046090000001",
            VaiTro=VAI_TRO_BQL,
            TrangThai=True,
            TenTaiKhoan="bql_ktx",
            MatKhau=generate_password_hash("BqlKtx@2026"),
        )
        nv = NhanVien(
            HoTen="Trần Thị Nhân Viên",
            SDT="0901000002",
            email="nhanvien.ktx@hueuni.edu.vn",
            SoCCCD="046090000002",
            VaiTro=VAI_TRO_NHAN_VIEN,
            TrangThai=True,
            TenTaiKhoan="nv_ktx",
            MatKhau=generate_password_hash("NvKtx@2026"),
        )
        db.session.add_all([bql, nv])
        db.session.flush()
    else:
        bql = NhanVien.query.filter_by(VaiTro=VAI_TRO_BQL).first() or NhanVien.query.first()
        nv = NhanVien.query.filter_by(VaiTro=VAI_TRO_NHAN_VIEN).first() or bql

    if KTX.query.first() is None:
        ktx_a = KTX(TenKTX="KTX Trường Bia - Khu A")
        ktx_b = KTX(TenKTX="KTX Tây Lộc - Khu B")
        db.session.add_all([ktx_a, ktx_b])
        db.session.flush()
    else:
        ktx_a = KTX.query.first()
        ktx_b = KTX.query.order_by(KTX.MaKTX.desc()).first()

    if LoaiPhong.query.first() is None:
        lp4 = LoaiPhong(TenLoaiPhong="Phòng 4 giường dịch vụ", Gia=450_000, SoLuongToiDa=4)
        lp6 = LoaiPhong(TenLoaiPhong="Phòng 6 giường tiêu chuẩn", Gia=300_000, SoLuongToiDa=6)
        lp8 = LoaiPhong(TenLoaiPhong="Phòng 8 giường tiêu chuẩn", Gia=200_000, SoLuongToiDa=8)
        db.session.add_all([lp4, lp6, lp8])
        db.session.flush()
    else:
        lp4 = LoaiPhong.query.order_by(LoaiPhong.MaLoai.asc()).first()
        lp6 = LoaiPhong.query.order_by(LoaiPhong.MaLoai.asc()).offset(1).first() or lp4

    if Phong.query.first() is None:
        p101 = Phong(TenPhong="A101", MaKTX=ktx_a.MaKTX, MaLoai=lp4.MaLoai, TrangThai=True)
        p102 = Phong(TenPhong="A102", MaKTX=ktx_a.MaKTX, MaLoai=lp6.MaLoai, TrangThai=True)
        p201 = Phong(TenPhong="B201", MaKTX=ktx_b.MaKTX, MaLoai=lp6.MaLoai, TrangThai=True)
        db.session.add_all([p101, p102, p201])
        db.session.flush()
    else:
        p101 = Phong.query.first()

    if CauHinhDienNuoc.query.first() is None:
        cfg = CauHinhDienNuoc(GiaDien=3_500, GiaNuoc=12_000)
        db.session.add(cfg)
        db.session.flush()
    else:
        cfg = CauHinhDienNuoc.query.order_by(CauHinhDienNuoc.ID.desc()).first()

    if DotTuyen.query.first() is None:
        dot = DotTuyen(namhoc="2026-2027 (Học kỳ 1)", trangthai=True)
        db.session.add(dot)
        db.session.flush()
    else:
        dot = DotTuyen.query.order_by(DotTuyen.madottuyen.desc()).first()

    if SinhVien.query.first() is None:
        sv_demo = SinhVien(
            MaSinhVien="23T1080089",
            HoTen="Nguyễn Anh Tuấn",
            NgaySinh=date(2005, 1, 30),
            SDT="0912345678",
            email="anhtuan30012005@gmail.com",
            Khoa="Công nghệ thông tin",
            Lop="K47-CNTT",
            Nganh="Kỹ thuật phần mềm",
            QuocGia="Việt Nam",
            Tinh="Thừa Thiên Huế",
            Phuong="Phú Hội",
            SoNha="42 Nguyễn Khánh Toàn",
            SoCCCD="046205000089",
            GioiTinh=True,
            Truong="Trường Đại học Khoa học",
        )
        sv_cho = SinhVien(
            MaSinhVien="23T1080099",
            HoTen="Lê Minh Hoàng",
            NgaySinh=date(2005, 5, 12),
            SDT="0987654321",
            email="hoang.demo@hueuni.edu.vn",
            Khoa="Toán học",
            Lop="K47-Toán",
            Nganh="Toán ứng dụng",
            QuocGia="Việt Nam",
            Tinh="Quảng Trị",
            Phuong="Phường 1",
            SoNha="15 Hùng Vương",
            SoCCCD="045205000099",
            GioiTinh=True,
            Truong="Trường Đại học Khoa học",
        )
        db.session.add_all([sv_demo, sv_cho])
        db.session.flush()

        hd = HopDong(
            IdSinhVien=sv_demo.Id,
            TrangThaiTienCoc=False,
            MaPhong=p101.MaPhong,
            NgayLap=datetime.now(UTC).replace(tzinfo=None),
            MaNhanVien=nv.MaNhanVien,
            TrangThaiHopDong=True,
        )
        db.session.add(hd)
        db.session.flush()

        db.session.add(
            HoaDonPhong(
                MaHopDong=hd.MaHopDong,
                Thang=11,
                Nam=2026,
                TrangThai=False,
            )
        )
        db.session.add(
            HoaDonDienNuoc(
                MaPhong=p101.MaPhong,
                ChiSoDien=120,
                ChiSoNuoc=Decimal("10.50"),
                MaNhanVien=nv.MaNhanVien,
                MaCauHinhDienNuoc=cfg.ID,
                Thang=11,
                Nam=2026,
                TrangThai=False,
            )
        )
        db.session.add(
            PhieuDangKy(
                IdSinhVien=sv_cho.Id,
                TrangThai=PHIEU_CHO_DUYET,
                NgayLap=datetime.now(UTC).replace(tzinfo=None),
                MaDotDangKy=dot.madottuyen,
                MaLoaiPhong=lp4.MaLoai,
            )
        )

    if ThongBao.query.first() is None:
        db.session.add_all(
            [
                ThongBao(
                    NoiDung="Mở đợt đăng ký nội trú học kỳ 1 năm học 2026-2027 tại các khu KTX.",
                    MaNhanVien=bql.MaNhanVien,
                ),
                ThongBao(
                    NoiDung=(
                        "Sinh viên vui lòng kiểm tra và thanh toán hóa đơn điện nước "
                        "trước ngày 15 hàng tháng."
                    ),
                    MaNhanVien=nv.MaNhanVien,
                ),
            ]
        )

    db.session.commit()


if __name__ == "__main__":
    app = create_app()
    with app.app_context():
        seed_demo_data()
        print("Khởi tạo dữ liệu mẫu KTX thành công!")
