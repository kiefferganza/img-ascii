import type { Settings, Source } from '../core/types'
import type { ExportOptions } from './job'
import { exportSize, type Size } from './plan'
import { runWorker, type WorkerReply } from './runWorker'

/** In order of preference. H.264 goes in an MP4, and the others in a WebM. */
export const VIDEO_CODECS = ['avc', 'vp9', 'vp8'] as const
export type VideoCodec = (typeof VIDEO_CODECS)[number]

export interface VideoRequest {
  source: Source
  settings: Settings
  size: Size
  codec: VideoCodec
}

export type VideoWorkerRequest =
  | ({ type: 'export' } & VideoRequest)
  | { type: 'findCodec'; size: Size }

export type VideoWorkerReply = WorkerReply<Blob> | WorkerReply<VideoCodec | null>

const LONG_SIDE = 1080
/** H.264 stores colour for blocks of two by two pixels, so it refuses odd sides. */
const SIDE_MULTIPLE = 2

const createWorker = () =>
  new Worker(new URL('./video.worker.ts', import.meta.url), { type: 'module' })

export const videoSize = (proportions: Size): Size =>
  exportSize(proportions, LONG_SIDE, SIDE_MULTIPLE)

export const videoExtension = (codec: VideoCodec) => (codec === 'avc' ? 'mp4' : 'webm')

/** Finds what this browser can encode at this size, or null. It asks the worker that will encode. */
export function findVideoCodec(size: Size, signal: AbortSignal): Promise<VideoCodec | null> {
  const request: VideoWorkerRequest = { type: 'findCodec', size }
  return runWorker(createWorker, request, { signal, onProgress: () => {} })
}

/** Encodes one loop in a worker. The worker gets its own copy, so later changes do not reach it. */
export function exportVideo(request: VideoRequest, options: ExportOptions): Promise<Blob> {
  return runWorker(createWorker, { type: 'export', ...request }, options)
}
