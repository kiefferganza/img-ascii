import { chooseExcerpt, collect, type Excerpt, type Moment } from './excerpt'
import { openGif, type Gif } from './gif'
import type { Reading } from './readSource'
import { createContext, createSnapshot, MOVING_MAX_SIDE } from './snapshot'

const WORK_MS = 12

/** Returns null for a GIF with a single picture, which is not a Moving Source. */
export async function readGif(
  file: Blob,
  wantedStartMs: number,
  signal?: AbortSignal,
): Promise<Reading | null> {
  const gif = openGif(await file.arrayBuffer())
  if (gif.count === 1) return null
  const excerpt = chooseExcerpt(gif.lengthMs, wantedStartMs)
  const source = await collect(momentsOf(gif, excerpt, signal), excerpt, signal)
  return { source, lengthMs: gif.lengthMs, startMs: excerpt.startMs }
}

/**
 * Each picture is drawn over the ones before it, so those before the excerpt have to be decoded
 * too, but they are not kept.
 */
async function* momentsOf(gif: Gif, excerpt: Excerpt, signal?: AbortSignal): AsyncGenerator<Moment> {
  const { width, height } = gif
  const whole = createContext(width, height)
  const snapshot = createSnapshot(width, height, MOVING_MAX_SIDE)
  let resumedAt = performance.now()
  for (const { pixels, startMs, durationMs } of gif.pictures()) {
    signal?.throwIfAborted()
    if (startMs + durationMs > excerpt.startMs) {
      yield {
        startMs,
        capture() {
          whole.putImageData(new ImageData(pixels, width, height), 0, 0)
          return snapshot((context, w, h) => context.drawImage(whole.canvas, 0, 0, w, h))
        },
      }
    }
    if (performance.now() - resumedAt > WORK_MS) {
      // Lets the page draw and respond between stretches of work.
      await new Promise((resume) => setTimeout(resume))
      resumedAt = performance.now()
    }
  }
}
