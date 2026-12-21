import type { Source } from '../core/types'
import { createSnapshot, STILL_MAX_SIDE } from './snapshot'
import { SourceError } from './sourceError'

const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp']
/** QuickTime is what an iPhone records, and holds the same video as an MP4. */
const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime']

export const ACCEPTED_TYPES = [...IMAGE_TYPES, 'image/gif', ...VIDEO_TYPES]

export interface Reading {
  source: Source
  /** The length of the whole file, or 0 for a Still Source. */
  lengthMs: number
  /** Where the part that was used starts. */
  startMs: number
}

/** Reads a file, using the part that starts at the wanted time if it is too long to use whole. */
export async function readSource(
  file: Blob,
  wantedStartMs = 0,
  signal?: AbortSignal,
): Promise<Reading> {
  if (VIDEO_TYPES.includes(file.type)) {
    const { readVideo } = await import('./readVideo')
    return explain('video', () => readVideo(file, wantedStartMs, signal))
  }
  if (file.type === 'image/gif') {
    const { readGif } = await import('./readGif')
    return explain('GIF', async () => {
      return (await readGif(file, wantedStartMs, signal)) ?? (await readStill(file))
    })
  }
  if (IMAGE_TYPES.includes(file.type)) return explain('image', () => readStill(file))
  throw new SourceError(
    'That file type is not supported. Try a PNG, JPEG or WebP image, a GIF, or an MP4 or WebM video.',
  )
}

async function explain(kind: string, read: () => Promise<Reading>): Promise<Reading> {
  try {
    return await read()
  } catch (error) {
    if (error instanceof SourceError) throw error
    throw new SourceError(`That ${kind} could not be read. It may be damaged, so try another one.`)
  }
}

async function readStill(file: Blob): Promise<Reading> {
  const bitmap = await createImageBitmap(file)
  try {
    const snapshot = createSnapshot(bitmap.width, bitmap.height, STILL_MAX_SIDE)
    const picture = snapshot((context, width, height) =>
      context.drawImage(bitmap, 0, 0, width, height),
    )
    return { source: { kind: 'still', picture }, lengthMs: 0, startMs: 0 }
  } finally {
    bitmap.close()
  }
}
