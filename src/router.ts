import { createRouter, createWebHistory } from 'vue-router'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/adventure' },
    { path: '/teaching', name: 'teaching', component: () => import('./views/TeachingView.vue') },
    { path: '/teaching/placement', name: 'placement', component: () => import('./views/PlacementView.vue') },
    { path: '/teaching/:lessonId', name: 'lesson', component: () => import('./views/LessonView.vue') },
    { path: '/adventure', name: 'adventure', component: () => import('./views/AdventureView.vue') },
    { path: '/adventure/:worldId', name: 'world', component: () => import('./views/WorldView.vue') },
    { path: '/adventure/:worldId/:levelId', name: 'play', component: () => import('./views/PlayView.vue') },
    { path: '/practice', name: 'practice', component: () => import('./views/PracticeView.vue') },
    { path: '/practice/:mode', name: 'practice-play', component: () => import('./views/PlayView.vue') },
    { path: '/leaderboard', name: 'leaderboard', component: () => import('./views/LeaderboardView.vue') },
    { path: '/settings', name: 'settings', component: () => import('./views/SettingsView.vue') },
  ],
})
