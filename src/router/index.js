// src/router/index.js
import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth.js'
import { useRubricStore } from '../stores/rubric.js'
import Login from '../components/Login.vue'
import AppShell from '../components/AppShell.vue'
import StepStart from '../components/StepStart.vue'
import StepConfigure from '../components/StepConfigure.vue'
import RubricBuilder from '../components/RubricBuilder.vue'
import RubricPreview from '../components/RubricPreview.vue'
import ExportPanel from '../components/ExportPanel.vue'

const routes = [
  {
    path: '/login',
    name: 'login',
    component: Login,
  },
  {
    path: '/callback',
    name: 'callback',
    component: { template: '<div></div>' },
    beforeEnter: async (to, _from, next) => {
      const code = to.query.code
      if (!code) return next('/login')
      try {
        const authStore = useAuthStore()
        await authStore.handleCallback(code)
        const redirect = localStorage.getItem('redirectAfterLogin') || '/'
        localStorage.removeItem('redirectAfterLogin')
        next(redirect)
      } catch {
        next('/login')
      }
    },
  },
  {
    path: '/',
    component: AppShell,
    children: [
      {
        path: '',
        name: 'start',
        component: StepStart,
      },
      {
        path: 'configure',
        name: 'configure',
        component: StepConfigure,
        beforeEnter: (_to, _from, next) => {
          const rubricStore = useRubricStore()
          if (!rubricStore.rubric.level) return next('/')
          next()
        },
      },
      {
        path: 'build',
        name: 'build',
        component: RubricBuilder,
        beforeEnter: (_to, _from, next) => {
          const rubricStore = useRubricStore()
          if (!rubricStore.isConfigured) return next('/')
          next()
        },
      },
      {
        path: 'preview',
        name: 'preview',
        component: RubricPreview,
        beforeEnter: (_to, _from, next) => {
          const rubricStore = useRubricStore()
          if (!rubricStore.isConfigured) return next('/')
          next()
        },
      },
      {
        path: 'export',
        name: 'export',
        component: ExportPanel,
        beforeEnter: (_to, _from, next) => {
          const rubricStore = useRubricStore()
          if (!rubricStore.isConfigured) return next('/')
          next()
        },
      },
    ],
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach((to, _from, next) => {
  const publicRoutes = ['login', 'callback']
  if (publicRoutes.includes(to.name)) return next()
  const authStore = useAuthStore()
  if (!authStore.isAuthenticated) {
    localStorage.setItem('redirectAfterLogin', to.fullPath)
    return next('/login')
  }
  next()
})

export default router
