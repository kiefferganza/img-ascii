import { BlobSource, Input, MP4, QTFF, VideoSampleSink, WEBM, type InputVideoTrack } from 'mediabunny'
import { chooseExcerpt, collect, type Excerpt, type Moment } from './excerpt'
import type { Reading } from './readSource'
import { createSnapshot, MOVING_MAX_SIDE } from './snapshot'
import { SourceError } from './sourceError'

/** Decodes only the excerpt, and only its pictures: sound is never read. */
export async function readVideo(
  file: Blob,
  wantedStartMs: number,
  signal?: AbortSignal,
): Promise<Reading> {
  const input = new Input({ source: new BlobSource(file), formats: [MP4, QTFF, WEBM] })
  try {
    const track = await input.getPrimaryVideoTrack()
    if (!track) throw new SourceError('That file has sound but no pictures. Try another video.')
    if (!(await track.canDecode())) {
      throw new SourceError('This browser cannot play that kind of video. Try another one.')
    }
    // A video's first picture is often a little after zero, to line up with its sound.
    const firstMs = (await track.getFirstTimestamp()) * 1000
    const lengthMs = (await track.computeDuration()) * 1000 - firstMs
    const excerpt = chooseExcerpt(lengthMs, wantedStartMs)
    const source = await collect(await momentsOf(track, firstMs, excerpt), excerpt, signal)
    return { source, lengthMs, startMs: excerpt.startMs }
  } finally {
    input.dispose()
  }
}

async function momentsOf(track: InputVideoTrack, firstMs: number, { startMs, endMs }: Excerpt) {
  // Both the size and the drawing already account for a phone's rotation.
  const snapshot = createSnapshot(
    await track.getDisplayWidth(),
    await track.getDisplayHeight(),
    MOVING_MAX_SIDE,
  )
  const samples = new VideoSampleSink(track).samples(
    (firstMs + startMs) / 1000,
    (firstMs + endMs) / 1000,
  )
  return (async function* (): AsyncGenerator<Moment> {
    for await (const sample of samples) {
      try {
        yield {
          startMs: sample.timestamp * 1000 - firstMs,
          capture: () =>
            snapshot((context, width, height) => sample.draw(context, 0, 0, width, height)),
        }
      } finally {
        sample.close()
      }
    }
  })()
}
