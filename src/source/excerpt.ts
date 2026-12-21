import type { Picture, Source, TimedPicture } from '../core/types'

export const MAX_LENGTH_MS = 10_000
/** How finely a visitor can choose the start. */
export const START_STEP_MS = 100

const MIN_GAP_MS = 1000 / 30
/** Files round their picture times, so a picture may come slightly before it is due. */
const EARLY_MS = 1

/** The part of a Moving Source that is used. */
export interface Excerpt {
  startMs: number
  endMs: number
}

export interface Moment {
  startMs: number
  /** Must be called before the next Moment is asked for. */
  capture(): Picture
}

export function chooseExcerpt(lengthMs: number, wantedStartMs: number): Excerpt {
  const startMs = Math.max(0, Math.min(wantedStartMs, lengthMs - MAX_LENGTH_MS))
  return { startMs, endMs: Math.min(lengthMs, startMs + MAX_LENGTH_MS) }
}

/** A recording often runs a few hundredths over 10 seconds, which leaves no start to choose. */
export function isOverLimit(lengthMs: number): boolean {
  return lengthMs >= MAX_LENGTH_MS + START_STEP_MS
}

/**
 * Captures the pictures of an excerpt, at most 30 per second.
 * The Moments must be in order and begin with the one showing when the excerpt starts.
 */
export async function collect(
  moments: Iterable<Moment> | AsyncIterable<Moment>,
  { startMs, endMs }: Excerpt,
  signal?: AbortSignal,
): Promise<Source> {
  const pictures: TimedPicture[] = []
  let latestMs = startMs
  let dueMs = startMs
  for await (const moment of moments) {
    signal?.throwIfAborted()
    if (moment.startMs >= endMs) break
    const at = pictures.length === 0 ? startMs : moment.startMs
    if (at < dueMs - EARLY_MS) continue
    if (pictures.length > 0) pictures[pictures.length - 1].durationMs = at - latestMs
    pictures.push({ picture: moment.capture(), durationMs: endMs - at })
    latestMs = at
    dueMs = Math.max(dueMs + MIN_GAP_MS, at)
  }
  if (pictures.length === 0) throw new Error('No pictures in this part')
  if (pictures.length === 1) return { kind: 'still', picture: pictures[0].picture }
  return { kind: 'moving', pictures }
}
