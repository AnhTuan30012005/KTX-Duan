import { useCallback, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  createContract,
  getContracts,
  getKtxList,
  getStaffRooms,
  getStudents,
  processDeposit,
} from '../../api/adminApi.js'
import { useAsyncData } from '../../hooks/useAsyncData.js'
import { formatDateVi, formatVnd } from '../../utils/format.js'
import ConfirmDialog from '../common/ConfirmDialog.jsx'

function AdminContractsPage() {
  const { token } = useOutletContext()
  const [tab, setTab] = useState('contracts')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')

  const [selectedSvId, setSelectedSvId] = useState('')
  const [selectedRoomId, setSelectedRoomId] = useState('')
  const [paidDepositOnCreate, setPaidDepositOnCreate] = useState(false)
  const [creating, setCreating] = useState(false)

  const [depositAction, setDepositAction] = useState(null)
  const [processingDeposit, setProcessingDeposit] = useState(false)

  const fetcher = useCallback(
    async (signal) => {
      const [ktxList, rooms, contracts, students] = await Promise.all([
        getKtxList(token, signal),
        getStaffRooms(token, {}, signal),
        getContracts(token, {}, signal),
        getStudents(token, '', signal),
      ])
      return { ktxList, rooms, contracts, students }
    },
    [token],
  )

  const { data, loading, error: loadError, reload } = useAsyncData(fetcher, {
    ktxList: [],
    rooms: [],
    contracts: [],
    students: [],
  })

  const { ktxList, rooms, contracts, students } = data
  const error = actionError || loadError
  const availableRooms = rooms.filter((r) => r.TrangThai && r.SoChoTrong > 0)

  async function handleCreateContract(event) {
    event.preventDefault()
    if (!selectedSvId || !selectedRoomId) {
      setActionError('Vui lòng chọn sinh viên và phòng còn chỗ.')
      return
    }
    setCreating(true)
    setActionError('')
    setNotice('')
    try {
      const res = await createContract(token, {
        IdSinhVien: Number(selectedSvId),
        MaPhong: Number(selectedRoomId),
        TrangThaiTienCoc: paidDepositOnCreate,
      })
      setNotice(`Đã lập hợp đồng #${res.data.MaHopDong} cho ${res.data.HoTen} (Phòng ${res.data.TenPhong}).`)
      reload()
    } catch (err) {
      setActionError(err.message || 'Không thể lập hợp đồng.')
    } finally {
      setCreating(false)
    }
  }

  async function handleConfirmDepositAction() {
    if (!depositAction) return
    setProcessingDeposit(true)
    setActionError('')
    setNotice('')
    try {
      const res = await processDeposit(token, depositAction.contract.MaHopDong, depositAction.action)
      setNotice(`Hợp đồng #${depositAction.contract.MaHopDong}: ${res.data.KetQua}.`)
      setDepositAction(null)
      reload()
    } catch (err) {
      setActionError(err.message || 'Không thể xử lý tiền cọc.')
    } finally {
      setProcessingDeposit(false)
    }
  }

  return (
    <div className="student-page">
      <div className="tab-strip" role="tablist" aria-label="Phòng và Hợp đồng">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'contracts'}
          className={`tab-btn ${tab === 'contracts' ? 'is-active' : ''}`}
          onClick={() => setTab('contracts')}
        >
          Hợp đồng & Xử lý tiền cọc
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'rooms'}
          className={`tab-btn ${tab === 'rooms' ? 'is-active' : ''}`}
          onClick={() => setTab('rooms')}
        >
          Danh sách phòng ({rooms.length})
        </button>
      </div>

      {error ? (
        <div className="banner-notice is-error" role="alert"><div className="banner-copy"><p>{error}</p></div></div>
      ) : null}
      {notice ? (
        <div className="banner-notice is-success" role="status"><div className="banner-copy"><p>{notice}</p></div></div>
      ) : null}

      {tab === 'contracts' ? (
        <>
          <section className="surface-panel">
            <div className="section-head">
              <div>
                <h3>Lập hợp đồng nội trú trực tiếp</h3>
                <p className="section-sub">Xếp phòng cho sinh viên đã có hồ sơ</p>
              </div>
            </div>
            <form className="form-grid" onSubmit={handleCreateContract}>
              <div className="field-group">
                <label className="field-label" htmlFor="contract-sv">Sinh viên</label>
                <select
                  id="contract-sv"
                  className="field-select"
                  value={selectedSvId}
                  onChange={(event) => setSelectedSvId(event.target.value)}
                  required
                >
                  <option value="">-- Chọn sinh viên --</option>
                  {students.map((sv) => (
                    <option key={sv.Id} value={sv.Id}>
                      {sv.MaSinhVien} — {sv.HoTen}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="contract-room">Phòng còn chỗ</label>
                <select
                  id="contract-room"
                  className="field-select"
                  value={selectedRoomId}
                  onChange={(event) => setSelectedRoomId(event.target.value)}
                  required
                >
                  <option value="">-- Chọn phòng --</option>
                  {availableRooms.map((r) => (
                    <option key={r.MaPhong} value={r.MaPhong}>
                      {r.TenPhong} ({r.TenKTX} · còn {r.SoChoTrong}/{r.SoLuongToiDa})
                    </option>
                  ))}
                </select>
              </div>

              <div className="field-group" style={{ justifyContent: 'flex-end' }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 40, fontSize: 13 }}>
                  <input
                    type="checkbox"
                    checked={paidDepositOnCreate}
                    onChange={(event) => setPaidDepositOnCreate(event.target.checked)}
                  />
                  Đã thu tiền cọc ngay
                </label>
              </div>

              <div className="field-group" style={{ justifyContent: 'flex-end', alignItems: 'flex-start' }}>
                <button type="submit" className="btn-primary" disabled={creating}>
                  {creating ? 'Đang lập...' : 'Tạo hợp đồng'}
                </button>
              </div>
            </form>
          </section>

          <section className="surface-panel">
            <div className="section-head">
              <div>
                <h3>Danh sách hợp đồng & tiền cọc</h3>
                <p className="section-sub">Thu cọc trực tiếp hoặc thanh lý hoàn / không hoàn cọc</p>
              </div>
            </div>

            {loading ? (
              <div className="loading-state">Đang tải danh sách hợp đồng...</div>
            ) : contracts.length === 0 ? (
              <div className="empty-state">Chưa có hợp đồng nội trú nào.</div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th scope="col">Mã HĐ</th>
                      <th scope="col">Sinh viên</th>
                      <th scope="col">Phòng / KTX</th>
                      <th scope="col">Ngày lập</th>
                      <th scope="col">Trạng thái HĐ</th>
                      <th scope="col">Tiền cọc</th>
                      <th scope="col">Xử lý cọc</th>
                    </tr>
                  </thead>
                  <tbody>
                    {contracts.map((hd) => (
                      <tr key={hd.MaHopDong}>
                        <td className="num-cell">#{hd.MaHopDong}</td>
                        <td>
                          <strong>{hd.HoTen}</strong>
                          <div style={{ fontSize: 12, color: 'var(--color-ktx-text-muted)' }}>
                            {hd.MaSinhVien}
                          </div>
                        </td>
                        <td>
                          <strong>{hd.TenPhong}</strong>
                          <div style={{ fontSize: 12, color: 'var(--color-ktx-text-muted)' }}>
                            {hd.TenKTX} · {formatVnd(hd.SoTienCoc)}
                          </div>
                        </td>
                        <td className="num-cell">{formatDateVi(hd.NgayLap)}</td>
                        <td>
                          <span className={`status-badge ${hd.TrangThaiHopDong ? 'is-success' : 'is-neutral'}`}>
                            {hd.TrangThaiHopDong ? 'Đang hiệu lực' : 'Đã thanh lý'}
                          </span>
                        </td>
                        <td>
                          <span className={`status-badge ${hd.TrangThaiTienCoc ? 'is-success' : 'is-warning'}`}>
                            {hd.TrangThaiTienCoc
                              ? (hd.TrangThaiHopDong ? 'Đã đóng cọc' : 'Không hoàn cọc')
                              : (hd.TrangThaiHopDong ? 'Chưa đóng cọc' : 'Đã hoàn cọc')}
                          </span>
                        </td>
                        <td>
                          {hd.TrangThaiHopDong ? (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                              {!hd.TrangThaiTienCoc ? (
                                <button
                                  type="button"
                                  className="btn-primary btn-sm"
                                  onClick={() =>
                                    setDepositAction({
                                      contract: hd,
                                      action: 'thu_coc',
                                      title: `Thu tiền cọc hợp đồng #${hd.MaHopDong}`,
                                      message: `Xác nhận thu tiền cọc trực tiếp từ ${hd.HoTen} (${formatVnd(hd.SoTienCoc)})?`,
                                      isDanger: false,
                                    })
                                  }
                                >
                                  Thu cọc
                                </button>
                              ) : null}
                              <button
                                type="button"
                                className="btn-secondary btn-sm"
                                onClick={() =>
                                  setDepositAction({
                                    contract: hd,
                                    action: 'hoan_coc',
                                    title: `Thanh lý & Hoàn cọc #${hd.MaHopDong}`,
                                    message: `Xác nhận kết thúc hợp đồng và hoàn trả tiền cọc cho ${hd.HoTen}?`,
                                    isDanger: false,
                                  })
                                }
                              >
                                Hoàn cọc
                              </button>
                              <button
                                type="button"
                                className="btn-danger btn-sm"
                                onClick={() =>
                                  setDepositAction({
                                    contract: hd,
                                    action: 'khong_hoan_coc',
                                    title: `Thanh lý & Không hoàn cọc #${hd.MaHopDong}`,
                                    message: `Xác nhận kết thúc hợp đồng của ${hd.HoTen} và giữ lại tiền cọc (không hoàn)?`,
                                    isDanger: true,
                                  })
                                }
                              >
                                Không hoàn cọc
                              </button>
                            </div>
                          ) : (
                            <span style={{ fontSize: 12, color: 'var(--color-ktx-text-muted)' }}>
                              Đã thanh lý
                            </span>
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
        <section className="surface-panel">
          <div className="section-head">
            <div>
              <h3>Tình trạng phòng tại {ktxList.length} khu KTX</h3>
              <p className="section-sub">Theo dõi sức chứa, số sinh viên đang ở và trạng thái bảo trì</p>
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
                    <th scope="col">Khu KTX</th>
                    <th scope="col">Loại phòng</th>
                    <th scope="col">Đang ở / Tối đa</th>
                    <th scope="col">Chỗ trống</th>
                    <th scope="col">Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {rooms.map((r) => (
                    <tr key={r.MaPhong}>
                      <td><strong>{r.TenPhong}</strong></td>
                      <td>{r.TenKTX}</td>
                      <td>{r.TenLoaiPhong} ({formatVnd(r.Gia)})</td>
                      <td className="num-cell">{r.SoDangO} / {r.SoLuongToiDa}</td>
                      <td className="num-cell">{r.SoChoTrong}</td>
                      <td>
                        <span className={`status-badge ${r.TrangThai ? 'is-success' : 'is-danger'}`}>
                          {r.TrangThai ? 'Hoạt động' : 'Đang bảo trì'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      <ConfirmDialog
        isOpen={Boolean(depositAction)}
        title={depositAction?.title || ''}
        message={depositAction?.message || ''}
        isDanger={Boolean(depositAction?.isDanger)}
        isSubmitting={processingDeposit}
        onCancel={() => setDepositAction(null)}
        onConfirm={handleConfirmDepositAction}
      />
    </div>
  )
}

export default AdminContractsPage
