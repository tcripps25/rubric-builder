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
