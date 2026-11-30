const storageKey = 'dimkolya.session'

export function readToken() {
  try {
    return sessionStorage.getItem(storageKey) || ''
  } catch {
    return ''
  }
}

export function writeToken(token) {
  try {
    if (token) sessionStorage.setItem(storageKey, token)
    else sessionStorage.removeItem(storageKey)
  } catch {
    // The current page still works when browser storage is unavailable.
  }
}

export async function request(path, { body, token } = {}) {
  const headers = { Accept: 'application/json' }
  if (body) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = 'Bearer ' + token
  const response = await fetch('/api/1' + path, {
    method: body ? 'POST' : 'GET',
    headers,
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
    signal: AbortSignal.timeout(20000),
  })
  if (!response.ok) {
    const detail = await response.json().catch(() => null)
    throw Object.assign(new Error(), { status: response.status, fieldErrors: detail?.fieldErrors })
  }
  return response.json()
}
