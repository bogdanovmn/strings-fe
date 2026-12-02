<template>
  <div class="match-view">
    <div class="heading-row">
      <BackButton fallback="/" />
      <h1>Подбор лада</h1>
    </div>
    <p class="subtitle">
      Укажите аккорды и их тоники — сервис найдёт лады и тональности, в которые укладываются все ноты.
    </p>

    <section class="chord-form" aria-label="Аккорды для подбора">
      <div class="form-fields">
        <button
          class="add-chord"
          type="button"
          :disabled="!canAdd"
          :title="addHint"
          aria-label="Добавить аккорд"
          @click="addChord"
        >
          <AppIcon name="plus" :size="20" />
        </button>
        <div class="form-field grow">
          <span>Аккорд</span>
          <ChordPicker v-model="chordId" :chords="availableChords" :tonic="tonic" />
        </div>
        <div class="form-field">
          <span>Тоника аккорда</span>
          <TonicPicker v-model="tonic" />
        </div>
      </div>

      <div v-if="selected.length > 0" class="selected-tiles">
        <ChordTile
          v-for="(item, index) in selected"
          :key="`${item.chordId}-${item.tonic}`"
          :label="symbolOf(item)"
          :hue="hueOf(item)"
          removable
          @remove="removeChord(index)"
        />
      </div>
      <p v-else class="form-hint">Добавьте аккорды, чтобы подобрать лады.</p>
    </section>

    <p v-if="matching.error" class="error">{{ matching.error }}</p>

    <template v-if="matching.modeMatches.length > 0">
      <div class="results-head">
        <h2>Подходящие лады</h2>
        <span class="count">
          {{ matching.isLoading ? 'Ищем…' : `найдено: ${matching.modeMatches.length}` }}
        </span>
      </div>

      <div class="match-list">
        <div v-for="item in matching.modeMatches" :key="matchKey(item)" class="match-row">
          <button
            type="button"
            class="mode-name"
            :class="entityClass(item.global)"
            :title="item.global ? 'Общий лад — открыть аккорды лада' : 'Мой лад — открыть аккорды лада'"
            @click="openChords(item)"
          >
            <span class="tonic">{{ item.tonicNote }}</span>
            <span>{{ item.modeName }}</span>
          </button>

          <ul class="mode-chords">
            <li
              v-for="chord in chordsOf(item)"
              :key="`${chord.chordId}-${chord.rootPitchClass}`"
              class="mode-chord"
              :class="{ 'is-selected': isSelectedChord(chord) }"
              :title="chord.chordName"
            >{{ chordSymbol(chord.rootPitchClass, chord.suffix) }}</li>
          </ul>
        </div>
      </div>
    </template>

    <div v-else-if="matching.isLoading" class="empty">
      Подбираем лады…
    </div>

    <div v-else-if="selected.length > 0" class="empty">
      Ни один лад не подходит под указанные аккорды.
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import BackButton from '@/components/BackButton.vue'
import ChordPicker from '@/components/ChordPicker.vue'
import ChordTile from '@/components/ChordTile.vue'
import TonicPicker from '@/components/TonicPicker.vue'
import AppIcon from '@/components/AppIcon.vue'
import { chordsStore } from '@/stores/chords'
import { matchingStore } from '@/stores/matching'
import { chordHue } from '@/chordColor'
import { chordsInMode } from '@/theory'
import type { ModeChord } from '@/theory'
import type { ChordTonicRequest, ModeMatch } from '@/api'
import { chordSymbol } from '@/api'

interface SelectedChord {
  chordId: string
  tonic: number
}

const MAX_CHORDS = 20

const router = useRouter()
const chordsStoreInstance = chordsStore()
const matching = matchingStore()

const chordId = ref<string | null>(null)
const tonic = ref(0)
const selected = ref<SelectedChord[]>([])

const availableChords = computed(() => chordsStoreInstance.chords.filter(item => item.enabled))

const typeIndexes = computed(() => {
  const result = new Map<string, number>()
  chordsStoreInstance.chords.forEach((chord, index) => result.set(chord.id, index))
  return result
})

const canAdd = computed(() =>
  chordId.value !== null
  && selected.value.length < MAX_CHORDS
  && !isSelected(chordId.value, tonic.value)
)

const addHint = computed(() => {
  if (selected.value.length >= MAX_CHORDS) return 'Не более 20 аккордов'
  if (chordId.value === null) return 'Выберите аккорд'
  return isSelected(chordId.value, tonic.value)
    ? 'Этот аккорд уже добавлен'
    : 'Добавить аккорд в список'
})

const modeChords = computed(() => {
  const result = new Map<string, ModeChord[]>()
  for (const item of matching.modeMatches) {
    result.set(matchKey(item), chordsInMode(item, availableChords.value))
  }
  return result
})

function isSelected(chordIdValue: string, tonicValue: number): boolean {
  return selected.value.some(item => item.chordId === chordIdValue && item.tonic === tonicValue)
}

function matchKey(item: ModeMatch): string {
  return `${item.modeId}-${item.tonicPitchClass}`
}

function chordsOf(item: ModeMatch): ModeChord[] {
  return modeChords.value.get(matchKey(item)) ?? []
}

function isSelectedChord(chord: ModeChord): boolean {
  return isSelected(chord.chordId, chord.rootPitchClass)
}

function symbolOf(item: SelectedChord): string {
  const chord = chordsStoreInstance.byId(item.chordId)
  return chordSymbol(item.tonic, chord?.suffix ?? '')
}

function hueOf(item: SelectedChord): number {
  return chordHue(
    typeIndexes.value.get(item.chordId) ?? 0,
    chordsStoreInstance.chords.length,
    item.tonic
  )
}

function entityClass(global: boolean): string {
  return global ? 'entity-global' : 'entity-own'
}

function addChord(): void {
  if (!canAdd.value || chordId.value === null) return
  selected.value.push({ chordId: chordId.value, tonic: tonic.value })
  void search()
}

function removeChord(index: number): void {
  selected.value.splice(index, 1)
  void search()
}

async function search(): Promise<void> {
  if (selected.value.length === 0) {
    matching.clearMatches()
    return
  }
  const request: ChordTonicRequest[] = selected.value.map(item => ({
    chordId: item.chordId,
    tonic: item.tonic
  }))
  await matching.findModes(request)
}

function openChords(item: ModeMatch) {
  router.push({
    path: '/modes/chords',
    query: {
      modeId: item.modeId,
      tonic: String(item.tonicPitchClass)
    }
  })
}

onMounted(async () => {
  await chordsStoreInstance.load()
  if (!chordId.value) {
    chordId.value = availableChords.value[0]?.id ?? null
  }
})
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

.chord-form {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 1rem;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  background: var(--color-surface);
  margin-bottom: 1.25rem;
}

.form-fields {
  display: flex;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.form-field {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  min-width: 170px;
}

.form-field.grow {
  flex: 1;
}

.form-field > span {
  font-size: 0.8rem;
  color: var(--color-muted);
}

.add-chord {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  min-height: 42px;
  padding: 0;
  border: 1px solid var(--color-primary);
  border-radius: 50%;
  background: var(--color-primary-soft);
  color: var(--color-primary);
  cursor: pointer;
  transition: background-color 0.15s, color 0.15s, border-color 0.15s;
}

.add-chord:hover:not(:disabled) {
  border-color: var(--color-primary-hover);
  background: var(--color-primary);
  color: var(--color-on-primary);
}

.add-chord:disabled {
  opacity: 0.45;
  cursor: default;
}

.selected-tiles {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.9rem;
  padding-top: 0.25rem;
}

.form-hint {
  color: var(--color-muted);
  font-size: 0.85rem;
}

.results-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.75rem;
  flex-wrap: wrap;
  margin-bottom: 0.6rem;
}

.results-head h2 {
  font-size: 1.15rem;
}

.count {
  color: var(--color-muted);
  font-size: 0.88rem;
}

.match-list {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}

.match-row {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  padding: 0.65rem 0.85rem;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  background: var(--color-surface);
}

.mode-name {
  display: inline-flex;
  align-items: baseline;
  flex-wrap: wrap;
  align-self: flex-start;
  gap: 0.4rem;
  padding: 0;
  border: none;
  background: none;
  color: var(--color-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
  overflow-wrap: anywhere;
}

.mode-name:hover {
  color: var(--color-primary);
  text-decoration: underline;
}

.mode-name.entity-global {
  font-weight: 700;
}

.mode-name.entity-own {
  color: var(--color-accent);
  font-weight: 500;
}

.mode-name:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.tonic {
  font-size: 1.05em;
  font-weight: 100;
  color: var(--color-overlay);
}

.mode-chords {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem 0.4rem;
  list-style: none;
}

.mode-chord {
  padding: 0.1rem 0.45rem;
  border: 1px solid var(--color-border);
  border-radius: 4px;
  background: var(--color-bg);
  color: var(--color-text);
  font-size: 0.82rem;
  font-weight: 600;
  line-height: 1.5;
}

.mode-chord.is-selected {
  opacity: 0.4;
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
