<template>
  <div
    class="shape-card"
    role="button"
    tabindex="0"
    title="Открыть крупно"
    aria-label="Открыть аппликатуру крупно"
    @click="emit('open')"
    @keydown.enter.prevent="emit('open')"
    @keydown.space.prevent="emit('open')"
  >
    <Fretboard
      v-if="view === 'fretboard'"
      :open-notes="openNotes"
      :frets="frets"
      :positions="fingering.positions"
      :show-mutes="showMutes"
    />

    <Tablature
      v-else
      :positions="fingering.positions"
      :open-notes="openNotes"
      :string-count="openNotes.length"
    />
  </div>
</template>

<script setup lang="ts">
import type { Fingering } from '@/api'
import Fretboard from '@/components/Fretboard.vue'
import Tablature from '@/components/Tablature.vue'

withDefaults(defineProps<{
  fingering: Fingering
  openNotes: number[]
  frets: number
  view?: 'fretboard' | 'tablature'
  showMutes?: boolean
}>(), {
  view: 'fretboard',
  showMutes: false
})

const emit = defineEmits<{ open: [] }>()
</script>

<style scoped>
.shape-card {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  width: 100%;
  padding: 0.85rem;
  border: 1px solid var(--color-border);
  border-radius: 10px;
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
  min-width: 0;
  transition: border-color 0.15s, box-shadow 0.15s, transform 0.15s;
}

.shape-card:hover {
  border-color: var(--color-border-strong);
  box-shadow: 0 4px 14px rgba(20, 18, 16, 0.12);
  transform: translateY(-1px);
}

.shape-card:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}
</style>
