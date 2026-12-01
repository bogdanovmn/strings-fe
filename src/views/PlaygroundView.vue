<template>
  <div class="playground">
    <div class="heading-row">
      <BackButton fallback="/" />
      <h1>Аппликатуры</h1>
    </div>
    <p class="subtitle">
      Выберите инструмент, материал и окно ладов. Открытые струны не расширяют окно и используются только при открытой тонике.
      В представлении «Гриф» над вариантами показывается весь гриф до 12 лада — его можно скрыть переключателем.
      Нажмите на тонику на грифе: для гамм и арпеджио останутся варианты, начинающиеся с этой точки, для аккордов — все, где эта нота звучит.
    </p>

    <div class="tabs material-tabs" role="tablist" aria-label="Материал">
      <button
        v-for="option in kinds"
        :key="option.value"
        type="button"
        class="tab"
        role="tab"
        :aria-selected="kind === option.value"
        :class="{ active: kind === option.value }"
        @click="kind = option.value"
      >
        <AppIcon :name="option.icon" />
        <span>{{ option.label }}</span>
      </button>
    </div>

    <section class="controls" aria-label="Параметры аппликатуры">
      <label class="control">
        <span>Инструмент</span>
        <InstrumentPicker v-model="instrumentId" :instruments="availableInstruments" />
      </label>

      <div v-if="kind === 'scale'" class="control">
        <span>Лад</span>
        <ModePicker v-model="modeId" :modes="availableModes" />
      </div>
      <div v-else class="control">
        <span>Аккорд</span>
        <ChordPicker v-model="chordId" :chords="availableChords" :tonic="tonic" />
      </div>

      <div class="control">
        <span>Представление</span>
        <div class="segmented" role="group" aria-label="Представление аппликатуры">
          <button
            type="button"
            :class="{ active: view === 'fretboard' }"
            @click="view = 'fretboard'"
          >
            <AppIcon name="shapes" />
            <span>Гриф</span>
          </button>
          <button
            type="button"
            :class="{ active: view === 'tablature' }"
            @click="view = 'tablature'"
          >
            <AppIcon name="tablature" />
            <span>Табулатура</span>
          </button>
        </div>
      </div>

      <div class="control control-tonic">
        <span>Тоника</span>
        <TonicPicker v-model="tonic" />
      </div>

      <div class="control control-span">
        <span>Окно, ладов</span>
        <SpanSlider
          v-model="span"
          :min="fretboard.settings.minSpan"
          :max="fretboard.settings.maxSpan"
        />
      </div>
    </section>

    <p v-if="fretboard.error" class="error">{{ fretboard.error }}</p>

    <div v-if="!canBuild" class="empty">
      <template v-if="!instrumentId">
        Сначала добавьте инструмент или включите его в разделе «Справочники».
      </template>
      <template v-else-if="kind === 'scale' && !modeId">
        Выберите лад или включите его в справочниках.
      </template>
      <template v-else-if="kind !== 'scale' && !chordId">
        Выберите аккорд или включите его в справочниках.
      </template>
    </div>

    <div v-else-if="fretboard.isLoading && !fretboard.fingerings" class="empty">Строим аппликатуры…</div>

    <template v-else-if="fretboard.fingerings">
      <section v-if="view === 'fretboard'" class="neck-panel">
        <div class="neck-head">
          <span class="neck-title">
            <AppIcon name="shapes" />
            Гриф, лады 0–{{ neckFrets }}<template v-if="materialLabel"> · {{ materialLabel }}</template>
          </span>
          <ToggleSwitch
            v-model="showNeck"
            label="Показывать гриф"
            title="Показывать гриф целиком"
            on-label="Виден"
            off-label="Скрыт"
          />
        </div>
        <template v-if="showNeck">
          <FullFretboard
            :open-notes="openNotes"
            :frets="frets"
            :positions="neckNotes"
            :max-fret="neckFrets"
            :selected-tonic="selectedTonicPosition"
            :tonic-hint="isChord ? 'Показать варианты с этой нотой' : 'Показать варианты от этой тоники'"
            @select-tonic="selectTonic"
          />
          <p class="neck-hint">
            <template v-if="selectedTonicPosition">
              {{ isChord ? 'Оставлены варианты, где звучит выбранная нота.' : 'Оставлены варианты от выбранной тоники.' }}
              <button type="button" class="link-btn" @click="clearTonicSelection">Показать все</button>
            </template>
            <template v-else>
              {{ isChord
                ? 'Нажмите на тонику на грифе, чтобы оставить варианты, где звучит эта нота.'
                : 'Нажмите на тонику на грифе, чтобы оставить варианты от этой точки.' }}
            </template>
          </p>
        </template>
      </section>

      <div class="results-head">
        <div class="results-meta">
          <span class="count">
            вариантов: {{ filteredFingerings.length }}<template v-if="hasActiveFilters"> из {{ visibleFingerings.length }}</template>
          </span>
          <button
            v-if="selectedTonicPosition"
            type="button"
            class="tonic-filter"
            title="Показать все варианты"
            @click="clearTonicSelection"
          >
            <span>{{ selectedTonicLabel }}</span>
            <AppIcon name="close" :size="14" />
          </button>
        </div>
      </div>

      <p v-if="fretboard.fingerings.truncated" class="notice">
        Показаны не все варианты: сработал лимит. Уменьшите окно ладов или уточните запрос.
      </p>

      <div v-if="visibleFingerings.length === 0" class="empty">
        Подходящих аппликатур не найдено. Попробуйте увеличить окно ладов или выбрать другой материал.
      </div>

      <template v-else>
        <div v-if="showFilters" class="filters" role="group" aria-label="Фильтры аппликатур">
          <div v-if="positionOptions.length > 1" class="filter-group">
            <span class="filter-label">Позиция</span>
            <div class="filter-chips">
              <button
                v-for="option in positionOptions"
                :key="`position-${option.value}`"
                type="button"
                class="filter-chip"
                :class="{ active: positionFilter.includes(option.value) }"
                :aria-pressed="positionFilter.includes(option.value)"
                @click="togglePosition(option.value)"
              >
                {{ option.label }}<span class="chip-count">{{ option.count }}</span>
              </button>
            </div>
          </div>

          <div v-if="mutedOptions.length > 0" class="filter-group">
            <span class="filter-label">Приглушённые</span>
            <div class="filter-chips">
              <button
                v-for="option in mutedOptions"
                :key="`muted-${option.value}`"
                type="button"
                class="filter-chip"
                :class="{ active: mutedFilter.includes(option.value) }"
                :aria-pressed="mutedFilter.includes(option.value)"
                @click="toggleMuted(option.value)"
              >
                {{ option.label }}<span class="chip-count">{{ option.count }}</span>
              </button>
            </div>
          </div>

          <div v-if="openOptions.length > 0" class="filter-group">
            <span class="filter-label">Открытые</span>
            <div class="filter-chips">
              <button
                v-for="option in openOptions"
                :key="`open-${option.value}`"
                type="button"
                class="filter-chip"
                :class="{ active: openFilter.includes(option.value) }"
                :aria-pressed="openFilter.includes(option.value)"
                @click="toggleOpen(option.value)"
              >
                {{ option.label }}<span class="chip-count">{{ option.count }}</span>
              </button>
            </div>
          </div>

          <button v-if="hasActiveFilters" type="button" class="filter-reset" @click="resetFilters">
            Сбросить
          </button>
        </div>

        <div v-if="filteredFingerings.length === 0" class="empty">
          <template v-if="selectedTonicPosition">
            {{ isChord ? 'Вариантов с выбранной тоникой не нашлось.' : 'От выбранной тоники вариантов не нашлось.' }}
          </template>
          <template v-else>Под выбранные фильтры ничего не подошло.</template>
          <button
            v-if="selectedTonicPosition"
            type="button"
            class="link-btn"
            @click="clearTonicSelection"
          >Показать все</button>
        </div>

        <div v-else class="shape-grid">
          <ShapeCard
            v-for="(fingering, index) in filteredFingerings"
            :key="index"
            :fingering="fingering"
            :open-notes="openNotes"
            :frets="frets"
            :view="view"
            :show-mutes="kind === 'chord'"
            @open="openPreview(fingering, index)"
          />
        </div>
      </template>
    </template>

    <ShapeDialog
      v-if="previewFingering"
      :fingering="previewFingering"
      :open-notes="openNotes"
      :frets="frets"
      :view="view"
      :show-mutes="kind === 'chord'"
      :title="previewTitle"
      @close="closePreview"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import BackButton from '@/components/BackButton.vue'
import InstrumentPicker from '@/components/InstrumentPicker.vue'
import ModePicker from '@/components/ModePicker.vue'
import ChordPicker from '@/components/ChordPicker.vue'
import TonicPicker from '@/components/TonicPicker.vue'
import SpanSlider from '@/components/SpanSlider.vue'
import ShapeCard from '@/components/ShapeCard.vue'
import ShapeDialog from '@/components/ShapeDialog.vue'
import FullFretboard from '@/components/FullFretboard.vue'
import ToggleSwitch from '@/components/ToggleSwitch.vue'
import AppIcon from '@/components/AppIcon.vue'
import type { IconName } from '@/components/icons'
import { instrumentsStore } from '@/stores/instruments'
import { modesStore } from '@/stores/modes'
import { chordsStore } from '@/stores/chords'
import { fretboardStore } from '@/stores/fretboard'
import type { Fingering, FretboardPoint, FretboardPosition } from '@/api'
import { chordSymbol, floorMod, noteName } from '@/api'

type Kind = 'scale' | 'arpeggio' | 'chord'
type ShapeView = 'fretboard' | 'tablature'

interface SavedForm {
  kind?: Kind
  instrumentId?: string | null
  modeId?: string | null
  chordId?: string | null
  tonic?: number
  span?: number
}

interface FilterOption {
  value: number
  label: string
  count: number
}

interface PresenceOption {
  value: boolean
  label: string
  count: number
}

const kinds: { value: Kind; label: string; icon: IconName }[] = [
  { value: 'scale', label: 'Гамма', icon: 'mode' },
  { value: 'arpeggio', label: 'Арпеджио', icon: 'arpeggio' },
  { value: 'chord', label: 'Аккорд', icon: 'chord' }
]

const FORM_KEY = 'strings.playground.form'
const SHAPE_VIEW_KEY = 'strings.shapes.view'
const NECK_VISIBLE_KEY = 'strings.shapes.neck'

const route = useRoute()
const instrumentsStoreInstance = instrumentsStore()
const modesStoreInstance = modesStore()
const chordsStoreInstance = chordsStore()
const fretboard = fretboardStore()

const savedForm = readSavedForm()
const kind = ref<Kind>(parseKind(route.query.kind ?? savedForm.kind))
const instrumentId = ref<string | null>(queryString('instrumentId') ?? savedString(savedForm.instrumentId))
const modeId = ref<string | null>(queryString('modeId') ?? savedString(savedForm.modeId))
const chordId = ref<string | null>(queryString('chordId') ?? savedString(savedForm.chordId))
const tonic = ref<number>(floorMod(queryNumber('tonic') ?? savedNumber(savedForm.tonic) ?? 0, 12))
const span = ref<number>(queryNumber('span') ?? savedNumber(savedForm.span) ?? (kind.value === 'chord' ? 4 : 5))
const view = ref<ShapeView>(readShapeView())
const showNeck = ref(readNeckVisibility())

const ready = ref(false)

const positionFilter = ref<number[]>([])
const mutedFilter = ref<boolean[]>([])
const openFilter = ref<boolean[]>([])
const selectedTonicPosition = ref<FretboardPoint | null>(null)
const previewFingering = ref<Fingering | null>(null)
const previewTitle = ref('Аппликатура')

const isChord = computed(() => kind.value === 'chord')

const selectedInstrument = computed(() =>
  instrumentsStoreInstance.instruments.find(item => item.id === instrumentId.value) ?? null
)
const openNotes = computed(() => selectedInstrument.value?.tuning ?? [])
const frets = computed(() => selectedInstrument.value?.frets ?? 0)

const availableInstruments = computed(() =>
  instrumentsStoreInstance.instruments.filter(item => item.enabled)
)
const availableModes = computed(() =>
  modesStoreInstance.modes.filter(item => item.enabled)
)
const availableChords = computed(() =>
  chordsStoreInstance.chords.filter(item => item.enabled)
)

const selectedMode = computed(() =>
  availableModes.value.find(item => item.id === modeId.value) ?? null
)
const selectedChord = computed(() =>
  availableChords.value.find(item => item.id === chordId.value) ?? null
)

const canBuild = computed(() => {
  if (!instrumentId.value) return false
  if (kind.value === 'scale') return Boolean(modeId.value)
  return Boolean(chordId.value)
})

const neckFrets = computed(() => Math.min(12, frets.value > 0 ? frets.value : 12))

const materialLabel = computed(() => {
  if (kind.value === 'scale') {
    return selectedMode.value
      ? `${noteName(tonic.value)} · ${selectedMode.value.name}`
      : null
  }
  return selectedChord.value
    ? `${chordSymbol(tonic.value, selectedChord.value.suffix)} · ${selectedChord.value.name}`
    : null
})

const selectedTonicLabel = computed(() => {
  const point = selectedTonicPosition.value
  if (!point) return ''
  return point.fret === 0
    ? `${noteName(tonic.value)} · открытая струна ${point.string + 1}`
    : `${noteName(tonic.value)} · струна ${point.string + 1}, лад ${point.fret}`
})

const materialIntervals = computed(() =>
  kind.value === 'scale'
    ? selectedMode.value?.intervals ?? []
    : selectedChord.value?.intervals ?? []
)

// Degree of every pitch class of the selected mode/chord, relative to the tonic.
const degreesByPitchClass = computed(() => {
  const result = new Map<number, number>()
  if (materialIntervals.value.length === 0) return result
  const pitchClasses: number[] = []
  let offset = 0
  pitchClasses.push(offset)
  for (const step of materialIntervals.value) {
    offset += step
    const pitchClass = floorMod(offset, 12)
    if (!pitchClasses.includes(pitchClass)) {
      pitchClasses.push(pitchClass)
    }
  }
  pitchClasses.forEach((pitchClass, degree) => result.set(pitchClass, degree))
  return result
})

const neckNotes = computed<FretboardPosition[]>(() => {
  const grid = fretboard.grid
  const degreeFor = degreesByPitchClass.value
  if (!grid || !canBuild.value || degreeFor.size === 0) return []
  const notes: FretboardPosition[] = []
  for (const string of grid.strings) {
    for (const note of string.notes) {
      if (note.fret > neckFrets.value) break
      const degree = degreeFor.get(floorMod(note.pitchClass - tonic.value, 12))
      if (degree === undefined) continue
      notes.push({
        string: string.index,
        fret: note.fret,
        pitchClass: note.pitchClass,
        note: note.note,
        degree
      })
    }
  }
  return notes
})

// After the 12th fret the fretboard repeats structurally, so shapes whose leftmost note is above it are not shown.
// Chord shapes are grouped by position: open shapes first, then positions 1, 2, 3...
const visibleFingerings = computed(() => {
  const items = (fretboard.fingerings?.items ?? [])
    .filter(fingering => lowestFret(fingering) <= 12)
  return isChord.value ? items.slice().sort((first, second) => positionKey(first) - positionKey(second)) : items
})

const positionOptions = computed<FilterOption[]>(() => {
  const counts = new Map<number, number>()
  for (const fingering of visibleFingerings.value) {
    const position = positionKey(fingering)
    counts.set(position, (counts.get(position) ?? 0) + 1)
  }
  return [...counts.entries()]
    .sort(([first], [second]) => first - second)
    .map(([value, count]) => ({
      value,
      label: value === 0 ? 'Открытая' : String(value),
      count
    }))
})

const mutedOptions = computed(() =>
  kind.value === 'chord' ? presenceOptions(visibleFingerings.value, hasMutedStrings) : []
)
const openOptions = computed(() =>
  presenceOptions(visibleFingerings.value, hasOpenStrings)
)

const showFilters = computed(() =>
  kind.value === 'chord'
    && (positionOptions.value.length > 1 || mutedOptions.value.length > 0 || openOptions.value.length > 0)
)

const hasActiveFilters = computed(() =>
  selectedTonicPosition.value !== null
    || positionFilter.value.length > 0
    || mutedFilter.value.length > 0
    || openFilter.value.length > 0
)

const filteredFingerings = computed(() =>
  visibleFingerings.value.filter(fingering => {
    if (selectedTonicPosition.value && !matchesTonic(fingering, selectedTonicPosition.value)) {
      return false
    }
    if (positionFilter.value.length > 0 && !positionFilter.value.includes(positionKey(fingering))) {
      return false
    }
    if (mutedFilter.value.length > 0 && !mutedFilter.value.includes(hasMutedStrings(fingering))) {
      return false
    }
    if (openFilter.value.length > 0 && !openFilter.value.includes(hasOpenStrings(fingering))) {
      return false
    }
    return true
  })
)

function matchesTonic(fingering: Fingering, point: FretboardPoint): boolean {
  if (kind.value === 'chord') {
    return fingering.positions.some(position =>
      position.degree === 0 && position.string === point.string && position.fret === point.fret
    )
  }
  const first = fingering.positions[0]
  return first !== undefined && first.string === point.string && first.fret === point.fret
}

function lowestFret(fingering: Fingering): number {
  return fingering.positions.reduce(
    (lowest, position) => Math.min(lowest, position.fret),
    Number.POSITIVE_INFINITY
  )
}

function positionKey(fingering: Fingering): number {
  return fingering.baseFret <= 1 && hasOpenStrings(fingering) ? 0 : fingering.baseFret
}

function hasOpenStrings(fingering: Fingering): boolean {
  return fingering.positions.some(position => position.fret === 0)
}

function hasMutedStrings(fingering: Fingering): boolean {
  return fingering.positions.length < openNotes.value.length
}

function presenceOptions(
  fingerings: Fingering[],
  predicate: (fingering: Fingering) => boolean
): PresenceOption[] {
  const yes = fingerings.filter(predicate).length
  const no = fingerings.length - yes
  if (yes === 0 || no === 0) return []
  return [
    { value: true, label: 'Есть', count: yes },
    { value: false, label: 'Нет', count: no }
  ]
}

function toggleValue<T>(values: T[], value: T): void {
  const index = values.indexOf(value)
  if (index >= 0) {
    values.splice(index, 1)
  } else {
    values.push(value)
  }
}

function togglePosition(value: number): void {
  toggleValue(positionFilter.value, value)
}

function toggleMuted(value: boolean): void {
  toggleValue(mutedFilter.value, value)
}

function toggleOpen(value: boolean): void {
  toggleValue(openFilter.value, value)
}

function resetFilters(): void {
  positionFilter.value = []
  mutedFilter.value = []
  openFilter.value = []
  selectedTonicPosition.value = null
}

function selectTonic(position: FretboardPosition): void {
  const current = selectedTonicPosition.value
  selectedTonicPosition.value = current !== null
    && current.string === position.string
    && current.fret === position.fret
    ? null
    : { string: position.string, fret: position.fret }
}

function clearTonicSelection(): void {
  selectedTonicPosition.value = null
}

function openPreview(fingering: Fingering, index: number): void {
  previewFingering.value = fingering
  previewTitle.value = materialLabel.value
    ? `${materialLabel.value} · вариант ${index + 1}`
    : `Вариант ${index + 1}`
}

function closePreview(): void {
  previewFingering.value = null
}

function readSavedForm(): SavedForm {
  try {
    const raw = window.localStorage.getItem(FORM_KEY)
    if (!raw) return {}
    const parsed: unknown = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed as SavedForm : {}
  } catch {
    return {}
  }
}

function savedString(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null
}

function savedNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function saveForm(): void {
  try {
    window.localStorage.setItem(FORM_KEY, JSON.stringify({
      kind: kind.value,
      instrumentId: instrumentId.value,
      modeId: modeId.value,
      chordId: chordId.value,
      tonic: tonic.value,
      span: span.value
    }))
  } catch {
    // Storage may be unavailable; the in-memory state still works.
  }
}

function readShapeView(): ShapeView {
  try {
    return window.localStorage.getItem(SHAPE_VIEW_KEY) === 'tablature' ? 'tablature' : 'fretboard'
  } catch {
    return 'fretboard'
  }
}

function readNeckVisibility(): boolean {
  try {
    return window.localStorage.getItem(NECK_VISIBLE_KEY) !== 'hidden'
  } catch {
    return true
  }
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

function parseKind(value: unknown): Kind {
  return value === 'arpeggio' || value === 'chord' ? value : 'scale'
}

function clampSpan(): void {
  const { minSpan, maxSpan } = fretboard.settings
  span.value = Math.min(Math.max(Math.round(span.value), minSpan), maxSpan)
}

async function loadAll(): Promise<void> {
  resetFilters()
  closePreview()
  if (!canBuild.value || !instrumentId.value) {
    fretboard.reset()
    return
  }
  await fretboard.loadGrid(instrumentId.value)
  if (kind.value === 'scale' && modeId.value) {
    await fretboard.loadScales({
      instrumentId: instrumentId.value,
      modeId: modeId.value,
      tonic: tonic.value,
      span: span.value
    })
  } else if (kind.value === 'arpeggio' && chordId.value) {
    await fretboard.loadArpeggios({
      instrumentId: instrumentId.value,
      chordId: chordId.value,
      tonic: tonic.value,
      span: span.value
    })
  } else if (kind.value === 'chord' && chordId.value) {
    await fretboard.loadChordShapes({
      instrumentId: instrumentId.value,
      chordId: chordId.value,
      tonic: tonic.value,
      span: span.value
    })
  }
}

onMounted(async () => {
  await Promise.all([
    instrumentsStoreInstance.load(),
    modesStoreInstance.load(),
    chordsStoreInstance.load(),
    fretboard.loadSettings()
  ])
  clampSpan()
  if (!availableInstruments.value.some(item => item.id === instrumentId.value)) {
    instrumentId.value = availableInstruments.value[0]?.id ?? null
  }
  if (!availableModes.value.some(item => item.id === modeId.value)) {
    modeId.value = availableModes.value[0]?.id ?? null
  }
  if (!availableChords.value.some(item => item.id === chordId.value)) {
    chordId.value = availableChords.value[0]?.id ?? null
  }
  saveForm()
  ready.value = true
  await loadAll()
})

watch([kind, instrumentId, modeId, chordId, tonic, span], () => {
  saveForm()
  if (ready.value) {
    void loadAll()
  }
}, { flush: 'sync' })

watch(view, (value) => {
  try {
    window.localStorage.setItem(SHAPE_VIEW_KEY, value)
  } catch {
    // Storage may be unavailable; the in-memory setting still works.
  }
})

watch(showNeck, (value) => {
  try {
    window.localStorage.setItem(NECK_VISIBLE_KEY, value ? 'shown' : 'hidden')
  } catch {
    // Storage may be unavailable; the in-memory setting still works.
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

.material-tabs {
  margin-bottom: 0.75rem;
}

.controls {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.85rem 1rem;
  padding: 1rem;
  border: 1px solid var(--color-border);
  border-radius: 12px;
  background: var(--color-surface);
  margin-bottom: 1.25rem;
}

.control {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  min-width: 0;
}

.control-tonic {
  grid-column: span 2;
}

.control-span {
  grid-column: span 1;
}

.control > span:first-child {
  font-size: 0.82rem;
  font-weight: 500;
  color: var(--color-muted);
}

.segmented {
  display: flex;
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: 6px;
}

.segmented button {
  display: inline-flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  padding: 0.5rem 0.6rem;
  border: none;
  background: var(--color-surface);
  color: var(--color-text);
  cursor: pointer;
  min-height: 42px;
}

.segmented button + button {
  border-left: 1px solid var(--color-border);
}

.segmented button.active {
  background: var(--color-primary);
  color: var(--color-on-primary);
}

.neck-panel {
  margin-bottom: 1rem;
  padding: 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  background: var(--color-surface);
}

.neck-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 0.75rem;
  margin-bottom: 0.6rem;
}

.neck-title {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.85rem;
  font-weight: 500;
  color: var(--color-muted);
}

.neck-hint {
  margin-top: 0.55rem;
  color: var(--color-muted);
  font-size: 0.82rem;
}

.results-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.75rem;
  flex-wrap: wrap;
  margin-bottom: 0.6rem;
}

.results-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem 0.75rem;
}

.count {
  color: var(--color-muted);
  font-size: 0.88rem;
}

.tonic-filter {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  min-height: 30px;
  padding: 0.25rem 0.6rem;
  border: 1px solid var(--color-tonic);
  border-radius: 999px;
  background: transparent;
  color: var(--color-tonic);
  font-size: 0.8rem;
  cursor: pointer;
}

.tonic-filter:hover {
  background: var(--color-surface-alt);
}

.link-btn {
  padding: 0;
  border: none;
  background: none;
  color: var(--color-primary);
  font: inherit;
  text-decoration: underline;
  cursor: pointer;
}

.filters {
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  gap: 0.6rem;
  margin-bottom: 0.9rem;
  padding: 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  background: var(--color-surface);
}

.filter-group {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  padding: 0.45rem 0.7rem 0.55rem;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  background: var(--color-bg);
}

.filter-label {
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--color-muted);
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

.filter-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}

.filter-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.25rem 0.55rem;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  background: var(--color-surface);
  color: var(--color-text);
  font-size: 0.8rem;
  cursor: pointer;
  min-height: 32px;
}

.filter-chip:hover {
  border-color: var(--color-border-strong);
  background: var(--color-surface-alt);
}

.filter-chip.active {
  border-color: var(--color-primary);
  background: var(--color-primary);
  color: var(--color-on-primary);
}

.chip-count {
  font-size: 0.7rem;
  opacity: 0.75;
}

.filter-reset {
  align-self: center;
  margin-left: auto;
  padding: 0.35rem 0.7rem;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  background: var(--color-surface);
  color: var(--color-primary);
  font-size: 0.8rem;
  cursor: pointer;
  min-height: 32px;
}

.filter-reset:hover {
  background: var(--color-primary-soft);
}

.notice {
  margin-bottom: 0.8rem;
  padding: 0.6rem 0.8rem;
  border-radius: 6px;
  background: var(--color-danger-soft);
  color: var(--color-text);
  font-size: 0.88rem;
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

.shape-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0.75rem;
}

@media (max-width: 899px) {
  .controls {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .control-tonic,
  .control-span {
    grid-column: 1 / -1;
  }
}

@media (max-width: 599px) {
  .controls {
    grid-template-columns: 1fr;
  }
}

@media (min-width: 900px) {
  .shape-grid {
    grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
  }
}
</style>
