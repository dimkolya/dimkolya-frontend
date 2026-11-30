<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { request, setToken, token } from '../api.js'

const router = useRouter()
const profile = ref(null)
const busy = ref(true)
const error = ref('')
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
  } catch (problem) {
    if (!active) return
    if ([401, 403, 404].includes(problem.status)) signOut(true)
    else error.value = 'Не удалось загрузить профиль. Попробуйте ещё раз.'
  } finally {
    busy.value = false
  }
}

onMounted(loadProfile)
onUnmounted(() => { active = false })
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
      </dl>
      <div class="actions">
        <button v-if="error" class="primary" type="button" :disabled="busy" @click="loadProfile">Повторить</button>
        <button class="secondary" type="button" @click="signOut()">Выйти</button>
      </div>
    </article>
  </main>
</template>
