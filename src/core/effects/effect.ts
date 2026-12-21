import type { Grid } from '../grid'

export interface Effect {
  /** Length of one loop at normal speed, including any hold. */
  loopMs: number
  /**
   * Loop progress at which the picture is complete, from 0 up to but not including 1.
   * Defaults to 0. Pick a moment inside any hold, not on its edge, so rounding cannot miss it.
   */
  completeAt?: number
  /**
   * Returns the Grid at a point in the loop, where progress runs from 0 up to 1.
   * Must be pure: the same Grid and progress always give the same result.
   */
  apply(grid: Grid, progress: number): Grid
}
