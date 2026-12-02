import { useCallback, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { createStudent, getStudents, updateStudent } from '../../api/adminApi.js'
import { useAsyncData } from '../../hooks/useAsyncData.js'
import { formatDateVi } from '../../utils/format.js'

const emptyStudent = {
  MaSinhVien: '',
  HoTen: '',
  NgaySinh: '',
  GioiTinh: 'true',
  SoCCCD: '',
  SDT: '',
  email: '',
  Truong: '',
  Khoa: '',
  Nganh: '',
  Lop: '',
  QuocGia: 'Việt Nam',
  Tinh: '',
  Phuong: '',
  SoNha: '',
  TenCha: '',
  SDTCha: '',
  TenMe: '',
  SDTMe: '',
}

function AdminStudentsPage() {
  const { token } = useOutletContext()
  const [search, setSearch] = useState('')
  const [submittedQuery, setSubmittedQuery] = useState('')

  const [editingId, setEditingId] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(emptyStudent)
  const [saving, setSaving] = useState(false)
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')

  const fetcher = useCallback(
    (signal) => getStudents(token, submittedQuery, signal),
    [token, submittedQuery],
  )
  const { data: students, loading, error: loadError, reload } = useAsyncData(fetcher, [])
  const error = actionError || loadError

  function startCreate() {
    setEditingId(null)
    setForm(emptyStudent)
    setShowForm(true)
    setActionError('')
    setNotice('')
  }

  function startEdit(sv) {
    setEditingId(sv.Id)
    setForm({
      MaSinhVien: sv.MaSinhVien || '',
      HoTen: sv.HoTen || '',
      NgaySinh: sv.NgaySinh || '',
      GioiTinh: sv.GioiTinh ? 'true' : 'false',
      SoCCCD: sv.SoCCCD || '',
      SDT: sv.SDT || '',
      email: sv.email || '',
      Truong: sv.Truong || '',
      Khoa: sv.Khoa || '',
      Nganh: sv.Nganh || '',
      Lop: sv.Lop || '',
      QuocGia: sv.QuocGia || 'Việt Nam',
      Tinh: sv.Tinh || '',
      Phuong: sv.Phuong || '',
      SoNha: sv.SoNha || '',
      TenCha: sv.TenCha || '',
      SDTCha: sv.SDTCha || '',
      TenMe: sv.TenMe || '',
      SDTMe: sv.SDTMe || '',
    })
    setShowForm(true)
    setActionError('')
    setNotice('')
  }

  async function handleSave(event) {
    event.preventDefault()
    setSaving(true)
    setActionError('')
    setNotice('')
    try {
      const payload = { ...form, GioiTinh: form.GioiTinh === 'true' }
      if (editingId) {
        await updateStudent(token, editingId, payload)
        setNotice(`Đã cập nhật hồ sơ sinh viên ${form.MaSinhVien}.`)
      } else {
        await createStudent(token, payload)
        setNotice(`Đã thêm sinh viên ${form.MaSinhVien}.`)
      }
      setShowForm(false)
      reload()
    } catch (err) {
      setActionError(err.message || 'Không thể lưu thông tin sinh viên.')
    } finally {
      setSaving(false)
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
            <h3>Danh sách sinh viên nội trú</h3>
            <p className="section-sub">Tìm theo MSV, họ tên, lớp hoặc số CCCD</p>
          </div>
          <button type="button" className="btn-primary" onClick={startCreate}>
            Thêm sinh viên mới
          </button>
        </div>

        <form
          className="lookup-form"
          style={{ marginBottom: 18 }}
          onSubmit={(event) => {
            event.preventDefault()
            setSubmittedQuery(search.trim())
          }}
        >
          <div className="field-group lookup-field">
            <label className="field-label" htmlFor="student-search">Tìm kiếm</label>
            <input
              id="student-search"
              className="field-input"
              placeholder="Nhập MSV, họ tên, CCCD..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <button type="submit" className="btn-secondary">Tìm kiếm</button>
        </form>

        {showForm ? (
          <form
            className="form-stack"
            style={{
              marginBottom: 22,
              padding: 18,
              border: '1px solid var(--color-ktx-border)',
              borderRadius: 8,
              background: '#f8fafc',
            }}
            onSubmit={handleSave}
          >
            <div className="section-head" style={{ marginBottom: 4 }}>
              <h3>{editingId ? 'Cập nhật hồ sơ sinh viên' : 'Thêm sinh viên mới'}</h3>
              <button type="button" className="btn-ghost btn-sm" onClick={() => setShowForm(false)}>
                Đóng biểu mẫu
              </button>
            </div>
            <div className="form-grid">
              {[
                ['MaSinhVien', 'Mã sinh viên *', 10],
                ['HoTen', 'Họ và tên *', 100],
                ['SoCCCD', 'Số CCCD (12 số) *', 12],
                ['SDT', 'Số điện thoại *', 10],
                ['email', 'Email *', 100],
                ['Truong', 'Trường thành viên *', 100],
                ['Khoa', 'Khoa *', 100],
                ['Nganh', 'Ngành *', 50],
                ['Lop', 'Lớp *', 50],
                ['QuocGia', 'Quốc gia *', 50],
                ['Tinh', 'Tỉnh / Thành phố *', 50],
                ['Phuong', 'Phường / Xã *', 50],
                ['SoNha', 'Số nhà / Đường *', 60],
              ].map(([name, label, maxLength]) => (
                <div key={name} className="field-group">
                  <label className="field-label" htmlFor={`sv-${name}`}>{label}</label>
                  <input
                    id={`sv-${name}`}
                    className="field-input"
                    maxLength={maxLength}
                    value={form[name]}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, [name]: event.target.value }))
                    }
                    required
                  />
                </div>
              ))}
              <div className="field-group">
                <label className="field-label" htmlFor="sv-NgaySinh">Ngày sinh *</label>
                <input
                  id="sv-NgaySinh"
                  type="date"
                  className="field-input"
                  value={form.NgaySinh}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, NgaySinh: event.target.value }))
                  }
                  required
                />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="sv-GioiTinh">Giới tính *</label>
                <select
                  id="sv-GioiTinh"
                  className="field-select"
                  value={form.GioiTinh}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, GioiTinh: event.target.value }))
                  }
                >
                  <option value="true">Nam</option>
                  <option value="false">Nữ</option>
                </select>
              </div>
            </div>
            <div className="form-actions">
              <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>
                Hủy
              </button>
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? 'Đang lưu...' : 'Lưu thông tin'}
              </button>
            </div>
          </form>
        ) : null}

        {loading ? (
          <div className="loading-state">Đang tải danh sách sinh viên...</div>
        ) : students.length === 0 ? (
          <div className="empty-state">Chưa có sinh viên nào khớp tiêu chí tìm kiếm.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">MSV</th>
                  <th scope="col">Họ và tên</th>
                  <th scope="col">Ngày sinh</th>
                  <th scope="col">Liên hệ</th>
                  <th scope="col">Trường / Lớp</th>
                  <th scope="col">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {students.map((sv) => (
                  <tr key={sv.Id}>
                    <td className="num-cell"><strong>{sv.MaSinhVien}</strong></td>
                    <td>
                      <strong>{sv.HoTen}</strong>
                      <div style={{ fontSize: 12, color: 'var(--color-ktx-text-muted)' }}>
                        {sv.GioiTinh ? 'Nam' : 'Nữ'} · CCCD: {sv.SoCCCD}
                      </div>
                    </td>
                    <td className="num-cell">{formatDateVi(sv.NgaySinh)}</td>
                    <td>
                      <div>{sv.SDT}</div>
                      <div style={{ fontSize: 12, color: 'var(--color-ktx-text-muted)' }}>{sv.email}</div>
                    </td>
                    <td>
                      <div>{sv.Truong}</div>
                      <div style={{ fontSize: 12, color: 'var(--color-ktx-text-muted)' }}>
                        {sv.Khoa} · {sv.Lop}
                      </div>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn-secondary btn-sm"
                        onClick={() => startEdit(sv)}
                      >
                        Chỉnh sửa
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

export default AdminStudentsPage
