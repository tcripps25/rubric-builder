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
