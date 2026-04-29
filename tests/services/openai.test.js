// tests/services/openai.test.js
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn())
  vi.stubEnv('VITE_OPENAI_API_KEY', 'test-key')
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

function mockOpenAIResponse(content) {
  fetch.mockResolvedValueOnce({
    ok: true,
    json: () => Promise.resolve({
      choices: [{ message: { content: JSON.stringify(content) } }],
    }),
  })
}

describe('generateDescriptors', () => {
  it('calls OpenAI with correct model and returns parsed descriptors', async () => {
    const { generateDescriptors } = await import('../../src/services/openai.js')
    mockOpenAIResponse({
      criterion: 'Critical thinking',
      descriptors: {
        fail: 'Work shows little critical analysis.',
        first_meets: 'Work shows excellent critical analysis.',
      },
    })

    const result = await generateDescriptors(
      'Critical thinking',
      ['fail', 'first_meets'],
      'ug'
    )
    expect(result.criterion).toBe('Critical thinking')
    expect(result.descriptors.fail).toBeTruthy()
    const body = JSON.parse(fetch.mock.calls[0][1].body)
    expect(body.model).toBe('gpt-4o')
    expect(body.response_format).toEqual({ type: 'json_object' })
  })

  it('throws on non-ok response', async () => {
    const { generateDescriptors } = await import('../../src/services/openai.js')
    fetch.mockResolvedValueOnce({ ok: false, status: 429 })
    await expect(generateDescriptors('Test', ['fail'], 'ug')).rejects.toThrow('OpenAI request failed')
  })
})

describe('suggestCriteriaFromBrief', () => {
  it('returns an array of criteria descriptions', async () => {
    const { suggestCriteriaFromBrief } = await import('../../src/services/openai.js')
    mockOpenAIResponse({
      criteria: [
        { description: 'Critical analysis of primary sources' },
        { description: 'Quality of written argument' },
      ],
    })

    const result = await suggestCriteriaFromBrief('Assignment brief text here', 'ug')
    expect(Array.isArray(result.criteria)).toBe(true)
    expect(result.criteria[0].description).toBeTruthy()
    const body = JSON.parse(fetch.mock.calls[0][1].body)
    expect(body.model).toBe('gpt-4o')
  })
})
