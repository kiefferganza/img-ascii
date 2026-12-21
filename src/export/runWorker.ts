import type { ExportOptions } from './job'

export type WorkerReply<Result> =
  | { type: 'progress'; progress: number }
  | { type: 'done'; result: Result }

/** Sends one request to a new worker and stops the worker once it answers, fails or is aborted. */
export function runWorker<Result>(
  createWorker: () => Worker,
  request: unknown,
  { signal, onProgress }: ExportOptions,
): Promise<Result> {
  return new Promise<Result>((resolve, reject) => {
    signal.throwIfAborted()
    const worker = createWorker()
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
      reject(new Error(event.message || 'The export worker could not start'))
    }
    worker.onmessage = ({ data }: MessageEvent<WorkerReply<Result>>) => {
      if (data.type === 'progress') return onProgress(data.progress)
      stop()
      resolve(data.result)
    }
    try {
      worker.postMessage(request)
    } catch (error) {
      stop()
      reject(error)
    }
  })
}
