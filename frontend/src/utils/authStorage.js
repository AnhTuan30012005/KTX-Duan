const TOKEN_KEY = 'ktx_admin_token'
const USER_KEY = 'ktx_admin_user'

export function getStoredToken() {
  return window.localStorage.getItem(TOKEN_KEY) || ''
}

export function getStoredUser() {
  const raw = window.localStorage.getItem(USER_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw)
  } catch {
    window.localStorage.removeItem(USER_KEY)
    return null
  }
}

export function saveAuthSession(token, user) {
  window.localStorage.setItem(TOKEN_KEY, token)
  window.localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function saveStoredUser(user) {
  window.localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function clearAuthSession() {
  window.localStorage.removeItem(TOKEN_KEY)
  window.localStorage.removeItem(USER_KEY)
}
