import type { Grid } from '../grid'

/** One loop is the motion followed by the hold. Both lengths are at normal speed. */
export interface Effect {
  motionMs: number
  /** How long the finished picture stays before the loop restarts, or 0 for endless motion. */
  holdMs: number
  /**
   * Returns the Grid at a point in the motion, where progress runs from 0 to 1.
   * An Effect with a hold must return the finished picture at 1, which lasts through the hold.
   * Must be pure: the same Grid and progress always give the same result.
   */
  apply(grid: Grid, progress: number): Grid
}
