import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  getActiveRecruitmentRounds,
  getPublicNotifications,
  getPublicRoomTypes,
} from '../../api/publicApi.js'
import { formatDateTimeVi, formatVnd } from '../../utils/format.js'
import './StudentPages.css'

const quickServices = [
  {
    to: '/dang-ky-phong',
    title: 'Đăng ký phòng nội trú',
    desc: 'Điền phiếu đăng ký khi mở đợt tuyển và tra cứu kết quả duyệt bằng MSV.',
  },
  {
    to: '/thanh-toan-tien-phong',
    title: 'Thanh toán tiền phòng',
    desc: 'Nhập mã sinh viên để xem lịch sử hóa đơn phòng và thanh toán trực tuyến.',
  },
  {
    to: '/thanh-toan-dien-nuoc',
    title: 'Thanh toán điện nước',
    desc: 'Nhập tên phòng để kiểm tra chỉ số tiêu thụ, đơn giá và nộp tiền theo tháng.',
  },
  {
    to: '/thanh-toan-coc-noi-tru',
    title: 'Thanh toán cọc nội trú',
    desc: 'Kiểm tra hợp đồng đã duyệt và hoàn tất tiền cọc giữ chỗ bằng MSV.',
  },
]

function StudentOverview() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [roundsData, setRoundsData] = useState({ dang_mo: false, dot_tuyens: [] })
  const [roomTypes, setRoomTypes] = useState([])
  const [notifications, setNotifications] = useState([])

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    async function loadOverview() {
      setLoading(true)
      setError('')
      try {
        const [rounds, types, notices] = await Promise.all([
          getActiveRecruitmentRounds(controller.signal),
          getPublicRoomTypes(controller.signal),
          getPublicNotifications(8, controller.signal),
        ])
        if (!active) return
        setRoundsData(rounds)
        setRoomTypes(types)
        setNotifications(notices)
      } catch (err) {
        if (err?.name === 'AbortError' || !active) return
        setError(err.message || 'Không thể tải thông tin ký túc xá.')
      } finally {
        if (active) setLoading(false)
      }
    }

    loadOverview()
    return () => {
      active = false
      controller.abort()
    }
  }, [])

  const openRound = roundsData.dot_tuyens[0]

  return (
    <div className="student-page">
      <div className="page-head">
        <div>
          <p className="page-kicker">CỔNG DỊCH VỤ KHÔNG CẦN ĐĂNG NHẬP</p>
          <h2>Tổng quan ký túc xá</h2>
          <p className="page-lead">
            Theo dõi đợt đăng ký phòng, bảng giá loại phòng và thông báo chính thức từ Ký túc xá Đại học Huế.
          </p>
        </div>
        <Link className="btn-primary" to="/dang-ky-phong">
          {roundsData.dang_mo ? 'Đăng ký ở KTX ngay' : 'Tra cứu phiếu đăng ký'}
        </Link>
      </div>

      {error ? (
        <div className="banner-notice is-error" role="alert">
          <div className="banner-copy">
            <strong>Không tải được dữ liệu máy chủ</strong>
            <p>{error}</p>
          </div>
        </div>
      ) : null}

      {!loading && !error ? (
        <div className={`banner-notice ${roundsData.dang_mo ? 'is-open' : 'is-closed'}`}>
          <div className="banner-copy">
            <strong>
              {roundsData.dang_mo
                ? `Đang mở đợt đăng ký: ${openRound?.NamHoc || 'Đợt hiện tại'}`
                : 'Hiện tại chưa có đợt đăng ký KTX nào đang mở'}
            </strong>
            <p>
              {roundsData.dang_mo
                ? 'Sinh viên có thể điền phiếu đăng ký trực tuyến và theo dõi kết quả duyệt bằng mã sinh viên.'
                : 'Bạn vẫn có thể tra cứu trạng thái phiếu đã nộp hoặc thanh toán tiền phòng, điện nước, tiền cọc.'}
            </p>
          </div>
          <span className={`status-badge ${roundsData.dang_mo ? 'is-success' : 'is-warning'}`}>
            {roundsData.dang_mo ? 'Đang nhận hồ sơ' : 'Đang đóng đợt'}
          </span>
        </div>
      ) : null}

      <section aria-labelledby="quick-services-title">
        <div className="section-head">
          <div>
            <h3 id="quick-services-title">Dịch vụ sinh viên</h3>
            <p className="section-sub">Truy cập nhanh bằng mã sinh viên hoặc tên phòng</p>
          </div>
        </div>
        <div className="quick-links">
          {quickServices.map((item) => (
            <Link key={item.to} to={item.to} className="quick-link-item">
              <strong>{item.title}</strong>
              <span>{item.desc}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="surface-panel" aria-labelledby="room-types-title">
        <div className="section-head">
          <div>
            <h3 id="room-types-title">Mức phí & chỗ trống theo loại phòng</h3>
            <p className="section-sub">Đơn giá áp dụng theo tháng cho mỗi sinh viên</p>
          </div>
        </div>

        {loading ? (
          <div className="loading-state">Đang tải danh sách loại phòng...</div>
        ) : roomTypes.length === 0 ? (
          <div className="empty-state">Chưa có dữ liệu loại phòng trong hệ thống.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Loại phòng</th>
                  <th scope="col">Sức chứa tối đa</th>
                  <th scope="col">Số phòng hoạt động</th>
                  <th scope="col">Chỗ trống hiện tại</th>
                  <th scope="col">Giá phòng / tháng</th>
                </tr>
              </thead>
              <tbody>
                {roomTypes.map((lp) => (
                  <tr key={lp.MaLoai}>
                    <td><strong>{lp.TenLoaiPhong}</strong></td>
                    <td className="num-cell">{lp.SoLuongToiDa} sinh viên</td>
                    <td className="num-cell">{lp.SoPhongHoatDong} phòng</td>
                    <td className="num-cell">
                      <span className={`status-badge ${lp.SoChoTrong > 0 ? 'is-success' : 'is-neutral'}`}>
                        {lp.SoChoTrong} chỗ
                      </span>
                    </td>
                    <td className="num-cell"><strong>{formatVnd(lp.Gia)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="surface-panel" aria-labelledby="announcements-title">
        <div className="section-head">
          <div>
            <h3 id="announcements-title">Thông báo ký túc xá</h3>
            <p className="section-sub">Tin tức mới nhất từ Ban Quản Lý và Nhân viên KTX</p>
          </div>
        </div>

        {loading ? (
          <div className="loading-state">Đang tải thông báo...</div>
        ) : notifications.length === 0 ? (
          <div className="empty-state">Hiện chưa có thông báo mới nào.</div>
        ) : (
          <ul className="notice-list">
            {notifications.map((tb) => (
              <li key={tb.MaThongBao} className="notice-item">
                <div className="notice-meta">
                  <span>{formatDateTimeVi(tb.NgayDang)}</span>
                  <span>Người đăng: {tb.NguoiDang}</span>
                </div>
                <p className="notice-body">{tb.NoiDung}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

export default StudentOverview
