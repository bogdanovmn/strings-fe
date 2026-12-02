<template>
  <div
    class="chord-tile"
    :class="{ 'is-clickable': clickable, 'is-removable': removable }"
    :style="tint"
    :role="clickable ? 'button' : undefined"
    :tabindex="clickable ? 0 : undefined"
    :title="title"
    @click="clickable && emit('open')"
    @keydown.enter.prevent="clickable && emit('open')"
    @keydown.space.prevent="clickable && emit('open')"
  >
    <span class="chord-tile-label">{{ label }}</span>
    <button
      v-if="removable"
      type="button"
      class="chord-tile-remove"
      :aria-label="`Удалить аккорд ${label}`"
      title="Удалить аккорд"
      @click.stop="emit('remove')"
    >
      <AppIcon name="close" :size="14" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import { chordTint } from '@/chordColor'

const props = withDefaults(defineProps<{
  label: string
  hue: number
  clickable?: boolean
  removable?: boolean
  title?: string
}>(), {
  clickable: false,
  removable: false
})

const emit = defineEmits<{ open: []; remove: [] }>()

const tint = computed(() => chordTint(props.hue))
</script>

<style scoped>
.chord-tile {
  --tile-bg: #e3e9db;
  --tile-border: #8fa172;
  --tile-ink: #3f4b2e;
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.75rem 1.2rem;
  border: 1px solid var(--tile-border);
  border-radius: 6px;
  background: var(--tile-bg);
  color: var(--tile-ink);
  font-size: 1.7rem;
  font-weight: 700;
  line-height: 1;
  letter-spacing: 0.01em;
  white-space: nowrap;
  user-select: none;
}

.chord-tile.is-clickable {
  cursor: pointer;
  transition: transform 0.15s, box-shadow 0.15s;
}

.chord-tile.is-clickable:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(20, 18, 16, 0.16);
}

.chord-tile.is-clickable:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.chord-tile-label {
  display: block;
}

.chord-tile-remove {
  position: absolute;
  top: -0.5rem;
  right: -0.5rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.35rem;
  height: 1.35rem;
  padding: 0;
  border: 1px solid var(--tile-border);
  border-radius: 50%;
  background: var(--color-surface);
  color: var(--tile-ink);
  cursor: pointer;
}

.chord-tile-remove:hover {
  border-color: var(--color-danger);
  background: var(--color-danger-soft);
  color: var(--color-danger);
}
</style>
