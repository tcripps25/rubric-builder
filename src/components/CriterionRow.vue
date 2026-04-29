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
