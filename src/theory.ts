import type { Chord, ModeMatch } from '@/api'
import { floorMod } from '@/api'

export interface ModeChord {
  chordId: string
  chordName: string
  suffix: string
  rootPitchClass: number
}

export function chordsInMode(mode: ModeMatch, chords: Chord[]): ModeChord[] {
  const scale = pitchClasses(mode.intervals, mode.tonicPitchClass)
  const result: ModeChord[] = []
  let offset = 0
  for (const step of mode.intervals) {
    const rootPitchClass = floorMod(mode.tonicPitchClass + offset, 12)
    for (const chord of chords) {
      const chordPitches = pitchClasses(chord.intervals, rootPitchClass)
      if ([...chordPitches].every(pitch => scale.has(pitch))) {
        result.push({
          chordId: chord.id,
          chordName: chord.name,
          suffix: chord.suffix,
          rootPitchClass
        })
      }
    }
    offset += step
  }
  return result.sort(
    (first, second) => first.rootPitchClass - second.rootPitchClass
      || first.chordName.localeCompare(second.chordName)
  )
}

function pitchClasses(steps: number[], tonic: number): Set<number> {
  const result = new Set<number>([floorMod(tonic, 12)])
  let offset = 0
  for (const step of steps) {
    offset += step
    result.add(floorMod(tonic + offset, 12))
  }
  return result
}
