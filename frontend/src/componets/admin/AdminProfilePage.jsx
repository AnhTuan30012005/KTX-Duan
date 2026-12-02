import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { changeMyPassword, updateMyProfile } from '../../api/adminApi.js'
import { saveStoredUser } from '../../utils/authStorage.js'

function AdminProfilePage() {
  const { token, user, setUser } = useOutletContext()
  const [profile, setProfile] = useState({
    HoTen: user?.HoTen || '',
    SDT: user?.SDT || '',
    email: user?.email || '',
    AnhDaiDien: user?.AnhDaiDien || '',
  })
  const [savingProfile, setSavingProfile] = useState(false)

  const [passwords, setPasswords] = useState({
    MatKhauCu: '',
    MatKhauMoi: '',
  })
  const [savingPw, setSavingPw] = useState(false)

  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function handleUpdateProfile(event) {
    event.preventDefault()
    setSavingProfile(true)
    setError('')
    setNotice('')
    try {
      const res = await updateMyProfile(token, profile)
      setUser(res.data)
      saveStoredUser(res.data)
      setNotice('Cập nhật thông tin cá nhân thành công.')
    } catch (err) {
      setError(err.message || 'Không thể cập nhật thông tin.')
    } finally {
      setSavingProfile(false)
    }
  }

  async function handleChangePassword(event) {
    event.preventDefault()
    setSavingPw(true)
    setError('')
    setNotice('')
    try {
      await changeMyPassword(token, passwords)
      setPasswords({ MatKhauCu: '', MatKhauMoi: '' })
      setNotice('Đổi mật khẩu thành công.')
    } catch (err) {
      setError(err.message || 'Không thể đổi mật khẩu.')
    } finally {
      setSavingPw(false)
    }
  }

  return (
    <div className="student-page">
      {error ? (
        <div className="banner-notice is-error" role="alert"><div className="banner-copy"><p>{error}</p></div></div>
      ) : null}
      {notice ? (
        <div className="banner-notice is-success" role="status"><div className="banner-copy"><p>{notice}</p></div></div>
      ) : null}

      <section className="surface-panel">
        <div className="section-head">
          <div>
            <h3>Thông tin tài khoản</h3>
            <p className="section-sub">Tài khoản: @{user?.TenTaiKhoan} · {user?.VaiTroLabel}</p>
          </div>
        </div>
        <form className="form-grid" onSubmit={handleUpdateProfile}>
          <div className="field-group">
            <label className="field-label" htmlFor="me-hoten">Họ và tên *</label>
            <input
              id="me-hoten"
              className="field-input"
              value={profile.HoTen}
              onChange={(event) => setProfile((p) => ({ ...p, HoTen: event.target.value }))}
              required
            />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="me-sdt">Số điện thoại *</label>
            <input
              id="me-sdt"
              className="field-input"
              maxLength={10}
              value={profile.SDT}
              onChange={(event) => setProfile((p) => ({ ...p, SDT: event.target.value }))}
              required
            />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="me-email">Email</label>
            <input
              id="me-email"
              type="email"
              className="field-input"
              value={profile.email}
              onChange={(event) => setProfile((p) => ({ ...p, email: event.target.value }))}
            />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="me-avatar">URL ảnh đại diện</label>
            <input
              id="me-avatar"
              className="field-input"
              value={profile.AnhDaiDien}
              onChange={(event) => setProfile((p) => ({ ...p, AnhDaiDien: event.target.value }))}
            />
          </div>
          <div className="field-group is-full" style={{ alignItems: 'flex-end' }}>
            <button type="submit" className="btn-primary" disabled={savingProfile}>
              {savingProfile ? 'Đang lưu...' : 'Lưu thông tin cá nhân'}
            </button>
          </div>
        </form>
      </section>

      <section className="surface-panel">
        <div className="section-head">
          <h3>Đổi mật khẩu</h3>
        </div>
        <form className="lookup-form" onSubmit={handleChangePassword}>
          <div className="field-group" style={{ width: 240 }}>
            <label className="field-label" htmlFor="pw-old">Mật khẩu hiện tại *</label>
            <input
              id="pw-old"
              type="password"
              className="field-input"
              value={passwords.MatKhauCu}
              onChange={(event) => setPasswords((p) => ({ ...p, MatKhauCu: event.target.value }))}
              required
            />
          </div>
          <div className="field-group" style={{ width: 240 }}>
            <label className="field-label" htmlFor="pw-new">Mật khẩu mới *</label>
            <input
              id="pw-new"
              type="password"
              className="field-input"
              value={passwords.MatKhauMoi}
              onChange={(event) => setPasswords((p) => ({ ...p, MatKhauMoi: event.target.value }))}
              required
            />
          </div>
          <button type="submit" className="btn-primary" disabled={savingPw}>
            {savingPw ? 'Đang đổi...' : 'Đổi mật khẩu'}
          </button>
        </form>
      </section>
    </div>
  )
}

export default AdminProfilePage
