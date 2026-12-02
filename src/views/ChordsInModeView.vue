<template>
  <div class="chords-in-mode">
    <div class="heading-row">
      <BackButton fallback="/" />
      <h1>Аккорды в ладу</h1>
    </div>
    <p class="subtitle">
      Все аккорды на ступенях выбранного лада, все ноты которых входят в его звукоряд.
    </p>

    <div class="controls">
      <label class="control">
        <span>Лад</span>
        <ModePicker v-model="modeId" :modes="availableModes" />
      </label>
      <div class="control">
        <span>Тоника лада</span>
        <TonicPicker v-model="tonic" />
      </div>
    </div>

    <p v-if="matching.error" class="error">{{ matching.error }}</p>

    <div v-if="!modeId" class="empty">
      Выберите лад или включите его в справочниках.
    </div>

    <template v-else-if="matching.chordsInMode.length > 0">
      <div class="tonic-groups">
        <div v-for="group in groups" :key="group.pitchClass" class="tile-row">
          <ChordTile
            v-for="item in group.chords"
            :key="rowKey(item)"
            :label="item.rootNote + item.chordSuffix"
            :hue="hueOf(item)"
            :title="`${item.chordName} — открыть аппликатуры`"
            clickable
            @open="openShapes(item)"
          />
        </div>
      </div>
    </template>

    <div v-else-if="!matching.isLoading" class="empty">
      Для этого лада и тоники подходящих аккордов не нашлось.
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BackButton from '@/components/BackButton.vue'
import ChordTile from '@/components/ChordTile.vue'
import ModePicker from '@/components/ModePicker.vue'
import TonicPicker from '@/components/TonicPicker.vue'
import { modesStore } from '@/stores/modes'
import { chordsStore } from '@/stores/chords'
import { matchingStore } from '@/stores/matching'
import { chordHue } from '@/chordColor'
import type { ChordInMode } from '@/api'
import { floorMod } from '@/api'

interface TonicGroup {
  pitchClass: number
  chords: ChordInMode[]
}

const route = useRoute()
const router = useRouter()
const modesStoreInstance = modesStore()
const chordsStoreInstance = chordsStore()
const matching = matchingStore()

const modeId = ref<string | null>(queryString('modeId'))
const tonic = ref(initialTonic())
const ready = ref(false)

const availableModes = computed(() => modesStoreInstance.modes.filter(item => item.enabled))

const typeIndexes = computed(() => {
  const result = new Map<string, number>()
  chordsStoreInstance.chords.forEach((chord, index) => result.set(chord.id, index))
  return result
})

function hueOf(item: ChordInMode): number {
  return chordHue(
    typeIndexes.value.get(item.chordId) ?? 0,
    chordsStoreInstance.chords.length,
    item.rootPitchClass
  )
}

const groups = computed<TonicGroup[]>(() => {
  const result = new Map<number, ChordInMode[]>()
  for (const item of matching.chordsInMode) {
    const chords = result.get(item.rootPitchClass)
    if (chords) {
      chords.push(item)
    } else {
      result.set(item.rootPitchClass, [item])
    }
  }
  return [...result.entries()]
    .sort(([first], [second]) => first - second)
    .map(([pitchClass, chords]) => ({ pitchClass, chords }))
})

function initialTonic(): number {
  const value = queryNumber('tonic')
  return value !== null ? floorMod(value, 12) : 0
}

function queryString(key: string): string | null {
  const value = route.query[key]
  return typeof value === 'string' && value.length > 0 ? value : null
}

function queryNumber(key: string): number | null {
  const raw = queryString(key)
  if (!raw) return null
  const value = Number(raw)
  return Number.isFinite(value) ? value : null
}

function rowKey(item: ChordInMode): string {
  return `${item.chordId}-${item.rootPitchClass}-${item.degree}`
}

function openShapes(item: ChordInMode) {
  router.push({
    path: '/playground',
    query: {
      kind: 'chord',
      chordId: item.chordId,
      tonic: String(item.rootPitchClass),
      span: '4'
    }
  })
}

async function load(): Promise<void> {
  if (!modeId.value) return
  await matching.loadChordsInMode(modeId.value, tonic.value)
}

onMounted(async () => {
  await Promise.all([modesStoreInstance.load(), chordsStoreInstance.load()])
  const requestedModeId = modeId.value
  modeId.value = availableModes.value.find(item => item.id === requestedModeId)?.id
    ?? availableModes.value[0]?.id
    ?? null
  ready.value = true
  await load()
})

watch([modeId, tonic], () => {
  if (ready.value) {
    void load()
  }
}, { flush: 'sync' })
</script>

<style scoped>
.heading-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
}

h1 {
  font-size: 1.35rem;
}

.subtitle {
  color: var(--color-muted);
  margin-bottom: 1rem;
  font-size: 0.92rem;
}

.controls {
  display: flex;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 0.75rem;
  padding: 1rem;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  background: var(--color-surface);
  margin-bottom: 1.25rem;
}

.control {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  min-width: 200px;
}

.control > span:first-child {
  font-size: 0.82rem;
  font-weight: 500;
  color: var(--color-muted);
}

.tonic-groups {
  display: flex;
  flex-direction: column;
  gap: 1.4rem;
}

.tile-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 1rem;
}

.error {
  padding: 0.75rem 1rem;
  margin-bottom: 1rem;
  border-radius: 6px;
  background: var(--color-danger-soft);
  color: var(--color-danger);
}

.empty {
  text-align: center;
  padding: 2.5rem 1rem;
  color: var(--color-muted);
}
</style>
