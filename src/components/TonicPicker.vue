<template>
  <select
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

const props = defineProps<{ modelValue: number }>()

const emit = defineEmits<{ 'update:modelValue': [value: number] }>()

const pitchClass = computed(() => floorMod(props.modelValue, 12))

function onChange(event: Event) {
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
