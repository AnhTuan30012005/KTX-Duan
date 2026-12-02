import { useCallback, useState } from 'react'
import { Navigate, useOutletContext } from 'react-router-dom'
import {
  getBqlRoomTypes,
  getStaffRooms,
  getUtilityPricing,
  updateBqlRoomType,
  updateRoomMaintenance,
  updateUtilityPricing,
} from '../../api/adminApi.js'
import { useAsyncData } from '../../hooks/useAsyncData.js'
import { formatVnd } from '../../utils/format.js'
import ConfirmDialog from '../common/ConfirmDialog.jsx'

function AdminBqlPricingMaintenancePage() {
  const { token, user } = useOutletContext()
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')

  const [utilEdits, setUtilEdits] = useState(null)
  const [savingUtil, setSavingUtil] = useState(false)

  const [roomTypeEdits, setRoomTypeEdits] = useState({})
  const [maintTarget, setMaintTarget] = useState(null)
  const [updatingMaint, setUpdatingMaint] = useState(false)

  const fetcher = useCallback(
    async (signal) => {
      if (user?.VaiTro !== 2) return { utilCfg: null, roomTypes: [], rooms: [] }
      const [utilCfg, roomTypes, rooms] = await Promise.all([
        getUtilityPricing(token, signal),
        getBqlRoomTypes(token, signal),
        getStaffRooms(token, {}, signal),
      ])
      return { utilCfg, roomTypes, rooms }
    },
    [token, user?.VaiTro],
  )

  const { data, loading, error: loadError, reload } = useAsyncData(fetcher, {
    utilCfg: null,
    roomTypes: [],
    rooms: [],
  })

  if (user?.VaiTro !== 2) {
    return <Navigate to="/admin/ho-so-dang-ky" replace />
  }

  const { utilCfg, roomTypes, rooms } = data
  const error = actionError || loadError
  const giaDien = utilEdits?.GiaDien ?? String(utilCfg?.GiaDien || '')
  const giaNuoc = utilEdits?.GiaNuoc ?? String(utilCfg?.GiaNuoc || '')

  async function handleSaveUtilityPricing(event) {
    event.preventDefault()
    setSavingUtil(true)
    setActionError('')
    setNotice('')
    try {
      await updateUtilityPricing(token, {
        GiaDien: Number(giaDien),
        GiaNuoc: Number(giaNuoc),
      })
      setUtilEdits(null)
      setNotice('Đã cập nhật đơn giá điện nước mới (áp dụng cho hóa đơn lập từ thời điểm này).')
      reload()
    } catch (err) {
      setActionError(err.message || 'Không thể cập nhật giá điện nước.')
    } finally {
      setSavingUtil(false)
    }
  }

  async function handleSaveRoomType(lp) {
    const edit = roomTypeEdits[lp.MaLoai] || {
      TenLoaiPhong: lp.TenLoaiPhong,
      Gia: String(lp.Gia),
      SoLuongToiDa: String(lp.SoLuongToiDa),
    }
    setActionError('')
    setNotice('')
    try {
      await updateBqlRoomType(token, lp.MaLoai, {
        TenLoaiPhong: edit.TenLoaiPhong.trim(),
        Gia: Number(edit.Gia),
        SoLuongToiDa: Number(edit.SoLuongToiDa),
      })
      setNotice(`Đã cập nhật loại phòng "${edit.TenLoaiPhong}".`)
      reload()
    } catch (err) {
      setActionError(err.message || 'Không thể cập nhật loại phòng.')
    }
  }

  async function handleConfirmMaintenance() {
    if (!maintTarget) return
    setUpdatingMaint(true)
    setActionError('')
    setNotice('')
    try {
      const nextStatus = !maintTarget.TrangThai
      await updateRoomMaintenance(token, maintTarget.MaPhong, nextStatus)
      setNotice(
        `Phòng ${maintTarget.TenPhong} đã chuyển sang trạng thái: ${
          nextStatus ? 'Hoạt động' : 'Đang bảo trì'
        }.`,
      )
      setMaintTarget(null)
      reload()
    } catch (err) {
      setActionError(err.message || 'Không thể cập nhật trạng thái bảo trì.')
      setMaintTarget(null)
    } finally {
      setUpdatingMaint(false)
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
            <h3>Cấu hình đơn giá điện nước</h3>
            <p className="section-sub">Hóa đơn cũ vẫn giữ nguyên đơn giá tại thời điểm phát hành</p>
          </div>
        </div>
        <form className="lookup-form" onSubmit={handleSaveUtilityPricing}>
          <div className="field-group" style={{ width: 200 }}>
            <label className="field-label" htmlFor="cfg-dien">Giá điện (VNĐ / kWh)</label>
            <input
              id="cfg-dien"
              type="number"
              min={1}
              className="field-input"
              value={giaDien}
              onChange={(event) =>
                setUtilEdits({ GiaDien: event.target.value, GiaNuoc: giaNuoc })
              }
              required
            />
          </div>
          <div className="field-group" style={{ width: 200 }}>
            <label className="field-label" htmlFor="cfg-nuoc">Giá nước (VNĐ / m³)</label>
            <input
              id="cfg-nuoc"
              type="number"
              min={1}
              className="field-input"
              value={giaNuoc}
              onChange={(event) =>
                setUtilEdits({ GiaDien: giaDien, GiaNuoc: event.target.value })
              }
              required
            />
          </div>
          <button type="submit" className="btn-primary" disabled={savingUtil || loading}>
            {savingUtil ? 'Đang lưu...' : 'Cập nhật giá điện nước'}
          </button>
        </form>
      </section>

      <section className="surface-panel">
        <div className="section-head">
          <div>
            <h3>Chỉnh sửa giá & sức chứa loại phòng</h3>
          </div>
        </div>
        {loading ? (
          <div className="loading-state">Đang tải danh sách loại phòng...</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Tên loại phòng</th>
                  <th scope="col">Giá phòng (VNĐ/tháng)</th>
                  <th scope="col">Sức chứa tối đa</th>
                  <th scope="col">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {roomTypes.map((lp) => {
                  const edit = roomTypeEdits[lp.MaLoai] || {
                    TenLoaiPhong: lp.TenLoaiPhong,
                    Gia: String(lp.Gia),
                    SoLuongToiDa: String(lp.SoLuongToiDa),
                  }
                  return (
                    <tr key={lp.MaLoai}>
                      <td>
                        <input
                          aria-label={`Tên loại phòng ${lp.MaLoai}`}
                          className="field-input"
                          value={edit.TenLoaiPhong}
                          onChange={(event) =>
                            setRoomTypeEdits((prev) => ({
                              ...prev,
                              [lp.MaLoai]: { ...edit, TenLoaiPhong: event.target.value },
                            }))
                          }
                        />
                      </td>
                      <td>
                        <input
                          aria-label={`Giá loại phòng ${lp.MaLoai}`}
                          type="number"
                          min={1}
                          className="field-input"
                          value={edit.Gia}
                          onChange={(event) =>
                            setRoomTypeEdits((prev) => ({
                              ...prev,
                              [lp.MaLoai]: { ...edit, Gia: event.target.value },
                            }))
                          }
                        />
                      </td>
                      <td>
                        <input
                          aria-label={`Sức chứa loại phòng ${lp.MaLoai}`}
                          type="number"
                          min={1}
                          className="field-input"
                          style={{ maxWidth: 110 }}
                          value={edit.SoLuongToiDa}
                          onChange={(event) =>
                            setRoomTypeEdits((prev) => ({
                              ...prev,
                              [lp.MaLoai]: { ...edit, SoLuongToiDa: event.target.value },
                            }))
                          }
                        />
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn-primary btn-sm"
                          onClick={() => handleSaveRoomType(lp)}
                        >
                          Lưu
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="surface-panel">
        <div className="section-head">
          <div>
            <h3>Cập nhật bảo trì phòng</h3>
            <p className="section-sub">Chỉ chuyển bảo trì khi phòng không còn sinh viên đang ở</p>
          </div>
        </div>
        {loading ? (
          <div className="loading-state">Đang tải danh sách phòng...</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Phòng</th>
                  <th scope="col">KTX</th>
                  <th scope="col">Loại phòng</th>
                  <th scope="col">Đang ở</th>
                  <th scope="col">Trạng thái</th>
                  <th scope="col">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {rooms.map((r) => (
                  <tr key={r.MaPhong}>
                    <td><strong>{r.TenPhong}</strong></td>
                    <td>{r.TenKTX}</td>
                    <td>{r.TenLoaiPhong} ({formatVnd(r.Gia)})</td>
                    <td className="num-cell">{r.SoDangO} / {r.SoLuongToiDa}</td>
                    <td>
                      <span className={`status-badge ${r.TrangThai ? 'is-success' : 'is-danger'}`}>
                        {r.TrangThai ? 'Hoạt động' : 'Đang bảo trì'}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={r.TrangThai ? 'btn-danger btn-sm' : 'btn-primary btn-sm'}
                        onClick={() => setMaintTarget(r)}
                      >
                        {r.TrangThai ? 'Chuyển bảo trì' : 'Mở hoạt động lại'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog
        isOpen={Boolean(maintTarget)}
        title={
          maintTarget?.TrangThai
            ? `Chuyển phòng ${maintTarget?.TenPhong} sang bảo trì`
            : `Mở lại phòng ${maintTarget?.TenPhong}`
        }
        message={
          maintTarget?.TrangThai
            ? `Phòng ${maintTarget?.TenPhong} sẽ tạm ngừng tiếp nhận sinh viên trong thời gian bảo trì. Tiếp tục?`
            : `Xác nhận hoàn tất bảo trì và đưa phòng ${maintTarget?.TenPhong} vào hoạt động?`
        }
        isDanger={Boolean(maintTarget?.TrangThai)}
        isSubmitting={updatingMaint}
        onCancel={() => setMaintTarget(null)}
        onConfirm={handleConfirmMaintenance}
      />
    </div>
  )
}

export default AdminBqlPricingMaintenancePage
