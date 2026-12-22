import { brightness } from './colour'
import type { Picture } from './types'

/** Width of a character cell divided by its height, matching common monospaced fonts. */
export const CELL_ASPECT = 0.6

/** A Picture reduced to one sample per character cell, before characters are chosen. */
export interface Grid {
  columns: number
  rows: number
  /** Visual weight per cell from 0 to 1, or BLANK. */
  weights: Float32Array
  /** Red, green, blue bytes per cell. */
  colours: Uint8ClampedArray
}

/** Marks a cell that stays empty whatever the Character Set. */
export const BLANK = -1

export function createGrid(columns: number, rows: number): Grid {
  const cells = columns * rows
  return {
    columns,
    rows,
    weights: new Float32Array(cells).fill(BLANK),
    colours: new Uint8ClampedArray(cells * 3),
  }
}

/** More than any phone video needs. Without a limit, a very tall Source gets enough cells to freeze. */
const MAX_ROWS = 300

export function gridSize(picture: Picture, density: number): { columns: number; rows: number } {
  const rowsPerColumn = (picture.height * CELL_ASPECT) / picture.width
  const columns = Math.max(1, Math.min(density, Math.round(MAX_ROWS / rowsPerColumn)))
  const rows = Math.max(1, Math.min(MAX_ROWS, Math.round(columns * rowsPerColumn)))
  return { columns, rows }
}

export function sampleGrid(picture: Picture, density: number): Grid {
  const { columns, rows } = gridSize(picture, density)
  const grid = createGrid(columns, rows)
  for (let row = 0; row < rows; row++) {
    const [top, bottom] = span(row, rows, picture.height)
    for (let column = 0; column < columns; column++) {
      const [left, right] = span(column, columns, picture.width)
      sampleCell(picture, left, top, right, bottom, grid, row * columns + column)
    }
  }
  return grid
}

/** On a light background dark areas carry the visual weight, or the picture looks like a negative. */
export function flipWeights(grid: Grid): Grid {
  const weights = grid.weights.map((weight) => (weight === BLANK ? BLANK : 1 - weight))
  return { ...grid, weights }
}

function span(index: number, count: number, length: number): [start: number, end: number] {
  const start = Math.floor((index * length) / count)
  return [start, Math.max(start + 1, Math.floor(((index + 1) * length) / count))]
}

function sampleCell(
  { width, data }: Picture,
  left: number,
  top: number,
  right: number,
  bottom: number,
  grid: Grid,
  cell: number,
) {
  let red = 0
  let green = 0
  let blue = 0
  let alpha = 0
  for (let y = top; y < bottom; y++) {
    for (let x = left; x < right; x++) {
      const i = (y * width + x) * 4
      const a = data[i + 3]
      red += data[i] * a
      green += data[i + 1] * a
      blue += data[i + 2] * a
      alpha += a
    }
  }
  const mostlyTransparent = alpha / ((right - left) * (bottom - top)) < 128
  if (mostlyTransparent) return

  red /= alpha
  green /= alpha
  blue /= alpha
  grid.weights[cell] = brightness(red, green, blue)
  grid.colours.set([red, green, blue], cell * 3)
}
