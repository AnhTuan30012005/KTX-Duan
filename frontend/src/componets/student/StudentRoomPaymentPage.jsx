import { useState } from 'react'
import { getRoomInvoicesByMsv, payRoomInvoice } from '../../api/publicApi.js'
import { useQueryLookup } from '../../hooks/useQueryLookup.js'
import { formatVnd } from '../../utils/format.js'
import PaymentModal from './PaymentModal.jsx'
import './StudentPages.css'

function StudentRoomPaymentPage() {
  const {
    inputValue: msvInput,
    setInputValue: setMsvInput,
    loading,
    error,
    successMsg,
    setSuccessMsg,
    result,
    setResult,
    submitLookup,
  } = useQueryLookup('msv', getRoomInvoicesByMsv, 'Vui lòng nhập mã sinh viên.')

  const [selectedInvoice, setSelectedInvoice] = useState(null)
  const [paying, setPaying] = useState(false)
  const [payError, setPayError] = useState('')

  async function handleConfirmPayment(method) {
    if (!selectedInvoice || !result?.SinhVien?.MaSinhVien) return
    setPaying(true)
    setPayError('')
    try {
      const res = await payRoomInvoice(selectedInvoice.MaHoaDon, {
        MaSinhVien: result.SinhVien.MaSinhVien,
        HinhThucThanhToan: method,
      })
      const updated = res.data
      setResult((prev) =>
        prev
          ? {
              ...prev,
              HoaDon: prev.HoaDon.map((item) =>
                item.MaHoaDon === updated.MaHoaDon
                  ? {
                      ...item,
                      TrangThai: true,
                      HinhThucThanhToan: updated.HinhThucThanhToan,
                    }
                  : item,
              ),
            }
          : prev,
      )
      setSuccessMsg(
        `Đã thanh toán thành công hóa đơn tiền phòng tháng ${updated.Thang}/${updated.Nam} (#${updated.MaHoaDon}).`,
      )
      setSelectedInvoice(null)
    } catch (err) {
      setPayError(err.message || 'Thanh toán thất bại.')
    } finally {
      setPaying(false)
    }
  }

  return (
    <div className="student-page">
      <div className="page-head">
        <div>
          <p className="page-kicker">TRA CỨU & THANH TOÁN THEO MSV</p>
          <h2>Thanh toán tiền phòng</h2>
          <p className="page-lead">
            Nhập mã sinh viên để xem toàn bộ lịch sử hóa đơn tiền phòng theo hợp đồng nội trú và thanh toán trực tuyến.
          </p>
        </div>
      </div>

      <section className="surface-panel">
        <form className="lookup-form" onSubmit={submitLookup}>
          <div className="field-group lookup-field">
            <label className="field-label" htmlFor="room-msv-input">Mã sinh viên</label>
            <input
              id="room-msv-input"
              className="field-input"
              placeholder="VD: 23T1080089"
              value={msvInput}
              onChange={(event) => setMsvInput(event.target.value)}
            />
          </div>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Đang tra cứu...' : 'Xem lịch sử hóa đơn'}
          </button>
        </form>

        {error ? (
          <div className="banner-notice is-error" role="alert" style={{ marginTop: 18 }}>
            <div className="banner-copy">
              <p>{error}</p>
            </div>
          </div>
        ) : null}

        {successMsg ? (
          <div className="banner-notice is-success" role="status" style={{ marginTop: 18 }}>
            <div className="banner-copy">
              <p>{successMsg}</p>
            </div>
          </div>
        ) : null}

        {loading ? (
          <div className="loading-state" style={{ marginTop: 20 }}>
            Đang tải lịch sử hóa đơn tiền phòng...
          </div>
        ) : result ? (
          <div style={{ display: 'grid', gap: 18, marginTop: 22 }}>
            <div className="info-strip">
              <div className="info-cell">
                <span>Mã sinh viên</span>
                <strong>{result.SinhVien.MaSinhVien}</strong>
              </div>
              <div className="info-cell">
                <span>Họ và tên</span>
                <strong>{result.SinhVien.HoTen}</strong>
              </div>
              <div className="info-cell">
                <span>Lớp</span>
                <strong>{result.SinhVien.Lop}</strong>
              </div>
              <div className="info-cell">
                <span>Trường</span>
                <strong>{result.SinhVien.Truong}</strong>
              </div>
            </div>

            {result.HoaDon.length === 0 ? (
              <div className="empty-state">Sinh viên này hiện chưa có hóa đơn tiền phòng nào.</div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th scope="col">Mã HĐ</th>
                      <th scope="col">Kỳ thanh toán</th>
                      <th scope="col">Phòng / Khu KTX</th>
                      <th scope="col">Số tiền</th>
                      <th scope="col">Trạng thái</th>
                      <th scope="col">Hình thức</th>
                      <th scope="col">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.HoaDon.map((hd) => (
                      <tr key={hd.MaHoaDon}>
                        <td className="num-cell">#{hd.MaHoaDon}</td>
                        <td className="num-cell">
                          <strong>Tháng {hd.Thang}/{hd.Nam}</strong>
                        </td>
                        <td>
                          <div><strong>{hd.TenPhong}</strong></div>
                          <div style={{ fontSize: 12, color: 'var(--color-ktx-text-muted)' }}>
                            {hd.TenKTX} · {hd.TenLoaiPhong}
                          </div>
                        </td>
                        <td className="num-cell"><strong>{formatVnd(hd.SoTien)}</strong></td>
                        <td>
                          <span className={`status-badge ${hd.TrangThai ? 'is-success' : 'is-warning'}`}>
                            {hd.TrangThai ? 'Đã thanh toán' : 'Chưa thanh toán'}
                          </span>
                        </td>
                        <td>{hd.HinhThucThanhToan || '—'}</td>
                        <td>
                          {hd.TrangThai ? (
                            <span style={{ fontSize: 12, color: 'var(--color-ktx-text-muted)' }}>
                              Hoàn tất
                            </span>
                          ) : (
                            <button
                              type="button"
                              className="btn-primary"
                              onClick={() => {
                                setPayError('')
                                setSelectedInvoice(hd)
                              }}
                            >
                              Thanh toán
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : null}
      </section>

      <PaymentModal
        isOpen={Boolean(selectedInvoice)}
        title={
          selectedInvoice
            ? `Thanh toán tiền phòng tháng ${selectedInvoice.Thang}/${selectedInvoice.Nam}`
            : ''
        }
        summaryLines={
          selectedInvoice && result
            ? [
                { label: 'Mã sinh viên', value: result.SinhVien.MaSinhVien },
                { label: 'Sinh viên', value: result.SinhVien.HoTen },
                { label: 'Phòng', value: `${selectedInvoice.TenPhong} (${selectedInvoice.TenKTX})` },
              ]
            : []
        }
        amount={selectedInvoice?.SoTien || 0}
        transferNote={
          selectedInvoice && result
            ? `KTX TIENPHONG ${result.SinhVien.MaSinhVien} T${selectedInvoice.Thang}-${selectedInvoice.Nam}`
            : ''
        }
        isSubmitting={paying}
        errorMessage={payError}
        onClose={() => setSelectedInvoice(null)}
        onConfirm={handleConfirmPayment}
      />
    </div>
  )
}

export default StudentRoomPaymentPage
