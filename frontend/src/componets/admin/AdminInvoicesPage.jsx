import { useCallback, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  createUtilityInvoice,
  generateMonthlyRoomInvoices,
  getStaffRoomInvoices,
  getStaffRooms,
  getStaffUtilityInvoices,
  payRoomInvoiceDirect,
  payUtilityInvoiceDirect,
} from '../../api/adminApi.js'
import { useAsyncData } from '../../hooks/useAsyncData.js'
import { formatVnd } from '../../utils/format.js'

function getCurrentMonthYear() {
  const d = new Date()
  return { month: String(d.getMonth() + 1), year: String(d.getFullYear()) }
}

function AdminInvoicesPage() {
  const { token } = useOutletContext()
  const [tab, setTab] = useState('room')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')

  const [bulkMonth, setBulkMonth] = useState(() => getCurrentMonthYear().month)
  const [bulkYear, setBulkYear] = useState(() => getCurrentMonthYear().year)
  const [generating, setGenerating] = useState(false)

  const [dnForm, setDnForm] = useState(() => ({
    MaPhong: '',
    Thang: getCurrentMonthYear().month,
    Nam: getCurrentMonthYear().year,
    ChiSoDien: '',
    ChiSoNuoc: '',
  }))
  const [creatingDn, setCreatingDn] = useState(false)

  const fetcher = useCallback(
    async (signal) => {
      const [roomInvoices, utilityInvoices, rooms] = await Promise.all([
        getStaffRoomInvoices(token, {}, signal),
        getStaffUtilityInvoices(token, {}, signal),
        getStaffRooms(token, {}, signal),
      ])
      return { roomInvoices, utilityInvoices, rooms }
    },
    [token],
  )

  const { data, loading, error: loadError, reload } = useAsyncData(fetcher, {
    roomInvoices: [],
    utilityInvoices: [],
    rooms: [],
  })

  const { roomInvoices, utilityInvoices, rooms } = data
  const error = actionError || loadError

  async function handleGenerateBulk(event) {
    event.preventDefault()
    setGenerating(true)
    setActionError('')
    setNotice('')
    try {
      const res = await generateMonthlyRoomInvoices(token, {
        Thang: Number(bulkMonth),
        Nam: Number(bulkYear),
      })
      setNotice(
        `Đã tạo ${res.data.SoHoaDonTaoMoi} hóa đơn tiền phòng tháng ${res.data.Thang}/${res.data.Nam}.`,
      )
      reload()
    } catch (err) {
      setActionError(err.message || 'Không thể tạo hóa đơn hàng loạt.')
    } finally {
      setGenerating(false)
    }
  }

  async function handlePayRoomDirect(maHoaDon) {
    setActionError('')
    setNotice('')
    try {
      await payRoomInvoiceDirect(token, maHoaDon, { HinhThucThanhToan: 'Trực tiếp tại quầy' })
      setNotice(`Đã gạch nợ trực tiếp hóa đơn tiền phòng #${maHoaDon}.`)
      reload()
    } catch (err) {
      setActionError(err.message || 'Thanh toán trực tiếp thất bại.')
    }
  }

  async function handleCreateUtility(event) {
    event.preventDefault()
    if (!dnForm.MaPhong) {
      setActionError('Vui lòng chọn phòng để lập hóa đơn điện nước.')
      return
    }
    setCreatingDn(true)
    setActionError('')
    setNotice('')
    try {
      const res = await createUtilityInvoice(token, {
        MaPhong: Number(dnForm.MaPhong),
        Thang: Number(dnForm.Thang),
        Nam: Number(dnForm.Nam),
        ChiSoDien: Number(dnForm.ChiSoDien),
        ChiSoNuoc: Number(dnForm.ChiSoNuoc),
      })
      setNotice(
        `Đã lập hóa đơn điện nước #${res.data.MaHoaDon} cho phòng ${res.data.TenPhong} (${formatVnd(res.data.TongTien)}).`,
      )
      setDnForm((prev) => ({ ...prev, ChiSoDien: '', ChiSoNuoc: '' }))
      reload()
    } catch (err) {
      setActionError(err.message || 'Không thể lập hóa đơn điện nước.')
    } finally {
      setCreatingDn(false)
    }
  }

  async function handlePayUtilityDirect(maHoaDon) {
    setActionError('')
    setNotice('')
    try {
      await payUtilityInvoiceDirect(token, maHoaDon, { HinhThucThanhToan: 'Trực tiếp tại quầy' })
      setNotice(`Đã thu tiền trực tiếp hóa đơn điện nước #${maHoaDon}.`)
      reload()
    } catch (err) {
      setActionError(err.message || 'Thanh toán trực tiếp thất bại.')
    }
  }

  return (
    <div className="student-page">
      <div className="tab-strip" role="tablist" aria-label="Loại hóa đơn">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'room'}
          className={`tab-btn ${tab === 'room' ? 'is-active' : ''}`}
          onClick={() => setTab('room')}
        >
          Hóa đơn tiền phòng ({roomInvoices.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'utility'}
          className={`tab-btn ${tab === 'utility' ? 'is-active' : ''}`}
          onClick={() => setTab('utility')}
        >
          Hóa đơn điện nước ({utilityInvoices.length})
        </button>
      </div>

      {error ? (
        <div className="banner-notice is-error" role="alert"><div className="banner-copy"><p>{error}</p></div></div>
      ) : null}
      {notice ? (
        <div className="banner-notice is-success" role="status"><div className="banner-copy"><p>{notice}</p></div></div>
      ) : null}

      {tab === 'room' ? (
        <>
          <section className="surface-panel">
            <div className="section-head">
              <div>
                <h3>Tạo hóa đơn tiền phòng hàng loạt theo tháng</h3>
                <p className="section-sub">Sinh hóa đơn cho toàn bộ hợp đồng đang hiệu lực chưa có hóa đơn tháng này</p>
              </div>
            </div>
            <form className="lookup-form" onSubmit={handleGenerateBulk}>
              <div className="field-group" style={{ width: 120 }}>
                <label className="field-label" htmlFor="bulk-month">Tháng</label>
                <input
                  id="bulk-month"
                  type="number"
                  min={1}
                  max={12}
                  className="field-input"
                  value={bulkMonth}
                  onChange={(event) => setBulkMonth(event.target.value)}
                  required
                />
              </div>
              <div className="field-group" style={{ width: 130 }}>
                <label className="field-label" htmlFor="bulk-year">Năm</label>
                <input
                  id="bulk-year"
                  type="number"
                  min={2000}
                  max={2100}
                  className="field-input"
                  value={bulkYear}
                  onChange={(event) => setBulkYear(event.target.value)}
                  required
                />
              </div>
              <button type="submit" className="btn-primary" disabled={generating}>
                {generating ? 'Đang tạo...' : 'Tạo hóa đơn tháng'}
              </button>
            </form>
          </section>

          <section className="surface-panel">
            <div className="section-head">
              <h3>Danh sách hóa đơn tiền phòng</h3>
            </div>
            {loading ? (
              <div className="loading-state">Đang tải hóa đơn tiền phòng...</div>
            ) : roomInvoices.length === 0 ? (
              <div className="empty-state">Chưa có hóa đơn tiền phòng nào.</div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th scope="col">Mã HĐ</th>
                      <th scope="col">Sinh viên</th>
                      <th scope="col">Phòng</th>
                      <th scope="col">Kỳ</th>
                      <th scope="col">Số tiền</th>
                      <th scope="col">Trạng thái</th>
                      <th scope="col">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {roomInvoices.map((hd) => (
                      <tr key={hd.MaHoaDon}>
                        <td className="num-cell">#{hd.MaHoaDon}</td>
                        <td>
                          <strong>{hd.HoTen}</strong>
                          <div style={{ fontSize: 12, color: 'var(--color-ktx-text-muted)' }}>
                            {hd.MaSinhVien}
                          </div>
                        </td>
                        <td>{hd.TenPhong}</td>
                        <td className="num-cell">{hd.Thang}/{hd.Nam}</td>
                        <td className="num-cell"><strong>{formatVnd(hd.SoTien)}</strong></td>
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
                              className="btn-primary btn-sm"
                              onClick={() => handlePayRoomDirect(hd.MaHoaDon)}
                            >
                              Thanh toán trực tiếp
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      ) : (
        <>
          <section className="surface-panel">
            <div className="section-head">
              <div>
                <h3>Ghi chỉ số & lập hóa đơn điện nước</h3>
                <p className="section-sub">Hệ thống tự nhân theo đơn giá điện nước đang áp dụng</p>
              </div>
            </div>
            <form className="form-grid" onSubmit={handleCreateUtility}>
              <div className="field-group">
                <label className="field-label" htmlFor="dn-phong">Phòng</label>
                <select
                  id="dn-phong"
                  className="field-select"
                  value={dnForm.MaPhong}
                  onChange={(event) => setDnForm((prev) => ({ ...prev, MaPhong: event.target.value }))}
                  required
                >
                  <option value="">-- Chọn phòng --</option>
                  {rooms.map((r) => (
                    <option key={r.MaPhong} value={r.MaPhong}>
                      {r.TenPhong} ({r.TenKTX})
                    </option>
                  ))}
                </select>
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="dn-thang">Tháng</label>
                <input
                  id="dn-thang"
                  type="number"
                  min={1}
                  max={12}
                  className="field-input"
                  value={dnForm.Thang}
                  onChange={(event) => setDnForm((prev) => ({ ...prev, Thang: event.target.value }))}
                  required
                />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="dn-nam">Năm</label>
                <input
                  id="dn-nam"
                  type="number"
                  min={2000}
                  max={2100}
                  className="field-input"
                  value={dnForm.Nam}
                  onChange={(event) => setDnForm((prev) => ({ ...prev, Nam: event.target.value }))}
                  required
                />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="dn-dien">Chỉ số điện (kWh)</label>
                <input
                  id="dn-dien"
                  type="number"
                  min={0}
                  className="field-input"
                  value={dnForm.ChiSoDien}
                  onChange={(event) => setDnForm((prev) => ({ ...prev, ChiSoDien: event.target.value }))}
                  required
                />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="dn-nuoc">Chỉ số nước (m³)</label>
                <input
                  id="dn-nuoc"
                  type="number"
                  step="0.01"
                  min={0}
                  className="field-input"
                  value={dnForm.ChiSoNuoc}
                  onChange={(event) => setDnForm((prev) => ({ ...prev, ChiSoNuoc: event.target.value }))}
                  required
                />
              </div>
              <div className="field-group" style={{ justifyContent: 'flex-end', alignItems: 'flex-start' }}>
                <button type="submit" className="btn-primary" disabled={creatingDn}>
                  {creatingDn ? 'Đang lập...' : 'Lập hóa đơn điện nước'}
                </button>
              </div>
            </form>
          </section>

          <section className="surface-panel">
            <div className="section-head">
              <h3>Danh sách hóa đơn điện nước</h3>
            </div>
            {loading ? (
              <div className="loading-state">Đang tải hóa đơn điện nước...</div>
            ) : utilityInvoices.length === 0 ? (
              <div className="empty-state">Chưa có hóa đơn điện nước nào.</div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th scope="col">Mã HĐ</th>
                      <th scope="col">Phòng</th>
                      <th scope="col">Kỳ</th>
                      <th scope="col">Điện / Nước</th>
                      <th scope="col">Tổng tiền</th>
                      <th scope="col">Trạng thái</th>
                      <th scope="col">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {utilityInvoices.map((hd) => (
                      <tr key={hd.MaHoaDon}>
                        <td className="num-cell">#{hd.MaHoaDon}</td>
                        <td><strong>{hd.TenPhong}</strong></td>
                        <td className="num-cell">{hd.Thang}/{hd.Nam}</td>
                        <td className="num-cell">{hd.ChiSoDien} kWh · {hd.ChiSoNuoc} m³</td>
                        <td className="num-cell"><strong>{formatVnd(hd.TongTien)}</strong></td>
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
                              className="btn-primary btn-sm"
                              onClick={() => handlePayUtilityDirect(hd.MaHoaDon)}
                            >
                              Thanh toán trực tiếp
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}

export default AdminInvoicesPage
