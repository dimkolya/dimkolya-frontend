<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { request, setToken, token } from '../api.js'
import { loadMailStatus, mailStatus } from '../accountMail.js'

const router = useRouter()
const profile = ref(null)
const busy = ref(true)
const error = ref('')
const resending = ref(false)
const mailNotice = ref('')
const mailError = ref('')
let active = true

function signOut(expired = false) {
  setToken('')
  router.replace({ name: 'login', state: { expired } })
}

async function loadProfile() {
  busy.value = true
  error.value = ''
  try {
    profile.value = await request('/user/auth', { token: token.value })
    if (profile.value.emailVerified) mailNotice.value = mailError.value = ''
  } catch (problem) {
    if (!active) return
    if ([401, 403, 404].includes(problem.status)) signOut(true)
    else error.value = 'Не удалось загрузить профиль. Попробуйте ещё раз.'
  } finally {
    busy.value = false
  }
}

async function resendVerification() {
  if (resending.value) return
  resending.value = true
  mailNotice.value = ''
  mailError.value = ''
  try {
    await request('/account/email/resend', { method: 'POST', token: token.value })
    mailNotice.value = 'Запрос принят. Проверьте почту и папку «Спам».'
  } catch (problem) {
    if (!active) return
    if (problem.status === 401 || problem.status === 403) signOut(true)
    else if (problem.status === 429) mailError.value = 'Письмо уже запрашивали. Подождите и попробуйте снова.'
    else mailError.value = 'Не удалось запросить письмо. Попробуйте ещё раз.'
  } finally {
    resending.value = false
  }
}

onMounted(loadProfile)
onMounted(loadMailStatus)

function refreshVerification() {
  if (!busy.value && mailStatus.value === 'enabled' && profile.value?.emailVerified === false) loadProfile()
}
onMounted(() => window.addEventListener('focus', refreshVerification))
onUnmounted(() => {
  active = false
  window.removeEventListener('focus', refreshVerification)
})
</script>

<template>
  <main class="account">
    <article class="glass account-panel" aria-labelledby="title">
      <h1 id="title">Профиль</h1>
      <p v-if="busy" role="status">Загружаем профиль…</p>
      <p v-if="error" class="message error" role="alert">{{ error }}</p>
      <dl v-if="profile">
        <dt>Имя пользователя</dt>
        <dd>{{ profile.username }}</dd>
        <dt>Электронная почта</dt>
        <dd>{{ profile.email }}</dd>
        <template v-if="mailStatus === 'enabled' && typeof profile.emailVerified === 'boolean'">
          <dt>Подтверждение почты</dt>
          <dd>{{ profile.emailVerified ? 'Адрес подтверждён' : 'Адрес ещё не подтверждён' }}</dd>
        </template>
      </dl>
      <p v-if="mailNotice" class="message success" role="status">{{ mailNotice }}</p>
      <p v-if="mailError" class="message error" role="alert">{{ mailError }}</p>
      <div class="actions">
        <button v-if="mailStatus === 'enabled' && profile?.emailVerified === false" type="button" class="secondary"
          :disabled="resending" @click="resendVerification">{{ resending ? 'Отправляем…' : 'Отправить письмо повторно' }}</button>
        <button v-if="error" class="primary" type="button" :disabled="busy" @click="loadProfile">Повторить</button>
        <button class="secondary" type="button" @click="signOut()">Выйти</button>
      </div>
    </article>
  </main>
</template>
