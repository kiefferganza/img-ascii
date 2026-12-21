import type { Settings, Source } from '../core/types'
import type { ExportOptions } from './job'
import { runWorker, type WorkerReply } from './runWorker'

export interface GifRequest {
  source: Source
  settings: Settings
}

export type GifReply = WorkerReply<Blob>

const createWorker = () =>
  new Worker(new URL('./gif.worker.ts', import.meta.url), { type: 'module' })

/** Encodes one loop in a worker. The worker gets its own copy, so later changes do not reach it. */
export function exportGif(request: GifRequest, options: ExportOptions): Promise<Blob> {
  return runWorker(createWorker, request, options)
}
