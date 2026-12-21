import { chooseCharacter } from './characters'
import { isLight, parseColour } from './colour'
import { effects } from './effects'
import type { Effect } from './effects/effect'
import { flipWeights, gridSize, sampleGrid, type Grid } from './grid'
import { pictureIndexAt, toSequence } from './sequence'
import type { Animation, AsciiFrame, Picture, Settings, Source } from './types'

const STILL_LOOP_MS = 1000

export function createAnimation(source: Source, settings: Settings): Animation {
  const sequence = toSequence(source)
  const effect = settings.effect === 'none' ? undefined : effects[settings.effect]
  const normalLoopMs = loopLength(sequence.lengthMs, effect)
  const loopMs = normalLoopMs / settings.speed
  const holdMs = (effect?.holdMs ?? 0) / settings.speed
  const motionMs = (normalLoopMs - (effect?.holdMs ?? 0)) / settings.speed
  const gridOf = createSampler(sequence.pictures, settings)

  return {
    loopMs,
    completeAtMs: holdMs > 0 ? motionMs : 0,
    ...gridSize(sequence.pictures[0], settings.density),
    frameAt(ms) {
      const position = ((ms % loopMs) + loopMs) % loopMs
      const grid = gridOf(pictureIndexAt(sequence, position * settings.speed))
      const progress = Math.min(1, position / motionMs)
      return toFrame(effect ? effect.apply(grid, progress) : grid, settings)
    },
  }
}

/** Lets a Source whose picture times were rounded count as reaching a length it just misses. */
const REPEAT_SLACK = 0.01

/**
 * At normal speed, an Effect never gets a shorter loop than it has on a Still Source. A Moving
 * Source shorter than that repeats whole times until it fits, and any other sets the length itself.
 * The hold stays as it is, and the Effect's motion fills the rest.
 */
function loopLength(sourceMs: number, effect: Effect | undefined): number {
  if (!effect) return sourceMs || STILL_LOOP_MS
  const effectMs = effect.motionMs + effect.holdMs
  if (sourceMs === 0) return effectMs
  return sourceMs * Math.max(1, Math.ceil(effectMs / sourceMs - REPEAT_SLACK))
}

/**
 * Samples a picture when it is first shown, so changing a setting costs one picture and not all of
 * them. Only the latest Grid is kept: sampling is cheap, and hundreds of Grids are not.
 */
function createSampler(pictures: Picture[], settings: Settings): (index: number) => Grid {
  const onLight = isLight(settings.background)
  let latest: { index: number; grid: Grid } | undefined
  return (index) => {
    if (latest?.index !== index) {
      const sampled = sampleGrid(pictures[index], settings.density)
      latest = { index, grid: onLight ? flipWeights(sampled) : sampled }
    }
    return latest.grid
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
