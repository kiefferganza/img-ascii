/** Pixels as red, green, blue, alpha bytes, row by row. Same layout as ImageData. */
export interface Picture {
  width: number
  height: number
  data: Uint8ClampedArray
}

export interface StillSource {
  kind: 'still'
  picture: Picture
}

export type Source = StillSource

export type EffectName = 'reveal' | 'wave' | 'shimmer' | 'rain'

export type ColourMode = { mode: 'source' } | { mode: 'single'; colour: string }

export interface Settings {
  effect: EffectName | 'none'
  /** 1 is normal speed, 2 is twice as fast. */
  speed: number
  /** Character columns. */
  density: number
  /** Ordered from visually lightest to heaviest. */
  characters: string[]
  colour: ColourMode
  /** A #rrggbb colour. */
  background: string
}

export interface AsciiFrame {
  columns: number
  rows: number
  /** One entry per cell, row by row. A blank cell is a space. */
  characters: string[]
  /** Red, green, blue bytes per cell, row by row. */
  colours: Uint8ClampedArray
}

export interface Animation {
  loopMs: number
  /** The first moment the whole picture is showing. Only Reveal and Rain start without it. */
  completeAtMs: number
  columns: number
  rows: number
  /** Any moment is valid; it wraps around the loop. */
  frameAt(ms: number): AsciiFrame
}
