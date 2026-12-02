import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { loginStaff } from '../../api/adminApi.js'
import logo from '../../assets/Logo_Đại_học_Huế.svg.webp'
import { getStoredToken, getStoredUser, saveAuthSession } from '../../utils/authStorage.js'
import '../student/StudentPages.css'
import '../layout/AdminLayout.css'

function AdminLoginPage() {
  const navigate = useNavigate()
  const existingToken = getStoredToken()
  const existingUser = getStoredUser()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  if (existingToken && existingUser) {
    return (
      <Navigate
        to={existingUser.VaiTro === 2 ? '/admin/bql/thong-ke' : '/admin/ho-so-dang-ky'}
        replace
      />
    )
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    if (!username.trim() || !password) {
      setError('Vui lòng nhập đầy đủ tên tài khoản và mật khẩu.')
      return
    }
    setSubmitting(true)
    try {
      const data = await loginStaff({ TenTaiKhoan: username.trim(), MatKhau: password })
      saveAuthSession(data.access_token, data.user)
      navigate(
        data.user.VaiTro === 2 ? '/admin/bql/thong-ke' : '/admin/ho-so-dang-ky',
        { replace: true },
      )
    } catch (err) {
      setError(err.message || 'Đăng nhập thất bại.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="admin-login-shell">
      <div className="admin-login-card">
        <div className="admin-login-brand">
          <img src={logo} width="44" height="44" alt="Logo Đại học Huế" />
          <div>
            <strong style={{ display: 'block', fontSize: 15, color: 'var(--color-ktx-text)' }}>
              Ký túc xá Đại học Huế
            </strong>
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-ktx-accent)' }}>
              CỔNG CÁN BỘ & BAN QUẢN LÝ
            </span>
          </div>
        </div>

        <h1 style={{ margin: '0 0 6px', fontSize: 20, color: 'var(--color-ktx-primary)' }}>
          Đăng nhập hệ thống
        </h1>
        <p style={{ margin: '0 0 20px', fontSize: 13, color: 'var(--color-ktx-text-muted)' }}>
          Dành cho Nhân viên văn phòng và Ban Quản Lý ký túc xá.
        </p>

        <form className="form-stack" style={{ gap: 16 }} onSubmit={handleSubmit}>
          <div className="field-group">
            <label className="field-label" htmlFor="login-username">Tên tài khoản</label>
            <input
              id="login-username"
              className="field-input"
              autoComplete="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              required
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="login-password">Mật khẩu</label>
            <input
              id="login-password"
              type="password"
              className="field-input"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>

          {error ? (
            <div className="banner-notice is-error" role="alert">
              <div className="banner-copy">
                <p>{error}</p>
              </div>
            </div>
          ) : null}

          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? 'Đang xác thực...' : 'Đăng nhập'}
          </button>
        </form>

        <div
          style={{
            marginTop: 20,
            paddingTop: 14,
            borderTop: '1px solid var(--color-ktx-border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: 12,
          }}
        >
          <Link to="/" style={{ color: 'var(--color-ktx-primary)', textDecoration: 'none' }}>
            ← Về trang chủ
          </Link>
          <Link to="/tong-quan" style={{ color: 'var(--color-ktx-text-muted)', textDecoration: 'none' }}>
            Cổng sinh viên
          </Link>
        </div>
      </div>
    </div>
  )
}

export default AdminLoginPage
