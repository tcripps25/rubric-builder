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
