import { describe, it, expect } from 'vitest'
import {
  getBands,
  getBandLabel,
  getDefaultLevels,
  getScaleId,
  recalculateScores,
  getSystemPrompt,
} from '../../src/services/markingScales.js'

describe('getBands', () => {
  it('returns ordered UG bands', () => {
    const bands = getBands('ug')
    expect(bands[0].id).toBe('non_submission')
    expect(bands.find(b => b.id === 'first_meets')).toBeDefined()
  })

  it('returns ordered PG bands', () => {
    const bands = getBands('pg')
    expect(bands[0].id).toBe('non_submission')
    expect(bands.find(b => b.id === 'distinction_meets')).toBeDefined()
  })
})

describe('getBandLabel', () => {
  it('returns label for UG band', () => {
    expect(getBandLabel('first_meets')).toBe('First — Meets Criteria (72–78)')
  })

  it('returns label for PG band', () => {
    expect(getBandLabel('distinction_meets')).toBe('Distinction — Meets Criteria (72–78)')
  })

  it('returns the band id if label not found', () => {
    expect(getBandLabel('unknown_band')).toBe('unknown_band')
  })
})

describe('getDefaultLevels', () => {
  it('returns 4 UG levels with correct bands', () => {
    const levels = getDefaultLevels('ug')
    expect(levels).toHaveLength(4)
    expect(levels.map(l => l.categorical_band)).toEqual(['fail', 'third', 'two_one', 'first_meets'])
  })

  it('returns 4 PG levels with correct bands', () => {
    const levels = getDefaultLevels('pg')
    expect(levels).toHaveLength(4)
    expect(levels.map(l => l.categorical_band)).toEqual(['fail', 'pass', 'merit', 'distinction_meets'])
  })

  it('scores first level at 0 and last at 15', () => {
    const levels = getDefaultLevels('ug')
    expect(levels[0].score).toBe(0)
    expect(levels[3].score).toBe(15)
  })
})

describe('getScaleId', () => {
  it('returns UG scale id', () => {
    expect(getScaleId('ug')).toBe('categorical_ug_2025')
  })

  it('returns PG scale id', () => {
    expect(getScaleId('pg')).toBe('categorical_pg_2025')
  })
})

describe('recalculateScores', () => {
  it('distributes scores evenly across levels', () => {
    const levels = [
      { id: 'a', categorical_band: 'fail',        score: 0,  definition: '' },
      { id: 'b', categorical_band: 'third',       score: 5,  definition: '' },
      { id: 'c', categorical_band: 'two_two',     score: 7,  definition: '' },
      { id: 'd', categorical_band: 'two_one',     score: 10, definition: '' },
      { id: 'e', categorical_band: 'first_meets', score: 15, definition: '' },
    ]
    const result = recalculateScores(levels)
    expect(result[0].score).toBe(0)
    expect(result[4].score).toBe(15)
    result.forEach((l, i) => {
      expect(l.score).toBe(Math.round(15 * i / (levels.length - 1)))
    })
  })

  it('preserves band ids and definitions', () => {
    const levels = [
      { id: 'x', categorical_band: 'fail', score: 0, definition: 'hello' },
      { id: 'y', categorical_band: 'pass', score: 5, definition: 'world' },
      { id: 'z', categorical_band: 'merit', score: 15, definition: '' },
    ]
    const result = recalculateScores(levels)
    expect(result[0].id).toBe('x')
    expect(result[0].definition).toBe('hello')
  })
})

describe('getSystemPrompt', () => {
  it('returns a non-empty string for ug', () => {
    const prompt = getSystemPrompt('ug')
    expect(typeof prompt).toBe('string')
    expect(prompt.length).toBeGreaterThan(100)
    expect(prompt).toContain('Undergraduate')
  })

  it('returns a non-empty string for pg', () => {
    const prompt = getSystemPrompt('pg')
    expect(typeof prompt).toBe('string')
    expect(prompt).toContain('Postgraduate')
  })
})
