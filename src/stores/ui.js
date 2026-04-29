// src/stores/ui.js
import { defineStore } from 'pinia'

export const useUiStore = defineStore('ui', {
  state: () => ({
    isLoading: false,
    loadingMessage: '',
    generatingForCriterionId: null,
    uploadProgress: 0,
    activeStep: 'start',
  }),

  actions: {
    setLoading(bool, message = '') {
      this.isLoading = bool
      this.loadingMessage = bool ? message : ''
    },

    setGenerating(criterionId) {
      this.generatingForCriterionId = criterionId
    },

    reset() {
      this.isLoading = false
      this.loadingMessage = ''
      this.generatingForCriterionId = null
      this.uploadProgress = 0
      this.activeStep = 'start'
    },
  },
})
