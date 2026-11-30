import { ref } from 'vue'

const storageKey = 'dimkolya.session'

function readToken() {
  try {
    return sessionStorage.getItem(storageKey) || ''
  } catch {
    return ''
  }
}

export const token = ref(readToken())

export function setToken(value) {
  token.value = value
  try {
    if (value) sessionStorage.setItem(storageKey, value)
    else sessionStorage.removeItem(storageKey)
  } catch {
    // The current page still works when browser storage is unavailable.
  }
}

export async function request(path, { body, token, method = body ? 'POST' : 'GET' } = {}) {
  const headers = { Accept: 'application/json' }
  if (body) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = 'Bearer ' + token
  const response = await fetch('/api/1' + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
    signal: AbortSignal.timeout(20000),
  })
  if (!response.ok) {
    const detail = await response.json().catch(() => null)
    throw Object.assign(new Error(), { status: response.status, fieldErrors: detail?.fieldErrors })
  }
  const content = await response.text()
  return content ? JSON.parse(content) : null
}
