<!-- src/components/AppShell.vue -->
<template>
  <div class="min-h-screen bg-gray-50 flex flex-col">
    <!-- Top navigation bar -->
    <header class="bg-indigo-700 text-white shadow-md">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <!-- Logo + title -->
        <div class="flex items-center gap-3">
          <div class="w-8 h-8 bg-white rounded flex items-center justify-center text-indigo-700 font-bold text-xs shrink-0">
            UoP
          </div>
          <span class="font-semibold text-sm tracking-wide">Rubric Builder</span>
        </div>

        <!-- Step tabs — only shown once a rubric is configured -->
        <nav class="flex gap-1" aria-label="Steps">
          <RouterLink
            v-for="step in steps"
            :key="step.to"
            :to="step.to"
            :class="[
              'px-4 py-2 rounded-md text-sm font-medium transition-colors',
              isConfigured
                ? 'hover:bg-indigo-600 focus:outline-none focus:ring-2 focus:ring-white'
                : 'opacity-40 pointer-events-none cursor-not-allowed',
              route.path === step.to
                ? 'bg-indigo-800 text-white'
                : 'text-indigo-100',
            ]"
            :aria-disabled="!isConfigured"
          >
            {{ step.label }}
          </RouterLink>
        </nav>

        <!-- User info + logout -->
        <div class="flex items-center gap-3 text-sm">
          <span class="text-indigo-200 hidden sm:block">{{ user?.name }}</span>
          <button
            @click="handleLogout"
            class="bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 rounded text-sm transition-colors"
          >
            Sign out
          </button>
        </div>
      </div>
    </header>

    <!-- Page content -->
    <main class="flex-1">
      <RouterView />
    </main>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth.js'
import { useRubricStore } from '../stores/rubric.js'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const rubricStore = useRubricStore()

const user = computed(() => authStore.user)
const isConfigured = computed(() => rubricStore.isConfigured)

const steps = [
  { to: '/build',   label: 'Build'   },
  { to: '/preview', label: 'Preview' },
  { to: '/export',  label: 'Export'  },
]

function handleLogout() {
  authStore.logout()
  router.push('/login')
}
</script>
