<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { request, setToken, token } from '../api.js'
import {
  clearMailLink, linkGeneration, loadMailStatus, mailStatus, passwordBytesError,
  passwordHint, passwordPattern, pendingToken,
} from '../accountMail.js'

const route = useRoute()
const mode = computed(() => route.name)
const forgot = computed(() => mode.value === 'forgot-password')
const reset = computed(() => mode.value === 'reset-password')
const email = ref('')
const password = ref('')
const confirmation = ref('')
const form = ref(null)
const error = ref('')
const fieldError = ref('')
const invalidField = ref('')
const busy = ref(false)
const done = ref(false)
const invalidLink = ref(false)
let sequence = 0

function resetForm() {
  sequence++
  email.value = password.value = confirmation.value = ''
  error.value = fieldError.value = invalidField.value = ''
  busy.value = done.value = false
  invalidLink.value = !forgot.value && !pendingToken(mode.value)
}

watch([mode, linkGeneration], resetForm, { immediate: true })
onMounted(loadMailStatus)
onUnmounted(() => { sequence++ })

function showFieldError(name, message) {
  invalidField.value = name
  fieldError.value = message
  nextTick(() => form.value?.elements[name]?.focus())
}

async function submit() {
  if (busy.value || done.value || mailStatus.value !== 'enabled') return
  error.value = fieldError.value = invalidField.value = ''
  const actionToken = pendingToken(mode.value)
  if (!forgot.value && !actionToken) {
    invalidLink.value = true
    return
  }
  if (reset.value) {
    const message = passwordBytesError(password.value)
    if (message) return showFieldError('password', message)
    if (password.value !== confirmation.value) return showFieldError('confirmation', 'Пароли должны совпадать.')
  }

  const attempt = ++sequence
  busy.value = true
  try {
    if (forgot.value) {
      await request('/account/password/forgot', { body: { email: email.value } })
    } else if (reset.value) {
      await request('/account/password/reset', { body: { token: actionToken, password: password.value } })
    } else {
      await request('/account/email/verify', { body: { token: actionToken } })
    }
    if (attempt !== sequence) return
    if (!forgot.value) clearMailLink()
    if (reset.value) setToken('')
    password.value = confirmation.value = ''
    done.value = true
  } catch (problem) {
    if (attempt !== sequence) return
    if (problem.fieldErrors?.password) showFieldError('password', passwordHint)
    else if (forgot.value && problem.status === 400) showFieldError('email', 'Проверьте адрес почты.')
    else if (!forgot.value && [400, 404, 410].includes(problem.status)) {
      clearMailLink()
      password.value = confirmation.value = ''
      invalidLink.value = true
    } else if (problem.status === 429) error.value = 'Слишком много запросов. Подождите и попробуйте снова.'
    else error.value = 'Не удалось выполнить запрос. Попробуйте ещё раз.'
  } finally {
    if (attempt === sequence) busy.value = false
  }
}
</script>

<template>
  <main class="account">
    <article class="glass account-panel" aria-labelledby="title">
      <h1 id="title">{{ route.meta.title }}</h1>
      <p v-if="mailStatus === 'loading'" role="status">Загрузка…</p>
      <template v-else-if="mailStatus !== 'enabled'">
        <p class="message error" role="alert">Почтовый сервис сейчас недоступен.</p>
        <button class="secondary" type="button" @click="loadMailStatus(true)">Проверить ещё раз</button>
      </template>
      <template v-else-if="done">
        <p class="message success" role="status">
          {{ forgot ? 'Если этот адрес подтверждён в вашем аккаунте, вы получите письмо со ссылкой для смены пароля.'
            : reset ? 'Пароль изменён. Войдите с новым паролем.' : 'Адрес электронной почты подтверждён.' }}
        </p>
      </template>
      <template v-else-if="invalidLink">
        <p class="message error" role="alert">Ссылка недействительна или уже использована.</p>
        <p v-if="reset"><RouterLink to="/forgot-password">Запросить новую ссылку</RouterLink></p>
        <p v-else>Запросите новое письмо в профиле.</p>
      </template>
      <template v-else>
        <p v-if="forgot">Введите подтверждённый адрес почты вашего аккаунта.</p>
        <p v-else-if="!reset">Нажмите кнопку, чтобы подтвердить адрес почты вашего аккаунта.</p>
        <p v-if="error" class="message error" role="alert">{{ error }}</p>
        <form ref="form" :aria-busy="busy" @submit.prevent="submit">
          <div v-if="forgot" class="field">
            <label for="email">Электронная почта</label>
            <input id="email" v-model="email" type="email" name="email" autocomplete="email" maxlength="254"
              required :disabled="busy" :aria-invalid="invalidField === 'email'"
              :aria-describedby="invalidField === 'email' ? 'email-error' : undefined" @input="invalidField = ''">
            <small v-if="invalidField === 'email'" id="email-error" class="field-error">{{ fieldError }}</small>
          </div>
          <template v-if="reset">
            <div class="field">
              <label for="password">Новый пароль</label>
              <input id="password" v-model="password" type="password" name="password" autocomplete="new-password"
                required minlength="8" maxlength="64" :pattern="passwordPattern" :title="passwordHint" :disabled="busy"
                :aria-invalid="invalidField === 'password'" aria-describedby="password-help" @input="invalidField = ''">
              <small id="password-help" :class="{ 'field-error': invalidField === 'password' }">
                {{ invalidField === 'password' ? fieldError : passwordHint }}
              </small>
            </div>
            <div class="field">
              <label for="confirmation">Повторите пароль</label>
              <input id="confirmation" v-model="confirmation" type="password" name="confirmation" autocomplete="new-password"
                required maxlength="64" :disabled="busy" :aria-invalid="invalidField === 'confirmation'"
                :aria-describedby="invalidField === 'confirmation' ? 'confirmation-error' : undefined" @input="invalidField = ''">
              <small v-if="invalidField === 'confirmation'" id="confirmation-error" class="field-error">{{ fieldError }}</small>
            </div>
          </template>
          <button type="submit" class="primary" :disabled="busy">
            {{ busy ? 'Подождите…' : forgot ? 'Отправить ссылку' : reset ? 'Изменить пароль' : 'Подтвердить почту' }}
          </button>
        </form>
      </template>
      <p class="mail-navigation">
        <RouterLink :to="token ? '/profile' : '/login'">{{ token ? 'В профиль' : 'Ко входу' }}</RouterLink>
      </p>
    </article>
  </main>
</template>
