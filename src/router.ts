import { createRouter, createWebHistory } from 'vue-router'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/adventure' },
    { path: '/teaching', name: 'teaching', component: () => import('./views/TeachingView.vue') },
    { path: '/teaching/:lessonId', name: 'lesson', component: () => import('./views/LessonView.vue') },
    { path: '/adventure', name: 'adventure', component: () => import('./views/AdventureView.vue') },
    { path: '/practice', name: 'practice', component: () => import('./views/PracticeView.vue') },
  ],
})
