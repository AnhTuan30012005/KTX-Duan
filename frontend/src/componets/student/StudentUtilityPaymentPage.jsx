import { useState } from 'react'
import { getUtilityInvoicesByRoom, payUtilityInvoice } from '../../api/publicApi.js'
import { useQueryLookup } from '../../hooks/useQueryLookup.js'
import { formatVnd } from '../../utils/format.js'
import PaymentModal from './PaymentModal.jsx'
import './StudentPages.css'

function StudentUtilityPaymentPage() {
  const {
    inputValue: roomInput,
    setInputValue: setRoomInput,
    loading,
    error,
    successMsg,
    setSuccessMsg,
    result,
    setResult,
    submitLookup,
  } = useQueryLookup(
    'phong',
    getUtilityInvoicesByRoom,
    'Vui lòng nhập tên phòng (ví dụ: A101).',
  )

  const [selectedInvoice, setSelectedInvoice] = useState(null)
  const [paying, setPaying] = useState(false)
  const [payError, setPayError] = useState('')

  async function handleConfirmPayment(method) {
    if (!selectedInvoice || !result?.Phong?.TenPhong) return
    setPaying(true)
    setPayError('')
    try {
      const res = await payUtilityInvoice(selectedInvoice.MaHoaDon, {
        TenPhong: result.Phong.TenPhong,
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
        `Đã thanh toán thành công hóa đơn điện nước phòng ${updated.TenPhong} tháng ${updated.Thang}/${updated.Nam}.`,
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
          <p className="page-kicker">TRA CỨU & THANH TOÁN THEO TÊN PHÒNG</p>
          <h2>Thanh toán tiền điện nước</h2>
          <p className="page-lead">
            Nhập tên phòng nội trú để xem chi tiết chỉ số điện, nước hàng tháng và thực hiện thanh toán.
          </p>
        </div>
      </div>

      <section className="surface-panel">
        <form className="lookup-form" onSubmit={submitLookup}>
          <div className="field-group lookup-field">
            <label className="field-label" htmlFor="utility-room-input">Tên phòng</label>
            <input
              id="utility-room-input"
              className="field-input"
              placeholder="VD: A101"
              value={roomInput}
              onChange={(event) => setRoomInput(event.target.value)}
            />
          </div>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Đang tra cứu...' : 'Xem hóa đơn điện nước'}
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
            Đang tải danh sách hóa đơn điện nước...
          </div>
        ) : result ? (
          <div style={{ display: 'grid', gap: 18, marginTop: 22 }}>
            <div className="info-strip">
              <div className="info-cell">
                <span>Tên phòng</span>
                <strong>{result.Phong.TenPhong}</strong>
              </div>
              <div className="info-cell">
                <span>Khu ký túc xá</span>
                <strong>{result.Phong.TenKTX}</strong>
              </div>
              <div className="info-cell">
                <span>Loại phòng</span>
                <strong>{result.Phong.TenLoaiPhong}</strong>
              </div>
            </div>

            {result.HoaDon.length === 0 ? (
              <div className="empty-state">Phòng này hiện chưa có hóa đơn điện nước nào.</div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th scope="col">Mã HĐ</th>
                      <th scope="col">Kỳ hóa đơn</th>
                      <th scope="col">Tiền điện</th>
                      <th scope="col">Tiền nước</th>
                      <th scope="col">Tổng cộng</th>
                      <th scope="col">Trạng thái</th>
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
                        <td className="num-cell">
                          <div>{formatVnd(hd.TienDien)}</div>
                          <div style={{ fontSize: 11, color: 'var(--color-ktx-text-muted)' }}>
                            {hd.ChiSoDien} kWh × {formatVnd(hd.GiaDien)}
                          </div>
                        </td>
                        <td className="num-cell">
                          <div>{formatVnd(hd.TienNuoc)}</div>
                          <div style={{ fontSize: 11, color: 'var(--color-ktx-text-muted)' }}>
                            {hd.ChiSoNuoc} m³ × {formatVnd(hd.GiaNuoc)}
                          </div>
                        </td>
                        <td className="num-cell">
                          <strong>{formatVnd(hd.TongTien)}</strong>
                        </td>
                        <td>
                          <span className={`status-badge ${hd.TrangThai ? 'is-success' : 'is-warning'}`}>
                            {hd.TrangThai ? 'Đã thanh toán' : 'Chưa thanh toán'}
                          </span>
                        </td>
                        <td>
                          {hd.TrangThai ? (
                            <span style={{ fontSize: 12, color: 'var(--color-ktx-text-muted)' }}>
                              {hd.HinhThucThanhToan || 'Hoàn tất'}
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
          selectedInvoice && result
            ? `Thanh toán điện nước phòng ${result.Phong.TenPhong}`
            : ''
        }
        summaryLines={
          selectedInvoice && result
            ? [
                { label: 'Phòng', value: `${result.Phong.TenPhong} (${result.Phong.TenKTX})` },
                { label: 'Kỳ hóa đơn', value: `Tháng ${selectedInvoice.Thang}/${selectedInvoice.Nam}` },
                {
                  label: 'Chi tiết',
                  value: `${selectedInvoice.ChiSoDien} kWh điện · ${selectedInvoice.ChiSoNuoc} m³ nước`,
                },
              ]
            : []
        }
        amount={selectedInvoice?.TongTien || 0}
        transferNote={
          selectedInvoice && result
            ? `KTX DIENNUOC ${result.Phong.TenPhong} T${selectedInvoice.Thang}-${selectedInvoice.Nam}`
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

export default StudentUtilityPaymentPage
