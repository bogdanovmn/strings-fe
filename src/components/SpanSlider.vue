<template>
  <div class="span-slider">
    <input
      class="span-slider-input"
      type="range"
      :min="min"
      :max="max"
      step="1"
      :value="modelValue"
      :style="`--fill: ${fill}`"
      aria-label="Окно ладов"
      :aria-valuetext="`Окно ладов: ${modelValue}`"
      @input="onInput"
    />
    <div class="span-slider-scale" aria-hidden="true">
      <span
        v-for="value in values"
        :key="value"
        class="span-slider-tick"
        :class="{ active: value === modelValue }"
        :style="{ left: `${percentOf(value)}%` }"
      >{{ value }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  modelValue: number
  min: number
  max: number
}>()

const emit = defineEmits<{ 'update:modelValue': [value: number] }>()

const values = computed(() => {
  const count = Math.max(0, props.max - props.min + 1)
  return Array.from({ length: count }, (_, index) => props.min + index)
})

// The thumb travels from half its width to the width minus half its width,
// so the filled part is computed in the same coordinates as the tick labels.
const fill = computed(() => {
  const ratio = percentOf(props.modelValue) / 100
  return `calc(var(--thumb) / 2 + (100% - var(--thumb)) * ${ratio})`
})

function percentOf(value: number): number {
  const range = props.max - props.min
  return range <= 0 ? 50 : ((value - props.min) / range) * 100
}

function onInput(event: Event): void {
  emit('update:modelValue', Number((event.target as HTMLInputElement).value))
}
</script>

<style scoped>
.span-slider {
  --thumb: 16px;
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  padding-top: 0.15rem;
}

.span-slider-input {
  width: 100%;
  height: 20px;
  margin: 0;
  background: transparent;
  cursor: pointer;
  -webkit-appearance: none;
  appearance: none;
}

.span-slider-input::-webkit-slider-runnable-track {
  height: 4px;
  border-radius: 999px;
  background: linear-gradient(
    to right,
    var(--color-primary) 0 var(--fill),
    var(--color-border) var(--fill) 100%
  );
}

.span-slider-input::-webkit-slider-thumb {
  width: var(--thumb);
  height: var(--thumb);
  margin-top: calc((4px - var(--thumb)) / 2);
  border: none;
  border-radius: 50%;
  background: var(--color-primary);
  box-shadow: 0 1px 3px rgba(20, 18, 16, 0.3);
  -webkit-appearance: none;
  appearance: none;
}

.span-slider-input::-moz-range-track {
  height: 4px;
  border-radius: 999px;
  background: var(--color-border);
}

.span-slider-input::-moz-range-progress {
  height: 4px;
  border-radius: 999px;
  background: var(--color-primary);
}

.span-slider-input::-moz-range-thumb {
  width: var(--thumb);
  height: var(--thumb);
  border: none;
  border-radius: 50%;
  background: var(--color-primary);
  box-shadow: 0 1px 3px rgba(20, 18, 16, 0.3);
}

.span-slider-input:focus-visible {
  outline: none;
}

.span-slider-input:focus-visible::-webkit-slider-thumb {
  box-shadow: 0 0 0 3px var(--color-focus);
}

.span-slider-input:focus-visible::-moz-range-thumb {
  box-shadow: 0 0 0 3px var(--color-focus);
}

.span-slider-scale {
  position: relative;
  height: 1.05rem;
  margin: 0 calc(var(--thumb) / 2);
}

.span-slider-tick {
  position: absolute;
  top: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  color: var(--color-muted);
  font-size: 0.72rem;
  line-height: 1;
  transform: translateX(-50%);
}

.span-slider-tick::before {
  content: '';
  width: 1px;
  height: 5px;
  background: currentColor;
  opacity: 0.7;
}

.span-slider-tick.active {
  color: var(--color-primary);
  font-weight: 600;
}

.span-slider-tick.active::before {
  width: 2px;
  opacity: 1;
}
</style>
