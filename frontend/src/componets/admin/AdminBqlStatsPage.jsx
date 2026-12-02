import { useEffect, useState } from 'react'
import { Navigate, useOutletContext } from 'react-router-dom'
import { getBqlStatistics } from '../../api/adminApi.js'
import { formatVnd } from '../../utils/format.js'

function AdminBqlStatsPage() {
  const { token, user } = useOutletContext()
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (user?.VaiTro !== 2) return undefined
    const controller = new AbortController()
    let active = true

    getBqlStatistics(token, controller.signal)
      .then((data) => {
        if (!active) return
        setStats(data)
        setError('')
      })
      .catch((err) => {
        if (err?.name === 'AbortError' || !active) return
        setError(err.message || 'Không thể tải thống kê.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [token, user?.VaiTro])

  if (user?.VaiTro !== 2) {
    return <Navigate to="/admin/ho-so-dang-ky" replace />
  }

  return (
    <div className="student-page">
      {error ? (
        <div className="banner-notice is-error" role="alert"><div className="banner-copy"><p>{error}</p></div></div>
      ) : null}

      {loading ? (
        <div className="loading-state">Đang tổng hợp số liệu vận hành KTX...</div>
      ) : stats ? (
        <>
          <div className="stat-summary-grid">
            <div className="stat-tile">
              <span>Khu KTX & Phòng</span>
              <strong>{stats.Phong.HoatDong} / {stats.Phong.TongSo}</strong>
              <small>{stats.KTX} khu KTX · {stats.Phong.BaoTri} phòng bảo trì</small>
            </div>
            <div className="stat-tile">
              <span>Tỷ lệ lấp đầy</span>
              <strong>{stats.SucChua.TyLeLapDay}%</strong>
              <small>{stats.SucChua.DangO} / {stats.SucChua.TongCho} chỗ đang ở</small>
            </div>
            <div className="stat-tile">
              <span>Phiếu chờ duyệt</span>
              <strong>{stats.PhieuDangKy.ChoDuyet}</strong>
              <small>Đã duyệt: {stats.PhieuDangKy.DaDuyet} · Từ chối: {stats.PhieuDangKy.TuChoi}</small>
            </div>
            <div className="stat-tile">
              <span>Tổng doanh thu đã thu</span>
              <strong style={{ color: 'var(--color-ktx-success)' }}>
                {formatVnd(stats.DoanhThu.TongDaThu)}
              </strong>
              <small>Tiền phòng + Điện nước</small>
            </div>
          </div>

          <section className="surface-panel">
            <div className="section-head">
              <h3>Chi tiết tình hình tài chính</h3>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Khoản mục</th>
                    <th scope="col">Đã thu</th>
                    <th scope="col">Chưa thu (công nợ)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>Tiền phòng nội trú</strong></td>
                    <td className="num-cell">{formatVnd(stats.DoanhThu.TienPhongDaThu)}</td>
                    <td className="num-cell" style={{ color: 'var(--color-ktx-warning)' }}>
                      {formatVnd(stats.DoanhThu.TienPhongChuaThu)}
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Tiền điện nước</strong></td>
                    <td className="num-cell">{formatVnd(stats.DoanhThu.DienNuocDaThu)}</td>
                    <td className="num-cell" style={{ color: 'var(--color-ktx-warning)' }}>
                      {formatVnd(stats.DoanhThu.DienNuocChuaThu)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : null}
    </div>
  )
}

export default AdminBqlStatsPage
