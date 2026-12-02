import { useCallback, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  getOverdueRoomInvoices,
  getOverdueUtilityInvoices,
  sendOverdueRoomEmails,
  sendOverdueUtilityEmails,
} from '../../api/adminApi.js'
import { useAsyncData } from '../../hooks/useAsyncData.js'
import { formatVnd } from '../../utils/format.js'
import ConfirmDialog from '../common/ConfirmDialog.jsx'

function getInitialCutoff() {
  const d = new Date()
  return { month: d.getMonth() + 1, year: d.getFullYear() }
}

function AdminOverduePage() {
  const { token } = useOutletContext()
  const [cutoffMonth, setCutoffMonth] = useState(() => String(getInitialCutoff().month))
  const [cutoffYear, setCutoffYear] = useState(() => String(getInitialCutoff().year))
  const [appliedFilter, setAppliedFilter] = useState(() => {
    const c = getInitialCutoff()
    return { thang: c.month, nam: c.year }
  })

  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const [emailConfirm, setEmailConfirm] = useState(null)
  const [sendingEmail, setSendingEmail] = useState(false)

  const fetcher = useCallback(
    async (signal) => {
      const [overdueRoom, overdueUtility] = await Promise.all([
        getOverdueRoomInvoices(token, appliedFilter, signal),
        getOverdueUtilityInvoices(token, appliedFilter, signal),
      ])
      return { overdueRoom, overdueUtility }
    },
    [token, appliedFilter],
  )

  const { data, loading, error: loadError } = useAsyncData(fetcher, {
    overdueRoom: [],
    overdueUtility: [],
  })

  const { overdueRoom, overdueUtility } = data
  const error = actionError || loadError

  async function handleConfirmSendEmail() {
    if (!emailConfirm) return
    setSendingEmail(true)
    setActionError('')
    setNotice('')
    try {
      const payload = { Thang: appliedFilter.thang, Nam: appliedFilter.nam }
      const res =
        emailConfirm === 'room'
          ? await sendOverdueRoomEmails(token, payload)
          : await sendOverdueUtilityEmails(token, payload)
      setNotice(
        `Đã gửi ${res.data.SoEmailDaGui} email nhắc nợ thành công (${res.data.DanhSachEmail.join(', ') || 'không có người nhận'}).`,
      )
      setEmailConfirm(null)
    } catch (err) {
      setActionError(err.message || 'Gửi email thất bại.')
      setEmailConfirm(null)
    } finally {
      setSendingEmail(false)
    }
  }

  return (
    <div className="student-page">
      <section className="surface-panel">
        <div className="section-head">
          <div>
            <h3>Mốc lọc hóa đơn chưa thanh toán (quá hạn)</h3>
            <p className="section-sub">Lọc các hóa đơn chưa thu tính đến hết tháng/năm được chọn</p>
          </div>
        </div>
        <form
          className="lookup-form"
          onSubmit={(event) => {
            event.preventDefault()
            setAppliedFilter({ thang: Number(cutoffMonth), nam: Number(cutoffYear) })
          }}
        >
          <div className="field-group" style={{ width: 120 }}>
            <label className="field-label" htmlFor="ov-month">Đến tháng</label>
            <input
              id="ov-month"
              type="number"
              min={1}
              max={12}
              className="field-input"
              value={cutoffMonth}
              onChange={(event) => setCutoffMonth(event.target.value)}
              required
            />
          </div>
          <div className="field-group" style={{ width: 130 }}>
            <label className="field-label" htmlFor="ov-year">Năm</label>
            <input
              id="ov-year"
              type="number"
              min={2000}
              max={2100}
              className="field-input"
              value={cutoffYear}
              onChange={(event) => setCutoffYear(event.target.value)}
              required
            />
          </div>
          <button type="submit" className="btn-primary">Lọc quá hạn</button>
        </form>
      </section>

      {error ? (
        <div className="banner-notice is-error" role="alert"><div className="banner-copy"><p>{error}</p></div></div>
      ) : null}
      {notice ? (
        <div className="banner-notice is-success" role="status"><div className="banner-copy"><p>{notice}</p></div></div>
      ) : null}

      <section className="surface-panel">
        <div className="section-head">
          <div>
            <h3>1. Sinh viên quá hạn tiền phòng ({overdueRoom.length})</h3>
            <p className="section-sub">Gửi email nhắc trực tiếp tới từng sinh viên có hóa đơn phòng chưa đóng</p>
          </div>
          <button
            type="button"
            className="btn-primary"
            disabled={overdueRoom.length === 0}
            onClick={() => setEmailConfirm('room')}
          >
            Gửi email nhắc tiền phòng
          </button>
        </div>

        {loading ? (
          <div className="loading-state">Đang lọc danh sách quá hạn...</div>
        ) : overdueRoom.length === 0 ? (
          <div className="empty-state">Không có sinh viên nào quá hạn tiền phòng theo mốc lọc.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">MSV</th>
                  <th scope="col">Họ tên / Email</th>
                  <th scope="col">Phòng</th>
                  <th scope="col">Kỳ</th>
                  <th scope="col">Số tiền nợ</th>
                </tr>
              </thead>
              <tbody>
                {overdueRoom.map((item) => (
                  <tr key={item.MaHoaDon}>
                    <td className="num-cell"><strong>{item.MaSinhVien}</strong></td>
                    <td>
                      <strong>{item.HoTen}</strong>
                      <div style={{ fontSize: 12, color: 'var(--color-ktx-text-muted)' }}>
                        {item.email} · {item.SDT}
                      </div>
                    </td>
                    <td>{item.TenPhong}</td>
                    <td className="num-cell">{item.Thang}/{item.Nam}</td>
                    <td className="num-cell"><strong>{formatVnd(item.SoTien)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="surface-panel">
        <div className="section-head">
          <div>
            <h3>2. Phòng quá hạn tiền điện nước ({overdueUtility.length})</h3>
            <p className="section-sub">Gửi email tới toàn bộ sinh viên đang ở trong các phòng quá hạn điện nước</p>
          </div>
          <button
            type="button"
            className="btn-primary"
            disabled={overdueUtility.length === 0}
            onClick={() => setEmailConfirm('utility')}
          >
            Gửi email nhắc phòng quá hạn ĐN
          </button>
        </div>

        {loading ? (
          <div className="loading-state">Đang lọc phòng quá hạn điện nước...</div>
        ) : overdueUtility.length === 0 ? (
          <div className="empty-state">Không có phòng nào quá hạn điện nước theo mốc lọc.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Phòng</th>
                  <th scope="col">Kỳ</th>
                  <th scope="col">Số tiền nợ</th>
                  <th scope="col">Sinh viên nhận email trong phòng</th>
                </tr>
              </thead>
              <tbody>
                {overdueUtility.map((item) => (
                  <tr key={item.MaHoaDon}>
                    <td><strong>{item.TenPhong}</strong></td>
                    <td className="num-cell">{item.Thang}/{item.Nam}</td>
                    <td className="num-cell"><strong>{formatVnd(item.TongTien)}</strong></td>
                    <td>
                      {item.SinhVienTrongPhong.length === 0 ? (
                        <span style={{ color: 'var(--color-ktx-text-muted)' }}>Chưa có SV đang ở</span>
                      ) : (
                        item.SinhVienTrongPhong.map((sv) => (
                          <div key={sv.MaSinhVien} style={{ fontSize: 12 }}>
                            {sv.HoTen} ({sv.MaSinhVien}) — {sv.email}
                          </div>
                        ))
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog
        isOpen={Boolean(emailConfirm)}
        title="Xác nhận gửi email nhắc nợ qua SMTP"
        message={
          emailConfirm === 'room'
            ? `Hệ thống sẽ gửi email qua máy chủ SMTP tới các sinh viên có hóa đơn phòng quá hạn (tính đến ${appliedFilter.thang}/${appliedFilter.nam}). Tiếp tục?`
            : `Hệ thống sẽ gửi email qua máy chủ SMTP tới toàn bộ sinh viên đang ở trong các phòng quá hạn điện nước (tính đến ${appliedFilter.thang}/${appliedFilter.nam}). Tiếp tục?`
        }
        confirmLabel="Gửi email ngay"
        isSubmitting={sendingEmail}
        onCancel={() => setEmailConfirm(null)}
        onConfirm={handleConfirmSendEmail}
      />
    </div>
  )
}

export default AdminOverduePage
