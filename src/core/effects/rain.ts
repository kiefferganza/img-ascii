import { BLANK, createGrid } from '../grid'
import type { Effect } from './effect'
import { random } from './random'
import { standoutColour, tintCell } from './tint'

/**
 * Shares of the motion. No fall is slower than the earliest finish, so the first ASCII Frame is
 * empty. The latest finish is just under 1, so the picture completes as the hold begins.
 */
const EARLIEST_FINISH = 0.44
const LATEST_FINISH = 0.99
const FASTEST_FALL = 0.32
const SLOWEST_FALL = 0.44
/** Time between a column's passing drop and the drop that leaves the picture behind. */
const DROP_GAP = 0.24
const TRAIL = 0.45
/** How strongly a trail glows just behind its head, which glows at 1. */
const TRAIL_GLOW = 0.7
const MIN_TRAIL_ROWS = 4
const CHARACTER_CHANGES = 60

export const rain: Effect = {
  motionMs: 5000,
  holdMs: 2000,
  apply(grid, progress) {
    if (progress >= 1) return grid
    const { columns, rows } = grid
    const rained = createGrid(columns, rows)
    const tint = standoutColour(grid)

    for (let column = 0; column < columns; column++) {
      const finish = between(EARLIEST_FINISH, LATEST_FINISH, random(column, 0))
      const fall = between(FASTEST_FALL, SLOWEST_FALL, random(column, 1))
      const start = finish - fall
      const trail = Math.max(MIN_TRAIL_ROWS, rows * TRAIL * (0.6 + 0.4 * random(column, 2)))
      const headAt = (from: number) => ((progress - from) / fall) * (rows + trail)
      const exposingHead = headAt(start)
      const passingHead = start > DROP_GAP ? headAt(start - DROP_GAP) : 0

      for (let row = 0; row < rows; row++) {
        const cell = row * columns + column
        const exposing = exposingHead > row
        const behind = (exposing ? exposingHead : passingHead) - row
        if (behind <= 0) continue

        const isHead = behind <= 1
        const glow = Math.max(0, 1 - behind / trail)
        const weight = exposing ? grid.weights[cell] : BLANK
        if (!isHead && random(cell, 0) >= glow) {
          if (weight === BLANK) continue
          rained.weights[cell] = weight
        } else {
          const turn = Math.floor(progress * CHARACTER_CHANGES + random(cell, 1))
          rained.weights[cell] = isHead ? 1 : (0.35 + 0.65 * random(cell, turn + 2)) * glow
        }
        tintCell(grid, rained, cell, tint, isHead ? 1 : glow * TRAIL_GLOW)
      }
    }
    return rained
  },
}

function between(low: number, high: number, share: number): number {
  return low + (high - low) * share
}
