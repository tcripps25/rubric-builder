import { describe, it, expect, beforeEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'

beforeEach(() => {
  setActivePinia(createPinia())
  vi.resetModules()
})

describe('initial state', () => {
  it('starts unauthenticated', async () => {
    const { useAuthStore } = await import('../../src/stores/auth.js')
    const store = useAuthStore()
    expect(store.isAuthenticated).toBe(false)
    expect(store.token).toBe('')
    expect(store.user).toBeNull()
  })
})

describe('handleCallback', () => {
  it('sets isAuthenticated, token, and user on success', async () => {
    vi.doMock('../../src/services/auth.js', () => ({
      handleCallback: vi.fn().mockResolvedValue({
        token: 'test-token-123',
        user: { name: 'Jane Smith', email: 'j.smith@port.ac.uk', moodleId: '42' },
      }),
      logout: vi.fn(),
      redirectToMoodle: vi.fn(),
    }))
    const { useAuthStore } = await import('../../src/stores/auth.js')
    const store = useAuthStore()
    await store.handleCallback('auth-code-xyz')
    expect(store.isAuthenticated).toBe(true)
    expect(store.token).toBe('test-token-123')
    expect(store.user?.email).toBe('j.smith@port.ac.uk')
  })
})

describe('logout', () => {
  it('clears authentication state', async () => {
    vi.doMock('../../src/services/auth.js', () => ({
      handleCallback: vi.fn(),
      logout: vi.fn(),
      redirectToMoodle: vi.fn(),
    }))
    const { useAuthStore } = await import('../../src/stores/auth.js')
    const store = useAuthStore()
    store.isAuthenticated = true
    store.token = 'some-token'
    store.user = { name: 'Test', email: 'test@port.ac.uk', moodleId: '1' }
    store.logout()
    expect(store.isAuthenticated).toBe(false)
    expect(store.token).toBe('')
    expect(store.user).toBeNull()
  })
})
