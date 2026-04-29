// src/stores/auth.js
import { defineStore } from 'pinia'
import {
  handleCallback as authHandleCallback,
  logout as authLogout,
} from '../services/auth.js'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    isAuthenticated: false,
    user: null,
    token: '',
  }),

  actions: {
    async handleCallback(code) {
      const { token, user } = await authHandleCallback(code)
      this.token = token
      this.user = user
      this.isAuthenticated = true
    },

    logout() {
      authLogout()
      this.token = ''
      this.user = null
      this.isAuthenticated = false
    },
  },

  persist: {
    key: 'rubric-builder-auth',
    storage: localStorage,
    pick: ['token', 'user', 'isAuthenticated'],
  },
})
