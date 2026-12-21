import type { Settings, Source } from '../core/types'
import type { ExportOptions } from './job'

export interface GifRequest {
  source: Source
  settings: Settings
}

export type GifReply = { type: 'progress'; progress: number } | { type: 'done'; file: Blob }

/** Encodes one loop in a worker. The worker gets its own copy, so later changes do not reach it. */
export function exportGif(request: GifRequest, { signal, onProgress }: ExportOptions): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    signal.throwIfAborted()
    const worker = new Worker(new URL('./gif.worker.ts', import.meta.url), { type: 'module' })
    const stop = () => {
      worker.terminate()
      signal.removeEventListener('abort', abort)
    }
    const abort = () => {
      stop()
      reject(signal.reason)
    }
    signal.addEventListener('abort', abort)
    worker.onerror = (event) => {
      stop()
      reject(new Error(event.message || 'The GIF worker could not start'))
    }
    worker.onmessage = ({ data }: MessageEvent<GifReply>) => {
      if (data.type === 'progress') return onProgress(data.progress)
      stop()
      resolve(data.file)
    }
    try {
      worker.postMessage(request)
    } catch (error) {
      stop()
      reject(error)
    }
  })
}
