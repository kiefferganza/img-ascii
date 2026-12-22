import type { Picture, Source } from './types'

/** The pictures of a Source in order, each with the moment it gives way to the next. */
export interface Sequence {
  pictures: Picture[]
  endsMs: number[]
  /** How long the Source's own motion lasts, or 0 for a Still Source. */
  lengthMs: number
}

export function toSequence(source: Source): Sequence {
  if (source.kind === 'still') return { pictures: [source.picture], endsMs: [0], lengthMs: 0 }
  let lengthMs = 0
  const endsMs = source.pictures.map(({ durationMs }) => (lengthMs += durationMs))
  return { pictures: source.pictures.map(({ picture }) => picture), endsMs, lengthMs }
}

/** The position of the picture showing at a moment, which wraps around the Source's length. */
export function pictureIndexAt({ endsMs, lengthMs }: Sequence, ms: number): number {
  if (lengthMs === 0) return 0
  const index = endsMs.findIndex((end) => end > ms % lengthMs)
  return index === -1 ? endsMs.length - 1 : index
}

export function firstPicture(source: Source): Picture {
  return source.kind === 'still' ? source.picture : source.pictures[0].picture
}
