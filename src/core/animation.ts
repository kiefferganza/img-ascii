import { chooseCharacter } from './characters'
import { isLight, parseColour } from './colour'
import { effects } from './effects'
import { flipWeights, sampleGrid, type Grid } from './grid'
import type { Animation, AsciiFrame, Settings, Source } from './types'

const STILL_LOOP_MS = 1000

export function createAnimation(source: Source, settings: Settings): Animation {
  const sampled = sampleGrid(source.picture, settings.density)
  const grid = isLight(settings.background) ? flipWeights(sampled) : sampled
  const effect = settings.effect === 'none' ? undefined : effects[settings.effect]
  const motionMs = (effect?.motionMs ?? STILL_LOOP_MS) / settings.speed
  const holdMs = (effect?.holdMs ?? 0) / settings.speed
  const loopMs = motionMs + holdMs

  return {
    loopMs,
    completeAtMs: holdMs > 0 ? motionMs : 0,
    columns: grid.columns,
    rows: grid.rows,
    frameAt(ms) {
      const position = ((ms % loopMs) + loopMs) % loopMs
      const progress = Math.min(1, position / motionMs)
      return toFrame(effect ? effect.apply(grid, progress) : grid, settings)
    },
  }
}

function toFrame({ columns, rows, weights, colours }: Grid, settings: Settings): AsciiFrame {
  const characters = Array.from(weights, (weight) => chooseCharacter(weight, settings.characters))
  const { colour } = settings
  return {
    columns,
    rows,
    characters,
    colours: colour.mode === 'single' ? fillColour(colours.length, colour.colour) : colours,
  }
}

function fillColour(length: number, colour: string): Uint8ClampedArray {
  const rgb = parseColour(colour)
  return new Uint8ClampedArray(length).map((_, i) => rgb[i % 3])
}
