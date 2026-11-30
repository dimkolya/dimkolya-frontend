import { ref } from 'vue'
import { request } from './api.js'

export const mailStatus = ref('loading')
let capabilitiesRequest

export function loadMailStatus(reload = false) {
  if (capabilitiesRequest) return capabilitiesRequest
  if (!reload && ['enabled', 'disabled'].includes(mailStatus.value)) return
  mailStatus.value = 'loading'
  capabilitiesRequest = request('/account/capabilities')
    .then(result => { mailStatus.value = result?.mailEnabled === true ? 'enabled' : 'disabled' })
    .catch(problem => {
      mailStatus.value = [401, 403, 404].includes(problem.status) ? 'disabled' : 'error'
    })
    .finally(() => { capabilitiesRequest = undefined })
  return capabilitiesRequest
}

const storageKey = 'dimkolya.mailLink'
export const linkGeneration = ref(0)
let pendingLink
try {
  pendingLink = JSON.parse(sessionStorage.getItem(storageKey))
} catch {
  // A restricted browser can still open and submit a link in this page.
}

export function clearMailLink() {
  pendingLink = undefined
  try { sessionStorage.removeItem(storageKey) } catch { /* Storage is optional. */ }
}

export function captureMailLink(hash) {
  const match = /^#(verify-email|reset-password)=(.*)$/.exec(hash)
  if (!match) return
  const [, action, value] = match
  clearMailLink()
  if (/^[A-Za-z0-9_-]{43}$/.test(value)) {
    pendingLink = { action, value }
    try { sessionStorage.setItem(storageKey, JSON.stringify(pendingLink)) } catch { /* In-memory fallback. */ }
  }
  linkGeneration.value++
  return '/' + action
}

export function pendingToken(action) {
  return pendingLink?.action === action ? pendingLink.value : ''
}

export function discardUnrelatedLink(action) {
  if (pendingLink && pendingLink.action !== action) clearMailLink()
}

export const passwordHint = 'От 8 до 64 символов, включая латинскую букву и цифру.'
export const passwordPattern = '(?=.*[a-zA-Z])(?=.*[0-9]).+'
export function passwordBytesError(password) {
  return new TextEncoder().encode(password).length > 72
    ? 'Пароль превышает 72 байта. Сократите его или используйте больше латинских букв.'
    : ''
}
