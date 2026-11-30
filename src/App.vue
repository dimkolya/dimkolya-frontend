<script setup>
import { RouterLink, RouterView } from 'vue-router'
import { token } from './api.js'
</script>

<template>
  <header class="site-header">
    <div class="shell header-inner">
      <RouterLink class="brand" to="/" aria-label="dimkolya — главная">
        <span class="bookmark" aria-hidden="true"></span>
        dimkolya
      </RouterLink>
      <nav aria-label="Основная навигация">
        <RouterLink v-if="token" to="/profile">Профиль</RouterLink>
        <template v-else>
          <RouterLink to="/login">Вход</RouterLink>
          <RouterLink to="/register">Регистрация</RouterLink>
        </template>
      </nav>
    </div>
  </header>
  <RouterView />
  <footer class="site-footer">
    <div class="shell">© dimkolya</div>
  </footer>
</template>
