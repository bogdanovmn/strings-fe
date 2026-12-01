<template>
  <ChipToggles
    :model-value="pitchClass"
    :options="noteOptions"
    :columns="NATURAL_NOTES.length"
    label="Тоника"
    tone="tonic"
    @update:model-value="select"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { floorMod, NOTE_NAMES } from '@/api'
import ChipToggles from '@/components/ChipToggles.vue'

const props = defineProps<{ modelValue: number }>()

const emit = defineEmits<{ 'update:modelValue': [value: number] }>()

const NATURAL_NOTES = ['C', 'D', 'E', 'F', 'G', 'A', 'B']

// Naturals fill the first row, sharps sit in the second row strictly under their natural note.
const noteOptions = NOTE_NAMES.map((name, value) => {
  const natural = name.replace('#', '')
  return {
    value,
    label: name,
    column: NATURAL_NOTES.indexOf(natural),
    row: natural === name ? 0 : 1
  }
})

const pitchClass = computed(() => floorMod(props.modelValue, 12))

function select(value: number): void {
  emit('update:modelValue', value)
}
</script>
