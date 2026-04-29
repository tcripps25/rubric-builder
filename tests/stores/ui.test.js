import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useUiStore } from '../../src/stores/ui.js'

beforeEach(() => {
  setActivePinia(createPinia())
})

describe('setLoading', () => {
  it('sets isLoading and message', () => {
    const store = useUiStore()
    store.setLoading(true, 'Generating...')
    expect(store.isLoading).toBe(true)
    expect(store.loadingMessage).toBe('Generating...')
  })

  it('clears message when set to false', () => {
    const store = useUiStore()
    store.setLoading(true, 'Working')
    store.setLoading(false)
    expect(store.isLoading).toBe(false)
    expect(store.loadingMessage).toBe('')
  })
})

describe('setGenerating', () => {
  it('sets generatingForCriterionId', () => {
    const store = useUiStore()
    store.setGenerating('crit_1')
    expect(store.generatingForCriterionId).toBe('crit_1')
  })

  it('clears generatingForCriterionId when passed null', () => {
    const store = useUiStore()
    store.setGenerating('crit_1')
    store.setGenerating(null)
    expect(store.generatingForCriterionId).toBeNull()
  })
})

describe('reset', () => {
  it('resets all state', () => {
    const store = useUiStore()
    store.setLoading(true, 'test')
    store.setGenerating('crit_1')
    store.reset()
    expect(store.isLoading).toBe(false)
    expect(store.loadingMessage).toBe('')
    expect(store.generatingForCriterionId).toBeNull()
  })
})
