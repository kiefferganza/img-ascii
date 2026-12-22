import { useCallback, useEffect, useRef, useState } from 'react'
import type { ExportJob } from '../export/job'

export type ExportState =
  | { status: 'idle' }
  | { status: 'running'; progress: number }
  | { status: 'failed'; message: string }

/** Often enough to know it is working, and rare enough not to talk over everything else. */
const ANNOUNCE_EVERY_MS = 5000

const FAILED = 'The export did not finish. Your settings are unchanged, so you can try again.'

/** Runs one export at a time and downloads its file. */
export function useExport() {
  const [state, setState] = useState<ExportState>({ status: 'idle' })
  /** For screen readers. The page shows every step of the progress instead. */
  const [announcement, setAnnouncement] = useState('')
  const running = useRef<AbortController | null>(null)

  const start = useCallback(async (job: ExportJob, kind: 'video' | 'GIF', fileName: string) => {
    if (running.current) return
    const controller = new AbortController()
    const { signal } = controller
    running.current = controller
    setState({ status: 'running', progress: 0 })
    setAnnouncement(`Exporting the ${kind}.`)
    let announcedAt = performance.now()
    try {
      const file = await job({
        signal,
        onProgress: (progress) => {
          if (signal.aborted) return
          setState({ status: 'running', progress })
          if (performance.now() - announcedAt < ANNOUNCE_EVERY_MS) return
          announcedAt = performance.now()
          setAnnouncement(`Exporting the ${kind}: ${toPercent(progress)} done.`)
        },
      })
      if (signal.aborted) return
      download(file, fileName)
      setState({ status: 'idle' })
      setAnnouncement(`${kind === 'video' ? 'Video' : 'GIF'} exported.`)
    } catch (error) {
      if (signal.aborted) return
      console.error(error)
      setState({ status: 'failed', message: FAILED })
      setAnnouncement('')
    } finally {
      if (running.current === controller) running.current = null
    }
  }, [])

  const cancel = useCallback(() => {
    if (!running.current) return
    running.current.abort()
    running.current = null
    setState({ status: 'idle' })
    setAnnouncement('Export cancelled.')
  }, [])

  useEffect(() => cancel, [cancel])

  return { state, announcement, start, cancel }
}

export const toPercent = (share: number) => `${Math.floor(share * 100)}%`

const DOWNLOAD_GRACE_MS = 60_000

function download(file: Blob, fileName: string) {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  // Safari reads the file after the click returns, so the URL has to outlive it.
  setTimeout(() => URL.revokeObjectURL(url), DOWNLOAD_GRACE_MS)
}
