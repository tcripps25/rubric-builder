import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn())
  vi.stubEnv('VITE_MOODLE_BASE_URL', 'https://moodle.port.ac.uk')
  vi.stubEnv('VITE_MOODLE_CLIENT_ID', 'test-client-id')
  vi.stubEnv('VITE_MOODLE_REDIRECT_URI', 'https://tools.port.ac.uk/rubricbuilder/callback')
  localStorage.clear()
  vi.resetModules()
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe('handleCallback', () => {
  it('exchanges code for token and fetches user info', async () => {
    const { handleCallback } = await import('../../src/services/auth.js')

    fetch
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ access_token: 'tok-abc' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          name: 'Jane Smith',
          email: 'j.smith@port.ac.uk',
          sub: '99',
        }),
      })

    const result = await handleCallback('code-xyz')
    expect(result.token).toBe('tok-abc')
    expect(result.user.name).toBe('Jane Smith')
    expect(result.user.email).toBe('j.smith@port.ac.uk')
    expect(result.user.moodleId).toBe('99')
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it('throws on non-ok token response', async () => {
    const { handleCallback } = await import('../../src/services/auth.js')
    fetch.mockResolvedValueOnce({ ok: false, status: 400 })
    await expect(handleCallback('bad-code')).rejects.toThrow('Token exchange failed')
  })
})

describe('logout', () => {
  it('removes redirectAfterLogin from localStorage', async () => {
    const { logout } = await import('../../src/services/auth.js')
    localStorage.setItem('redirectAfterLogin', '/build')
    logout()
    expect(localStorage.getItem('redirectAfterLogin')).toBeNull()
  })
})
