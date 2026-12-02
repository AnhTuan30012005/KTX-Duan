import { useCallback, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { createStaffNotification, getStaffNotifications } from '../../api/adminApi.js'
import { useAsyncData } from '../../hooks/useAsyncData.js'
import { formatDateTimeVi } from '../../utils/format.js'

function AdminNotificationsPage() {
  const { token } = useOutletContext()
  const [content, setContent] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')

  const fetcher = useCallback((signal) => getStaffNotifications(token, signal), [token])
  const { data: items, loading, error: loadError, reload } = useAsyncData(fetcher, [])
  const error = actionError || loadError

  async function handlePublish(event) {
    event.preventDefault()
    if (!content.trim()) return
    setSubmitting(true)
    setActionError('')
    setNotice('')
    try {
      await createStaffNotification(token, content.trim())
      setContent('')
      setNotice('Đã đăng thông báo mới lên cổng sinh viên.')
      reload()
    } catch (err) {
      setActionError(err.message || 'Không thể đăng thông báo.')
    } finally {
      setSubmitting(false)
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
            <h3>Đăng thông báo mới</h3>
            <p className="section-sub">Thông báo sẽ hiển thị công khai trên trang Tổng quan sinh viên</p>
          </div>
        </div>
        <form className="form-stack" style={{ gap: 14 }} onSubmit={handlePublish}>
          <div className="field-group">
            <label className="field-label" htmlFor="tb-content">Nội dung thông báo *</label>
            <textarea
              id="tb-content"
              rows={4}
              className="field-input"
              style={{ minHeight: 110, resize: 'vertical' }}
              placeholder="Nhập thông báo gửi sinh viên..."
              value={content}
              onChange={(event) => setContent(event.target.value)}
              required
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Đang đăng...' : 'Đăng thông báo'}
            </button>
          </div>
        </form>
      </section>

      <section className="surface-panel">
        <div className="section-head">
          <h3>Lịch sử thông báo ({items.length})</h3>
        </div>
        {loading ? (
          <div className="loading-state">Đang tải thông báo...</div>
        ) : items.length === 0 ? (
          <div className="empty-state">Chưa có thông báo nào được đăng.</div>
        ) : (
          <ul className="notice-list">
            {items.map((tb) => (
              <li key={tb.MaThongBao} className="notice-item">
                <div className="notice-meta">
                  <span>#{tb.MaThongBao}</span>
                  <span>{formatDateTimeVi(tb.NgayDang)}</span>
                  <span>Người đăng: {tb.NguoiDang || '—'}</span>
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

export default AdminNotificationsPage
