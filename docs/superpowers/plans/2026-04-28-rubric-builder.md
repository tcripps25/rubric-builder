# Portsmouth Rubric Builder — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Scaffold and implement the full Portsmouth Rubric Builder Vue 3 application — scaffold, stores, services, router, and all UI components — ready for dev-server testing.

**Architecture:** Vue 3 Composition API app with Pinia state (persisted to localStorage via pinia-plugin-persistedstate), Vue Router with a hybrid wizard + free-nav model, and a service layer accessed only via Pinia store actions. All marking scale data lives in `src/constants/markingScales.js` with a `src/services/markingScales.js` wrapper — no component ever touches band data directly.

**Tech Stack:** Vue 3, Vite 5, Pinia 2 + pinia-plugin-persistedstate 3, Vue Router 4, Tailwind CSS 3, Vitest 1 + @vue/test-utils 2 + jsdom, OpenAI gpt-4o, docx 8, mammoth 1, pdfjs-dist 4.

---

## File Map

```
/Users/tom/Sites/rubric-builder/
├── index.html
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── .env.example
├── src/
│   ├── main.js
│   ├── App.vue
│   ├── constants/
│   │   └── markingScales.js          ← UG + PG band data, AI prompts (NEW)
│   ├── services/
│   │   ├── markingScales.js          ← Band registry API (NEW)
│   │   ├── openai.js                 ← AI descriptor + criteria generation (NEW)
│   │   ├── moodle.js                 ← Moodle web service POST (NEW)
│   │   ├── parser.js                 ← PDF + docx text extraction (NEW)
│   │   └── auth.js                   ← Moodle OAuth2 flow (NEW)
│   ├── stores/
│   │   ├── rubric.js                 ← Rubric data + actions, persisted (NEW)
│   │   ├── ui.js                     ← Loading/step state, session-only (NEW)
│   │   └── auth.js                   ← User + token, persisted (NEW)
│   ├── router/
│   │   └── index.js                  ← Routes, auth guard, wizard lock (NEW)
│   └── components/
│       ├── AppShell.vue              ← Authenticated layout + top nav (NEW)
│       ├── Login.vue                 ← OAuth redirect page (NEW)
│       ├── StepStart.vue             ← Three start option cards (NEW)
│       ├── StepConfigure.vue         ← UG/PG toggle + options (NEW)
│       ├── RubricBuilder.vue         ← /build page: criterion grid host (NEW)
│       ├── CriterionRow.vue          ← One criterion + level cells (NEW)
│       ├── LevelCell.vue             ← Single descriptor cell (NEW)
│       ├── RubricPreview.vue         ← Student-facing read-only view (NEW)
│       └── ExportPanel.vue           ← Word export + Moodle send (NEW)
└── tests/
    ├── services/
    │   ├── markingScales.test.js
    │   ├── openai.test.js
    │   ├── moodle.test.js
    │   ├── parser.test.js
    │   └── auth.test.js
    └── stores/
        ├── rubric.test.js
        ├── ui.test.js
        └── auth.test.js
```

---

## Task 1: Project scaffold

**Files:**
- Create: `package.json`, `vite.config.js`, `index.html`, `tailwind.config.js`, `postcss.config.js`, `.env.example`, `src/style.css`

- [ ] **Step 1: Scaffold Vite + Vue 3 project in the existing empty directory**

```bash
cd /Users/tom/Sites/rubric-builder
npm create vite@latest . -- --template vue
```

When prompted whether to continue in a non-empty directory, confirm yes.

- [ ] **Step 2: Install all dependencies**

```bash
npm install
npm install vue-router@4 pinia@2 pinia-plugin-persistedstate@3
npm install docx@8 mammoth@1 pdfjs-dist@4
npm install -D tailwindcss@3 postcss@8 autoprefixer@10
npm install -D vitest@1 @vue/test-utils@2 jsdom@24 @pinia/testing
```

- [ ] **Step 3: Initialise Tailwind**

```bash
npx tailwindcss init -p
```

- [ ] **Step 4: Configure Tailwind content paths — replace the generated `tailwind.config.js`**

```js
// tailwind.config.js
export default {
  content: ['./index.html', './src/**/*.{vue,js}'],
  theme: { extend: {} },
  plugins: [],
}
```

- [ ] **Step 5: Replace `src/style.css` with Tailwind directives**

```css
/* src/style.css */
@tailwind base;
@tailwind components;
@tailwind utilities;
```

- [ ] **Step 6: Update `vite.config.js` to add Vitest config**

```js
// vite.config.js
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  test: {
    environment: 'jsdom',
    globals: true,
  },
})
```

- [ ] **Step 7: Create `.env.example`**

```
VITE_OPENAI_API_KEY=
VITE_MOODLE_BASE_URL=https://moodle.port.ac.uk
VITE_MOODLE_CLIENT_ID=
VITE_MOODLE_REDIRECT_URI=https://tools.port.ac.uk/rubricbuilder/callback
```

- [ ] **Step 8: Add test script to `package.json`**

Open `package.json` and ensure the `scripts` block contains:

```json
{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "test": "vitest"
  }
}
```

- [ ] **Step 9: Delete Vite boilerplate not needed**

```bash
rm -rf src/assets src/components/HelloWorld.vue
```

- [ ] **Step 10: Create directory structure**

```bash
mkdir -p src/constants src/services src/stores src/router src/components
mkdir -p tests/services tests/stores
```

- [ ] **Step 11: Verify dev server starts**

```bash
npm run dev
```

Expected: Vite dev server starts, browser shows blank page (or Vite default). No errors.

- [ ] **Step 12: Commit**

```bash
git init
git add .
git commit -m "chore: scaffold Vite + Vue 3 project with Tailwind and Vitest"
```

---

## Task 2: Constants — marking scales

**Files:**
- Create: `src/constants/markingScales.js`

- [ ] **Step 1: Create the constants file**

```js
// src/constants/markingScales.js

export const UG_BANDS = [
  { id: 'fail',               label: 'Fail',                           isDefault: true  },
  { id: 'third',              label: 'Third (42–48)',                   isDefault: true  },
  { id: 'two_two',            label: '2:2 (52–58)',                    isDefault: false },
  { id: 'two_one',            label: '2:1 (62–68)',                    isDefault: true  },
  { id: 'first_meets',        label: 'First — Meets Criteria (72–78)', isDefault: true  },
  { id: 'first_publishable',  label: 'First — Publishable (82–88)',    isDefault: false },
  { id: 'first_outstanding',  label: 'First — Outstanding (92–100)',   isDefault: false },
  { id: 'non_submission',     label: 'Non-Submission (0)',             isDefault: false },
]

export const PG_BANDS = [
  { id: 'fail',                    label: 'Fail',                                  isDefault: true  },
  { id: 'fail_marginal',           label: 'Fail — Marginal (42–48)',               isDefault: false },
  { id: 'pass',                    label: 'Pass (52–58)',                           isDefault: true  },
  { id: 'merit',                   label: 'Merit (62–68)',                          isDefault: true  },
  { id: 'distinction_meets',       label: 'Distinction — Meets Criteria (72–78)',  isDefault: true  },
  { id: 'distinction_publishable', label: 'Distinction — Publishable (82–88)',     isDefault: false },
  { id: 'distinction_outstanding', label: 'Distinction — Outstanding (92–100)',    isDefault: false },
  { id: 'non_submission',          label: 'Non-Submission (0)',                    isDefault: false },
]

export const UG_SYSTEM_PROMPT = `You are an assessment design assistant for the University of Portsmouth.
Your role is to help academic staff write rubric level descriptors that align precisely with Portsmouth's 2025/26 Undergraduate Categorical Marking Scale.

RULES:
- Write descriptors specific to the criterion, not generic restatements
- Each descriptor should be 2-4 sentences in plain English
- Descriptors should be student-facing: clear, fair, and unambiguous
- Do not use vague phrases like "adequate understanding"

THE PORTSMOUTH CATEGORICAL MARKING SCALE (UG 2025/26):

FIRST - Outstanding (100, 95, 92):
Exceptional in all aspects. Exceptional knowledge of complex/cutting-edge issues; extensive original independent thought; exceptional synthesis; novel insights potentially publishable; publishable or professional standard quality.

FIRST - Publishable/Professional (88, 85, 82):
Outstanding in most/all aspects. Outstanding knowledge at the forefront of the discipline; outstanding original critical thought; convincing argument supported by outstanding range of sources; pushes boundaries of existing knowledge.

FIRST - Meets Criteria (78, 75, 72):
Excellent quality, exceeding expectations in many aspects. Very good to excellent knowledge; evidence of original critical thought; strong convincing argument; wide range of sources; explores boundaries of existing knowledge.

2:1 (68, 65, 62):
Meets all learning outcomes, exceeds threshold in several. Good or very good knowledge of key concepts; strong arguments with good analysis; broad range of sources; may contain minor errors; clearly structured.

2:2 (58, 55, 52):
Meets all learning outcomes, exceeds threshold in some. Satisfactory knowledge; some critical judgement; arguments offer some analysis but may lack coherence; familiarity with key sources; may contain errors.

THIRD (48, 45, 42):
Meets learning outcomes but rarely exceeds threshold. Minimum threshold knowledge; limited ability to critically evaluate; arguments underdeveloped; little evidence of source use.

FAIL (38 and below):
Fails to meet majority or all learning outcomes. Limited knowledge; poorly conceived; limited evidence of argument; likely contains major errors; needs significant improvement.

NON-SUBMISSION (0):
No submission, wrong answer, token submission.

Respond ONLY with a JSON object, no preamble, in this format:
{
  "criterion": "criterion name",
  "descriptors": {
    "band_id": "descriptor text"
  }
}`

export const PG_SYSTEM_PROMPT = `You are an assessment design assistant for the University of Portsmouth.
Your role is to help academic staff write rubric level descriptors that align precisely with Portsmouth's 2025/26 Postgraduate Categorical Marking Scale.

RULES:
- Write descriptors specific to the criterion, not generic restatements
- Each descriptor should be 2-4 sentences in plain English
- Descriptors should be student-facing: clear, fair, and unambiguous
- Do not use vague phrases like "adequate understanding"

THE PORTSMOUTH CATEGORICAL MARKING SCALE (PG 2025/26):

DISTINCTION - Outstanding (100, 95, 92):
Exceptional in all aspects, substantially exceeding expectations. Exceptional knowledge of complex, cutting-edge issues at the forefront of the discipline. Extensive original independent thought; exceptional synthesis; novel insights with potential for publication; work of publishable or professional standard.

DISTINCTION - Publishable/Professional (88, 85, 82):
Outstanding in most or all aspects, substantially exceeding expectations. Outstanding knowledge at the forefront of the discipline; outstanding evidence of original, independent and critical thought; well-structured argument convincing and well-supported by an outstanding range of sources; pushes the boundaries of existing knowledge.

DISTINCTION - Meets Criteria (78, 75, 72):
Excellent quality, exceeding expectations in many aspects. Very good to excellent knowledge of complex issues at the forefront of the discipline; evidence of original, independent and critical thought; strong, well-structured argument supported by a wide range of sources; explores the boundaries of existing knowledge.

MERIT (68, 65, 62):
Meets all intended learning outcomes, exceeds threshold in several. Good or very good knowledge of key concepts and principles; strong arguments with good analysis; broad range of sources; may contain minor errors; clearly structured and well expressed.

PASS (58, 55, 52):
Meets all intended learning outcomes. Reasonable knowledge of key concepts; some critical judgement offered; arguments provide some analysis but may lack coherence or supporting evidence; familiarity with key sources; may contain errors.

FAIL - MARGINAL (48, 45, 42):
Meets some intended learning outcomes but with important omissions. Limited knowledge; some understanding of empirical or theoretical issues but unable to develop them further; some evidence of argument but may be superficial; little evidence of source use; needs improvement before meeting pass threshold.

FAIL (38 and below):
Fails to meet most or all intended learning outcomes. Very limited knowledge; limited understanding of empirical or theoretical issues; limited evidence of argument; little use of sources; needs significant improvement to meet pass threshold at PGT level.

NON-SUBMISSION (0):
No submission, wrong answer, or token submission.

Respond ONLY with a JSON object, no preamble, in this format:
{
  "criterion": "criterion name",
  "descriptors": {
    "band_id": "descriptor text"
  }
}`

export const BRIEF_SYSTEM_PROMPT = `You are an assessment design assistant for the University of Portsmouth.
Your role is to extract assessment criteria from an assignment brief.
Read the brief carefully and identify the key skills, knowledge areas, or competencies being assessed.

RULES:
- Return between 3 and 8 criteria
- Each criterion should be a concise noun phrase (5–15 words)
- Criteria should be distinct — no overlapping competencies
- Focus on what a rubric can meaningfully assess
- Do not include submission mechanics (word count, formatting, deadline)

Respond ONLY with a JSON object in this format:
{
  "criteria": [
    { "description": "Critical analysis of primary source material" },
    { "description": "Quality and coherence of written argument" }
  ]
}`
```

- [ ] **Step 2: Commit**

```bash
git add src/constants/markingScales.js
git commit -m "feat: add UG and PG marking scale constants and AI system prompts"
```

---

## Task 3: Service — markingScales (+ tests)

**Files:**
- Create: `src/services/markingScales.js`
- Create: `tests/services/markingScales.test.js`

- [ ] **Step 1: Write failing tests**

```js
// tests/services/markingScales.test.js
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
    expect(bands[0].id).toBe('fail')
    expect(bands.find(b => b.id === 'first_meets')).toBeDefined()
  })

  it('returns ordered PG bands', () => {
    const bands = getBands('pg')
    expect(bands[0].id).toBe('fail')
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
      { id: 'a', categorical_band: 'fail',       score: 0,  definition: '' },
      { id: 'b', categorical_band: 'third',      score: 5,  definition: '' },
      { id: 'c', categorical_band: 'two_two',    score: 7,  definition: '' },
      { id: 'd', categorical_band: 'two_one',    score: 10, definition: '' },
      { id: 'e', categorical_band: 'first_meets',score: 15, definition: '' },
    ]
    const result = recalculateScores(levels)
    expect(result[0].score).toBe(0)
    expect(result[4].score).toBe(15)
    expect(result.every((l, i) => l.score === Math.round(15 * i / (levels.length - 1)))).toBe(true)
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
```

- [ ] **Step 2: Run tests — expect all to fail**

```bash
npm test -- tests/services/markingScales.test.js
```

Expected: All tests fail with "Cannot find module".

- [ ] **Step 3: Implement `src/services/markingScales.js`**

```js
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
```

- [ ] **Step 4: Run tests — expect all to pass**

```bash
npm test -- tests/services/markingScales.test.js
```

Expected: All tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/services/markingScales.js tests/services/markingScales.test.js
git commit -m "feat: add markingScales service with band registry and score calculation"
```

---

## Task 4: Store — rubric (+ tests)

**Files:**
- Create: `src/stores/rubric.js`
- Create: `tests/stores/rubric.test.js`

- [ ] **Step 1: Write failing tests**

```js
// tests/stores/rubric.test.js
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
        name: 'Imported',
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
  it('inserts a new band in the correct sorted position', () => {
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

  it('recalculates scores after adding a level', () => {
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
```

- [ ] **Step 2: Run tests — expect all to fail**

```bash
npm test -- tests/stores/rubric.test.js
```

Expected: All fail with "Cannot find module".

- [ ] **Step 3: Implement `src/stores/rubric.js`**

```js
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
```

- [ ] **Step 4: The store imports `suggestCriteriaFromBrief` from openai.js which doesn't exist yet. Create a stub so tests pass**

```js
// src/services/openai.js  (temporary stub — will be replaced in Task 9)
export async function generateDescriptors() {
  throw new Error('Not implemented')
}

export async function suggestCriteriaFromBrief() {
  throw new Error('Not implemented')
}
```

- [ ] **Step 5: Run tests — expect all to pass**

```bash
npm test -- tests/stores/rubric.test.js
```

Expected: All tests pass.

- [ ] **Step 6: Commit**

```bash
git add src/stores/rubric.js src/services/openai.js tests/stores/rubric.test.js
git commit -m "feat: add rubric Pinia store with full CRUD actions and persistence"
```

---

## Task 5: Store — ui (+ tests)

**Files:**
- Create: `src/stores/ui.js`
- Create: `tests/stores/ui.test.js`

- [ ] **Step 1: Write failing tests**

```js
// tests/stores/ui.test.js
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
```

- [ ] **Step 2: Run tests — expect all to fail**

```bash
npm test -- tests/stores/ui.test.js
```

- [ ] **Step 3: Implement `src/stores/ui.js`**

```js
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
```

- [ ] **Step 4: Run tests — expect all to pass**

```bash
npm test -- tests/stores/ui.test.js
```

- [ ] **Step 5: Commit**

```bash
git add src/stores/ui.js tests/stores/ui.test.js
git commit -m "feat: add ui Pinia store for loading and generating state"
```

---

## Task 6: Store — auth (+ tests)

**Files:**
- Create: `src/stores/auth.js`
- Create: `tests/stores/auth.test.js`

- [ ] **Step 1: Write failing tests**

```js
// tests/stores/auth.test.js
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useAuthStore } from '../../src/stores/auth.js'

beforeEach(() => {
  setActivePinia(createPinia())
})

describe('initial state', () => {
  it('starts unauthenticated', () => {
    const store = useAuthStore()
    expect(store.isAuthenticated).toBe(false)
    expect(store.token).toBe('')
    expect(store.user).toBeNull()
  })
})

describe('handleCallback', () => {
  it('sets isAuthenticated, token, and user on success', async () => {
    vi.mock('../../src/services/auth.js', () => ({
      handleCallback: vi.fn().mockResolvedValue({
        token: 'test-token-123',
        user: { name: 'Jane Smith', email: 'j.smith@port.ac.uk', moodleId: '42' },
      }),
    }))
    const store = useAuthStore()
    await store.handleCallback('auth-code-xyz')
    expect(store.isAuthenticated).toBe(true)
    expect(store.token).toBe('test-token-123')
    expect(store.user?.email).toBe('j.smith@port.ac.uk')
  })
})

describe('logout', () => {
  it('clears authentication state', async () => {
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
```

- [ ] **Step 2: Run tests — expect all to fail**

```bash
npm test -- tests/stores/auth.test.js
```

- [ ] **Step 3: Create a stub for `src/services/auth.js` (will be fully implemented in Task 8)**

```js
// src/services/auth.js
export function redirectToMoodle() {
  throw new Error('Not implemented')
}

export async function handleCallback(_code) {
  throw new Error('Not implemented')
}

export function logout() {}
```

- [ ] **Step 4: Implement `src/stores/auth.js`**

```js
// src/stores/auth.js
import { defineStore } from 'pinia'
import { handleCallback as authHandleCallback, logout as authLogout } from '../services/auth.js'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    isAuthenticated: false,
    user: null,
    token: '',
  }),

  actions: {
    async handleCallback(code) {
      const { token, user } = await authHandleCallback(code)
      this.token = token
      this.user = user
      this.isAuthenticated = true
    },

    logout() {
      authLogout()
      this.token = ''
      this.user = null
      this.isAuthenticated = false
    },
  },

  persist: {
    key: 'rubric-builder-auth',
    storage: localStorage,
    pick: ['token', 'user', 'isAuthenticated'],
  },
})
```

- [ ] **Step 5: Run tests — expect all to pass**

```bash
npm test -- tests/stores/auth.test.js
```

- [ ] **Step 6: Commit**

```bash
git add src/stores/auth.js src/services/auth.js tests/stores/auth.test.js
git commit -m "feat: add auth Pinia store with OAuth2 callback and logout"
```

---

## Task 7: Service — auth (+ tests)

**Files:**
- Modify: `src/services/auth.js` (replace stub with full implementation)
- Create: `tests/services/auth.test.js`

- [ ] **Step 1: Write failing tests**

```js
// tests/services/auth.test.js
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn())
  vi.stubEnv('VITE_MOODLE_BASE_URL', 'https://moodle.port.ac.uk')
  vi.stubEnv('VITE_MOODLE_CLIENT_ID', 'test-client-id')
  vi.stubEnv('VITE_MOODLE_REDIRECT_URI', 'https://tools.port.ac.uk/rubricbuilder/callback')
  localStorage.clear()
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
```

- [ ] **Step 2: Run tests — expect all to fail**

```bash
npm test -- tests/services/auth.test.js
```

- [ ] **Step 3: Replace `src/services/auth.js` with full implementation**

```js
// src/services/auth.js
const BASE_URL = import.meta.env.VITE_MOODLE_BASE_URL
const CLIENT_ID = import.meta.env.VITE_MOODLE_CLIENT_ID
const REDIRECT_URI = import.meta.env.VITE_MOODLE_REDIRECT_URI

// NOTE: OAuth2 endpoint paths below are provisional.
// Moodle requires a custom plugin or the university SSO layer to act as
// an OAuth2 provider. Confirm exact paths with UoP IT before deployment.
const TOKEN_ENDPOINT = `${BASE_URL}/admin/oauth2/token.php`
const USERINFO_ENDPOINT = `${BASE_URL}/admin/oauth2/userinfo.php`
const AUTH_ENDPOINT = `${BASE_URL}/admin/oauth2/auth.php`

export function redirectToMoodle(intendedPath = '/') {
  localStorage.setItem('redirectAfterLogin', intendedPath)
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    response_type: 'code',
    scope: 'openid profile email',
  })
  window.location.href = `${AUTH_ENDPOINT}?${params.toString()}`
}

export async function handleCallback(code) {
  const tokenRes = await fetch(TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: CLIENT_ID,
      redirect_uri: REDIRECT_URI,
      grant_type: 'authorization_code',
    }),
  })

  if (!tokenRes.ok) throw new Error(`Token exchange failed: ${tokenRes.status}`)
  const tokenData = await tokenRes.json()
  const token = tokenData.access_token

  const userRes = await fetch(USERINFO_ENDPOINT, {
    headers: { Authorization: `Bearer ${token}` },
  })
  const userInfo = await userRes.json()

  return {
    token,
    user: {
      name: userInfo.name,
      email: userInfo.email,
      moodleId: userInfo.sub,
    },
  }
}

export function logout() {
  localStorage.removeItem('redirectAfterLogin')
}
```

- [ ] **Step 4: Run tests — expect all to pass**

```bash
npm test -- tests/services/auth.test.js
```

- [ ] **Step 5: Commit**

```bash
git add src/services/auth.js tests/services/auth.test.js
git commit -m "feat: implement Moodle OAuth2 auth service with token exchange"
```

---

## Task 8: Router

**Files:**
- Create: `src/router/index.js`

No unit tests for the router — navigation guard logic is covered by component integration tests later.

- [ ] **Step 1: Create `src/router/index.js`**

```js
// src/router/index.js
import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth.js'
import { useRubricStore } from '../stores/rubric.js'
import Login from '../components/Login.vue'
import AppShell from '../components/AppShell.vue'
import StepStart from '../components/StepStart.vue'
import StepConfigure from '../components/StepConfigure.vue'
import RubricBuilder from '../components/RubricBuilder.vue'
import RubricPreview from '../components/RubricPreview.vue'
import ExportPanel from '../components/ExportPanel.vue'

const routes = [
  {
    path: '/login',
    name: 'login',
    component: Login,
  },
  {
    path: '/callback',
    name: 'callback',
    component: { template: '<div></div>' },
    beforeEnter: async (to, _from, next) => {
      const code = to.query.code
      if (!code) return next('/login')
      try {
        const authStore = useAuthStore()
        await authStore.handleCallback(code)
        const redirect = localStorage.getItem('redirectAfterLogin') || '/'
        localStorage.removeItem('redirectAfterLogin')
        next(redirect)
      } catch {
        next('/login')
      }
    },
  },
  {
    path: '/',
    component: AppShell,
    children: [
      {
        path: '',
        name: 'start',
        component: StepStart,
      },
      {
        path: 'configure',
        name: 'configure',
        component: StepConfigure,
        beforeEnter: (_to, _from, next) => {
          const rubricStore = useRubricStore()
          if (!rubricStore.rubric.level) return next('/')
          next()
        },
      },
      {
        path: 'build',
        name: 'build',
        component: RubricBuilder,
        beforeEnter: (_to, _from, next) => {
          const rubricStore = useRubricStore()
          if (!rubricStore.isConfigured) return next('/')
          next()
        },
      },
      {
        path: 'preview',
        name: 'preview',
        component: RubricPreview,
        beforeEnter: (_to, _from, next) => {
          const rubricStore = useRubricStore()
          if (!rubricStore.isConfigured) return next('/')
          next()
        },
      },
      {
        path: 'export',
        name: 'export',
        component: ExportPanel,
        beforeEnter: (_to, _from, next) => {
          const rubricStore = useRubricStore()
          if (!rubricStore.isConfigured) return next('/')
          next()
        },
      },
    ],
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach((to, _from, next) => {
  const publicRoutes = ['login', 'callback']
  if (publicRoutes.includes(to.name)) return next()
  const authStore = useAuthStore()
  if (!authStore.isAuthenticated) {
    localStorage.setItem('redirectAfterLogin', to.fullPath)
    return next('/login')
  }
  next()
})

export default router
```

- [ ] **Step 2: Commit**

```bash
git add src/router/index.js
git commit -m "feat: add Vue Router with auth guard, wizard lock, and free-nav locks"
```

---

## Task 9: Service — openai (+ tests)

**Files:**
- Modify: `src/services/openai.js` (replace stub with full implementation)
- Create: `tests/services/openai.test.js`

- [ ] **Step 1: Write failing tests**

```js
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
```

- [ ] **Step 2: Run tests — expect all to fail**

```bash
npm test -- tests/services/openai.test.js
```

- [ ] **Step 3: Replace `src/services/openai.js` with full implementation**

```js
// src/services/openai.js
import { getSystemPrompt } from './markingScales.js'
import { BRIEF_SYSTEM_PROMPT } from '../constants/markingScales.js'

const API_URL = 'https://api.openai.com/v1/chat/completions'

async function callOpenAI(systemPrompt, userPrompt) {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${import.meta.env.VITE_OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      response_format: { type: 'json_object' },
    }),
  })

  if (!response.ok) throw new Error(`OpenAI request failed: ${response.status}`)
  const data = await response.json()
  return JSON.parse(data.choices[0].message.content)
}

export async function generateDescriptors(criterionDescription, bands, level) {
  const systemPrompt = getSystemPrompt(level)
  const levelLabel = level === 'pg' ? 'Postgraduate' : 'Undergraduate'
  const userPrompt =
    `Write rubric descriptors for the following criterion at ${levelLabel} level: ${criterionDescription}. ` +
    `Write descriptors for these bands: ${bands.join(', ')}.`
  return callOpenAI(systemPrompt, userPrompt)
}

export async function suggestCriteriaFromBrief(briefText, level) {
  const levelLabel = level === 'pg' ? 'Postgraduate' : 'Undergraduate'
  const userPrompt =
    `Extract assessment criteria from the following ${levelLabel} assignment brief:\n\n${briefText}`
  return callOpenAI(BRIEF_SYSTEM_PROMPT, userPrompt)
}
```

- [ ] **Step 4: Run tests — expect all to pass**

```bash
npm test -- tests/services/openai.test.js
```

- [ ] **Step 5: Commit**

```bash
git add src/services/openai.js tests/services/openai.test.js
git commit -m "feat: implement OpenAI service for descriptor generation and brief analysis"
```

---

## Task 10: Service — moodle (+ tests)

**Files:**
- Create: `src/services/moodle.js`
- Create: `tests/services/moodle.test.js`

- [ ] **Step 1: Write failing tests**

```js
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
```

- [ ] **Step 2: Run tests — expect all to fail**

```bash
npm test -- tests/services/moodle.test.js
```

- [ ] **Step 3: Implement `src/services/moodle.js`**

```js
// src/services/moodle.js
const BASE_URL = import.meta.env.VITE_MOODLE_BASE_URL
const ENDPOINT = `${BASE_URL}/webservice/rest/server.php`
// wsfunction is a placeholder — update to the actual plugin function name before deployment
const WS_FUNCTION = 'local_yourplugin_create_rubric'

export async function sendToMoodle(rubricJson, token) {
  try {
    const body = new URLSearchParams({
      wstoken: token,
      wsfunction: WS_FUNCTION,
      moodlewsrestformat: 'json',
      rubric: JSON.stringify(rubricJson),
    })

    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    })

    if (!response.ok) {
      return { success: false, message: `Moodle error: ${response.status}` }
    }

    const data = await response.json()
    return { success: true, data }
  } catch (err) {
    return { success: false, message: err.message }
  }
}
```

- [ ] **Step 4: Run tests — expect all to pass**

```bash
npm test -- tests/services/moodle.test.js
```

- [ ] **Step 5: Commit**

```bash
git add src/services/moodle.js tests/services/moodle.test.js
git commit -m "feat: implement Moodle web service POST with token auth"
```

---

## Task 11: Service — parser (+ tests)

**Files:**
- Create: `src/services/parser.js`
- Create: `tests/services/parser.test.js`

- [ ] **Step 1: Write failing tests**

```js
// tests/services/parser.test.js
import { describe, it, expect, vi } from 'vitest'

vi.mock('mammoth', () => ({
  default: {
    extractRawText: vi.fn().mockResolvedValue({ value: 'Extracted docx text' }),
  },
}))

vi.mock('pdfjs-dist', () => {
  const mockPage = {
    getTextContent: vi.fn().mockResolvedValue({
      items: [{ str: 'Extracted ' }, { str: 'PDF text' }],
    }),
  }
  const mockDoc = {
    numPages: 1,
    getPage: vi.fn().mockResolvedValue(mockPage),
  }
  return {
    getDocument: vi.fn().mockReturnValue({ promise: Promise.resolve(mockDoc) }),
    GlobalWorkerOptions: { workerSrc: '' },
  }
})

describe('parseUploadedFile', () => {
  it('extracts text from a .docx file using mammoth', async () => {
    const { parseUploadedFile } = await import('../../src/services/parser.js')
    const file = new File(['dummy'], 'brief.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    })
    const result = await parseUploadedFile(file)
    expect(result).toBe('Extracted docx text')
  })

  it('extracts text from a .pdf file using pdf.js', async () => {
    const { parseUploadedFile } = await import('../../src/services/parser.js')
    const file = new File(['dummy'], 'brief.pdf', { type: 'application/pdf' })
    const result = await parseUploadedFile(file)
    expect(result).toContain('Extracted')
    expect(result).toContain('PDF text')
  })

  it('throws on unsupported file type', async () => {
    const { parseUploadedFile } = await import('../../src/services/parser.js')
    const file = new File(['dummy'], 'brief.txt', { type: 'text/plain' })
    await expect(parseUploadedFile(file)).rejects.toThrow('Unsupported file type')
  })
})
```

- [ ] **Step 2: Run tests — expect all to fail**

```bash
npm test -- tests/services/parser.test.js
```

- [ ] **Step 3: Implement `src/services/parser.js`**

```js
// src/services/parser.js
import mammoth from 'mammoth'
import * as pdfjsLib from 'pdfjs-dist'

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).href

const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

export async function parseUploadedFile(file) {
  if (file.type === DOCX_MIME || file.name.endsWith('.docx')) {
    return parseDocx(file)
  }
  if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
    return parsePdf(file)
  }
  throw new Error(`Unsupported file type: ${file.type || file.name}`)
}

async function parseDocx(file) {
  const arrayBuffer = await file.arrayBuffer()
  const result = await mammoth.extractRawText({ arrayBuffer })
  return result.value
}

async function parsePdf(file) {
  const arrayBuffer = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
  const pages = []
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i)
    const content = await page.getTextContent()
    pages.push(content.items.map(item => item.str).join(''))
  }
  return pages.join('\n')
}
```

- [ ] **Step 4: Run tests — expect all to pass**

```bash
npm test -- tests/services/parser.test.js
```

- [ ] **Step 5: Commit**

```bash
git add src/services/parser.js tests/services/parser.test.js
git commit -m "feat: implement file parser service for PDF and docx text extraction"
```

---

## Task 12: App wiring — main.js + App.vue

**Files:**
- Modify: `src/main.js`
- Modify: `src/App.vue`

- [ ] **Step 1: Replace `src/main.js`**

```js
// src/main.js
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'
import router from './router/index.js'
import App from './App.vue'
import './style.css'

const pinia = createPinia()
pinia.use(piniaPluginPersistedstate)

createApp(App).use(pinia).use(router).mount('#app')
```

- [ ] **Step 2: Replace `src/App.vue`**

```vue
<!-- src/App.vue -->
<template>
  <RouterView />
</template>
```

- [ ] **Step 3: Replace `index.html` to ensure correct title**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Rubric Builder — University of Portsmouth</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.js"></script>
  </body>
</html>
```

- [ ] **Step 4: Create empty component stubs so the router doesn't error on import**

Create each of these as an empty stub — they will be replaced in subsequent tasks:

```bash
for name in AppShell Login StepStart StepConfigure RubricBuilder RubricPreview ExportPanel CriterionRow LevelCell; do
  echo "<template><div>{{ '$name' }}</div></template>" > src/components/$name.vue
done
```

- [ ] **Step 5: Verify dev server starts without errors**

```bash
npm run dev
```

Open the browser. You should see a blank page (no console errors). Navigating to `/login` should show "Login".

- [ ] **Step 6: Commit**

```bash
git add src/main.js src/App.vue index.html src/components/
git commit -m "feat: wire up Vue app with Pinia, Router, and Tailwind"
```

---

## Task 13: Component — Login.vue

**Files:**
- Modify: `src/components/Login.vue`

- [ ] **Step 1: Implement `src/components/Login.vue`**

```vue
<!-- src/components/Login.vue -->
<template>
  <div class="min-h-screen bg-gray-50 flex items-center justify-center px-4">
    <div class="bg-white rounded-2xl shadow-lg p-10 max-w-md w-full text-center">
      <!-- University logo placeholder -->
      <div class="mb-8 flex justify-center">
        <div class="w-24 h-24 bg-indigo-700 rounded-full flex items-center justify-center text-white font-bold text-2xl">
          UoP
        </div>
      </div>

      <h1 class="text-2xl font-semibold text-gray-900 mb-2">Rubric Builder</h1>
      <p class="text-gray-500 mb-8 text-sm">University of Portsmouth Assessment Tool</p>

      <button
        @click="signIn"
        class="w-full bg-indigo-700 hover:bg-indigo-800 text-white font-medium py-3 px-6 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
      >
        Sign in with your University of Portsmouth account
      </button>

      <p class="mt-6 text-xs text-gray-400">
        For academic staff only. Contact IT Services if you need access.
      </p>
    </div>
  </div>
</template>

<script setup>
import { useRoute } from 'vue-router'
import { redirectToMoodle } from '../services/auth.js'

const route = useRoute()

function signIn() {
  redirectToMoodle(route.query.redirect || '/')
}
</script>
```

- [ ] **Step 2: Verify in browser — navigate to `/login`**

```bash
npm run dev
```

Open `http://localhost:5173/login`. You should see the login card with the UoP placeholder, heading, and sign-in button.

- [ ] **Step 3: Commit**

```bash
git add src/components/Login.vue
git commit -m "feat: implement Login component with Moodle OAuth redirect"
```

---

## Task 14: Component — AppShell.vue

**Files:**
- Modify: `src/components/AppShell.vue`

- [ ] **Step 1: Implement `src/components/AppShell.vue`**

```vue
<!-- src/components/AppShell.vue -->
<template>
  <div class="min-h-screen bg-gray-50 flex flex-col">
    <!-- Top navigation bar -->
    <header class="bg-indigo-700 text-white shadow-md">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <!-- Logo + title -->
        <div class="flex items-center gap-3">
          <div class="w-8 h-8 bg-white rounded flex items-center justify-center text-indigo-700 font-bold text-xs shrink-0">
            UoP
          </div>
          <span class="font-semibold text-sm tracking-wide">Rubric Builder</span>
        </div>

        <!-- Step tabs — only shown once a rubric is configured -->
        <nav class="flex gap-1" aria-label="Steps">
          <RouterLink
            v-for="step in steps"
            :key="step.to"
            :to="step.to"
            :class="[
              'px-4 py-2 rounded-md text-sm font-medium transition-colors',
              isConfigured
                ? 'hover:bg-indigo-600 focus:outline-none focus:ring-2 focus:ring-white'
                : 'opacity-40 pointer-events-none cursor-not-allowed',
              route.path === step.to
                ? 'bg-indigo-800 text-white'
                : 'text-indigo-100',
            ]"
            :aria-disabled="!isConfigured"
          >
            {{ step.label }}
          </RouterLink>
        </nav>

        <!-- User info + logout -->
        <div class="flex items-center gap-3 text-sm">
          <span class="text-indigo-200 hidden sm:block">{{ user?.name }}</span>
          <button
            @click="handleLogout"
            class="bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 rounded text-sm transition-colors"
          >
            Sign out
          </button>
        </div>
      </div>
    </header>

    <!-- Page content -->
    <main class="flex-1">
      <RouterView />
    </main>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth.js'
import { useRubricStore } from '../stores/rubric.js'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const rubricStore = useRubricStore()

const user = computed(() => authStore.user)
const isConfigured = computed(() => rubricStore.isConfigured)

const steps = [
  { to: '/build',   label: 'Build'    },
  { to: '/preview', label: 'Preview'  },
  { to: '/export',  label: 'Export'   },
]

function handleLogout() {
  authStore.logout()
  router.push('/login')
}
</script>
```

- [ ] **Step 2: Verify in browser**

Navigate to `http://localhost:5173`. You should be redirected to `/login`. After completing OAuth (or temporarily bypass auth for dev by seeding the auth store in main.js), you should see the AppShell with an indigo top bar and tab navigation.

- [ ] **Step 3: Commit**

```bash
git add src/components/AppShell.vue
git commit -m "feat: implement AppShell layout with nav tabs and user info"
```

---

## Task 15: Component — StepStart.vue

**Files:**
- Modify: `src/components/StepStart.vue`

- [ ] **Step 1: Implement `src/components/StepStart.vue`**

```vue
<!-- src/components/StepStart.vue -->
<template>
  <div class="max-w-4xl mx-auto px-4 py-16">
    <h1 class="text-3xl font-semibold text-gray-900 mb-2 text-center">Create a Rubric</h1>
    <p class="text-gray-500 text-center mb-12">Choose how you'd like to start</p>

    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
      <!-- Option 1: Start from scratch -->
      <button
        @click="startBlank"
        class="bg-white rounded-xl border-2 border-gray-200 hover:border-indigo-400 p-8 text-left transition-colors group focus:outline-none focus:ring-2 focus:ring-indigo-500"
      >
        <div class="text-3xl mb-4">📄</div>
        <h2 class="text-lg font-semibold text-gray-900 mb-2 group-hover:text-indigo-700">
          Start from scratch
        </h2>
        <p class="text-sm text-gray-500">
          Build your rubric criteria and descriptors manually from an empty template.
        </p>
      </button>

      <!-- Option 2: Upload assignment brief -->
      <label
        class="bg-white rounded-xl border-2 border-gray-200 hover:border-indigo-400 p-8 text-left transition-colors group cursor-pointer focus-within:ring-2 focus-within:ring-indigo-500 block"
        :class="{ 'opacity-60': isLoading }"
      >
        <div class="text-3xl mb-4">📎</div>
        <h2 class="text-lg font-semibold text-gray-900 mb-2 group-hover:text-indigo-700">
          Upload assignment brief
        </h2>
        <p class="text-sm text-gray-500">
          Upload a PDF or Word document and AI will suggest criteria from your brief.
        </p>
        <input
          type="file"
          accept=".pdf,.docx"
          class="sr-only"
          :disabled="isLoading"
          @change="handleBriefUpload"
        />
        <p v-if="uploadError" class="mt-3 text-xs text-red-600">{{ uploadError }}</p>
        <p v-if="isLoading" class="mt-3 text-xs text-indigo-600">Analysing brief…</p>
      </label>

      <!-- Option 3: Load existing rubric -->
      <label
        class="bg-white rounded-xl border-2 border-gray-200 hover:border-indigo-400 p-8 text-left transition-colors group cursor-pointer focus-within:ring-2 focus-within:ring-indigo-500 block"
      >
        <div class="text-3xl mb-4">📂</div>
        <h2 class="text-lg font-semibold text-gray-900 mb-2 group-hover:text-indigo-700">
          Load existing rubric
        </h2>
        <p class="text-sm text-gray-500">
          Import a previously exported rubric JSON file to continue editing.
        </p>
        <input
          type="file"
          accept=".json"
          class="sr-only"
          @change="handleJsonLoad"
        />
        <p v-if="jsonError" class="mt-3 text-xs text-red-600">{{ jsonError }}</p>
      </label>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useRubricStore } from '../stores/rubric.js'
import { useUiStore } from '../stores/ui.js'
import { parseUploadedFile } from '../services/parser.js'

const router = useRouter()
const rubricStore = useRubricStore()
const uiStore = useUiStore()

const isLoading = ref(false)
const uploadError = ref('')
const jsonError = ref('')

function startBlank() {
  rubricStore.initBlank()
  router.push('/configure')
}

async function handleBriefUpload(event) {
  const file = event.target.files?.[0]
  if (!file) return
  uploadError.value = ''
  isLoading.value = true
  uiStore.setLoading(true, 'Analysing brief…')
  try {
    const text = await parseUploadedFile(file)
    await rubricStore.initFromBrief(text)
    router.push('/configure')
  } catch (err) {
    uploadError.value = err.message || 'Failed to process file. Please try again.'
  } finally {
    isLoading.value = false
    uiStore.setLoading(false)
    event.target.value = ''
  }
}

async function handleJsonLoad(event) {
  const file = event.target.files?.[0]
  if (!file) return
  jsonError.value = ''
  try {
    const text = await file.text()
    const json = JSON.parse(text)
    rubricStore.initFromJson(json)
    router.push('/build')
  } catch (err) {
    jsonError.value = err.message || 'Invalid rubric file.'
    event.target.value = ''
  }
}
</script>
```

- [ ] **Step 2: Verify in browser**

Navigate to `/`. You should see three option cards. Clicking "Start from scratch" should redirect to `/configure`.

- [ ] **Step 3: Commit**

```bash
git add src/components/StepStart.vue
git commit -m "feat: implement StepStart with three start options and file upload"
```

---

## Task 16: Component — StepConfigure.vue

**Files:**
- Modify: `src/components/StepConfigure.vue`

- [ ] **Step 1: Implement `src/components/StepConfigure.vue`**

```vue
<!-- src/components/StepConfigure.vue -->
<template>
  <div class="max-w-2xl mx-auto px-4 py-12">
    <h1 class="text-2xl font-semibold text-gray-900 mb-8">Configure your rubric</h1>

    <!-- Rubric identity -->
    <section class="bg-white rounded-xl border border-gray-200 p-6 mb-6 space-y-5">
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1" for="rubric-name">
          Rubric name <span class="text-red-500">*</span>
        </label>
        <input
          id="rubric-name"
          v-model="name"
          type="text"
          placeholder="e.g. BIOL3001 Lab Report Rubric"
          class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
        />
      </div>

      <div>
        <span class="block text-sm font-medium text-gray-700 mb-2">Level</span>
        <div class="flex rounded-lg overflow-hidden border border-gray-300 w-fit">
          <button
            v-for="opt in levelOptions"
            :key="opt.value"
            @click="changeLevel(opt.value)"
            :class="[
              'px-6 py-2 text-sm font-medium transition-colors',
              rubricStore.rubric.level === opt.value
                ? 'bg-indigo-700 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-50',
            ]"
          >
            {{ opt.label }}
          </button>
        </div>
      </div>

      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1" for="rubric-description">
          Description <span class="text-gray-400 font-normal">(optional)</span>
        </label>
        <textarea
          id="rubric-description"
          v-model="description"
          rows="3"
          placeholder="Brief description of what this rubric assesses…"
          class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
        />
      </div>
    </section>

    <!-- Options -->
    <section class="bg-white rounded-xl border border-gray-200 p-6 mb-8">
      <h2 class="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Display options</h2>
      <div class="space-y-3">
        <ToggleRow
          v-for="opt in optionRows"
          :key="opt.key"
          :label="opt.label"
          :description="opt.description"
          :modelValue="rubricStore.rubric.options[opt.key]"
          @update:modelValue="rubricStore.setOption(opt.key, $event)"
        />
      </div>
    </section>

    <!-- Actions -->
    <div class="flex items-center justify-between">
      <RouterLink to="/" class="text-sm text-gray-500 hover:text-gray-700">← Back</RouterLink>
      <button
        @click="proceed"
        :disabled="!name.trim()"
        class="bg-indigo-700 hover:bg-indigo-800 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-medium px-6 py-2.5 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
      >
        Start building →
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useRubricStore } from '../stores/rubric.js'

const router = useRouter()
const rubricStore = useRubricStore()

const name = ref(rubricStore.rubric.name)
const description = ref(rubricStore.rubric.description)

watch(name, val => rubricStore.rubric.name = val)
watch(description, val => rubricStore.rubric.description = val)

const levelOptions = [
  { value: 'ug', label: 'Undergraduate' },
  { value: 'pg', label: 'Postgraduate' },
]

const optionRows = [
  { key: 'showdescriptionstudent', label: 'Show descriptors to students', description: 'Students can see the rubric when submitting.' },
  { key: 'showscorestudent', label: 'Show scores to students', description: 'Students can see the numeric scores.' },
  { key: 'showscoreteacher', label: 'Show scores to markers', description: 'Markers see the numeric scores alongside descriptors.' },
  { key: 'enableremarks', label: 'Enable per-criterion remarks', description: 'Markers can add a written comment for each criterion.' },
]

function changeLevel(newLevel) {
  if (newLevel === rubricStore.rubric.level) return
  const hasCriteria = rubricStore.rubric.criteria.some(c =>
    c.levels.some(l => l.definition.trim())
  )
  if (hasCriteria) {
    const confirmed = window.confirm(
      `Switching to ${newLevel === 'pg' ? 'Postgraduate' : 'Undergraduate'} will reset all level descriptors. Continue?`
    )
    if (!confirmed) return
  }
  rubricStore.setLevel(newLevel)
}

function proceed() {
  if (!name.value.trim()) return
  router.push('/build')
}

// Inline ToggleRow to keep component count minimal
const ToggleRow = {
  props: ['label', 'description', 'modelValue'],
  emits: ['update:modelValue'],
  template: `
    <div class="flex items-start justify-between gap-4">
      <div>
        <p class="text-sm text-gray-800">{{ label }}</p>
        <p class="text-xs text-gray-400 mt-0.5">{{ description }}</p>
      </div>
      <button
        role="switch"
        :aria-checked="modelValue"
        @click="$emit('update:modelValue', !modelValue)"
        :class="[
          'relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2',
          modelValue ? 'bg-indigo-600' : 'bg-gray-200'
        ]"
      >
        <span
          :class="[
            'pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transform ring-0 transition-transform',
            modelValue ? 'translate-x-5' : 'translate-x-0'
          ]"
        />
      </button>
    </div>
  `,
}
</script>
```

- [ ] **Step 2: Verify in browser**

Navigate to `/` → click "Start from scratch" → confirm `/configure` shows rubric name input, UG/PG toggle, and option toggles. "Start building" should be disabled until a name is entered.

- [ ] **Step 3: Commit**

```bash
git add src/components/StepConfigure.vue
git commit -m "feat: implement StepConfigure with UG/PG toggle and options panel"
```

---

## Task 17: Component — LevelCell.vue

**Files:**
- Modify: `src/components/LevelCell.vue`

- [ ] **Step 1: Implement `src/components/LevelCell.vue`**

```vue
<!-- src/components/LevelCell.vue -->
<template>
  <div class="flex flex-col border border-gray-200 rounded-lg overflow-hidden min-w-[180px]">
    <!-- Header: band label + score -->
    <div class="bg-gray-50 px-3 py-2 border-b border-gray-200 flex items-center justify-between">
      <span class="text-xs font-semibold text-gray-700 leading-tight">{{ bandLabel }}</span>
      <span class="text-xs text-gray-400 ml-2 shrink-0">{{ level.score }} pts</span>
    </div>

    <!-- Descriptor textarea -->
    <div class="relative flex-1">
      <textarea
        v-model="localDefinition"
        @blur="save"
        rows="5"
        placeholder="Write descriptor…"
        class="w-full h-full px-3 py-2 text-sm text-gray-700 resize-none focus:outline-none focus:ring-1 focus:ring-indigo-400 focus:ring-inset placeholder-gray-300"
      />
    </div>

    <!-- Generate button -->
    <div class="border-t border-gray-200 px-2 py-1.5 flex justify-end">
      <button
        @click="$emit('generate')"
        :disabled="isGenerating"
        class="text-xs text-indigo-600 hover:text-indigo-800 disabled:text-gray-300 transition-colors flex items-center gap-1"
        title="Generate descriptor with AI"
      >
        <span v-if="isGenerating">Generating…</span>
        <span v-else>✦ Generate</span>
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { getBandLabel } from '../services/markingScales.js'

const props = defineProps({
  level: { type: Object, required: true },
  criterionId: { type: String, required: true },
  isGenerating: { type: Boolean, default: false },
})

const emit = defineEmits(['update', 'generate'])

const bandLabel = getBandLabel(props.level.categorical_band)
const localDefinition = ref(props.level.definition)

watch(() => props.level.definition, val => {
  localDefinition.value = val
})

function save() {
  if (localDefinition.value !== props.level.definition) {
    emit('update', { definition: localDefinition.value })
  }
}
</script>
```

- [ ] **Step 2: Commit**

```bash
git add src/components/LevelCell.vue
git commit -m "feat: implement LevelCell with inline editing and per-cell AI generate"
```

---

## Task 18: Component — CriterionRow.vue

**Files:**
- Modify: `src/components/CriterionRow.vue`

- [ ] **Step 1: Implement `src/components/CriterionRow.vue`**

```vue
<!-- src/components/CriterionRow.vue -->
<template>
  <div class="bg-white rounded-xl border border-gray-200 overflow-hidden">
    <!-- Criterion header -->
    <div class="flex items-start gap-3 p-4 border-b border-gray-100">
      <div class="flex-1">
        <label class="block text-xs font-medium text-gray-500 mb-1">Criterion</label>
        <textarea
          v-model="localDescription"
          @blur="saveDescription"
          rows="2"
          placeholder="Describe what this criterion assesses…"
          class="w-full text-sm text-gray-800 border border-gray-200 rounded-md px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-400"
        />
      </div>

      <!-- Criterion actions -->
      <div class="flex flex-col gap-2 pt-5 shrink-0">
        <button
          @click="generateAll"
          :disabled="isGeneratingAll"
          class="text-xs bg-indigo-50 hover:bg-indigo-100 text-indigo-700 px-3 py-1.5 rounded-md transition-colors disabled:opacity-50 whitespace-nowrap"
        >
          {{ isGeneratingAll ? 'Generating…' : '✦ Generate all' }}
        </button>
        <button
          @click="$emit('remove')"
          class="text-xs text-red-500 hover:text-red-700 px-3 py-1.5 rounded-md transition-colors"
        >
          Remove
        </button>
      </div>
    </div>

    <!-- Level cells -->
    <div class="p-4 flex gap-3 overflow-x-auto">
      <LevelCell
        v-for="level in criterion.levels"
        :key="level.id"
        :level="level"
        :criterionId="criterion.id"
        :isGenerating="generatingLevelId === level.id"
        @update="val => updateLevel(level.id, val)"
        @generate="generateForLevel(level)"
      />

      <!-- Add band button -->
      <div v-if="availableBands.length > 0" class="flex items-center shrink-0">
        <div class="relative">
          <button
            @click="showBandMenu = !showBandMenu"
            class="border-2 border-dashed border-gray-300 hover:border-indigo-400 text-gray-400 hover:text-indigo-600 rounded-lg px-4 py-8 text-xs transition-colors whitespace-nowrap"
          >
            + Add band
          </button>
          <div
            v-if="showBandMenu"
            class="absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-10 min-w-[200px]"
          >
            <button
              v-for="band in availableBands"
              :key="band.id"
              @click="addBand(band.id)"
              class="w-full text-left px-4 py-2 text-xs hover:bg-indigo-50 text-gray-700 hover:text-indigo-700 first:rounded-t-lg last:rounded-b-lg"
            >
              {{ band.label }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import LevelCell from './LevelCell.vue'
import { useRubricStore } from '../stores/rubric.js'
import { useUiStore } from '../stores/ui.js'
import { getBands } from '../services/markingScales.js'
import { generateDescriptors } from '../services/openai.js'

const props = defineProps({
  criterion: { type: Object, required: true },
})

const emit = defineEmits(['remove'])

const rubricStore = useRubricStore()
const uiStore = useUiStore()

const localDescription = ref(props.criterion.description)
const showBandMenu = ref(false)
const generatingLevelId = ref(null)
const isGeneratingAll = ref(false)

const availableBands = computed(() => {
  const usedBands = new Set(props.criterion.levels.map(l => l.categorical_band))
  return getBands(rubricStore.rubric.level).filter(b => !usedBands.has(b.id))
})

function saveDescription() {
  rubricStore.updateCriterion(props.criterion.id, { description: localDescription.value })
}

function updateLevel(levelId, patch) {
  rubricStore.updateLevel(props.criterion.id, levelId, patch)
}

function addBand(bandId) {
  rubricStore.addLevel(props.criterion.id, bandId)
  showBandMenu.value = false
}

async function generateForLevel(level) {
  if (!props.criterion.description.trim()) return
  generatingLevelId.value = level.id
  try {
    const result = await generateDescriptors(
      props.criterion.description,
      [level.categorical_band],
      rubricStore.rubric.level
    )
    const definition = result.descriptors[level.categorical_band]
    if (definition) rubricStore.updateLevel(props.criterion.id, level.id, { definition })
  } catch (err) {
    console.error('Descriptor generation failed:', err)
  } finally {
    generatingLevelId.value = null
  }
}

async function generateAll() {
  if (!props.criterion.description.trim()) return
  const emptyLevels = props.criterion.levels.filter(l => !l.definition.trim())
  if (emptyLevels.length === 0) return
  isGeneratingAll.value = true
  uiStore.setGenerating(props.criterion.id)
  try {
    const bands = emptyLevels.map(l => l.categorical_band)
    const result = await generateDescriptors(
      props.criterion.description,
      bands,
      rubricStore.rubric.level
    )
    for (const level of emptyLevels) {
      const definition = result.descriptors[level.categorical_band]
      if (definition) rubricStore.updateLevel(props.criterion.id, level.id, { definition })
    }
  } catch (err) {
    console.error('Bulk generation failed:', err)
  } finally {
    isGeneratingAll.value = false
    uiStore.setGenerating(null)
  }
}
</script>
```

- [ ] **Step 2: Commit**

```bash
git add src/components/CriterionRow.vue
git commit -m "feat: implement CriterionRow with AI generation and add-band menu"
```

---

## Task 19: Page — RubricBuilder.vue

**Files:**
- Modify: `src/components/RubricBuilder.vue`

- [ ] **Step 1: Implement `src/components/RubricBuilder.vue`**

```vue
<!-- src/components/RubricBuilder.vue -->
<template>
  <div class="max-w-7xl mx-auto px-4 py-8">
    <!-- Rubric title bar -->
    <div class="flex items-center justify-between mb-8">
      <div>
        <h1 class="text-2xl font-semibold text-gray-900">{{ rubricStore.rubric.name }}</h1>
        <p v-if="rubricStore.rubric.description" class="text-sm text-gray-500 mt-1">
          {{ rubricStore.rubric.description }}
        </p>
      </div>
      <div class="flex items-center gap-3">
        <span class="text-xs text-gray-400 bg-gray-100 px-3 py-1 rounded-full">
          {{ rubricStore.rubric.level === 'pg' ? 'Postgraduate' : 'Undergraduate' }}
        </span>
        <RouterLink
          to="/configure"
          class="text-xs text-indigo-600 hover:text-indigo-800 transition-colors"
        >
          Edit settings
        </RouterLink>
      </div>
    </div>

    <!-- Criteria list -->
    <div class="space-y-5">
      <CriterionRow
        v-for="criterion in rubricStore.rubric.criteria"
        :key="criterion.id"
        :criterion="criterion"
        @remove="rubricStore.removeCriterion(criterion.id)"
      />
    </div>

    <!-- Add criterion -->
    <button
      @click="rubricStore.addCriterion()"
      class="mt-6 w-full border-2 border-dashed border-gray-300 hover:border-indigo-400 text-gray-500 hover:text-indigo-600 py-4 rounded-xl text-sm font-medium transition-colors"
    >
      + Add criterion
    </button>

    <!-- Proceed to preview -->
    <div class="mt-8 flex justify-end">
      <RouterLink
        to="/preview"
        class="bg-indigo-700 hover:bg-indigo-800 text-white font-medium px-6 py-2.5 rounded-lg transition-colors"
      >
        Preview rubric →
      </RouterLink>
    </div>
  </div>
</template>

<script setup>
import CriterionRow from './CriterionRow.vue'
import { useRubricStore } from '../stores/rubric.js'

const rubricStore = useRubricStore()
</script>
```

- [ ] **Step 2: Verify in browser**

Go through the full flow: `/` → Start from scratch → `/configure` (enter a name, click Start building) → `/build`. You should see one criterion with four LevelCell cards. "Add criterion" should append another row.

- [ ] **Step 3: Commit**

```bash
git add src/components/RubricBuilder.vue
git commit -m "feat: implement RubricBuilder page with criterion grid"
```

---

## Task 20: Component — RubricPreview.vue

**Files:**
- Modify: `src/components/RubricPreview.vue`

- [ ] **Step 1: Implement `src/components/RubricPreview.vue`**

```vue
<!-- src/components/RubricPreview.vue -->
<template>
  <div class="max-w-7xl mx-auto px-4 py-8">
    <div class="flex items-center justify-between mb-6 print:hidden">
      <h1 class="text-2xl font-semibold text-gray-900">Preview</h1>
      <div class="flex gap-3">
        <button @click="printPage()" class="text-sm text-gray-600 hover:text-gray-900 border border-gray-300 px-4 py-2 rounded-lg transition-colors">
          Print
        </button>
        <RouterLink to="/export" class="bg-indigo-700 hover:bg-indigo-800 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
          Export →
        </RouterLink>
      </div>
    </div>

    <!-- Rubric header -->
    <div class="mb-6">
      <h2 class="text-xl font-bold text-gray-900">{{ rubric.name }}</h2>
      <p v-if="rubric.description" class="text-gray-600 mt-1 text-sm">{{ rubric.description }}</p>
    </div>

    <!-- Rubric table -->
    <div class="overflow-x-auto rounded-xl border border-gray-200 shadow-sm">
      <table class="w-full border-collapse text-sm">
        <thead>
          <tr class="bg-indigo-700 text-white">
            <th class="text-left px-4 py-3 font-semibold w-48 border-r border-indigo-600">Criterion</th>
            <th
              v-for="level in headerLevels"
              :key="level.categorical_band"
              class="text-left px-4 py-3 font-semibold border-r border-indigo-600 last:border-r-0"
            >
              <span class="block">{{ getBandLabel(level.categorical_band) }}</span>
              <span v-if="rubric.options.showscorestudent" class="text-indigo-200 font-normal text-xs">
                {{ level.score }} pts
              </span>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(criterion, idx) in rubric.criteria"
            :key="criterion.id"
            :class="idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'"
          >
            <td class="px-4 py-4 font-medium text-gray-800 border-r border-gray-200 align-top">
              {{ criterion.description || '(No description)' }}
            </td>
            <td
              v-for="level in criterion.levels"
              :key="level.id"
              class="px-4 py-4 text-gray-700 border-r border-gray-200 last:border-r-0 align-top leading-relaxed"
            >
              <span v-if="rubric.options.showdescriptionstudent">
                {{ level.definition || '—' }}
              </span>
              <span v-else class="text-gray-300 italic">Hidden</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <p class="mt-4 text-xs text-gray-400 print:hidden">
      Showing student view. Display options can be changed in Configure.
    </p>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRubricStore } from '../stores/rubric.js'
import { getBandLabel } from '../services/markingScales.js'

const rubricStore = useRubricStore()
const rubric = computed(() => rubricStore.rubric)

// Use the first criterion's levels to build the header (all criteria share the same bands)
const headerLevels = computed(() => rubric.value.criteria[0]?.levels ?? [])

function printPage() { globalThis.print() }
</script>
```

- [ ] **Step 2: Verify in browser**

Navigate to `/preview`. The rubric should display as a formatted table. Check that the "Show scores to students" and "Show descriptors to students" options from Configure affect what's shown.

- [ ] **Step 3: Commit**

```bash
git add src/components/RubricPreview.vue
git commit -m "feat: implement RubricPreview with student-facing table and print support"
```

---

## Task 21: Component — ExportPanel.vue

**Files:**
- Modify: `src/components/ExportPanel.vue`

- [ ] **Step 1: Implement `src/components/ExportPanel.vue`**

```vue
<!-- src/components/ExportPanel.vue -->
<template>
  <div class="max-w-3xl mx-auto px-4 py-12">
    <h1 class="text-2xl font-semibold text-gray-900 mb-2">Export rubric</h1>
    <p class="text-gray-500 mb-10 text-sm">Download as a Word document or send directly to Moodle.</p>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <!-- Word export card -->
      <div class="bg-white rounded-xl border border-gray-200 p-8">
        <div class="text-4xl mb-4">📝</div>
        <h2 class="text-lg font-semibold text-gray-900 mb-2">Download Word document</h2>
        <p class="text-sm text-gray-500 mb-6">
          Export as a formatted .docx file you can share with colleagues or upload manually to Moodle.
        </p>
        <button
          @click="downloadWord"
          :disabled="wordExporting"
          class="w-full bg-indigo-700 hover:bg-indigo-800 disabled:bg-gray-300 text-white font-medium py-2.5 px-4 rounded-lg transition-colors"
        >
          {{ wordExporting ? 'Generating…' : 'Download .docx' }}
        </button>
        <p v-if="wordError" class="mt-3 text-xs text-red-600">{{ wordError }}</p>
      </div>

      <!-- Moodle export card -->
      <div class="bg-white rounded-xl border border-gray-200 p-8">
        <div class="text-4xl mb-4">🎓</div>
        <h2 class="text-lg font-semibold text-gray-900 mb-2">Send to Moodle</h2>
        <p class="text-sm text-gray-500 mb-6">
          Send your rubric directly to Moodle to attach to an assignment activity.
        </p>
        <button
          @click="sendMoodle"
          :disabled="moodleSending"
          class="w-full bg-indigo-700 hover:bg-indigo-800 disabled:bg-gray-300 text-white font-medium py-2.5 px-4 rounded-lg transition-colors"
        >
          {{ moodleSending ? 'Sending…' : 'Send to Moodle' }}
        </button>
        <p v-if="moodleSuccess" class="mt-3 text-xs text-green-600">✓ {{ moodleSuccess }}</p>
        <p v-if="moodleError" class="mt-3 text-xs text-red-600">{{ moodleError }}</p>
      </div>
    </div>

    <!-- JSON export -->
    <div class="mt-6 bg-gray-50 rounded-xl border border-gray-200 p-6 flex items-center justify-between">
      <div>
        <p class="text-sm font-medium text-gray-800">Save as JSON</p>
        <p class="text-xs text-gray-500 mt-0.5">Download the raw rubric data to reload later.</p>
      </div>
      <button
        @click="downloadJson"
        class="text-sm text-indigo-600 hover:text-indigo-800 border border-indigo-200 hover:border-indigo-400 px-4 py-2 rounded-lg transition-colors"
      >
        Download JSON
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import {
  Document, Packer, Paragraph, Table, TableRow, TableCell,
  TextRun, HeadingLevel, WidthType, AlignmentType,
} from 'docx'
import { useRubricStore } from '../stores/rubric.js'
import { useAuthStore } from '../stores/auth.js'
import { sendToMoodle } from '../services/moodle.js'
import { getBandLabel } from '../services/markingScales.js'

const rubricStore = useRubricStore()
const authStore = useAuthStore()

const wordExporting = ref(false)
const wordError = ref('')
const moodleSending = ref(false)
const moodleSuccess = ref('')
const moodleError = ref('')

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

async function downloadWord() {
  wordExporting.value = true
  wordError.value = ''
  try {
    const { rubric } = rubricStore
    const headerCells = [
      new TableCell({
        children: [new Paragraph({ children: [new TextRun({ text: 'Criterion', bold: true })] })],
        width: { size: 20, type: WidthType.PERCENTAGE },
      }),
      ...( rubric.criteria[0]?.levels ?? [] ).map(level =>
        new TableCell({
          children: [new Paragraph({
            children: [new TextRun({ text: getBandLabel(level.categorical_band), bold: true })],
          })],
          width: { size: Math.floor(80 / (rubric.criteria[0]?.levels.length ?? 1)), type: WidthType.PERCENTAGE },
        })
      ),
    ]

    const criterionRows = rubric.criteria.map(criterion =>
      new TableRow({
        children: [
          new TableCell({
            children: [new Paragraph(criterion.description)],
          }),
          ...criterion.levels.map(level =>
            new TableCell({
              children: [new Paragraph(level.definition || '')],
            })
          ),
        ],
      })
    )

    const doc = new Document({
      sections: [{
        children: [
          new Paragraph({ text: rubric.name, heading: HeadingLevel.HEADING_1 }),
          ...(rubric.description ? [new Paragraph(rubric.description)] : []),
          new Paragraph(''),
          new Table({
            rows: [new TableRow({ children: headerCells }), ...criterionRows],
            width: { size: 100, type: WidthType.PERCENTAGE },
          }),
        ],
      }],
    })

    const blob = await Packer.toBlob(doc)
    triggerDownload(blob, `${rubric.name || 'rubric'}.docx`)
  } catch (err) {
    wordError.value = `Export failed: ${err.message}`
  } finally {
    wordExporting.value = false
  }
}

async function sendMoodle() {
  moodleSending.value = true
  moodleSuccess.value = ''
  moodleError.value = ''
  try {
    const payload = { rubric: rubricStore.rubric, meta: rubricStore.meta }
    const result = await sendToMoodle(payload, authStore.token)
    if (result.success) {
      moodleSuccess.value = 'Rubric sent to Moodle successfully.'
    } else {
      moodleError.value = result.message
    }
  } catch (err) {
    moodleError.value = err.message
  } finally {
    moodleSending.value = false
  }
}

function downloadJson() {
  const payload = JSON.stringify({ rubric: rubricStore.rubric, meta: rubricStore.meta }, null, 2)
  const blob = new Blob([payload], { type: 'application/json' })
  triggerDownload(blob, `${rubricStore.rubric.name || 'rubric'}.json`)
}
</script>
```

- [ ] **Step 2: Verify in browser**

Navigate to `/export`. Both export cards should render. Click "Download JSON" — it should trigger a browser download. Click "Download .docx" — it should generate a Word file with the rubric table.

- [ ] **Step 3: Commit**

```bash
git add src/components/ExportPanel.vue
git commit -m "feat: implement ExportPanel with Word, JSON, and Moodle export"
```

---

## Task 22: Final verification — full flow smoke test

- [ ] **Step 1: Run full test suite**

```bash
npm test
```

Expected: All tests pass with no failures.

- [ ] **Step 2: Run the dev server and test the full user journey**

```bash
npm run dev
```

Manually verify:
1. `/login` loads the login card
2. Navigating to `/` without auth redirects to `/login`
3. Temporarily seed auth in browser console to bypass OAuth:
   ```js
   localStorage.setItem('rubric-builder-auth', JSON.stringify({isAuthenticated: true, token: 'dev', user: {name: 'Dev User', email: 'dev@port.ac.uk', moodleId: '1'}}))
   location.reload()
   ```
4. `/` shows three start cards
5. "Start from scratch" → `/configure` with name input and toggles
6. Enter a rubric name → "Start building" → `/build` with one criterion row and four level cells
7. Edit a descriptor in a cell → navigate away and back → content persists (localStorage)
8. Add a second criterion → both rows render
9. Click "Add band" on a criterion → available bands appear in dropdown, selecting one inserts it
10. `/preview` renders the rubric as a formatted table
11. `/export` → "Download JSON" triggers a browser download with correct JSON structure
12. `/export` → "Download .docx" triggers a Word document download

- [ ] **Step 3: Build check**

```bash
npm run build
```

Expected: Build succeeds with no errors.

- [ ] **Step 4: Final commit**

```bash
git add .
git commit -m "feat: complete Portsmouth Rubric Builder — all components and services implemented"
```
