import { chooseCharacter } from './characters'
import { effects } from './effects'
import { sampleGrid, type Grid } from './grid'
import type { Animation, AsciiFrame, Settings, Source } from './types'

const STILL_LOOP_MS = 1000

export function createAnimation(source: Source, settings: Settings): Animation {
  const grid = sampleGrid(source.picture, settings.density)
  const effect = settings.effect === 'none' ? undefined : effects[settings.effect]
  const loopMs = (effect?.loopMs ?? STILL_LOOP_MS) / settings.speed

  return {
    loopMs,
    columns: grid.columns,
    rows: grid.rows,
    frameAt(ms) {
      const progress = (((ms % loopMs) + loopMs) % loopMs) / loopMs
      return toFrame(effect ? effect.apply(grid, progress) : grid, settings)
    },
  }
}

function toFrame({ columns, rows, weights, colours }: Grid, settings: Settings): AsciiFrame {
  const characters = Array.from(weights, (weight) => chooseCharacter(weight, settings.characters))
  return { columns, rows, characters, colours }
}
