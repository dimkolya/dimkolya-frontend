import './assets/main.css'
import './assets/account-mail.css'

import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import App from './App.vue'
import HomeView from './views/HomeView.vue'
import AuthView from './views/AuthView.vue'
import ProfileView from './views/ProfileView.vue'
import AccountMailView from './views/AccountMailView.vue'
import { token } from './api.js'
import { captureMailLink, discardUnrelatedLink } from './accountMail.js'

// Strip mail credentials before Vue Router records the initial history entry.
const mailPath = captureMailLink(location.hash)
if (mailPath) history.replaceState(null, '', mailPath)

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: HomeView, meta: { title: 'Главная' } },
    { path: '/login', name: 'login', component: AuthView, meta: { title: 'Вход' } },
    { path: '/register', name: 'register', component: AuthView, meta: { title: 'Регистрация' } },
    { path: '/profile', name: 'profile', component: ProfileView, meta: { title: 'Профиль' } },
    { path: '/forgot-password', name: 'forgot-password', component: AccountMailView, meta: { title: 'Восстановление пароля' } },
    { path: '/reset-password', name: 'reset-password', component: AccountMailView, meta: { title: 'Новый пароль' } },
    { path: '/verify-email', name: 'verify-email', component: AccountMailView, meta: { title: 'Подтверждение почты' } },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior: (_to, _from, saved) => saved || { top: 0 },
})

router.beforeEach(to => {
  const path = captureMailLink(to.hash)
  if (path) return { path, replace: true }
  discardUnrelatedLink(to.name)
  if (to.name === 'profile' && !token.value) return { name: 'login', replace: true }
  if (token.value && (to.name === 'login' || to.name === 'register')) return { name: 'profile', replace: true }
})

router.afterEach(to => { document.title = to.meta.title + ' · dimkolya' })

createApp(App).use(router).mount('#app')
