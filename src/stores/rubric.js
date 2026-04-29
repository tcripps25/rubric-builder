// src/stores/rubric.js
import { defineStore } from 'pinia'
import {
  getDefaultLevels,
  getScaleId,
  getBands,
  recalculateScores,
} from '../services/markingScales.js'
import { suggestCriteriaFromBrief } from '../services/openai.js'

function makeId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
}

function defaultRubric() {
  return {
    name: '',
    description: '',
    level: 'ug',
    marking_scale: 'categorical_ug_2025',
    options: {
      sortlevelsasc: true,
      lockzeropoints: true,
      showdescriptionteacher: true,
      showdescriptionstudent: true,
      showscoreteacher: true,
      enableremarks: true,
      showscorestudent: false,
    },
    criteria: [],
  }
}

function defaultMeta() {
  return {
    created_by: '',
    created_at: '',
    tool_version: '1.0.0',
    marking_scale_version: 'ug_2025',
  }
}

function buildLevels(level) {
  return getDefaultLevels(level).map(l => ({ ...l, id: makeId('level') }))
}

export const useRubricStore = defineStore('rubric', {
  state: () => ({
    rubric: defaultRubric(),
    meta: defaultMeta(),
  }),

  getters: {
    criteriaCount: (state) => state.rubric.criteria.length,
    isConfigured: (state) =>
      state.rubric.name.trim().length > 0 && state.rubric.criteria.length >= 1,
    bandsByLevel: (state) => getBands(state.rubric.level),
  },

  actions: {
    initBlank() {
      this.rubric = defaultRubric()
      this.meta = defaultMeta()
      this.meta.created_at = new Date().toISOString()
      this.addCriterion()
    },

    initFromJson(json) {
      if (!json.rubric || !json.meta) {
        throw new Error('Invalid rubric JSON: missing rubric or meta')
      }
      if (!Array.isArray(json.rubric.criteria)) {
        throw new Error('Invalid rubric JSON: criteria must be an array')
      }
      this.rubric = json.rubric
      this.meta = json.meta
    },

    async initFromBrief(text) {
      this.rubric = defaultRubric()
      this.meta = defaultMeta()
      this.meta.created_at = new Date().toISOString()
      const result = await suggestCriteriaFromBrief(text, this.rubric.level)
      for (const c of result.criteria) {
        this.addCriterion(c.description)
      }
    },

    addCriterion(description = '') {
      const id = makeId('crit')
      this.rubric.criteria.push({
        id,
        sortorder: this.rubric.criteria.length + 1,
        description,
        maxscore: 15,
        levels: buildLevels(this.rubric.level),
      })
    },

    removeCriterion(id) {
      this.rubric.criteria = this.rubric.criteria.filter(c => c.id !== id)
      this.rubric.criteria.forEach((c, i) => { c.sortorder = i + 1 })
    },

    updateCriterion(id, patch) {
      const criterion = this.rubric.criteria.find(c => c.id === id)
      if (criterion) Object.assign(criterion, patch)
    },

    addLevel(criterionId, band) {
      const criterion = this.rubric.criteria.find(c => c.id === criterionId)
      if (!criterion) return
      const allBandIds = getBands(this.rubric.level).map(b => b.id)
      const bandIndex = allBandIds.indexOf(band)
      const insertAt = criterion.levels.findIndex(
        l => allBandIds.indexOf(l.categorical_band) > bandIndex
      )
      const newLevel = { id: makeId('level'), score: 0, categorical_band: band, definition: '' }
      if (insertAt === -1) criterion.levels.push(newLevel)
      else criterion.levels.splice(insertAt, 0, newLevel)
      criterion.levels = recalculateScores(criterion.levels)
      criterion.maxscore = criterion.levels[criterion.levels.length - 1].score
    },

    removeLevel(criterionId, levelId) {
      const criterion = this.rubric.criteria.find(c => c.id === criterionId)
      if (!criterion) return
      criterion.levels = criterion.levels.filter(l => l.id !== levelId)
      criterion.levels = recalculateScores(criterion.levels)
      criterion.maxscore = criterion.levels[criterion.levels.length - 1].score
    },

    updateLevel(criterionId, levelId, patch) {
      const criterion = this.rubric.criteria.find(c => c.id === criterionId)
      if (!criterion) return
      const level = criterion.levels.find(l => l.id === levelId)
      if (level) Object.assign(level, patch)
    },

    setOption(key, value) {
      this.rubric.options[key] = value
    },

    setLevel(level) {
      this.rubric.level = level
      this.rubric.marking_scale = getScaleId(level)
      this.meta.marking_scale_version = level === 'ug' ? 'ug_2025' : 'pg_2025'
      this.rubric.criteria = this.rubric.criteria.map(c => ({
        ...c,
        levels: buildLevels(level),
      }))
    },

    reset() {
      this.rubric = defaultRubric()
      this.meta = defaultMeta()
    },
  },

  persist: {
    key: 'rubric-builder-rubric',
    storage: localStorage,
  },
})
