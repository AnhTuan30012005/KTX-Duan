import { useEffect, useState } from 'react'
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { getMyProfile, logoutStaff } from '../../api/adminApi.js'
import logo from '../../assets/Logo_Đại_học_Huế.svg.webp'
import {
  clearAuthSession,
  getStoredToken,
  getStoredUser,
  saveStoredUser,
} from '../../utils/authStorage.js'
import '../student/StudentPages.css'
import './AdminLayout.css'

const staffNav = [
  { to: '/admin/ho-so-dang-ky', label: 'Đăng ký & Đợt tuyển' },
  { to: '/admin/sinh-vien', label: 'Quản lý sinh viên' },
  { to: '/admin/phong-hop-dong', label: 'Phòng, Hợp đồng & Cọc' },
  { to: '/admin/hoa-don', label: 'Hóa đơn phòng & Điện nước' },
  { to: '/admin/qua-han', label: 'Lọc quá hạn & Email' },
  { to: '/admin/thong-bao', label: 'Đăng thông báo' },
]

const bqlNav = [
  { to: '/admin/bql/thong-ke', label: 'Thống kê KTX' },
  { to: '/admin/bql/gia-bao-tri', label: 'Đơn giá & Bảo trì' },
  { to: '/admin/bql/nhan-vien', label: 'Quản lý nhân viên' },
]

const accountNav = [{ to: '/admin/tai-khoan', label: 'Thông tin & Mật khẩu' }]

const routeTitles = {
  '/admin/ho-so-dang-ky': 'Xét duyệt đăng ký & Đợt tuyển',
  '/admin/sinh-vien': 'Quản lý sinh viên',
  '/admin/phong-hop-dong': 'Quản lý phòng, hợp đồng & tiền cọc',
  '/admin/hoa-don': 'Quản lý hóa đơn phòng & điện nước',
  '/admin/qua-han': 'Lọc quá hạn & Gửi email nhắc nợ',
  '/admin/thong-bao': 'Đăng thông báo ký túc xá',
  '/admin/bql/thong-ke': 'Thống kê vận hành ký túc xá',
  '/admin/bql/gia-bao-tri': 'Cấu hình đơn giá & Bảo trì phòng',
  '/admin/bql/nhan-vien': 'Quản lý tài khoản nhân viên',
  '/admin/tai-khoan': 'Tài khoản cá nhân',
}

function AdminLayout() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const token = getStoredToken()
  const [user, setUser] = useState(() => getStoredUser())

  useEffect(() => {
    if (!token) return undefined
    const controller = new AbortController()
    let active = true

    getMyProfile(token, controller.signal)
      .then((freshUser) => {
        if (!active) return
        setUser(freshUser)
        saveStoredUser(freshUser)
      })
      .catch((err) => {
        if (err?.name === 'AbortError' || !active) return
        if (err?.status === 401 || err?.status === 403) {
          clearAuthSession()
          navigate('/admin/login', { replace: true })
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [token, navigate])

  if (!token || !user) {
    return <Navigate to="/admin/login" replace />
  }

  const isBql = user.VaiTro === 2
  const pageTitle = routeTitles[pathname] || 'Quản trị ký túc xá'

  async function handleLogout() {
    try {
      await logoutStaff(token)
    } catch {
      // Stateless JWT logout
    } finally {
      clearAuthSession()
      navigate('/admin/login', { replace: true })
    }
  }

  return (
    <div className="admin-shell">
      <a className="skip-link" href="#admin-content">Bỏ qua điều hướng</a>
      <aside className="admin-rail" aria-label="Điều hướng quản trị KTX">
        <Link className="admin-brand" to="/admin/ho-so-dang-ky">
          <img src={logo} width="40" height="40" alt="Logo Đại học Huế" />
          <span className="admin-brand-copy">
            <strong>Ký túc xá ĐH Huế</strong>
            <small>{isBql ? 'BAN QUẢN LÝ' : 'NHÂN VIÊN KTX'}</small>
          </span>
        </Link>

        <div className="admin-nav-groups">
          <nav aria-label="Nghiệp vụ nhân viên">
            <p className="admin-nav-group-label">NGHIỆP VỤ NỘI TRÚ</p>
            <div className="admin-nav-list">
              {staffNav.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) => `admin-nav-link${isActive ? ' is-active' : ''}`}
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
          </nav>

          {isBql ? (
            <nav aria-label="Chức năng Ban Quản Lý">
              <p className="admin-nav-group-label">BAN QUẢN LÝ</p>
              <div className="admin-nav-list">
                {bqlNav.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) => `admin-nav-link${isActive ? ' is-active' : ''}`}
                  >
                    {item.label}
                  </NavLink>
                ))}
              </div>
            </nav>
          ) : null}

          <nav aria-label="Tài khoản">
            <p className="admin-nav-group-label">CÁ NHÂN</p>
            <div className="admin-nav-list">
              {accountNav.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) => `admin-nav-link${isActive ? ' is-active' : ''}`}
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
          </nav>
        </div>

        <div className="admin-rail-foot">
          <Link className="btn-secondary btn-sm" to="/tong-quan">
            Xem cổng sinh viên
          </Link>
        </div>
      </aside>

      <div className="admin-workspace">
        <header className="admin-header">
          <div className="admin-header-title">
            <span className="header-kicker">HỆ THỐNG QUẢN TRỊ NỘI TRÚ</span>
            <h1>{pageTitle}</h1>
          </div>

          <div className="admin-header-user">
            <div className="admin-user-meta">
              <strong>{user.HoTen}</strong>
              <span>{user.VaiTroLabel} · {user.TenTaiKhoan}</span>
            </div>
            <button type="button" className="btn-secondary btn-sm" onClick={handleLogout}>
              Đăng xuất
            </button>
          </div>
        </header>

        <main id="admin-content" className="admin-main" tabIndex="-1">
          <Outlet context={{ token, user, setUser }} />
        </main>
      </div>
    </div>
  )
}

export default AdminLayout
