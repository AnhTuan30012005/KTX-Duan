import { useCallback, useState } from 'react'
import { Navigate, useOutletContext } from 'react-router-dom'
import {
  createStaffAccount,
  getStaffAccounts,
  toggleStaffAccountStatus,
} from '../../api/adminApi.js'
import { useAsyncData } from '../../hooks/useAsyncData.js'
import ConfirmDialog from '../common/ConfirmDialog.jsx'

const initialForm = {
  HoTen: '',
  SDT: '',
  email: '',
  SoCCCD: '',
  VaiTro: '1',
  TenTaiKhoan: '',
  MatKhau: '',
}

function AdminBqlStaffPage() {
  const { token, user } = useOutletContext()
  const [form, setForm] = useState(initialForm)
  const [creating, setCreating] = useState(false)
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')

  const [toggleTarget, setToggleTarget] = useState(null)
  const [toggling, setToggling] = useState(false)

  const fetcher = useCallback(
    async (signal) => {
      if (user?.VaiTro !== 2) return []
      return getStaffAccounts(token, signal)
    },
    [token, user?.VaiTro],
  )
  const { data: staffList, loading, error: loadError, reload } = useAsyncData(fetcher, [])

  if (user?.VaiTro !== 2) {
    return <Navigate to="/admin/ho-so-dang-ky" replace />
  }

  const error = actionError || loadError

  async function handleCreate(event) {
    event.preventDefault()
    setCreating(true)
    setActionError('')
    setNotice('')
    try {
      await createStaffAccount(token, {
        ...form,
        VaiTro: Number(form.VaiTro),
      })
      setNotice(`Đã tạo tài khoản ${form.TenTaiKhoan}.`)
      setForm(initialForm)
      reload()
    } catch (err) {
      setActionError(err.message || 'Không thể tạo tài khoản.')
    } finally {
      setCreating(false)
    }
  }

  async function handleConfirmToggle() {
    if (!toggleTarget) return
    setToggling(true)
    setActionError('')
    setNotice('')
    try {
      const nextStatus = !toggleTarget.TrangThai
      await toggleStaffAccountStatus(token, toggleTarget.MaNhanVien, nextStatus)
      setNotice(
        `Đã ${nextStatus ? 'mở khóa' : 'khóa'} tài khoản ${toggleTarget.TenTaiKhoan}.`,
      )
      setToggleTarget(null)
      reload()
    } catch (err) {
      setActionError(err.message || 'Không thể cập nhật trạng thái tài khoản.')
      setToggleTarget(null)
    } finally {
      setToggling(false)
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
            <h3>Thêm tài khoản nhân viên / BQL</h3>
          </div>
        </div>
        <form className="form-grid" onSubmit={handleCreate}>
          <div className="field-group">
            <label className="field-label" htmlFor="nv-hoten">Họ và tên *</label>
            <input
              id="nv-hoten"
              className="field-input"
              value={form.HoTen}
              onChange={(event) => setForm((p) => ({ ...p, HoTen: event.target.value }))}
              required
            />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="nv-sdt">Số điện thoại *</label>
            <input
              id="nv-sdt"
              className="field-input"
              maxLength={10}
              value={form.SDT}
              onChange={(event) => setForm((p) => ({ ...p, SDT: event.target.value }))}
              required
            />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="nv-email">Email</label>
            <input
              id="nv-email"
              type="email"
              className="field-input"
              value={form.email}
              onChange={(event) => setForm((p) => ({ ...p, email: event.target.value }))}
            />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="nv-cccd">Số CCCD *</label>
            <input
              id="nv-cccd"
              className="field-input"
              maxLength={12}
              value={form.SoCCCD}
              onChange={(event) => setForm((p) => ({ ...p, SoCCCD: event.target.value }))}
              required
            />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="nv-role">Vai trò *</label>
            <select
              id="nv-role"
              className="field-select"
              value={form.VaiTro}
              onChange={(event) => setForm((p) => ({ ...p, VaiTro: event.target.value }))}
            >
              <option value="1">Nhân viên</option>
              <option value="2">Ban Quản Lý</option>
            </select>
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="nv-user">Tên tài khoản *</label>
            <input
              id="nv-user"
              className="field-input"
              value={form.TenTaiKhoan}
              onChange={(event) => setForm((p) => ({ ...p, TenTaiKhoan: event.target.value }))}
              required
            />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="nv-pass">Mật khẩu (tối thiểu 6 ký tự) *</label>
            <input
              id="nv-pass"
              type="password"
              className="field-input"
              value={form.MatKhau}
              onChange={(event) => setForm((p) => ({ ...p, MatKhau: event.target.value }))}
              required
            />
          </div>
          <div className="field-group" style={{ justifyContent: 'flex-end', alignItems: 'flex-start' }}>
            <button type="submit" className="btn-primary" disabled={creating}>
              {creating ? 'Đang tạo...' : 'Thêm tài khoản'}
            </button>
          </div>
        </form>
      </section>

      <section className="surface-panel">
        <div className="section-head">
          <h3>Danh sách nhân viên ({staffList.length})</h3>
        </div>
        {loading ? (
          <div className="loading-state">Đang tải danh sách nhân viên...</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Mã NV</th>
                  <th scope="col">Họ tên / Tài khoản</th>
                  <th scope="col">Liên hệ</th>
                  <th scope="col">Vai trò</th>
                  <th scope="col">Trạng thái</th>
                  <th scope="col">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {staffList.map((nv) => {
                  const isSelf = nv.MaNhanVien === user.MaNhanVien
                  return (
                    <tr key={nv.MaNhanVien}>
                      <td className="num-cell">#{nv.MaNhanVien}</td>
                      <td>
                        <strong>{nv.HoTen}</strong>
                        <div style={{ fontSize: 12, color: 'var(--color-ktx-text-muted)' }}>
                          @{nv.TenTaiKhoan}
                        </div>
                      </td>
                      <td>
                        <div>{nv.SDT}</div>
                        <div style={{ fontSize: 12, color: 'var(--color-ktx-text-muted)' }}>
                          {nv.email || '—'}
                        </div>
                      </td>
                      <td>{nv.VaiTroLabel}</td>
                      <td>
                        <span className={`status-badge ${nv.TrangThai ? 'is-success' : 'is-danger'}`}>
                          {nv.TrangThai ? 'Hoạt động' : 'Đã khóa'}
                        </span>
                      </td>
                      <td>
                        {isSelf ? (
                          <span style={{ fontSize: 12, color: 'var(--color-ktx-text-muted)' }}>
                            Tài khoản hiện tại
                          </span>
                        ) : (
                          <button
                            type="button"
                            className={nv.TrangThai ? 'btn-danger btn-sm' : 'btn-primary btn-sm'}
                            onClick={() => setToggleTarget(nv)}
                          >
                            {nv.TrangThai ? 'Khóa tài khoản' : 'Mở khóa'}
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog
        isOpen={Boolean(toggleTarget)}
        title={toggleTarget?.TrangThai ? 'Khóa tài khoản nhân viên' : 'Mở khóa tài khoản nhân viên'}
        message={
          toggleTarget?.TrangThai
            ? `Nhân viên ${toggleTarget?.HoTen} (@${toggleTarget?.TenTaiKhoan}) sẽ không thể đăng nhập. Tiếp tục?`
            : `Cho phép tài khoản @${toggleTarget?.TenTaiKhoan} đăng nhập trở lại?`
        }
        isDanger={Boolean(toggleTarget?.TrangThai)}
        isSubmitting={toggling}
        onCancel={() => setToggleTarget(null)}
        onConfirm={handleConfirmToggle}
      />
    </div>
  )
}

export default AdminBqlStaffPage
