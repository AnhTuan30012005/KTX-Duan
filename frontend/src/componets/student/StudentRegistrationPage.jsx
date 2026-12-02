import { useEffect, useState } from 'react'
import {
  getActiveRecruitmentRounds,
  getPublicRoomTypes,
  lookupPublicRegistration,
  submitPublicRegistration,
} from '../../api/publicApi.js'
import { formatDateTimeVi, formatVnd } from '../../utils/format.js'
import './StudentPages.css'

const initialForm = {
  MaSinhVien: '',
  HoTen: '',
  NgaySinh: '',
  GioiTinh: 'true',
  SoCCCD: '',
  SDT: '',
  email: '',
  Truong: '',
  Khoa: '',
  Nganh: '',
  Lop: '',
  QuocGia: 'Việt Nam',
  Tinh: '',
  Phuong: '',
  SoNha: '',
  TenCha: '',
  SDTCha: '',
  TenMe: '',
  SDTMe: '',
  MaDotDangKy: '',
  MaLoaiPhong: '',
}

const statusClassMap = {
  0: 'is-warning',
  1: 'is-success',
  2: 'is-danger',
}

function StudentRegistrationPage() {
  const [activeTab, setActiveTab] = useState('register')
  const [loadingInit, setLoadingInit] = useState(true)
  const [initError, setInitError] = useState('')
  const [roundsData, setRoundsData] = useState({ dang_mo: false, dot_tuyens: [] })
  const [roomTypes, setRoomTypes] = useState([])

  const [form, setForm] = useState(initialForm)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [receipt, setReceipt] = useState(null)

  const [lookupMsv, setLookupMsv] = useState('')
  const [lookupLoading, setLookupLoading] = useState(false)
  const [lookupError, setLookupError] = useState('')
  const [lookupResult, setLookupResult] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    async function loadMetadata() {
      setLoadingInit(true)
      setInitError('')
      try {
        const [rounds, types] = await Promise.all([
          getActiveRecruitmentRounds(controller.signal),
          getPublicRoomTypes(controller.signal),
        ])
        if (!active) return
        setRoundsData(rounds)
        setRoomTypes(types)
        setForm((prev) => ({
          ...prev,
          MaDotDangKy: rounds.dot_tuyens[0] ? String(rounds.dot_tuyens[0].MaDotDangKy) : '',
          MaLoaiPhong: types[0] ? String(types[0].MaLoai) : '',
        }))
      } catch (err) {
        if (err?.name === 'AbortError' || !active) return
        setInitError(err.message || 'Không thể tải thông tin đợt đăng ký.')
      } finally {
        if (active) setLoadingInit(false)
      }
    }

    loadMetadata()
    return () => {
      active = false
      controller.abort()
    }
  }, [])

  function handleChange(event) {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitError('')
    setReceipt(null)
    setSubmitting(true)
    try {
      const payload = {
        ...form,
        GioiTinh: form.GioiTinh === 'true',
        MaDotDangKy: form.MaDotDangKy ? Number(form.MaDotDangKy) : undefined,
        MaLoaiPhong: Number(form.MaLoaiPhong),
      }
      const res = await submitPublicRegistration(payload)
      setReceipt(res.data)
      setLookupMsv(res.data.MaSinhVien)
    } catch (err) {
      setSubmitError(err.message || 'Không thể gửi phiếu đăng ký.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleLookup(event) {
    event.preventDefault()
    setLookupError('')
    setLookupResult(null)
    if (!lookupMsv.trim()) {
      setLookupError('Vui lòng nhập mã sinh viên để tra cứu.')
      return
    }
    setLookupLoading(true)
    try {
      const data = await lookupPublicRegistration(lookupMsv.trim())
      setLookupResult(data)
    } catch (err) {
      setLookupError(err.message || 'Không tìm thấy thông tin phiếu đăng ký.')
    } finally {
      setLookupLoading(false)
    }
  }

  return (
    <div className="student-page">
      <div className="page-head">
        <div>
          <p className="page-kicker">TIẾP NHẬN HỒ SƠ NỘI TRÚ</p>
          <h2>Đăng ký ở ký túc xá</h2>
          <p className="page-lead">
            Nộp phiếu đăng ký trực tuyến trong thời gian mở đợt hoặc tra cứu kết quả xét duyệt bằng mã sinh viên.
          </p>
        </div>
        <div className="tab-strip" role="tablist" aria-label="Chế độ đăng ký phòng">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'register'}
            className={`tab-btn ${activeTab === 'register' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('register')}
          >
            Nộp phiếu đăng ký
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'lookup'}
            className={`tab-btn ${activeTab === 'lookup' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('lookup')}
          >
            Tra cứu trạng thái phiếu
          </button>
        </div>
      </div>

      {initError ? (
        <div className="banner-notice is-error" role="alert">
          <div className="banner-copy">
            <strong>Lỗi tải dữ liệu</strong>
            <p>{initError}</p>
          </div>
        </div>
      ) : null}

      {activeTab === 'register' ? (
        loadingInit ? (
          <div className="loading-state">Đang kiểm tra trạng thái đợt đăng ký...</div>
        ) : !roundsData.dang_mo ? (
          <div className="banner-notice is-closed">
            <div className="banner-copy">
              <strong>Hiện chưa có đợt đăng ký KTX nào đang mở</strong>
              <p>
                Chức năng nộp phiếu chỉ khả dụng khi Ban Quản Lý mở đợt đăng ký mới. Bạn có thể chuyển sang tab{' '}
                <strong>Tra cứu trạng thái phiếu</strong> để xem kết quả hồ sơ trước đó.
              </p>
            </div>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setActiveTab('lookup')}
            >
              Tra cứu hồ sơ
            </button>
          </div>
        ) : (
          <section className="surface-panel">
            {receipt ? (
              <div className="banner-notice is-success" role="status" style={{ marginBottom: 22 }}>
                <div className="banner-copy">
                  <strong>Nộp phiếu đăng ký thành công — Mã phiếu #{receipt.MaPhieu}</strong>
                  <p>
                    Sinh viên {receipt.HoTen} ({receipt.MaSinhVien}) · Đợt {receipt.NamHoc} ·{' '}
                    {receipt.TenLoaiPhong} · Trạng thái: {receipt.TrangThaiLabel}.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setActiveTab('lookup')}
                >
                  Kiểm tra trạng thái
                </button>
              </div>
            ) : null}

            <form className="form-stack" onSubmit={handleSubmit}>
              <fieldset className="form-fieldset">
                <legend>1. Đợt tuyển & loại phòng mong muốn</legend>
                <div className="form-grid">
                  <div className="field-group">
                    <label className="field-label" htmlFor="MaDotDangKy">
                      Đợt đăng ký <span>*</span>
                    </label>
                    <select
                      id="MaDotDangKy"
                      name="MaDotDangKy"
                      className="field-select"
                      value={form.MaDotDangKy}
                      onChange={handleChange}
                      required
                    >
                      {roundsData.dot_tuyens.map((dot) => (
                        <option key={dot.MaDotDangKy} value={dot.MaDotDangKy}>
                          {dot.NamHoc} (Đang mở)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="field-group">
                    <label className="field-label" htmlFor="MaLoaiPhong">
                      Loại phòng <span>*</span>
                    </label>
                    <select
                      id="MaLoaiPhong"
                      name="MaLoaiPhong"
                      className="field-select"
                      value={form.MaLoaiPhong}
                      onChange={handleChange}
                      required
                    >
                      {roomTypes.map((lp) => (
                        <option key={lp.MaLoai} value={lp.MaLoai}>
                          {lp.TenLoaiPhong} — {formatVnd(lp.Gia)}/tháng (còn {lp.SoChoTrong} chỗ)
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </fieldset>

              <fieldset className="form-fieldset">
                <legend>2. Thông tin cá nhân & học tập</legend>
                <div className="form-grid">
                  <div className="field-group">
                    <label className="field-label" htmlFor="MaSinhVien">
                      Mã sinh viên <span>*</span>
                    </label>
                    <input
                      id="MaSinhVien"
                      name="MaSinhVien"
                      className="field-input"
                      maxLength={10}
                      placeholder="VD: 23T1080089"
                      value={form.MaSinhVien}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="HoTen">
                      Họ và tên <span>*</span>
                    </label>
                    <input
                      id="HoTen"
                      name="HoTen"
                      className="field-input"
                      maxLength={100}
                      value={form.HoTen}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="NgaySinh">
                      Ngày sinh <span>*</span>
                    </label>
                    <input
                      id="NgaySinh"
                      name="NgaySinh"
                      type="date"
                      className="field-input"
                      value={form.NgaySinh}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="GioiTinh">
                      Giới tính <span>*</span>
                    </label>
                    <select
                      id="GioiTinh"
                      name="GioiTinh"
                      className="field-select"
                      value={form.GioiTinh}
                      onChange={handleChange}
                    >
                      <option value="true">Nam</option>
                      <option value="false">Nữ</option>
                    </select>
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="SoCCCD">
                      Số CCCD (12 chữ số) <span>*</span>
                    </label>
                    <input
                      id="SoCCCD"
                      name="SoCCCD"
                      className="field-input"
                      maxLength={12}
                      value={form.SoCCCD}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="SDT">
                      Số điện thoại <span>*</span>
                    </label>
                    <input
                      id="SDT"
                      name="SDT"
                      className="field-input"
                      maxLength={10}
                      placeholder="09xxxxxxxx"
                      value={form.SDT}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="email">
                      Email liên hệ <span>*</span>
                    </label>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      className="field-input"
                      maxLength={100}
                      value={form.email}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="Truong">
                      Trường thành viên <span>*</span>
                    </label>
                    <input
                      id="Truong"
                      name="Truong"
                      className="field-input"
                      maxLength={100}
                      placeholder="VD: Trường Đại học Khoa học"
                      value={form.Truong}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="Khoa">
                      Khoa <span>*</span>
                    </label>
                    <input
                      id="Khoa"
                      name="Khoa"
                      className="field-input"
                      maxLength={100}
                      value={form.Khoa}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="Nganh">
                      Ngành học <span>*</span>
                    </label>
                    <input
                      id="Nganh"
                      name="Nganh"
                      className="field-input"
                      maxLength={50}
                      value={form.Nganh}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="Lop">
                      Lớp <span>*</span>
                    </label>
                    <input
                      id="Lop"
                      name="Lop"
                      className="field-input"
                      maxLength={50}
                      value={form.Lop}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </div>
              </fieldset>

              <fieldset className="form-fieldset">
                <legend>3. Địa chỉ thường trú & thông tin gia đình</legend>
                <div className="form-grid">
                  <div className="field-group">
                    <label className="field-label" htmlFor="QuocGia">
                      Quốc gia <span>*</span>
                    </label>
                    <input
                      id="QuocGia"
                      name="QuocGia"
                      className="field-input"
                      maxLength={50}
                      value={form.QuocGia}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="Tinh">
                      Tỉnh / Thành phố <span>*</span>
                    </label>
                    <input
                      id="Tinh"
                      name="Tinh"
                      className="field-input"
                      maxLength={50}
                      value={form.Tinh}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="Phuong">
                      Phường / Xã <span>*</span>
                    </label>
                    <input
                      id="Phuong"
                      name="Phuong"
                      className="field-input"
                      maxLength={50}
                      value={form.Phuong}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="SoNha">
                      Số nhà / Đường / Thôn <span>*</span>
                    </label>
                    <input
                      id="SoNha"
                      name="SoNha"
                      className="field-input"
                      maxLength={60}
                      value={form.SoNha}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="TenCha">Họ tên cha</label>
                    <input
                      id="TenCha"
                      name="TenCha"
                      className="field-input"
                      maxLength={100}
                      value={form.TenCha}
                      onChange={handleChange}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="SDTCha">Số điện thoại cha</label>
                    <input
                      id="SDTCha"
                      name="SDTCha"
                      className="field-input"
                      maxLength={10}
                      value={form.SDTCha}
                      onChange={handleChange}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="TenMe">Họ tên mẹ</label>
                    <input
                      id="TenMe"
                      name="TenMe"
                      className="field-input"
                      maxLength={100}
                      value={form.TenMe}
                      onChange={handleChange}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="SDTMe">Số điện thoại mẹ</label>
                    <input
                      id="SDTMe"
                      name="SDTMe"
                      className="field-input"
                      maxLength={10}
                      value={form.SDTMe}
                      onChange={handleChange}
                    />
                  </div>
                </div>
              </fieldset>

              {submitError ? (
                <div className="banner-notice is-error" role="alert">
                  <div className="banner-copy">
                    <p>{submitError}</p>
                  </div>
                </div>
              ) : null}

              <div className="form-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setForm((prev) => ({
                      ...initialForm,
                      MaDotDangKy: prev.MaDotDangKy,
                      MaLoaiPhong: prev.MaLoaiPhong,
                    }))
                    setSubmitError('')
                  }}
                  disabled={submitting}
                >
                  Làm mới biểu mẫu
                </button>
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting ? 'Đang gửi phiếu...' : 'Nộp phiếu đăng ký'}
                </button>
              </div>
            </form>
          </section>
        )
      ) : (
        <section className="surface-panel" aria-labelledby="lookup-reg-title">
          <div className="section-head">
            <div>
              <h3 id="lookup-reg-title">Tra cứu kết quả đăng ký theo mã sinh viên</h3>
              <p className="section-sub">Nhập đúng mã sinh viên bạn đã dùng khi nộp phiếu</p>
            </div>
          </div>

          <form className="lookup-form" onSubmit={handleLookup}>
            <div className="field-group lookup-field">
              <label className="field-label" htmlFor="lookup-msv-input">Mã sinh viên</label>
              <input
                id="lookup-msv-input"
                className="field-input"
                placeholder="VD: 23T1080099"
                value={lookupMsv}
                onChange={(event) => setLookupMsv(event.target.value)}
              />
            </div>
            <button type="submit" className="btn-primary" disabled={lookupLoading}>
              {lookupLoading ? 'Đang tra cứu...' : 'Tra cứu phiếu'}
            </button>
          </form>

          {lookupError ? (
            <div className="banner-notice is-error" role="alert" style={{ marginTop: 18 }}>
              <div className="banner-copy">
                <p>{lookupError}</p>
              </div>
            </div>
          ) : null}

          {lookupResult ? (
            <div style={{ display: 'grid', gap: 16, marginTop: 20 }}>
              <div className="info-strip">
                <div className="info-cell">
                  <span>Mã sinh viên</span>
                  <strong>{lookupResult.SinhVien.MaSinhVien}</strong>
                </div>
                <div className="info-cell">
                  <span>Họ và tên</span>
                  <strong>{lookupResult.SinhVien.HoTen}</strong>
                </div>
                <div className="info-cell">
                  <span>Lớp</span>
                  <strong>{lookupResult.SinhVien.Lop}</strong>
                </div>
                <div className="info-cell">
                  <span>Trường</span>
                  <strong>{lookupResult.SinhVien.Truong}</strong>
                </div>
              </div>

              {lookupResult.PhieuDangKy.length === 0 ? (
                <div className="empty-state">Sinh viên này chưa nộp phiếu đăng ký nào.</div>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th scope="col">Mã phiếu</th>
                        <th scope="col">Đợt tuyển</th>
                        <th scope="col">Loại phòng</th>
                        <th scope="col">Ngày nộp</th>
                        <th scope="col">Trạng thái</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lookupResult.PhieuDangKy.map((p) => (
                        <tr key={p.MaPhieu}>
                          <td className="num-cell">#{p.MaPhieu}</td>
                          <td>{p.NamHoc}</td>
                          <td>{p.TenLoaiPhong || '—'}</td>
                          <td className="num-cell">{formatDateTimeVi(p.NgayLap)}</td>
                          <td>
                            <span
                              className={`status-badge ${statusClassMap[p.TrangThai] || 'is-neutral'}`}
                            >
                              {p.TrangThaiLabel}
                            </span>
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
      )}
    </div>
  )
}

export default StudentRegistrationPage
