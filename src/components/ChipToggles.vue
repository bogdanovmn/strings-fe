<template>
  <div
    class="chip-toggles"
    :class="[`tone-${tone}`, { 'is-grid': columns > 0 }]"
    :style="gridStyle"
    role="group"
    :aria-label="label"
  >
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      class="chip"
      :class="{ active: option.value === modelValue }"
      :style="cellStyle(option)"
      :aria-pressed="option.value === modelValue"
      :title="option.title ?? option.label"
      @click="emit('update:modelValue', option.value)"
    >
      {{ option.label }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

interface ChipOption {
  value: number
  label: string
  title?: string
  /** Zero-based grid column; ignored unless `columns` is set. */
  column?: number
  /** Zero-based grid row; ignored unless `columns` is set. */
  row?: number
}

const props = withDefaults(defineProps<{
  modelValue: number
  options: ChipOption[]
  label: string
  tone?: 'primary' | 'tonic'
  /** Number of fixed grid columns; 0 keeps the wrapping flex layout. */
  columns?: number
}>(), {
  tone: 'primary',
  columns: 0
})

const emit = defineEmits<{ 'update:modelValue': [value: number] }>()

const gridStyle = computed(() => props.columns > 0
  ? { gridTemplateColumns: `repeat(${props.columns}, var(--chip-size))` }
  : undefined
)

function cellStyle(option: ChipOption): Record<string, string> | undefined {
  if (props.columns === 0 || option.column === undefined) return undefined
  return {
    gridColumn: String(option.column + 1),
    gridRow: String((option.row ?? 0) + 1)
  }
}
</script>

<style scoped>
.chip-toggles {
  --chip-size: 2.25rem;
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem;
}

.chip-toggles.is-grid {
  --chip-size: 2rem;
  display: grid;
  justify-content: start;
  gap: 0.25rem;
}

.chip {
  flex: none;
  width: var(--chip-size);
  height: var(--chip-size);
  padding: 0;
  border: 1px solid var(--color-border);
  border-radius: 50%;
  background: var(--color-surface);
  color: var(--color-text);
  font-size: 0.75rem;
  font-weight: 500;
  line-height: 1;
  cursor: pointer;
  transition: background-color 0.15s, border-color 0.15s, color 0.15s;
}

.chip:hover {
  border-color: var(--color-border-strong);
  background: var(--color-surface-alt);
}

.chip.active {
  border-color: var(--color-primary);
  background: var(--color-primary);
  color: var(--color-on-primary);
}

.tone-tonic .chip.active {
  border-color: var(--color-tonic);
  background: var(--color-tonic);
}
</style>
