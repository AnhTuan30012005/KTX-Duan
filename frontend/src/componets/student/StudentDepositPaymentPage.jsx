import { useState } from 'react'
import { getDepositsByMsv, payDeposit } from '../../api/publicApi.js'
import { useQueryLookup } from '../../hooks/useQueryLookup.js'
import { formatDateVi, formatVnd } from '../../utils/format.js'
import PaymentModal from './PaymentModal.jsx'
import './StudentPages.css'

function StudentDepositPaymentPage() {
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
  } = useQueryLookup('msv', getDepositsByMsv, 'Vui lòng nhập mã sinh viên.')

  const [selectedContract, setSelectedContract] = useState(null)
  const [paying, setPaying] = useState(false)
  const [payError, setPayError] = useState('')

  async function handleConfirmDeposit() {
    if (!selectedContract || !result?.SinhVien?.MaSinhVien) return
    setPaying(true)
    setPayError('')
    try {
      const res = await payDeposit(selectedContract.MaHopDong, {
        MaSinhVien: result.SinhVien.MaSinhVien,
      })
      const updated = res.data
      setResult((prev) =>
        prev
          ? {
              ...prev,
              HopDong: prev.HopDong.map((item) =>
                item.MaHopDong === updated.MaHopDong
                  ? { ...item, TrangThaiTienCoc: true }
                  : item,
              ),
            }
          : prev,
      )
      setSuccessMsg(
        `Đã hoàn tất nộp tiền cọc nội trú cho hợp đồng #${updated.MaHopDong} (Phòng ${updated.TenPhong}).`,
      )
      setSelectedContract(null)
    } catch (err) {
      setPayError(err.message || 'Thanh toán tiền cọc thất bại.')
    } finally {
      setPaying(false)
    }
  }

  return (
    <div className="student-page">
      <div className="page-head">
        <div>
          <p className="page-kicker">HOÀN TẤT CỌC GIỮ CHỖ THEO MSV</p>
          <h2>Thanh toán cọc nội trú</h2>
          <p className="page-lead">
            Nhập mã sinh viên để kiểm tra hợp đồng nội trú đã được duyệt và thực hiện nộp tiền cọc.
          </p>
        </div>
      </div>

      <section className="surface-panel">
        <form className="lookup-form" onSubmit={submitLookup}>
          <div className="field-group lookup-field">
            <label className="field-label" htmlFor="deposit-msv-input">Mã sinh viên</label>
            <input
              id="deposit-msv-input"
              className="field-input"
              placeholder="VD: 23T1080089"
              value={msvInput}
              onChange={(event) => setMsvInput(event.target.value)}
            />
          </div>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Đang tra cứu...' : 'Kiểm tra tiền cọc'}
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
            Đang tải thông tin hợp đồng và tiền cọc...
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

            {result.HopDong.length === 0 ? (
              <div className="empty-state">
                Sinh viên này chưa có hợp đồng nội trú nào được lập.
              </div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th scope="col">Mã hợp đồng</th>
                      <th scope="col">Phòng / KTX</th>
                      <th scope="col">Ngày lập</th>
                      <th scope="col">Mức tiền cọc</th>
                      <th scope="col">Hợp đồng</th>
                      <th scope="col">Tiền cọc</th>
                      <th scope="col">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.HopDong.map((hd) => (
                      <tr key={hd.MaHopDong}>
                        <td className="num-cell">#{hd.MaHopDong}</td>
                        <td>
                          <div><strong>{hd.TenPhong}</strong></div>
                          <div style={{ fontSize: 12, color: 'var(--color-ktx-text-muted)' }}>
                            {hd.TenKTX} · {hd.TenLoaiPhong}
                          </div>
                        </td>
                        <td className="num-cell">{formatDateVi(hd.NgayLap)}</td>
                        <td className="num-cell"><strong>{formatVnd(hd.SoTienCoc)}</strong></td>
                        <td>
                          <span className={`status-badge ${hd.TrangThaiHopDong ? 'is-success' : 'is-neutral'}`}>
                            {hd.TrangThaiHopDong ? 'Đang hiệu lực' : 'Đã thanh lý'}
                          </span>
                        </td>
                        <td>
                          <span className={`status-badge ${hd.TrangThaiTienCoc ? 'is-success' : 'is-warning'}`}>
                            {hd.TrangThaiTienCoc
                              ? (hd.TrangThaiHopDong ? 'Đã nộp cọc' : 'Giữ lại / Không hoàn')
                              : (hd.TrangThaiHopDong ? 'Chưa nộp cọc' : 'Đã hoàn cọc')}
                          </span>
                        </td>
                        <td>
                          {hd.TrangThaiHopDong && !hd.TrangThaiTienCoc ? (
                            <button
                              type="button"
                              className="btn-primary"
                              onClick={() => {
                                setPayError('')
                                setSelectedContract(hd)
                              }}
                            >
                              Nộp tiền cọc
                            </button>
                          ) : (
                            <span style={{ fontSize: 12, color: 'var(--color-ktx-text-muted)' }}>
                              {hd.TrangThaiTienCoc ? 'Hoàn tất' : 'Không khả dụng'}
                            </span>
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
        isOpen={Boolean(selectedContract)}
        title={selectedContract ? `Nộp tiền cọc hợp đồng #${selectedContract.MaHopDong}` : ''}
        summaryLines={
          selectedContract && result
            ? [
                { label: 'Mã sinh viên', value: result.SinhVien.MaSinhVien },
                { label: 'Sinh viên', value: result.SinhVien.HoTen },
                { label: 'Phòng', value: `${selectedContract.TenPhong} (${selectedContract.TenKTX})` },
              ]
            : []
        }
        amount={selectedContract?.SoTienCoc || 0}
        transferNote={
          selectedContract && result
            ? `KTX TIENCOC ${result.SinhVien.MaSinhVien} HD${selectedContract.MaHopDong}`
            : ''
        }
        allowMethodSelect={false}
        isSubmitting={paying}
        errorMessage={payError}
        onClose={() => setSelectedContract(null)}
        onConfirm={handleConfirmDeposit}
      />
    </div>
  )
}

export default StudentDepositPaymentPage
