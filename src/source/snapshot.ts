import type { Picture } from '../core/types'
import { SourceError } from './sourceError'

/** A Still Source can keep far more detail than any Density needs. */
export const STILL_MAX_SIDE = 960

/**
 * Keeps 10 seconds at 30 pictures per second within a phone's memory: about 90 MB for a wide
 * picture and 155 MB for a square one. The short side of a tall phone video still has a pixel for
 * every column of the highest Density.
 */
export const MOVING_MAX_SIDE = 360

type Draw = (context: CanvasRenderingContext2D, width: number, height: number) => void

/** Returns a function that turns whatever is drawn into a Picture, scaled down to fit. */
export function createSnapshot(width: number, height: number, maxSide: number) {
  const scale = Math.min(1, maxSide / Math.max(width, height))
  const context = createContext(
    Math.max(1, Math.round(width * scale)),
    Math.max(1, Math.round(height * scale)),
  )
  const { canvas } = context
  return (draw: Draw): Picture => {
    context.clearRect(0, 0, canvas.width, canvas.height)
    draw(context, canvas.width, canvas.height)
    // Copied out of the ImageData, so the Picture is plain data.
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height)
    return { width: canvas.width, height: canvas.height, data }
  }
}

export function createContext(width: number, height: number): CanvasRenderingContext2D {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new SourceError('This browser could not open the file.')
  return context
}
