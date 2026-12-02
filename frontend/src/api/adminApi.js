import { apiRequest } from './client.js'

function buildQuery(params) {
  const qs = new URLSearchParams()
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      qs.set(key, String(value))
    }
  })
  const str = qs.toString()
  return str ? `?${str}` : ''
}

// --- Auth ---
export async function loginStaff(payload) {
  const res = await apiRequest('/api/auth/login', { method: 'POST', body: payload })
  return res.data
}

export async function logoutStaff(token) {
  return apiRequest('/api/auth/logout', { method: 'POST', token })
}

export async function getMyProfile(token, signal) {
  const res = await apiRequest('/api/auth/me', { token, signal })
  return res.data
}

export async function updateMyProfile(token, payload) {
  return apiRequest('/api/auth/me', { method: 'PUT', token, body: payload })
}

export async function changeMyPassword(token, payload) {
  return apiRequest('/api/auth/change-password', { method: 'PUT', token, body: payload })
}

// --- Staff: Đợt tuyển & Đăng ký ---
export async function getDotTuyens(token, signal) {
  const res = await apiRequest('/api/staff/dot-tuyen', { token, signal })
  return res.data
}

export async function createDotTuyen(token, payload) {
  return apiRequest('/api/staff/dot-tuyen', { method: 'POST', token, body: payload })
}

export async function toggleDotTuyen(token, maDot, trangThai) {
  return apiRequest(`/api/staff/dot-tuyen/${maDot}/trang-thai`, {
    method: 'PATCH',
    token,
    body: { TrangThai: trangThai },
  })
}

export async function getRegistrations(token, filters = {}, signal) {
  const res = await apiRequest(`/api/staff/dang-ky${buildQuery(filters)}`, { token, signal })
  return res.data
}

export async function approveRegistration(token, maPhieu, maPhong) {
  return apiRequest(`/api/staff/dang-ky/${maPhieu}/duyet`, {
    method: 'POST',
    token,
    body: { MaPhong: maPhong },
  })
}

export async function rejectRegistration(token, maPhieu) {
  return apiRequest(`/api/staff/dang-ky/${maPhieu}/tu-choi`, { method: 'POST', token })
}

// --- Staff: Sinh viên ---
export async function getStudents(token, q = '', signal) {
  const res = await apiRequest(`/api/staff/sinh-vien${buildQuery({ q })}`, { token, signal })
  return res.data
}

export async function createStudent(token, payload) {
  return apiRequest('/api/staff/sinh-vien', { method: 'POST', token, body: payload })
}

export async function updateStudent(token, svId, payload) {
  return apiRequest(`/api/staff/sinh-vien/${svId}`, { method: 'PUT', token, body: payload })
}

// --- Staff: KTX, Phòng, Hợp đồng & Tiền cọc ---
export async function getKtxList(token, signal) {
  const res = await apiRequest('/api/staff/ktx', { token, signal })
  return res.data
}

export async function getStaffRooms(token, filters = {}, signal) {
  const res = await apiRequest(`/api/staff/phong${buildQuery(filters)}`, { token, signal })
  return res.data
}

export async function getContracts(token, filters = {}, signal) {
  const res = await apiRequest(`/api/staff/hop-dong${buildQuery(filters)}`, { token, signal })
  return res.data
}

export async function createContract(token, payload) {
  return apiRequest('/api/staff/hop-dong', { method: 'POST', token, body: payload })
}

export async function processDeposit(token, maHopDong, hanhDong) {
  return apiRequest(`/api/staff/hop-dong/${maHopDong}/tien-coc`, {
    method: 'POST',
    token,
    body: { HanhDong: hanhDong },
  })
}

// --- Staff: Hóa đơn phòng & Điện nước ---
export async function getStaffRoomInvoices(token, filters = {}, signal) {
  const res = await apiRequest(`/api/staff/hoa-don-phong${buildQuery(filters)}`, {
    token,
    signal,
  })
  return res.data
}

export async function createRoomInvoice(token, payload) {
  return apiRequest('/api/staff/hoa-don-phong', { method: 'POST', token, body: payload })
}

export async function generateMonthlyRoomInvoices(token, payload) {
  return apiRequest('/api/staff/hoa-don-phong/tao-hang-loat', {
    method: 'POST',
    token,
    body: payload,
  })
}

export async function payRoomInvoiceDirect(token, maHoaDon, payload = {}) {
  return apiRequest(`/api/staff/hoa-don-phong/${maHoaDon}/thanh-toan`, {
    method: 'POST',
    token,
    body: payload,
  })
}

export async function getStaffUtilityInvoices(token, filters = {}, signal) {
  const res = await apiRequest(`/api/staff/hoa-don-dien-nuoc${buildQuery(filters)}`, {
    token,
    signal,
  })
  return res.data
}

export async function createUtilityInvoice(token, payload) {
  return apiRequest('/api/staff/hoa-don-dien-nuoc', { method: 'POST', token, body: payload })
}

export async function payUtilityInvoiceDirect(token, maHoaDon, payload = {}) {
  return apiRequest(`/api/staff/hoa-don-dien-nuoc/${maHoaDon}/thanh-toan`, {
    method: 'POST',
    token,
    body: payload,
  })
}

// --- Staff: Quá hạn & Email ---
export async function getOverdueRoomInvoices(token, filters = {}, signal) {
  const res = await apiRequest(`/api/staff/qua-han/tien-phong${buildQuery(filters)}`, {
    token,
    signal,
  })
  return res.data
}

export async function sendOverdueRoomEmails(token, payload = {}) {
  return apiRequest('/api/staff/qua-han/tien-phong/gui-email', {
    method: 'POST',
    token,
    body: payload,
  })
}

export async function getOverdueUtilityInvoices(token, filters = {}, signal) {
  const res = await apiRequest(`/api/staff/qua-han/dien-nuoc${buildQuery(filters)}`, {
    token,
    signal,
  })
  return res.data
}

export async function sendOverdueUtilityEmails(token, payload = {}) {
  return apiRequest('/api/staff/qua-han/dien-nuoc/gui-email', {
    method: 'POST',
    token,
    body: payload,
  })
}

// --- Staff: Thông báo ---
export async function getStaffNotifications(token, signal) {
  const res = await apiRequest('/api/staff/thong-bao', { token, signal })
  return res.data
}

export async function createStaffNotification(token, noiDung) {
  return apiRequest('/api/staff/thong-bao', {
    method: 'POST',
    token,
    body: { NoiDung: noiDung },
  })
}

// --- BQL ---
export async function getBqlStatistics(token, signal) {
  const res = await apiRequest('/api/bql/thong-ke', { token, signal })
  return res.data
}

export async function getUtilityPricing(token, signal) {
  const res = await apiRequest('/api/bql/gia-dien-nuoc', { token, signal })
  return res.data
}

export async function updateUtilityPricing(token, payload) {
  return apiRequest('/api/bql/gia-dien-nuoc', { method: 'PUT', token, body: payload })
}

export async function getBqlRoomTypes(token, signal) {
  const res = await apiRequest('/api/bql/loai-phong', { token, signal })
  return res.data
}

export async function updateBqlRoomType(token, maLoai, payload) {
  return apiRequest(`/api/bql/loai-phong/${maLoai}`, { method: 'PUT', token, body: payload })
}

export async function getStaffAccounts(token, signal) {
  const res = await apiRequest('/api/bql/nhan-vien', { token, signal })
  return res.data
}

export async function createStaffAccount(token, payload) {
  return apiRequest('/api/bql/nhan-vien', { method: 'POST', token, body: payload })
}

export async function toggleStaffAccountStatus(token, maNv, trangThai) {
  return apiRequest(`/api/bql/nhan-vien/${maNv}/trang-thai`, {
    method: 'PATCH',
    token,
    body: { TrangThai: trangThai },
  })
}

export async function updateRoomMaintenance(token, maPhong, trangThai) {
  return apiRequest(`/api/bql/phong/${maPhong}/bao-tri`, {
    method: 'PATCH',
    token,
    body: { TrangThai: trangThai },
  })
}
