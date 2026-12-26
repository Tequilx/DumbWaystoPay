// One app, one route per screen (AGENTS.md section 4).
import { createRouter, createWebHistory } from 'vue-router'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/tv' },
    { path: '/ipad', component: () => import('@/screens/ipad/IpadScreen.vue') }, // ฝน
    { path: '/tv', component: () => import('@/screens/tv/TvScreen.vue') }, // ฝน
    { path: '/vote', component: () => import('@/screens/vote/VoteScreen.vue') }, // บอย
    { path: '/login', component: () => import('@/screens/admin/LoginScreen.vue') }, // บอย
    { path: '/admin/:pathMatch(.*)*', component: () => import('@/screens/admin/AdminScreen.vue') }, // บอย
    { path: '/card/:token', component: () => import('@/screens/card/CardScreen.vue') }, // บอย
    { path: '/dev/ui', component: () => import('@/screens/dev/DevUi.vue') }, // บอย: component gallery
    { path: '/dev/spike', component: () => import('@/screens/dev/SpikeScreen.vue') }, // Kaiwhan
    { path: '/:pathMatch(.*)*', redirect: '/tv' },
  ],
})
