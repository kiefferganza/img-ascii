import type { Picture, Source } from '../core/types'

export const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp']

/** Far more detail than any Density needs, and small enough for a phone's memory. */
const MAX_SIDE = 960

/** Carries a message that is ready to show to the visitor. */
export class SourceError extends Error {}

export async function readSource(file: Blob): Promise<Source> {
  if (!ACCEPTED_TYPES.includes(file.type)) {
    throw new SourceError('That file type is not supported. Try a PNG, JPEG or WebP image.')
  }
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new SourceError('That image could not be read. It may be damaged, so try another one.')
  }
  try {
    return { kind: 'still', picture: toPicture(bitmap, bitmap.width, bitmap.height) }
  } finally {
    bitmap.close()
  }
}

function toPicture(image: CanvasImageSource, width: number, height: number): Picture {
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width * scale))
  canvas.height = Math.max(1, Math.round(height * scale))
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new SourceError('This browser could not open the image.')
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  return context.getImageData(0, 0, canvas.width, canvas.height)
}
