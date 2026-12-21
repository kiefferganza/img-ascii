export interface Size {
  width: number
  height: number
}

/** The moments to draw for one loop, in milliseconds. The loop's end is its start, so it is left out. */
export function frameTimes(loopMs: number, framesPerSecond: number): number[] {
  const count = Math.max(1, Math.round((loopMs * framesPerSecond) / 1000))
  return Array.from({ length: count }, (_, i) => (i * loopMs) / count)
}

/**
 * How long a GIF shows each frame, in the format's hundredths of a second.
 * Rounding each frame's end, not its length, keeps errors from adding up over the loop.
 */
export function gifDelays(loopMs: number, count: number): number[] {
  const end = (i: number) => Math.round((i * loopMs) / count / 10)
  return Array.from({ length: count }, (_, i) => end(i + 1) - end(i))
}

/** Keeps the proportions as closely as sides that divide by `multiple` allow. */
export function exportSize({ width, height }: Size, longSide: number, multiple = 1): Size {
  const scale = longSide / Math.max(width, height) / multiple
  return {
    width: Math.max(1, Math.round(width * scale)) * multiple,
    height: Math.max(1, Math.round(height * scale)) * multiple,
  }
}
