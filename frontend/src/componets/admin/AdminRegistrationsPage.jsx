import { useCallback, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  approveRegistration,
  createDotTuyen,
  getDotTuyens,
  getRegistrations,
  getStaffRooms,
  rejectRegistration,
  toggleDotTuyen,
} from '../../api/adminApi.js'
import { useAsyncData } from '../../hooks/useAsyncData.js'
import { formatDateTimeVi } from '../../utils/format.js'
import ConfirmDialog from '../common/ConfirmDialog.jsx'

const statusBadgeMap = {
  0: 'is-warning',
  1: 'is-success',
  2: 'is-danger',
}

function AdminRegistrationsPage() {
  const { token } = useOutletContext()
  const [statusFilter, setStatusFilter] = useState('')
  const [dotFilter, setDotFilter] = useState('')
  const [selectedRooms, setSelectedRooms] = useState({})
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')

  const [newNamHoc, setNewNamHoc] = useState('')
  const [closeOldDots, setCloseOldDots] = useState(true)
  const [creatingDot, setCreatingDot] = useState(false)

  const [processingId, setProcessingId] = useState(null)
  const [rejectTarget, setRejectTarget] = useState(null)

  const fetcher = useCallback(
    async (signal) => {
      const filters = {}
      if (statusFilter !== '') filters.trang_thai = statusFilter
      if (dotFilter !== '') filters.ma_dot = dotFilter
      const [dots, rooms, registrations] = await Promise.all([
        getDotTuyens(token, signal),
        getStaffRooms(token, {}, signal),
        getRegistrations(token, filters, signal),
      ])
      return { dots, rooms, registrations }
    },
    [token, statusFilter, dotFilter],
  )

  const { data, loading, error: loadError, reload } = useAsyncData(fetcher, {
    dots: [],
    rooms: [],
    registrations: [],
  })

  const { dots, rooms, registrations } = data
  const error = actionError || loadError

  async function handleCreateDot(event) {
    event.preventDefault()
    if (!newNamHoc.trim()) return
    setCreatingDot(true)
    setActionError('')
    setNotice('')
    try {
      await createDotTuyen(token, {
        NamHoc: newNamHoc.trim(),
        TrangThai: true,
        DongDotCu: closeOldDots,
      })
      setNewNamHoc('')
      setNotice('Đã mở đợt đăng ký mới.')
      reload()
    } catch (err) {
      setActionError(err.message || 'Không thể mở đợt đăng ký.')
    } finally {
      setCreatingDot(false)
    }
  }

  async function handleToggleDot(dot) {
    setActionError('')
    setNotice('')
    try {
      await toggleDotTuyen(token, dot.MaDotDangKy, !dot.TrangThai)
      setNotice(`Đã ${dot.TrangThai ? 'đóng' : 'mở lại'} đợt ${dot.NamHoc}.`)
      reload()
    } catch (err) {
      setActionError(err.message || 'Không thể đổi trạng thái đợt.')
    }
  }

  async function handleApprove(reg) {
    const availableRooms = rooms.filter(
      (r) => r.TrangThai && r.SoChoTrong > 0 && (!reg.MaLoaiPhong || r.MaLoai === reg.MaLoaiPhong),
    )
    const chosenRoomId = Number(selectedRooms[reg.MaPhieu] || availableRooms[0]?.MaPhong)
    if (!chosenRoomId) {
      setActionError('Không có phòng trống phù hợp loại phòng sinh viên đã đăng ký.')
      return
    }
    setProcessingId(reg.MaPhieu)
    setActionError('')
    setNotice('')
    try {
      const res = await approveRegistration(token, reg.MaPhieu, chosenRoomId)
      setNotice(
        `Đã duyệt phiếu #${reg.MaPhieu}, tạo hợp đồng #${res.data.MaHopDong} (Phòng ${res.data.TenPhong}).`,
      )
      reload()
    } catch (err) {
      setActionError(err.message || 'Không thể duyệt phiếu đăng ký.')
    } finally {
      setProcessingId(null)
    }
  }

  async function handleConfirmReject() {
    if (!rejectTarget) return
    setProcessingId(rejectTarget.MaPhieu)
    setActionError('')
    setNotice('')
    try {
      await rejectRegistration(token, rejectTarget.MaPhieu)
      setNotice(`Đã từ chối phiếu #${rejectTarget.MaPhieu}.`)
      setRejectTarget(null)
      reload()
    } catch (err) {
      setActionError(err.message || 'Không thể từ chối phiếu.')
    } finally {
      setProcessingId(null)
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

      <section className="surface-panel" aria-labelledby="dot-tuyen-heading">
        <div className="section-head">
          <div>
            <h3 id="dot-tuyen-heading">Quản lý đợt đăng ký KTX</h3>
            <p className="section-sub">Mở hoặc đóng đợt tiếp nhận phiếu đăng ký từ sinh viên</p>
          </div>
        </div>

        <form className="lookup-form" onSubmit={handleCreateDot} style={{ marginBottom: 18 }}>
          <div className="field-group lookup-field">
            <label className="field-label" htmlFor="new-dot-namhoc">Tên đợt / Năm học</label>
            <input
              id="new-dot-namhoc"
              className="field-input"
              placeholder="VD: 2026-2027 (Học kỳ 2)"
              value={newNamHoc}
              onChange={(event) => setNewNamHoc(event.target.value)}
              required
            />
          </div>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
            <input
              type="checkbox"
              checked={closeOldDots}
              onChange={(event) => setCloseOldDots(event.target.checked)}
            />
            Tự đóng các đợt cũ đang mở
          </label>
          <button type="submit" className="btn-primary" disabled={creatingDot}>
            {creatingDot ? 'Đang mở...' : 'Mở đợt đăng ký mới'}
          </button>
        </form>

        {dots.length === 0 ? (
          <div className="empty-state">Chưa có đợt đăng ký nào.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Mã đợt</th>
                  <th scope="col">Năm học / Tên đợt</th>
                  <th scope="col">Trạng thái</th>
                  <th scope="col">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {dots.map((dot) => (
                  <tr key={dot.MaDotDangKy}>
                    <td className="num-cell">#{dot.MaDotDangKy}</td>
                    <td><strong>{dot.NamHoc}</strong></td>
                    <td>
                      <span className={`status-badge ${dot.TrangThai ? 'is-success' : 'is-neutral'}`}>
                        {dot.TrangThai ? 'Đang mở' : 'Đã đóng'}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn-secondary btn-sm"
                        onClick={() => handleToggleDot(dot)}
                      >
                        {dot.TrangThai ? 'Đóng đợt' : 'Mở lại'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="surface-panel" aria-labelledby="reg-list-heading">
        <div className="section-head">
          <div>
            <h3 id="reg-list-heading">Danh sách phiếu đăng ký ở KTX</h3>
            <p className="section-sub">Duyệt hồ sơ và xếp phòng phù hợp để lập hợp đồng nội trú</p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <select
              aria-label="Lọc theo trạng thái phiếu"
              className="field-select"
              style={{ width: 'auto', minWidth: 150 }}
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="">Tất cả trạng thái</option>
              <option value="0">Chờ duyệt</option>
              <option value="1">Đã duyệt</option>
              <option value="2">Từ chối</option>
            </select>

            <select
              aria-label="Lọc theo đợt tuyển"
              className="field-select"
              style={{ width: 'auto', minWidth: 180 }}
              value={dotFilter}
              onChange={(event) => setDotFilter(event.target.value)}
            >
              <option value="">Tất cả đợt tuyển</option>
              {dots.map((d) => (
                <option key={d.MaDotDangKy} value={d.MaDotDangKy}>
                  {d.NamHoc}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="loading-state">Đang tải danh sách phiếu đăng ký...</div>
        ) : registrations.length === 0 ? (
          <div className="empty-state">Không có phiếu đăng ký nào khớp bộ lọc.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Phiếu</th>
                  <th scope="col">Sinh viên</th>
                  <th scope="col">Đợt & Loại phòng</th>
                  <th scope="col">Ngày nộp</th>
                  <th scope="col">Trạng thái</th>
                  <th scope="col">Xếp phòng & Xử lý</th>
                </tr>
              </thead>
              <tbody>
                {registrations.map((reg) => {
                  const matchingRooms = rooms.filter(
                    (r) =>
                      r.TrangThai &&
                      r.SoChoTrong > 0 &&
                      (!reg.MaLoaiPhong || r.MaLoai === reg.MaLoaiPhong),
                  )
                  const selectedRoomVal =
                    selectedRooms[reg.MaPhieu] ?? String(matchingRooms[0]?.MaPhong || '')

                  return (
                    <tr key={reg.MaPhieu}>
                      <td className="num-cell">#{reg.MaPhieu}</td>
                      <td>
                        <strong>{reg.SinhVien.HoTen}</strong>
                        <div style={{ fontSize: 12, color: 'var(--color-ktx-text-muted)' }}>
                          {reg.SinhVien.MaSinhVien} · {reg.SinhVien.Truong}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--color-ktx-text-muted)' }}>
                          {reg.SinhVien.SDT} · {reg.SinhVien.email}
                        </div>
                      </td>
                      <td>
                        <div><strong>{reg.TenLoaiPhong || '—'}</strong></div>
                        <div style={{ fontSize: 12, color: 'var(--color-ktx-text-muted)' }}>
                          {reg.NamHoc}
                        </div>
                      </td>
                      <td className="num-cell">{formatDateTimeVi(reg.NgayLap)}</td>
                      <td>
                        <span className={`status-badge ${statusBadgeMap[reg.TrangThai] || 'is-neutral'}`}>
                          {reg.TrangThaiLabel}
                        </span>
                        {reg.NguoiDuyet ? (
                          <div style={{ fontSize: 11, color: 'var(--color-ktx-text-muted)', marginTop: 4 }}>
                            Bởi: {reg.NguoiDuyet}
                          </div>
                        ) : null}
                      </td>
                      <td>
                        {reg.TrangThai === 0 ? (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                            <select
                              aria-label={`Chọn phòng cho phiếu ${reg.MaPhieu}`}
                              className="field-select"
                              style={{ width: 'auto', minWidth: 165 }}
                              value={selectedRoomVal}
                              onChange={(event) =>
                                setSelectedRooms((prev) => ({
                                  ...prev,
                                  [reg.MaPhieu]: event.target.value,
                                }))
                              }
                            >
                              {matchingRooms.length === 0 ? (
                                <option value="">Hết phòng trống phù hợp</option>
                              ) : (
                                matchingRooms.map((r) => (
                                  <option key={r.MaPhong} value={r.MaPhong}>
                                    {r.TenPhong} ({r.TenKTX}, còn {r.SoChoTrong})
                                  </option>
                                ))
                              )}
                            </select>
                            <button
                              type="button"
                              className="btn-primary btn-sm"
                              disabled={processingId === reg.MaPhieu || matchingRooms.length === 0}
                              onClick={() => handleApprove(reg)}
                            >
                              Chấp nhận
                            </button>
                            <button
                              type="button"
                              className="btn-danger btn-sm"
                              disabled={processingId === reg.MaPhieu}
                              onClick={() => setRejectTarget(reg)}
                            >
                              Từ chối
                            </button>
                          </div>
                        ) : (
                          <span style={{ fontSize: 12, color: 'var(--color-ktx-text-muted)' }}>
                            Đã xử lý
                          </span>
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
        isOpen={Boolean(rejectTarget)}
        title={`Từ chối phiếu #${rejectTarget?.MaPhieu || ''}`}
        message={`Bạn chắc chắn muốn từ chối phiếu đăng ký của sinh viên ${rejectTarget?.SinhVien?.HoTen} (${rejectTarget?.SinhVien?.MaSinhVien})?`}
        confirmLabel="Xác nhận từ chối"
        isDanger
        isSubmitting={Boolean(processingId)}
        onCancel={() => setRejectTarget(null)}
        onConfirm={handleConfirmReject}
      />
    </div>
  )
}

export default AdminRegistrationsPage
