<!-- src/components/Login.vue -->
<template>
  <div class="min-h-screen bg-gray-50 flex items-center justify-center px-4">
    <div class="bg-white rounded-2xl shadow-lg p-10 max-w-md w-full text-center">
      <!-- University logo placeholder -->
      <div class="mb-8 flex justify-center">
        <div class="w-24 h-24 bg-indigo-700 rounded-full flex items-center justify-center text-white font-bold text-2xl">
          UoP
        </div>
      </div>

      <h1 class="text-2xl font-semibold text-gray-900 mb-2">Rubric Builder</h1>
      <p class="text-gray-500 mb-8 text-sm">University of Portsmouth Assessment Tool</p>

      <button
        @click="signIn"
        class="w-full bg-indigo-700 hover:bg-indigo-800 text-white font-medium py-3 px-6 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
      >
        Sign in with your University of Portsmouth account
      </button>

      <p class="mt-6 text-xs text-gray-400">
        For academic staff only. Contact IT Services if you need access.
      </p>
    </div>
  </div>
</template>

<script setup>
import { useRoute } from 'vue-router'
import { redirectToMoodle } from '../services/auth.js'

const route = useRoute()

function signIn() {
  redirectToMoodle(route.query.redirect || '/')
}
</script>
