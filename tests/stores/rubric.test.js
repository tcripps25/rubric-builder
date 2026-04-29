import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useRubricStore } from '../../src/stores/rubric.js'

beforeEach(() => {
  setActivePinia(createPinia())
})

describe('initBlank', () => {
  it('creates a rubric with one criterion and four UG levels', () => {
    const store = useRubricStore()
    store.initBlank()
    expect(store.rubric.criteria).toHaveLength(1)
    expect(store.rubric.criteria[0].levels).toHaveLength(4)
    expect(store.rubric.criteria[0].levels[0].categorical_band).toBe('fail')
    expect(store.rubric.criteria[0].levels[3].categorical_band).toBe('first_meets')
  })

  it('sets created_at on meta', () => {
    const store = useRubricStore()
    store.initBlank()
    expect(store.meta.created_at).toBeTruthy()
  })
})

describe('isConfigured getter', () => {
  it('is false when name is empty', () => {
    const store = useRubricStore()
    store.initBlank()
    expect(store.isConfigured).toBe(false)
  })

  it('is true when name is set and there is a criterion', () => {
    const store = useRubricStore()
    store.initBlank()
    store.rubric.name = 'Test Rubric'
    expect(store.isConfigured).toBe(true)
  })
})

describe('addCriterion', () => {
  it('appends a criterion with correct default levels for UG', () => {
    const store = useRubricStore()
    store.initBlank()
    store.addCriterion('Critical thinking')
    expect(store.rubric.criteria).toHaveLength(2)
    expect(store.rubric.criteria[1].description).toBe('Critical thinking')
    expect(store.rubric.criteria[1].levels).toHaveLength(4)
  })
})

describe('removeCriterion', () => {
  it('removes a criterion by id', () => {
    const store = useRubricStore()
    store.initBlank()
    store.addCriterion('Second')
    const id = store.rubric.criteria[0].id
    store.removeCriterion(id)
    expect(store.rubric.criteria).toHaveLength(1)
    expect(store.rubric.criteria[0].description).toBe('Second')
  })

  it('resets sortorder after removal', () => {
    const store = useRubricStore()
    store.initBlank()
    store.addCriterion('B')
    const firstId = store.rubric.criteria[0].id
    store.removeCriterion(firstId)
    expect(store.rubric.criteria[0].sortorder).toBe(1)
  })
})

describe('updateCriterion', () => {
  it('patches criterion fields', () => {
    const store = useRubricStore()
    store.initBlank()
    const id = store.rubric.criteria[0].id
    store.updateCriterion(id, { description: 'Updated' })
    expect(store.rubric.criteria[0].description).toBe('Updated')
  })
})

describe('updateLevel', () => {
  it('patches a level inside a criterion', () => {
    const store = useRubricStore()
    store.initBlank()
    const criterion = store.rubric.criteria[0]
    const level = criterion.levels[0]
    store.updateLevel(criterion.id, level.id, { definition: 'Poor work' })
    expect(store.rubric.criteria[0].levels[0].definition).toBe('Poor work')
  })
})

describe('setOption', () => {
  it('updates a rubric option', () => {
    const store = useRubricStore()
    store.initBlank()
    store.setOption('showscorestudent', true)
    expect(store.rubric.options.showscorestudent).toBe(true)
  })
})

describe('setLevel', () => {
  it('switches to PG and resets criterion levels to PG defaults', () => {
    const store = useRubricStore()
    store.initBlank()
    store.setLevel('pg')
    expect(store.rubric.level).toBe('pg')
    expect(store.rubric.marking_scale).toBe('categorical_pg_2025')
    expect(store.rubric.criteria[0].levels[0].categorical_band).toBe('fail')
    expect(store.rubric.criteria[0].levels[2].categorical_band).toBe('merit')
  })
})

describe('initFromJson', () => {
  it('loads a valid rubric JSON', () => {
    const store = useRubricStore()
    const json = {
      rubric: {
        name: 'Imported', description: '', level: 'ug',
        marking_scale: 'categorical_ug_2025',
        options: { sortlevelsasc: true, lockzeropoints: true, showdescriptionteacher: true,
          showdescriptionstudent: true, showscoreteacher: true, enableremarks: true, showscorestudent: false },
        criteria: [{ id: 'c1', sortorder: 1, description: 'Test', maxscore: 15, levels: [] }],
      },
      meta: { created_by: '', created_at: '', tool_version: '1.0.0', marking_scale_version: 'ug_2025' },
    }
    store.initFromJson(json)
    expect(store.rubric.name).toBe('Imported')
    expect(store.rubric.criteria).toHaveLength(1)
  })

  it('throws on invalid JSON', () => {
    const store = useRubricStore()
    expect(() => store.initFromJson({ bad: true })).toThrow()
  })
})

describe('addLevel', () => {
  it('inserts two_two between third and two_one', () => {
    const store = useRubricStore()
    store.initBlank()
    const criterionId = store.rubric.criteria[0].id
    store.addLevel(criterionId, 'two_two')
    const bands = store.rubric.criteria[0].levels.map(l => l.categorical_band)
    const thirdIdx = bands.indexOf('third')
    const twoTwoIdx = bands.indexOf('two_two')
    const twoOneIdx = bands.indexOf('two_one')
    expect(twoTwoIdx).toBeGreaterThan(thirdIdx)
    expect(twoTwoIdx).toBeLessThan(twoOneIdx)
  })

  it('recalculates scores so first is 0 and last is 15', () => {
    const store = useRubricStore()
    store.initBlank()
    const criterionId = store.rubric.criteria[0].id
    store.addLevel(criterionId, 'two_two')
    const levels = store.rubric.criteria[0].levels
    expect(levels[0].score).toBe(0)
    expect(levels[levels.length - 1].score).toBe(15)
  })
})

describe('removeLevel', () => {
  it('removes a level and recalculates scores', () => {
    const store = useRubricStore()
    store.initBlank()
    const criterion = store.rubric.criteria[0]
    const levelToRemove = criterion.levels[1]
    store.removeLevel(criterion.id, levelToRemove.id)
    expect(store.rubric.criteria[0].levels).toHaveLength(3)
    expect(store.rubric.criteria[0].levels[0].score).toBe(0)
    expect(store.rubric.criteria[0].levels[2].score).toBe(15)
  })
})

describe('reset', () => {
  it('clears rubric back to empty state', () => {
    const store = useRubricStore()
    store.initBlank()
    store.rubric.name = 'Something'
    store.reset()
    expect(store.rubric.name).toBe('')
    expect(store.rubric.criteria).toHaveLength(0)
  })
})
