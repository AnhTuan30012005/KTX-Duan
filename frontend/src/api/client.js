const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')

export class ApiClientError extends Error {
  constructor(message, { status = 0, code = 'NETWORK_ERROR', details = null } = {}) {
    super(message)
    this.name = 'ApiClientError'
    this.status = status
    this.code = code
    this.details = details
  }
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, token, headers: extraHeaders = {}, signal } = options
  const headers = { ...extraHeaders }

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  let response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    })
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw err
    }
    throw new ApiClientError(
      'Không thể kết nối tới máy chủ. Vui lòng kiểm tra backend đang chạy.',
      { status: 0, code: 'NETWORK_ERROR' },
    )
  }

  let payload = null
  const contentType = response.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    payload = await response.json()
  }

  if (!response.ok) {
    throw new ApiClientError(
      payload?.message || `Yêu cầu thất bại (mã lỗi ${response.status}).`,
      {
        status: response.status,
        code: payload?.code || `HTTP_${response.status}`,
        details: payload?.details || null,
      },
    )
  }

  return payload
}
