import { BLANK, createGrid } from '../grid'
import type { Effect } from './effect'

const TURN = Math.PI * 2
const REACH = 0.035
const RIPPLES = 1.5
const GLOW = 0.12

export const wave: Effect = {
  motionMs: 4000,
  holdMs: 0,
  apply(grid, progress) {
    const { columns, rows } = grid
    const moved = createGrid(columns, rows)
    const reach = Math.max(1, columns * REACH)
    for (let row = 0; row < rows; row++) {
      const phase = TURN * ((row / rows) * RIPPLES - progress)
      const shift = Math.sin(phase) * reach
      const glow = Math.cos(phase) * GLOW
      for (let column = 0; column < columns; column++) {
        const x = Math.min(columns - 1, Math.max(0, Math.round(column + shift)))
        const from = row * columns + x
        const to = row * columns + column
        const weight = grid.weights[from]
        if (weight === BLANK) continue
        moved.weights[to] = Math.min(1, Math.max(0, weight * (1 + glow)))
        moved.colours.set(grid.colours.subarray(from * 3, from * 3 + 3), to * 3)
      }
    }
    return moved
  },
}
