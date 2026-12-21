import type { Source } from '../core/types'
import { openGif } from './gif'
import { createContext, createSnapshot, MOVING_MAX_SIDE } from './snapshot'

const WORK_MS = 12

/** Returns null for a GIF with a single picture, which is not a Moving Source. */
export async function readGif(file: Blob): Promise<Source | null> {
  const gif = openGif(await file.arrayBuffer())
  if (gif.count === 1) return null

  const { width, height } = gif
  const whole = createContext(width, height)
  const snapshot = createSnapshot(width, height, MOVING_MAX_SIDE)
  const pause = createPause()
  const pictures = []
  for (const { pixels, durationMs } of gif.pictures()) {
    whole.putImageData(new ImageData(pixels, width, height), 0, 0)
    const picture = snapshot((context, w, h) => context.drawImage(whole.canvas, 0, 0, w, h))
    pictures.push({ picture, durationMs })
    await pause()
  }
  return { kind: 'moving', pictures }
}

/** Lets the page draw and respond between stretches of work. */
function createPause(): () => Promise<void> {
  let resumedAt = performance.now()
  return async () => {
    if (performance.now() - resumedAt < WORK_MS) return
    await new Promise((resume) => setTimeout(resume))
    resumedAt = performance.now()
  }
}
