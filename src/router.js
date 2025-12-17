import { createRouter, createWebHistory } from 'vue-router'

import Home from './views/Home.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: Home },
    { path: '/subventions', component: () => import('./views/Subventions.vue') },
    { path: '/lieux', component: () => import('./views/Places.vue') },
  ]
})

export default router