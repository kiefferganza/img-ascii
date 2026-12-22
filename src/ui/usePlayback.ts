import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import type { Animation, AsciiFrame, Settings, Source } from '../core/types'
import { drawFrame } from '../render/drawFrame'
import type { ArtSize } from './useArtSize'

export interface Playback {
  canvasRef: RefObject<HTMLCanvasElement | null>
  /** The ASCII Frame on screen now, or null before the first one is drawn. */
  frameRef: RefObject<AsciiFrame | null>
  paused: boolean
  togglePaused: () => void
}

export function usePlayback(
  animation: Animation | null,
  source: Source | null,
  { background, effect }: Settings,
  size: ArtSize | null,
): Playback {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const frameRef = useRef<AsciiFrame | null>(null)
  /** Position in the loop from 0 to 1, kept when settings replace the Animation. */
  const progressRef = useRef(0)
  /** When the last ASCII Frame was drawn, kept so dragging a control does not stall the motion. */
  const previousRef = useRef<number | null>(null)
  const shownRef = useRef<{ source: Source | null; effect: Settings['effect'] } | null>(null)
  const [paused, setPaused] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const width = size?.width
  const height = size?.height
  const togglePaused = useCallback(() => setPaused((current) => !current), [])

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!animation || !canvas || !context || !width || !height) return

    canvas.width = width
    canvas.height = height

    const shown = shownRef.current
    const isNewPicture = shown?.source !== source || shown.effect !== effect
    shownRef.current = { source, effect }
    if (isNewPicture) progressRef.current = paused ? animation.completeAtMs / animation.loopMs : 0

    const show = () => {
      frameRef.current = animation.frameAt(progressRef.current * animation.loopMs)
      drawFrame(context, frameRef.current, background)
    }
    if (paused) {
      previousRef.current = null
      show()
      return
    }

    let request = 0
    const play = (now: number) => {
      const elapsed = Math.max(0, now - (previousRef.current ?? now))
      previousRef.current = now
      progressRef.current = (progressRef.current + elapsed / animation.loopMs) % 1
      show()
      request = requestAnimationFrame(play)
    }
    play(performance.now())
    return () => cancelAnimationFrame(request)
  }, [animation, source, effect, background, paused, width, height])

  return { canvasRef, frameRef, paused, togglePaused }
}
