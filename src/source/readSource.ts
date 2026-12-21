import type { Source } from '../core/types'
import { createSnapshot, STILL_MAX_SIDE } from './snapshot'
import { SourceError } from './sourceError'

export const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']

export async function readSource(file: Blob): Promise<Source> {
  if (!ACCEPTED_TYPES.includes(file.type)) {
    throw new SourceError('That file type is not supported. Try a PNG, JPEG, WebP or GIF image.')
  }
  try {
    if (file.type === 'image/gif') return (await readMovingGif(file)) ?? (await readStill(file))
    return await readStill(file)
  } catch (error) {
    if (error instanceof SourceError) throw error
    throw new SourceError('That image could not be read. It may be damaged, so try another one.')
  }
}

async function readMovingGif(file: Blob): Promise<Source | null> {
  const { readGif } = await import('./readGif')
  return readGif(file)
}

async function readStill(file: Blob): Promise<Source> {
  const bitmap = await createImageBitmap(file)
  try {
    const snapshot = createSnapshot(bitmap.width, bitmap.height, STILL_MAX_SIDE)
    const picture = snapshot((context, width, height) =>
      context.drawImage(bitmap, 0, 0, width, height),
    )
    return { kind: 'still', picture }
  } finally {
    bitmap.close()
  }
}
