<script setup>
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { request, setToken } from '../api.js'
import { loadMailStatus, mailStatus, passwordBytesError, passwordHint, passwordPattern } from '../accountMail.js'

const route = useRoute()
const router = useRouter()
const registering = computed(() => route.name === 'register')
const busy = ref(false)
const error = ref(window.history.state?.expired ? 'Сеанс завершён. Войдите снова.' : '')
const notice = ref('')
const fields = reactive({ username: '', email: '', password: '' })
const invalid = ref({})
const showPassword = ref(false)
const form = ref(null)
let sequence = 0

const usernameHint = 'От 3 до 20 символов: латинские буквы, цифры и знак подчёркивания.'
const fieldHints = { username: usernameHint, email: 'Проверьте адрес почты.', password: passwordHint }

function resetFeedback() {
  invalid.value = {}
  error.value = ''
  notice.value = ''
}

watch(() => route.name, () => {
  sequence++
  busy.value = false
  fields.password = ''
  showPassword.value = false
  resetFeedback()
})
onUnmounted(() => { sequence++ })
onMounted(loadMailStatus)

function showFieldErrors(errors) {
  invalid.value = errors
  nextTick(() => form.value?.querySelector('[aria-invalid="true"]')?.focus())
}

async function submit() {
  if (busy.value) return
  resetFeedback()
  const passwordError = registering.value && passwordBytesError(fields.password)
  if (passwordError) {
    showFieldErrors({ password: passwordError })
    return
  }

  busy.value = true
  const attempt = ++sequence
  try {
    if (registering.value) {
      const result = await request('/user/register', { body: { ...fields } })
      if (attempt !== sequence) return
      if (!result.success) {
        const errors = {}
        if (result.usernameTaken) errors.username = 'Это имя уже занято.'
        if (result.emailTaken) errors.email = 'Этот адрес уже зарегистрирован.'
        if (!Object.keys(errors).length) throw new Error()
        showFieldErrors(errors)
        return
      }
      await router.push({ name: 'login' })
      await nextTick()
      if (route.name !== 'login') return
      notice.value = mailStatus.value === 'enabled'
        ? 'Аккаунт создан. Введите пароль, чтобы войти. Проверьте почту для подтверждения адреса.'
        : 'Аккаунт создан. Введите пароль, чтобы войти.'
      nextTick(() => form.value?.elements.password.focus())
      return
    }

    const result = await request('/jwt', { body: { username: fields.username, password: fields.password } })
    if (attempt !== sequence) return
    if (!result.token) throw new Error()
    setToken(result.token)
    await router.replace({ name: 'profile' })
  } catch (problem) {
    if (attempt !== sequence) return
    const errors = Object.keys(problem.fieldErrors ?? {})
      .filter(field => field in fieldHints)
      .map(field => [field, registering.value ? fieldHints[field] : 'Проверьте значение.'])
    if (errors.length) showFieldErrors(Object.fromEntries(errors))
    else if (problem.status === 401 || problem.status === 403) error.value = 'Не удалось войти. Проверьте имя и пароль.'
    else error.value = 'Не удалось выполнить запрос. Проверьте соединение и попробуйте ещё раз.'
  } finally {
    if (attempt === sequence) busy.value = false
  }
}
</script>

<template>
  <main class="account">
    <article class="glass account-panel" aria-labelledby="title">
      <h1 id="title">{{ registering ? 'Регистрация' : 'Вход' }}</h1>
      <p v-if="notice" class="message success" role="status">{{ notice }}</p>
      <p v-if="error" class="message error" role="alert">{{ error }}</p>
      <form ref="form" :aria-busy="busy" @submit.prevent="submit">
        <div class="field">
          <label for="username">Имя пользователя</label>
          <input id="username" v-model="fields.username" name="username" autocomplete="username" required
            autocapitalize="none" spellcheck="false" maxlength="20" :minlength="registering ? 3 : undefined"
            :pattern="registering ? '[a-zA-Z0-9_]+' : undefined" :title="registering ? usernameHint : undefined"
            :disabled="busy" :aria-invalid="!!invalid.username" :aria-describedby="invalid.username || registering ? 'user-help' : undefined"
            @input="delete invalid.username">
          <small v-if="invalid.username || registering" id="user-help" :class="{ 'field-error': invalid.username }">{{ invalid.username || usernameHint }}</small>
        </div>
        <div v-if="registering" class="field">
          <label for="email">Электронная почта</label>
          <input id="email" v-model="fields.email" type="email" name="email" autocomplete="email" required
            autocapitalize="none" spellcheck="false" maxlength="254" :disabled="busy" :aria-invalid="!!invalid.email"
            :aria-describedby="invalid.email ? 'email-help' : undefined" @input="delete invalid.email">
          <small v-if="invalid.email" id="email-help" class="field-error">{{ invalid.email }}</small>
        </div>
        <div class="field">
          <label for="password">Пароль</label>
          <div class="secret">
            <input id="password" v-model="fields.password" name="password" :type="showPassword ? 'text' : 'password'"
              :autocomplete="registering ? 'new-password' : 'current-password'" required maxlength="64"
              :minlength="registering ? 8 : undefined" :pattern="registering ? passwordPattern : undefined"
              :title="registering ? passwordHint : undefined" :disabled="busy" :aria-invalid="!!invalid.password"
              :aria-describedby="invalid.password || registering ? 'password-help' : undefined" @input="delete invalid.password">
            <button type="button" class="reveal" aria-controls="password" :disabled="busy" @click="showPassword = !showPassword">{{ showPassword ? 'Скрыть' : 'Показать' }}</button>
          </div>
          <small v-if="invalid.password || registering" id="password-help" :class="{ 'field-error': invalid.password }">{{ invalid.password || passwordHint }}</small>
        </div>
        <button type="submit" class="primary" :disabled="busy">{{ busy ? 'Подождите…' : registering ? 'Создать аккаунт' : 'Войти' }}</button>
      </form>
      <p v-if="!registering && mailStatus === 'enabled'" class="mail-navigation">
        <RouterLink to="/forgot-password">Забыли пароль?</RouterLink>
      </p>
    </article>
  </main>
</template>
