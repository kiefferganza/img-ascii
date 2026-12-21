import { BLANK, createGrid } from '../grid'
import type { Effect } from './effect'
import { random } from './random'
import { standoutColour, tintCell } from './tint'

/** Shares of the motion. Together they stay under 1, so every cell settles before the hold. */
const SWEEP = 0.5
const SCATTER = 0.2
const SCRAMBLE = 0.27
const CHARACTER_CHANGES = 45

export const reveal: Effect = {
  motionMs: 3500,
  holdMs: 2000,
  apply(grid, progress) {
    if (progress >= 1) return grid
    const { columns, rows } = grid
    const revealed = createGrid(columns, rows)
    const tint = standoutColour(grid)
    for (let cell = 0; cell < grid.weights.length; cell++) {
      const weight = grid.weights[cell]
      if (weight === BLANK) continue
      const across = (cell % columns) / columns
      const down = Math.floor(cell / columns) / rows
      const start = ((across + down) / 2) * SWEEP + random(cell, 0) * SCATTER
      const settled = Math.min(1, (progress - start) / SCRAMBLE)
      if (settled <= 0) continue
      const turn = Math.floor(progress * CHARACTER_CHANGES + random(cell, 1))
      const scramble = (random(cell, turn + 2) - weight) * (1 - settled)
      revealed.weights[cell] = weight + scramble
      tintCell(grid, revealed, cell, tint, (1 - settled) ** 2)
    }
    return revealed
  },
}
