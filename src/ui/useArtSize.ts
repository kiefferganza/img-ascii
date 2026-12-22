import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { firstPicture } from '../core/sequence'
import type { Source } from '../core/types'

export interface ArtSize {
  /** In device pixels, so that characters are drawn at the size they are shown and stay sharp. */
  width: number
  height: number
  /** Shows each canvas pixel on exactly one device pixel. */
  style: CSSProperties
}

interface Room {
  width: number
  height: number
  pixelRatio: number
}

/** The largest size with the Source's proportions that fits inside the stage. */
export function useArtSize(source: Source | null): {
  stageRef: RefObject<HTMLDivElement | null>
  size: ArtSize | null
} {
  const stageRef = useRef<HTMLDivElement>(null)
  const [room, setRoom] = useState<Room | null>(null)

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const observer = new ResizeObserver(([{ contentRect }]) =>
      setRoom({
        width: contentRect.width,
        height: contentRect.height,
        pixelRatio: window.devicePixelRatio,
      }),
    )
    // Where it is supported, this box also reports a move to a screen with other pixels.
    const devicePixels = 'devicePixelContentBoxSize' in ResizeObserverEntry.prototype
    observer.observe(stage, { box: devicePixels ? 'device-pixel-content-box' : 'content-box' })
    return () => observer.disconnect()
  }, [])

  return { stageRef, size: source && room && fit(firstPicture(source), room) }
}

function fit(proportions: { width: number; height: number }, room: Room): ArtSize {
  const { pixelRatio } = room
  const scale = Math.min(room.width / proportions.width, room.height / proportions.height)
  const side = (length: number) => Math.max(1, Math.floor(length * scale * pixelRatio))
  const width = side(proportions.width)
  const height = side(proportions.height)
  return { width, height, style: { width: width / pixelRatio, height: height / pixelRatio } }
}
