import { useEffect, useRef, type RefObject } from 'react'
import { CELL_ASPECT } from '../core/grid'
import type { Animation, AsciiFrame, Settings } from '../core/types'
import { drawFrame } from '../render/drawFrame'

const CELL_HEIGHT_PX = 16

export interface Playback {
  canvasRef: RefObject<HTMLCanvasElement | null>
  /** The ASCII Frame on screen now, or null before the first one is drawn. */
  frameRef: RefObject<AsciiFrame | null>
}

export function usePlayback(
  animation: Animation | null,
  background: string,
  effect: Settings['effect'],
): Playback {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const frameRef = useRef<AsciiFrame | null>(null)
  /** Position in the loop from 0 to 1, kept when settings replace the Animation. */
  const progressRef = useRef(0)

  // Declared before the drawing below, so a newly chosen Effect starts from its beginning.
  useEffect(() => {
    progressRef.current = 0
  }, [effect])

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!animation || !canvas || !context) return

    canvas.width = Math.round(animation.columns * CELL_HEIGHT_PX * CELL_ASPECT)
    canvas.height = animation.rows * CELL_HEIGHT_PX

    let previous: number | undefined
    let request = 0
    const draw = (now: number) => {
      const elapsed = previous === undefined ? 0 : now - previous
      previous = now
      progressRef.current = (progressRef.current + elapsed / animation.loopMs) % 1
      frameRef.current = animation.frameAt(progressRef.current * animation.loopMs)
      drawFrame(context, frameRef.current, background)
      request = requestAnimationFrame(draw)
    }
    draw(performance.now())
    return () => cancelAnimationFrame(request)
  }, [animation, background])

  return { canvasRef, frameRef }
}
