import './assets/main.css'

import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import App from './App.vue'
import HomeView from './views/HomeView.vue'
import AuthView from './views/AuthView.vue'
import ProfileView from './views/ProfileView.vue'
import { token } from './api.js'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: HomeView, meta: { title: 'Главная' } },
    { path: '/login', name: 'login', component: AuthView, meta: { title: 'Вход' } },
    { path: '/register', name: 'register', component: AuthView, meta: { title: 'Регистрация' } },
    { path: '/profile', name: 'profile', component: ProfileView, meta: { title: 'Профиль' } },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior: (_to, _from, saved) => saved || { top: 0 },
})

router.beforeEach(to => {
  if (to.name === 'profile' && !token.value) return { name: 'login', replace: true }
  if (token.value && (to.name === 'login' || to.name === 'register')) return { name: 'profile', replace: true }
})

router.afterEach(to => { document.title = to.meta.title + ' · dimkolya' })

createApp(App).use(router).mount('#app')
