import type { AsciiFrame } from '../core/types'

export const FONT_FAMILY = 'ui-monospace, Menlo, Consolas, "DejaVu Sans Mono", monospace'

/** Fills the whole canvas with one ASCII Frame. Playback and export both draw with this. */
export function drawFrame(
  context: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  frame: AsciiFrame,
  background: string,
) {
  const { width, height } = context.canvas
  const cellWidth = width / frame.columns
  const cellHeight = height / frame.rows

  context.fillStyle = background
  context.fillRect(0, 0, width, height)
  context.font = `${cellHeight}px ${FONT_FAMILY}`
  context.textAlign = 'center'
  context.textBaseline = 'middle'

  for (let cell = 0; cell < frame.characters.length; cell++) {
    const character = frame.characters[cell]
    if (character === ' ') continue
    const [red, green, blue] = frame.colours.subarray(cell * 3, cell * 3 + 3)
    context.fillStyle = `rgb(${red},${green},${blue})`
    const column = cell % frame.columns
    const row = Math.floor(cell / frame.columns)
    context.fillText(character, (column + 0.5) * cellWidth, (row + 0.5) * cellHeight)
  }
}
