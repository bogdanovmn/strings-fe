const HUE_START = 10
const HUE_WIDTH = 210
const TONIC_STEP = 19

export function chordHue(typeIndex: number, typeCount: number, tonic: number): number {
  const typeStep = HUE_WIDTH / Math.max(1, typeCount)
  return HUE_START + (typeIndex * typeStep + tonic * TONIC_STEP) % HUE_WIDTH
}

export function chordTint(hue: number): Record<string, string> {
  return {
    '--tile-bg': `hsl(${hue}, 40%, 90%)`,
    '--tile-border': `hsl(${hue}, 28%, 66%)`,
    '--tile-ink': `hsl(${hue}, 38%, 26%)`
  }
}
