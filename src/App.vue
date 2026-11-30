<script setup>
import { RouterLink, RouterView } from 'vue-router'
import { token } from './api.js'
import GlassOptics from './GlassOptics.vue'

const glintEnabled = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)')

function moveGlint(event) {
  if (!glintEnabled.matches || event.pointerType === 'touch') return
  const capsule = event.currentTarget
  const bounds = capsule.getBoundingClientRect()
  capsule.style.setProperty('--glint-x', ((event.clientX - bounds.left) / bounds.width * 100).toFixed(1) + '%')
}

function resetGlint(event) {
  event.currentTarget.style.removeProperty('--glint-x')
}
</script>

<template>
  <GlassOptics />
  <header class="site-header">
    <div class="shell glass header-inner" @pointermove="moveGlint" @pointerleave="resetGlint">
      <RouterLink class="brand" to="/" aria-label="dimkolya — главная">
        dimkolya
      </RouterLink>
      <nav aria-label="Основная навигация">
        <RouterLink v-if="token" to="/profile">Профиль</RouterLink>
        <template v-else>
          <RouterLink to="/login">Вход</RouterLink>
          <RouterLink class="register-link" to="/register">Регистрация</RouterLink>
        </template>
      </nav>
    </div>
  </header>
  <RouterView />
  <footer class="site-footer glass">
    <div class="shell footer-inner">© dimkolya</div>
  </footer>
</template>
