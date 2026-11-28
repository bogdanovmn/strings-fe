<template>
  <ChipToggles
    v-if="variant === 'chips'"
    :model-value="pitchClass"
    :options="noteOptions"
    label="Тоника"
    tone="tonic"
    @update:model-value="select"
  />
  <select
    v-else
    class="tonic-note"
    :value="pitchClass"
    aria-label="Тоника"
    @change="onChange"
  >
    <option v-for="(name, index) in NOTE_NAMES" :key="name" :value="index">{{ name }}</option>
  </select>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { floorMod, NOTE_NAMES } from '@/api'
import ChipToggles from '@/components/ChipToggles.vue'

const props = withDefaults(defineProps<{
  modelValue: number
  variant?: 'select' | 'chips'
}>(), {
  variant: 'select'
})

const emit = defineEmits<{ 'update:modelValue': [value: number] }>()

const pitchClass = computed(() => floorMod(props.modelValue, 12))
const noteOptions = NOTE_NAMES.map((name, value) => ({ value, label: name }))

function select(value: number): void {
  emit('update:modelValue', value)
}

function onChange(event: Event): void {
  emit('update:modelValue', Number((event.target as HTMLSelectElement).value))
}
</script>

<style scoped>
.tonic-note {
  width: 100%;
  min-height: 42px;
  padding: 0.5rem;
  border: 1px solid var(--color-border);
  border-radius: 4px;
  background: var(--color-surface);
}
</style>
