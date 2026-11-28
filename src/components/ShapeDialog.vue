<template>
  <Teleport to="body">
    <div class="shape-dialog-overlay" @click.self="emit('close')">
      <div class="shape-dialog" role="dialog" aria-modal="true" :aria-label="title">
        <div class="shape-dialog-head">
          <span class="shape-dialog-title">{{ title }}</span>
          <button
            ref="closeButton"
            type="button"
            class="shape-dialog-close"
            title="Закрыть"
            aria-label="Закрыть"
            @click="emit('close')"
          >
            <AppIcon name="close" />
          </button>
        </div>
        <div class="shape-dialog-body">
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
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import type { Fingering } from '@/api'
import AppIcon from '@/components/AppIcon.vue'
import Fretboard from '@/components/Fretboard.vue'
import Tablature from '@/components/Tablature.vue'

withDefaults(defineProps<{
  fingering: Fingering
  openNotes: number[]
  frets: number
  view?: 'fretboard' | 'tablature'
  showMutes?: boolean
  title?: string
}>(), {
  view: 'fretboard',
  showMutes: false,
  title: 'Аппликатура'
})

const emit = defineEmits<{ close: [] }>()

const closeButton = ref<HTMLButtonElement | null>(null)
let previousOverflow = ''

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    emit('close')
  }
}

onMounted(() => {
  previousOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  document.addEventListener('keydown', onKeydown)
  closeButton.value?.focus()
})

onBeforeUnmount(() => {
  document.body.style.overflow = previousOverflow
  document.removeEventListener('keydown', onKeydown)
})
</script>

<style scoped>
.shape-dialog-overlay {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  background: var(--color-overlay);
}

.shape-dialog {
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
  width: min(880px, 100%);
  max-height: calc(100vh - 2rem);
  overflow: auto;
  padding: 1rem 1.1rem 1.2rem;
  border: 1px solid var(--color-border-strong);
  border-radius: 14px;
  background: var(--color-surface);
  box-shadow: 0 24px 60px rgba(20, 18, 16, 0.35);
}

.shape-dialog-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.shape-dialog-title {
  font-size: 1.05rem;
  font-weight: 600;
}

.shape-dialog-close {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  padding: 0;
  border: 1px solid var(--color-border);
  border-radius: 50%;
  background: var(--color-surface);
  color: var(--color-primary);
  cursor: pointer;
}

.shape-dialog-close:hover {
  background: var(--color-primary-soft);
  border-color: var(--color-border-strong);
}

.shape-dialog-body {
  display: flex;
  justify-content: center;
  min-width: 0;
}

.shape-dialog-body :deep(.fretboard-scroll) {
  flex: 1 1 auto;
  min-width: 0;
  overflow-x: visible;
}

.shape-dialog-body :deep(svg.fretboard-svg) {
  width: 100%;
  height: auto;
  max-height: 58vh;
}

.shape-dialog-body :deep(.tablature) {
  max-width: 100%;
  padding: 0.9rem 1rem;
  font-size: 1.2rem;
  line-height: 1.7;
}
</style>
