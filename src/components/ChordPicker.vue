<template>
  <div ref="rootRef" class="chord-picker" :class="{ 'is-open': open }" @focusout="onFocusOut">
    <button
      ref="triggerRef"
      type="button"
      class="chord-picker-trigger"
      role="combobox"
      aria-haspopup="listbox"
      :aria-label="label"
      :aria-expanded="open"
      :aria-controls="listId"
      :disabled="disabled"
      @click="toggle"
      @keydown.down.prevent="show"
      @keydown.up.prevent="show"
      @keydown.esc="open = false"
      @keydown.tab="open = false"
    >
      <span
        class="trigger-name"
        :class="selected ? entityClass(selected.global) : 'is-placeholder'"
      >{{ selected ? selected.name : placeholder }}</span>
      <span v-if="selected" class="chord-symbol">{{ symbolOf(selected) }}</span>
      <AppIcon name="chevron-down" :size="18" class="trigger-caret" />
    </button>

    <ul
      v-if="open"
      :id="listId"
      ref="listRef"
      class="chord-picker-list"
      role="listbox"
      :aria-label="label"
      @keydown.down.prevent="moveFocus(1)"
      @keydown.up.prevent="moveFocus(-1)"
      @keydown.enter.prevent="chooseFocused"
      @keydown.space.prevent="chooseFocused"
      @keydown.esc="close(true)"
      @keydown.tab="open = false"
    >
      <li
        v-for="item in available"
        :key="item.id"
        role="option"
        tabindex="-1"
        class="chord-option"
        :class="{ selected: item.id === modelValue }"
        :aria-selected="item.id === modelValue"
        @click="choose(item)"
      >
        <span class="option-name" :class="entityClass(item.global)">{{ item.name }}</span>
        <span class="option-symbol">{{ symbolOf(item) }}</span>
      </li>
    </ul>
  </div>
</template>

<script lang="ts">
let idCounter = 0
</script>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import type { Chord } from '@/api'
import { chordSymbol } from '@/api'
import AppIcon from '@/components/AppIcon.vue'

const props = withDefaults(defineProps<{
  modelValue: string | null
  chords: Chord[]
  tonic: number
  label?: string
  placeholder?: string
  disabled?: boolean
}>(), {
  label: 'Аккорд',
  placeholder: 'Выберите аккорд',
  disabled: false
})

const emit = defineEmits<{ 'update:modelValue': [value: string | null] }>()

const listId = `chord-picker-list-${++idCounter}`
const rootRef = ref<HTMLElement | null>(null)
const triggerRef = ref<HTMLButtonElement | null>(null)
const listRef = ref<HTMLUListElement | null>(null)
const open = ref(false)

const available = computed(() => props.chords.filter(item => item.enabled))
const selected = computed(() =>
  available.value.find(item => item.id === props.modelValue) ?? null
)

function symbolOf(chord: Chord): string {
  return chordSymbol(props.tonic, chord.suffix)
}

function entityClass(global: boolean): string {
  return global ? 'entity-global' : 'entity-own'
}

function toggle(): void {
  if (open.value) {
    open.value = false
  } else {
    show()
  }
}

function show(): void {
  if (props.disabled || available.value.length === 0) return
  open.value = true
  void nextTick(() => {
    const options = optionElements()
    const current = options.findIndex(option => option.getAttribute('aria-selected') === 'true')
    ;(options[current] ?? options[0])?.focus()
  })
}

function close(focusTrigger = false): void {
  open.value = false
  if (focusTrigger) {
    triggerRef.value?.focus()
  }
}

function choose(chord: Chord): void {
  emit('update:modelValue', chord.id)
  close(true)
}

function optionElements(): HTMLElement[] {
  return [...(listRef.value?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])]
}

function moveFocus(step: number): void {
  const options = optionElements()
  if (options.length === 0) return
  const current = options.findIndex(option => option === document.activeElement)
  const next = Math.min(Math.max(current + step, 0), options.length - 1)
  options[next].focus()
}

function chooseFocused(): void {
  const focused = optionElements().findIndex(option => option === document.activeElement)
  const chord = available.value[focused]
  if (chord) {
    choose(chord)
  }
}

function onFocusOut(event: FocusEvent): void {
  const next = event.relatedTarget as Node | null
  if (next && rootRef.value?.contains(next)) return
  open.value = false
}

function onPointerDown(event: PointerEvent): void {
  if (!open.value) return
  if (event.target instanceof Node && rootRef.value?.contains(event.target)) return
  open.value = false
}

onMounted(() => {
  document.addEventListener('pointerdown', onPointerDown)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onPointerDown)
})
</script>

<style scoped>
.chord-picker {
  position: relative;
  width: 100%;
}

.chord-picker-trigger {
  display: flex;
  align-items: baseline;
  gap: 0.6rem;
  width: 100%;
  min-height: 42px;
  padding: 0.5rem;
  border: 1px solid var(--color-border);
  border-radius: 4px;
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.chord-picker-trigger:disabled {
  opacity: 0.6;
  cursor: default;
}

.chord-picker.is-open .chord-picker-trigger {
  border-color: var(--color-border-strong);
}

.trigger-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.is-placeholder {
  color: var(--color-muted);
}

.chord-symbol {
  flex: none;
  color: var(--color-tonic);
  font-size: 0.95rem;
  font-weight: 600;
  letter-spacing: 0.01em;
}

.trigger-caret {
  flex: none;
  align-self: center;
  margin-left: auto;
  color: var(--color-muted);
  transition: transform 0.15s;
}

.chord-picker.is-open .trigger-caret {
  transform: rotate(180deg);
}

.chord-picker-list {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  z-index: 30;
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
  width: 100%;
  max-height: 280px;
  margin: 0;
  padding: 0.35rem;
  overflow-y: auto;
  list-style: none;
  border: 1px solid var(--color-border-strong);
  border-radius: 8px;
  background: var(--color-surface);
  box-shadow: 0 12px 28px var(--color-overlay);
}

.chord-option {
  display: flex;
  align-items: baseline;
  gap: 0.6rem;
  padding: 0.45rem 0.55rem;
  border-radius: 6px;
  cursor: pointer;
}

.chord-option:hover,
.chord-option:focus-visible {
  background: var(--color-surface-alt);
  outline: none;
}

.chord-option.selected {
  background: var(--color-primary-soft);
}

.option-name {
  min-width: 0;
}

.option-symbol {
  flex: none;
  color: var(--color-tonic);
  font-size: 0.85rem;
  font-weight: 600;
  letter-spacing: 0.01em;
}
</style>
