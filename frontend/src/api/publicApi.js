import { apiRequest } from './client.js'

export async function getActiveRecruitmentRounds(signal) {
  const res = await apiRequest('/api/public/dot-tuyen/active', { signal })
  return res.data
}

export async function getPublicRoomTypes(signal) {
  const res = await apiRequest('/api/public/loai-phong', { signal })
  return res.data
}

export async function getPublicNotifications(limit = 10, signal) {
  const res = await apiRequest(`/api/public/thong-bao?limit=${limit}`, { signal })
  return res.data
}

export async function submitPublicRegistration(payload) {
  return apiRequest('/api/public/dang-ky', { method: 'POST', body: payload })
}

export async function lookupPublicRegistration(msv, signal) {
  const res = await apiRequest(
    `/api/public/dang-ky/tra-cuu?msv=${encodeURIComponent(msv)}`,
    { signal },
  )
  return res.data
}

export async function getRoomInvoicesByMsv(msv, signal) {
  const res = await apiRequest(
    `/api/public/hoa-don-phong?msv=${encodeURIComponent(msv)}`,
    { signal },
  )
  return res.data
}

export async function payRoomInvoice(maHoaDon, payload) {
  return apiRequest(`/api/public/hoa-don-phong/${maHoaDon}/thanh-toan`, {
    method: 'POST',
    body: payload,
  })
}

export async function getUtilityInvoicesByRoom(tenPhong, signal) {
  const res = await apiRequest(
    `/api/public/hoa-don-dien-nuoc?ten_phong=${encodeURIComponent(tenPhong)}`,
    { signal },
  )
  return res.data
}

export async function payUtilityInvoice(maHoaDon, payload) {
  return apiRequest(`/api/public/hoa-don-dien-nuoc/${maHoaDon}/thanh-toan`, {
    method: 'POST',
    body: payload,
  })
}

export async function getDepositsByMsv(msv, signal) {
  const res = await apiRequest(
    `/api/public/tien-coc?msv=${encodeURIComponent(msv)}`,
    { signal },
  )
  return res.data
}

export async function payDeposit(maHopDong, payload) {
  return apiRequest(`/api/public/tien-coc/${maHopDong}/thanh-toan`, {
    method: 'POST',
    body: payload,
  })
}
