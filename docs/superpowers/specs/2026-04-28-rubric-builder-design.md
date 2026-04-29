# Portsmouth Rubric Builder — Design Spec
**Date:** 2026-04-28
**Status:** Approved

---

## Overview

A standalone Vue 3 web app that helps academic staff at the University of Portsmouth design assessment rubrics aligned to the 2025/26 Categorical Marking Scales (UG and PG). Finished rubrics are exported as a Word document (.docx) or sent directly to a Moodle web service endpoint.

---

## Tech Stack

| Concern | Choice |
|---|---|
| Framework | Vue 3 (Composition API) |
| Build | Vite |
| State | Pinia + pinia-plugin-persistedstate |
| Routing | Vue Router |
| Styling | Tailwind CSS |
| AI | OpenAI gpt-4o (chat completions, JSON mode) |
| Word export | docx.js |
| .docx parsing | mammoth.js |
| PDF parsing | pdf.js |
| Auth | Moodle OAuth2 |

---

## Project Structure

```
src/
├── constants/
│   └── markingScales.js        # Raw UG + PG band data, scores, AI prose
├── services/
│   ├── markingScales.js        # Band registry — getDefaultLevels(), getBands(), etc.
│   ├── openai.js               # generateDescriptors(), suggestCriteriaFromBrief()
│   ├── moodle.js               # sendToMoodle()
│   ├── parser.js               # parseUploadedFile() — mammoth + pdf.js
│   └── auth.js                 # Moodle OAuth2 flow
├── stores/
│   ├── rubric.js               # Rubric data — persisted to localStorage
│   ├── ui.js                   # Loading/step state — session only
│   └── auth.js                 # User, token, isAuthenticated — persisted
├── router/
│   └── index.js                # Routes, auth guard, redirect-after-login
├── components/
│   ├── AppShell.vue            # Authenticated layout: top nav + step tabs
│   ├── StepStart.vue           # Three start option cards
│   ├── StepConfigure.vue       # UG/PG toggle, name, options
│   ├── CriterionRow.vue        # One criterion + level cells
│   ├── LevelCell.vue           # Single descriptor, inline-editable
│   ├── RubricPreview.vue       # Student-facing read-only view
│   ├── ExportPanel.vue         # Word download + Moodle send
│   └── Login.vue               # OAuth redirect page
├── App.vue
└── main.js
```

---

## Data Model

### Rubric store schema

```json
{
  "rubric": {
    "name": "",
    "description": "",
    "level": "ug",
    "marking_scale": "categorical_ug_2025",
    "options": {
      "sortlevelsasc": true,
      "lockzeropoints": true,
      "showdescriptionteacher": true,
      "showdescriptionstudent": true,
      "showscoreteacher": true,
      "enableremarks": true,
      "showscorestudent": false
    },
    "criteria": [
      {
        "id": "crit_1",
        "sortorder": 1,
        "description": "",
        "maxscore": 15,
        "levels": [
          { "id": "level_1_1", "score": 0,  "categorical_band": "fail",        "definition": "" },
          { "id": "level_1_2", "score": 5,  "categorical_band": "third",       "definition": "" },
          { "id": "level_1_3", "score": 10, "categorical_band": "two_one",     "definition": "" },
          { "id": "level_1_4", "score": 15, "categorical_band": "first_meets", "definition": "" }
        ]
      }
    ]
  },
  "meta": {
    "created_by": "",
    "created_at": "",
    "tool_version": "1.0.0",
    "marking_scale_version": "ug_2025"
  }
}
```

### Categorical band enums

**UG (`level: "ug"`)** — ordered low to high:
`fail` | `third` | `two_two` | `two_one` | `first_meets` | `first_publishable` | `first_outstanding` | `non_submission`

Default 4 levels: `fail` / `third` / `two_one` / `first_meets`
Optional additions: `two_two` (between third and two_one); `first_publishable`, `first_outstanding`

**PG (`level: "pg"`)** — ordered low to high:
`fail` | `fail_marginal` | `pass` | `merit` | `distinction_meets` | `distinction_publishable` | `distinction_outstanding` | `non_submission`

Default 4 levels: `fail` / `pass` / `merit` / `distinction_meets`
Optional additions: `fail_marginal` (between fail and pass); `distinction_publishable`, `distinction_outstanding`

### Criterion scores (0–15 range, both scales)

Scores are always integers in the range 0–15. Score 0 (lowest band) and 15 (highest band) are anchored. All intermediate scores are evenly distributed between them, rounded to the nearest integer.

`recalculateScores(levels)` in `services/markingScales.js` handles redistribution whenever a band is added or removed. Example: 5 levels → `Math.round(15 * i / (n - 1))` for each position `i`.

---

## Routing & Navigation

### Route table

| Path | Component | Auth | Notes |
|---|---|---|---|
| `/login` | `Login.vue` | Public | |
| `/callback` | — | Public | Handled by `beforeEnter` guard, no component |
| `/` | `StepStart.vue` | Protected | Wizard step 1, inside AppShell |
| `/configure` | `StepConfigure.vue` | Protected | Wizard step 2, inside AppShell |
| `/build` | `CriterionRow` grid | Protected | Free nav, inside AppShell |
| `/preview` | `RubricPreview.vue` | Protected | Free nav, inside AppShell |
| `/export` | `ExportPanel.vue` | Protected | Free nav, inside AppShell |

### Navigation behaviour

- **Auth guard** — all routes under AppShell check `authStore.isAuthenticated`. Unauthenticated users are redirected to `/login`. The intended route is saved to `localStorage` as `redirectAfterLogin` and consumed after callback.
- **Wizard lock** — `/configure` redirects to `/` if no rubric has been initialised.
- **Free nav lock** — `/build`, `/preview`, `/export` redirect to `/` if `rubricStore.isConfigured` is false (name not set or no criteria).
- **AppShell tabs** — Build / Preview / Export tabs are rendered disabled (`pointer-events-none`, greyed Tailwind classes) until `isConfigured` is true. Start and Configure are wizard-only screens and do not appear as tabs.
- **`/callback` handler** — `beforeEnter` guard calls `auth.handleCallback(code)`, populates auth store, then redirects to `redirectAfterLogin` or `/`.

---

## State Management

### `stores/rubric.js` (persisted)

**State:** `rubric{}`, `meta{}`

**Getters:**
- `criteriaCount` — `rubric.criteria.length`
- `isConfigured` — `rubric.name` is non-empty and `criteriaCount >= 1`
- `bandsByLevel` — delegates to `markingScales.getBands(rubric.level)`

**Actions:**
- `initBlank()` — resets to default schema, sets `meta.created_at`
- `initFromJson(json)` — validates and loads imported rubric JSON
- `initFromBrief(text)` — calls `openai.suggestCriteriaFromBrief()`, populates criteria
- `addCriterion()` — appends new criterion with default 4 levels for current scale
- `removeCriterion(id)`
- `updateCriterion(id, patch)` — shallow merges patch into criterion
- `addLevel(criterionId, band)` — inserts level, calls `recalculateScores()`
- `removeLevel(criterionId, levelId)` — removes level, calls `recalculateScores()`
- `updateLevel(criterionId, levelId, patch)`
- `setOption(key, value)`
- `reset()` — full store reset

### `stores/ui.js` (session only, not persisted)

**State:**
- `isLoading: false`
- `loadingMessage: ""`
- `generatingForCriterionId: null`
- `uploadProgress: 0`
- `activeStep: 'start'`

**Actions:** `setLoading(bool, msg?)`, `setGenerating(criterionId|null)`, `reset()`

### `stores/auth.js` (persisted — token + user only)

**State:** `isAuthenticated: false`, `user: { name, email, moodleId }`, `token: ""`

**Actions:**
- `handleCallback(code)` — calls `auth.handleCallback()`, populates state
- `logout()` — clears state + localStorage, calls `auth.logout()`

**On app load:** `pinia-plugin-persistedstate` rehydrates token + user automatically. A watcher on `token` sets `isAuthenticated` accordingly.

### Interaction pattern

```
Component → store action → service → returns data → store updates → component reacts
```

Services never import stores. Components never call services directly (except `parser.js` from `StepStart`, where parsing happens before calling a store action).

---

## Services

### `services/markingScales.js`

```js
getDefaultLevels(level)      // 'ug' | 'pg' → 4-level array with categorical_band + score
getBands(level)              // full ordered band list for the scale
getBandLabel(band)           // 'distinction_meets' → 'Distinction (Meets Criteria)'
getSystemPrompt(level)       // full OpenAI system prompt string for UG or PG
getScaleId(level)            // 'categorical_ug_2025' | 'categorical_pg_2025'
recalculateScores(levels)    // evenly distribute 0–15 after add/remove, anchoring 0 and 15
```

### `services/openai.js`

```js
generateDescriptors(criterionDescription, bands, level)
// Calls gpt-4o with response_format: { type: "json_object" }
// System prompt: getSystemPrompt(level)
// User prompt: "Write rubric descriptors for: [description]. Bands: [bands]."
// Returns: { criterion, descriptors: { [band]: string } }

suggestCriteriaFromBrief(briefText, level)
// System prompt: brief-extraction prompt (separate from descriptor prompt)
// User prompt: brief text
// Returns: { criteria: [{ description: string }] }
```

API call pattern (both functions):
```js
const response = await fetch("https://api.openai.com/v1/chat/completions", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${import.meta.env.VITE_OPENAI_API_KEY}`
  },
  body: JSON.stringify({
    model: "gpt-4o",
    messages: [{ role: "system", content }, { role: "user", content: userPrompt }],
    response_format: { type: "json_object" }
  })
})
const data = await response.json()
return JSON.parse(data.choices[0].message.content)
```

### `services/moodle.js`

```js
sendToMoodle(rubricJson, token)
// POST to VITE_MOODLE_BASE_URL + /webservice/rest/server.php
// wsfunction=local_yourplugin_create_rubric  ← placeholder, update later
// Returns: { success: bool, message: string }
```

Token passed in from auth store (service stays stateless).

### `services/parser.js`

```js
parseUploadedFile(file)
// .docx → mammoth.extractRawText({ arrayBuffer })
// .pdf  → pdf.js getDocument() → iterate pages → join textContent strings
// Throws on unsupported MIME type
// Returns: raw text string
```

### `services/auth.js`

```js
redirectToMoodle()
// Saves router.currentRoute to localStorage as 'redirectAfterLogin'
// Builds OAuth2 authorisation URL from VITE_MOODLE_BASE_URL + VITE_MOODLE_CLIENT_ID
//   response_type=code, scope=openid profile email
// Redirects (window.location.href)
// NOTE: exact OAuth2 endpoint paths to be confirmed with UoP IT.
// Moodle requires a custom plugin or the university SSO layer to act
// as an OAuth2 provider for external apps. Endpoints are provisional.

handleCallback(code)
// Exchanges code for token at Moodle token endpoint (path TBC with UoP IT)
// Fetches user info from Moodle userinfo endpoint (path TBC with UoP IT)
// Returns: { token: string, user: { name, email, moodleId } }

logout()
// Removes 'redirectAfterLogin' from localStorage
// Caller (auth store logout action) clears token + user from persisted state
```

No refresh-token handling in v1.

---

## Components

### `AppShell.vue`
Authenticated layout wrapper. Top bar: UoP logo placeholder (left), step tabs — Build / Preview / Export (centre), user name + logout button (right). Tabs bind `disabled` + Tailwind grey/muted classes to `!rubricStore.isConfigured`. `<RouterView>` for content area.

### `Login.vue`
Centred card. UoP logo placeholder, "Sign in with your University of Portsmouth account" button → calls `redirectToMoodle()`. No form.

### `StepStart.vue`
Three option cards in a responsive grid:
1. **Start from scratch** → `rubricStore.initBlank()` → `/configure`
2. **Upload assignment brief** → `<input type="file" accept=".pdf,.docx">` → `parser.parseUploadedFile()` → `rubricStore.initFromBrief(text)` → `/configure`
3. **Load existing rubric** → `<input type="file" accept=".json">` → `rubricStore.initFromJson(json)` → `/build`

### `StepConfigure.vue`
Two sections:
- **Rubric identity:** name input (required), UG/PG two-button toggle (updates `rubric.level` + resets criteria to correct default bands), description textarea.
- **Options:** labelled toggle switches for each `rubric.options` key with plain-English labels.
"Start building" → `router.push('/build')`. Back link → `/`.

### `CriterionRow.vue`
Props: `criterion`. One row of the builder grid. Contains:
- Criterion description textarea (writes to store via `updateCriterion`)
- A `LevelCell` for each level in `criterion.levels`
- "Add band" dropdown — shows only bands not yet in this criterion
- "Generate all descriptors" button — calls `generateDescriptors()` for all cells where `definition` is empty, shows spinner via `ui.setGenerating(criterion.id)`
- "Remove criterion" button

### `LevelCell.vue`
Props: `criterionId`, `level`. Renders:
- Header: band label + score (from `getBandLabel()`)
- Body: `<textarea>` bound to `level.definition`, debounced write to store
- Per-cell "Generate" icon button → `generateDescriptors()` for this band only

### `RubricPreview.vue`
Read-only table from store state. Respects `showscorestudent` and `showdescriptionstudent` options. Tailwind `print:` utilities for print-friendly layout.

### `ExportPanel.vue`
Two action cards:
- **Download Word** — local `docx.js` builder, triggers browser download. No separate service file needed.
- **Send to Moodle** — calls `moodle.sendToMoodle(rubricStore.rubric, authStore.token)`. Shows inline success/error state.

---

## Environment Variables

```env
VITE_OPENAI_API_KEY=
VITE_MOODLE_BASE_URL=https://moodle.port.ac.uk
VITE_MOODLE_CLIENT_ID=
VITE_MOODLE_REDIRECT_URI=https://tools.port.ac.uk/rubricbuilder/callback
```

---

## Out of Scope (v1)

- Refresh token handling
- PG `fail_marginal` / upper Distinction bands in default set (optional additions only)
- Rubric versioning or history
- Multi-rubric management (one rubric per session)
- CSS theming beyond Tailwind utility classes
