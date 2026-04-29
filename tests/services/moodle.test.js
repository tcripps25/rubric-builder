// tests/services/moodle.test.js
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn())
  vi.stubEnv('VITE_MOODLE_BASE_URL', 'https://moodle.port.ac.uk')
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe('sendToMoodle', () => {
  it('POSTs to the Moodle web service endpoint with correct params', async () => {
    const { sendToMoodle } = await import('../../src/services/moodle.js')
    fetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ status: 'ok' }),
    })

    const rubricJson = { rubric: { name: 'Test' }, meta: {} }
    const result = await sendToMoodle(rubricJson, 'user-token-abc')
    expect(result.success).toBe(true)

    const [url, options] = fetch.mock.calls[0]
    expect(url).toContain('moodle.port.ac.uk')
    expect(url).toContain('server.php')
    const body = new URLSearchParams(options.body)
    expect(body.get('wstoken')).toBe('user-token-abc')
    expect(body.get('wsfunction')).toBe('local_yourplugin_create_rubric')
    expect(body.get('moodlewsrestformat')).toBe('json')
  })

  it('returns success false on non-ok response', async () => {
    const { sendToMoodle } = await import('../../src/services/moodle.js')
    fetch.mockResolvedValueOnce({ ok: false, status: 500 })
    const result = await sendToMoodle({}, 'token')
    expect(result.success).toBe(false)
    expect(result.message).toContain('500')
  })
})
