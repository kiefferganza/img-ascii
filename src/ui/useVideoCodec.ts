import { useEffect, useState } from 'react'
import { findVideoCodec, type VideoCodec } from '../export/exportVideo'
import type { Size } from '../export/plan'

/**
 * What this browser can encode at this size: a codec, null when it cannot, or undefined while that
 * is still unknown.
 */
export function useVideoCodec(size: Size | null): VideoCodec | null | undefined {
  const [codec, setCodec] = useState<VideoCodec | null>()
  const width = size?.width
  const height = size?.height

  useEffect(() => {
    if (!width || !height) return
    const controller = new AbortController()
    const { signal } = controller
    setCodec(undefined)
    findVideoCodec({ width, height }, signal).then(setCodec, (error: unknown) => {
      if (signal.aborted) return
      console.error(error)
      setCodec(null)
    })
    return () => controller.abort()
  }, [width, height])

  return codec
}
