<template>
  <div class="chip-toggles" :class="`tone-${tone}`" role="group" :aria-label="label">
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      class="chip"
      :class="{ active: option.value === modelValue }"
      :aria-pressed="option.value === modelValue"
      :title="option.title ?? option.label"
      @click="emit('update:modelValue', option.value)"
    >
      {{ option.label }}
    </button>
  </div>
</template>

<script setup lang="ts">
withDefaults(defineProps<{
  modelValue: number
  options: { value: number; label: string; title?: string }[]
  label: string
  tone?: 'primary' | 'tonic'
}>(), {
  tone: 'primary'
})

const emit = defineEmits<{ 'update:modelValue': [value: number] }>()
</script>

<style scoped>
.chip-toggles {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem;
}

.chip {
  flex: 1 1 2.6rem;
  min-width: 2.6rem;
  max-width: 4.5rem;
  min-height: 38px;
  padding: 0.3rem 0.5rem;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  background: var(--color-surface);
  color: var(--color-text);
  font-size: 0.9rem;
  font-weight: 500;
  line-height: 1.1;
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
