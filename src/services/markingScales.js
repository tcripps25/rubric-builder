// src/services/markingScales.js
import {
  UG_BANDS,
  PG_BANDS,
  UG_SYSTEM_PROMPT,
  PG_SYSTEM_PROMPT,
} from '../constants/markingScales.js'

const UG_DEFAULT_BAND_IDS = ['fail', 'third', 'two_one', 'first_meets']
const PG_DEFAULT_BAND_IDS = ['fail', 'pass', 'merit', 'distinction_meets']

const ALL_BANDS = [...UG_BANDS, ...PG_BANDS]

export function getBands(level) {
  return level === 'pg' ? PG_BANDS : UG_BANDS
}

export function getBandLabel(bandId) {
  const band = ALL_BANDS.find(b => b.id === bandId)
  return band ? band.label : bandId
}

export function getDefaultLevels(level) {
  const defaultIds = level === 'pg' ? PG_DEFAULT_BAND_IDS : UG_DEFAULT_BAND_IDS
  const n = defaultIds.length
  return defaultIds.map((id, i) => ({
    score: Math.round(15 * i / (n - 1)),
    categorical_band: id,
    definition: '',
  }))
}

export function getScaleId(level) {
  return level === 'pg' ? 'categorical_pg_2025' : 'categorical_ug_2025'
}

export function recalculateScores(levels) {
  const n = levels.length
  if (n === 1) return [{ ...levels[0], score: 15 }]
  return levels.map((level, i) => ({
    ...level,
    score: Math.round(15 * i / (n - 1)),
  }))
}

export function getSystemPrompt(level) {
  return level === 'pg' ? PG_SYSTEM_PROMPT : UG_SYSTEM_PROMPT
}
