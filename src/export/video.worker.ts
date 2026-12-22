import {
  BufferTarget,
  canEncodeVideo,
  CanvasSource,
  Mp4OutputFormat,
  Output,
  Quality,
  WebMOutputFormat,
} from 'mediabunny'
import { createAnimation } from '../core/animation'
import { drawFrame } from '../render/drawFrame'
import {
  VIDEO_CODECS,
  type VideoCodec,
  type VideoRequest,
  type VideoWorkerReply,
  type VideoWorkerRequest,
} from './exportVideo'
import { frameTimes, type Size } from './plan'

const FRAMES_PER_SECOND = 30
/** Chosen by eye, so small coloured characters stay crisp in the busiest Effects. */
const quality = new Quality({ bitrate: 12_000_000 })

const reply = (message: VideoWorkerReply) => self.postMessage(message)

self.onmessage = ({ data }: MessageEvent<VideoWorkerRequest>) => {
  // A rejected promise in a worker does not reach the page, but a reported error does.
  answer(data).catch(reportError)
}

async function answer(request: VideoWorkerRequest) {
  if (request.type === 'export') reply({ type: 'done', result: await encode(request) })
  else reply({ type: 'done', result: await findCodec(request.size) })
}

async function findCodec(size: Size): Promise<VideoCodec | null> {
  for (const codec of VIDEO_CODECS) {
    if (await canEncodeVideo(codec, { ...size, quality, frameRate: FRAMES_PER_SECOND })) return codec
  }
  return null
}

async function encode({ source, settings, size, codec }: VideoRequest): Promise<Blob> {
  const animation = createAnimation(source, settings)
  const canvas = new OffscreenCanvas(size.width, size.height)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('No 2D canvas in this worker')

  const format = codec === 'avc' ? new Mp4OutputFormat() : new WebMOutputFormat()
  const target = new BufferTarget()
  const output = new Output({ format, target })
  const frames = new CanvasSource(canvas, { codec, quality })
  output.addVideoTrack(frames, { frameRate: FRAMES_PER_SECOND })
  await output.start()

  const times = frameTimes(animation.loopMs, FRAMES_PER_SECOND)
  for (const [i, ms] of times.entries()) {
    drawFrame(context, animation.frameAt(ms), settings.background)
    // Waiting here lets the encoder catch up, so a long loop does not pile up in memory.
    await frames.add(i / FRAMES_PER_SECOND, 1 / FRAMES_PER_SECOND)
    reply({ type: 'progress', progress: (i + 1) / times.length })
  }
  await output.finalize()
  if (!target.buffer) throw new Error('The encoder made no file')
  return new Blob([target.buffer], { type: format.mimeType })
}
