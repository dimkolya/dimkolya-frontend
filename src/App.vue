<script setup>
import { nextTick, onMounted, reactive, ref } from 'vue'
import { request, readToken, writeToken } from './api.js'

const registering = ref(false)
const token = ref(readToken())
const profile = ref(null)
const busy = ref(false)
const error = ref('')
const notice = ref('')
const fields = reactive({ username: '', email: '', password: '' })
const invalid = ref({})
const showPassword = ref(false)
const form = ref(null)
const heading = ref(null)

const usernameHint = 'От 3 до 20 символов: латинские буквы, цифры и знак подчёркивания.'
const passwordHint = 'От 8 до 64 символов, включая латинскую букву и цифру.'
const fieldHints = { username: usernameHint, email: 'Проверьте адрес почты.', password: passwordHint }

function resetFeedback() {
  invalid.value = {}
  error.value = ''
  notice.value = ''
}

function changeMode(value) {
  if (registering.value === value) return
  registering.value = value
  fields.password = ''
  showPassword.value = false
  resetFeedback()
}

function setToken(value) {
  token.value = value
  writeToken(value)
}

function signOut() {
  setToken('')
  profile.value = null
  registering.value = false
  Object.assign(fields, { username: '', email: '', password: '' })
  showPassword.value = false
  resetFeedback()
  nextTick(() => form.value?.elements.username.focus())
}

async function loadProfile() {
  busy.value = true
  error.value = ''
  try {
    profile.value = await request('/user/auth', { token: token.value })
    await nextTick()
    heading.value?.focus()
  } catch (problem) {
    if ([401, 403, 404].includes(problem.status)) {
      signOut()
      error.value = 'Сеанс завершён. Войдите снова.'
    } else {
      error.value = 'Не удалось загрузить профиль. Попробуйте ещё раз.'
    }
  } finally {
    busy.value = false
  }
}

function showFieldErrors(errors) {
  invalid.value = errors
  nextTick(() => form.value?.querySelector('[aria-invalid="true"]')?.focus())
}

async function submit() {
  if (busy.value) return
  resetFeedback()
  if (registering.value && new TextEncoder().encode(fields.password).length > 72) {
    showFieldErrors({ password: 'Пароль превышает 72 байта. Сократите его или используйте больше латинских букв.' })
    return
  }

  busy.value = true
  try {
    if (registering.value) {
      const result = await request('/user/register', { body: { ...fields } })
      if (!result.success) {
        const errors = {}
        if (result.usernameTaken) errors.username = 'Это имя уже занято.'
        if (result.emailTaken) errors.email = 'Этот адрес уже зарегистрирован.'
        if (!Object.keys(errors).length) throw new Error()
        showFieldErrors(errors)
        return
      }
      changeMode(false)
      notice.value = 'Аккаунт создан. Введите пароль, чтобы войти.'
      nextTick(() => form.value?.elements.password.focus())
      return
    }

    const result = await request('/jwt', { body: { username: fields.username, password: fields.password } })
    if (!result.token) throw new Error()
    setToken(result.token)
    fields.password = ''
    showPassword.value = false
    await loadProfile()
  } catch (problem) {
    const errors = Object.keys(problem.fieldErrors ?? {})
      .filter(field => field in fieldHints)
      .map(field => [field, registering.value ? fieldHints[field] : 'Проверьте значение.'])
    if (errors.length) showFieldErrors(Object.fromEntries(errors))
    else if (problem.status === 401 || problem.status === 403) error.value = 'Не удалось войти. Проверьте имя и пароль.'
    else error.value = 'Не удалось выполнить запрос. Проверьте соединение и попробуйте ещё раз.'
  } finally {
    busy.value = false
  }
}

onMounted(() => { if (token.value) loadProfile() })
</script>

<template>
  <main>
    <article aria-labelledby="title">
      <header class="masthead">
        <span class="brand">dimkolya</span>
        <span class="bookmark" aria-hidden="true"></span>
      </header>
      <div class="content">
        <h1 id="title" ref="heading" tabindex="-1">{{ token ? 'Профиль' : 'Личный кабинет' }}</h1>

        <template v-if="token">
          <p v-if="busy" role="status">Загружаем профиль…</p>
          <p v-if="error" class="message error" role="alert">{{ error }}</p>
          <dl v-if="profile">
            <dt>Имя пользователя</dt>
            <dd>{{ profile.username }}</dd>
            <dt>Электронная почта</dt>
            <dd>{{ profile.email }}</dd>
          </dl>
          <div class="actions">
            <button v-if="error" class="primary" type="button" :disabled="busy" @click="loadProfile">Повторить</button>
            <button class="secondary" type="button" :disabled="busy" @click="signOut">Выйти</button>
          </div>
        </template>

        <template v-else>
          <div class="modes" role="group" aria-label="Доступ к аккаунту">
            <button type="button" :aria-pressed="!registering" :disabled="busy" @click="changeMode(false)">Вход</button>
            <button type="button" :aria-pressed="registering" :disabled="busy" @click="changeMode(true)">Регистрация</button>
          </div>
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
                  :minlength="registering ? 8 : undefined" :pattern="registering ? '(?=.*[a-zA-Z])(?=.*[0-9]).+' : undefined"
                  :title="registering ? passwordHint : undefined" :disabled="busy" :aria-invalid="!!invalid.password"
                  :aria-describedby="invalid.password || registering ? 'password-help' : undefined" @input="delete invalid.password">
                <button type="button" class="reveal" aria-controls="password" :disabled="busy" @click="showPassword = !showPassword">{{ showPassword ? 'Скрыть' : 'Показать' }}</button>
              </div>
              <small v-if="invalid.password || registering" id="password-help" :class="{ 'field-error': invalid.password }">{{ invalid.password || passwordHint }}</small>
            </div>
            <button type="submit" class="primary" :disabled="busy">{{ busy ? 'Подождите…' : registering ? 'Создать аккаунт' : 'Войти' }}</button>
          </form>
        </template>
      </div>
    </article>
  </main>
</template>
