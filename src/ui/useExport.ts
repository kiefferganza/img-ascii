import { useCallback, useEffect, useRef, useState } from 'react'
import type { ExportJob } from '../export/job'

export type ExportState =
  | { status: 'idle' }
  | { status: 'running'; progress: number }
  | { status: 'failed'; message: string }

const FAILED = 'The export did not finish. Your settings are unchanged, so you can try again.'

/** Runs one export at a time and downloads its file. */
export function useExport() {
  const [state, setState] = useState<ExportState>({ status: 'idle' })
  const running = useRef<AbortController | null>(null)

  const start = useCallback(async (job: ExportJob, fileName: string) => {
    if (running.current) return
    const controller = new AbortController()
    const { signal } = controller
    running.current = controller
    setState({ status: 'running', progress: 0 })
    try {
      const file = await job({
        signal,
        onProgress: (progress) => {
          if (!signal.aborted) setState({ status: 'running', progress })
        },
      })
      if (signal.aborted) return
      download(file, fileName)
      setState({ status: 'idle' })
    } catch (error) {
      if (signal.aborted) return
      console.error(error)
      setState({ status: 'failed', message: FAILED })
    } finally {
      if (running.current === controller) running.current = null
    }
  }, [])

  const cancel = useCallback(() => {
    if (!running.current) return
    running.current.abort()
    running.current = null
    setState({ status: 'idle' })
  }, [])

  useEffect(() => cancel, [cancel])

  return { state, start, cancel }
}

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
