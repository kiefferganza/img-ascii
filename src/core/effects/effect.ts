import type { Grid } from '../grid'

export interface Effect {
  /** Length of one loop at normal speed, including any hold. */
  loopMs: number
  /**
   * Returns the Grid at a point in the loop, where progress runs from 0 up to 1.
   * Must be pure: the same Grid and progress always give the same result.
   */
  apply(grid: Grid, progress: number): Grid
}
