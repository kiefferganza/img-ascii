import { BLANK, type Grid } from '../grid'

type Colour = readonly [red: number, green: number, blue: number]

/**
 * The typical colour of a Grid's heaviest cells, which are the ones that stand out most from the
 * background. Glowing characters use it, so they stay visible over dark and empty areas.
 */
export function standoutColour({ weights, colours }: Grid): Colour {
  let red = 0
  let green = 0
  let blue = 0
  let total = 0
  for (let cell = 0; cell < weights.length; cell++) {
    if (weights[cell] === BLANK) continue
    // The tiny floor keeps a picture with no weight at all from dividing by zero.
    const share = weights[cell] ** 8 + 1e-9
    red += colours[cell * 3] * share
    green += colours[cell * 3 + 1] * share
    blue += colours[cell * 3 + 2] * share
    total += share
  }
  return total === 0 ? [0, 0, 0] : [red / total, green / total, blue / total]
}

/** Writes a cell's own colour mixed with a tint, where 0 is all its own and 1 is all tint. */
export function tintCell(from: Grid, to: Grid, cell: number, tint: Colour, amount: number) {
  for (let channel = 0; channel < 3; channel++) {
    const i = cell * 3 + channel
    to.colours[i] = from.colours[i] + (tint[channel] - from.colours[i]) * amount
  }
}
