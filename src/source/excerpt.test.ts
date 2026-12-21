import { describe, expect, it } from 'vitest'
import type { Source } from '../core/types'
import { chooseExcerpt, collect, isOverLimit, type Moment } from './excerpt'

/** A sequence whose pictures are one pixel wide and as tall as their position, starting at 1. */
function moments(count: number, everyMs: number): { list: Moment[]; captured: number[] } {
  const captured: number[] = []
  const list = Array.from({ length: count }, (_, i) => ({
    startMs: i * everyMs,
    capture: () => {
      captured.push(i)
      return { width: 1, height: i + 1, data: new Uint8ClampedArray((i + 1) * 4) }
    },
  }))
  return { list, captured }
}

const heights = (source: Source) =>
  source.kind === 'moving' ? source.pictures.map(({ picture }) => picture.height) : 'still'
const durations = (source: Source) =>
  source.kind === 'moving' ? source.pictures.map(({ durationMs }) => durationMs) : 'still'
const total = (source: Source) =>
  source.kind === 'moving' ? source.pictures.reduce((sum, p) => sum + p.durationMs, 0) : 0

describe('chooseExcerpt', () => {
  it('uses all of a Moving Source under the limit, wherever it is asked to start', () => {
    expect(chooseExcerpt(4000, 0)).toEqual({ startMs: 0, endMs: 4000 })
    expect(chooseExcerpt(4000, 3000)).toEqual({ startMs: 0, endMs: 4000 })
  })

  it('uses 10 seconds of a Moving Source over the limit', () => {
    expect(chooseExcerpt(25_000, 0)).toEqual({ startMs: 0, endMs: 10_000 })
    expect(chooseExcerpt(25_000, 12_300)).toEqual({ startMs: 12_300, endMs: 22_300 })
  })

  it('never runs past the end', () => {
    expect(chooseExcerpt(25_000, 99_000)).toEqual({ startMs: 15_000, endMs: 25_000 })
  })
})

describe('isOverLimit', () => {
  it.each([
    [4000, false],
    [10_000, false],
    [10_040, false],
    [10_100, true],
    [60_000, true],
  ])('%i ms: %s', (lengthMs, over) => expect(isOverLimit(lengthMs)).toBe(over))
})

describe('collect', () => {
  it('keeps every picture of a Moving Source under the limit', async () => {
    const source = await collect(moments(4, 500).list, { startMs: 0, endMs: 1900 })
    expect(heights(source)).toEqual([1, 2, 3, 4])
    expect(durations(source)).toEqual([500, 500, 500, 400])
  })

  it('keeps the chosen 10 seconds of a longer one, and captures nothing else', async () => {
    const { list, captured } = moments(30, 1000)
    const source = await collect(list.slice(5), { startMs: 5500, endMs: 15_500 })
    expect(captured).toEqual([5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15])
    expect(durations(source)).toEqual([500, ...Array(9).fill(1000), 500])
    expect(total(source)).toBe(10_000)
  })

  it('keeps at most 30 pictures per second, spread evenly, without changing the length', async () => {
    const source = await collect(moments(600, 1000 / 60).list, { startMs: 0, endMs: 10_000 })
    expect(heights(source)).toHaveLength(300)
    expect(heights(source).slice(0, 4)).toEqual([1, 3, 5, 7])
    expect(total(source)).toBeCloseTo(10_000, 6)
  })

  it.each([24, 25, 29.97, 30])('keeps every picture at %f per second', async (rate) => {
    const { list } = moments(90, 1000 / rate)
    // WebM rounds times to whole milliseconds.
    const rounded = list.map((moment) => ({ ...moment, startMs: Math.round(moment.startMs) }))
    const endMs = (90 * 1000) / rate
    expect(heights(await collect(rounded, { startMs: 0, endMs }))).toHaveLength(90)
  })

  it('starts at once when the first picture comes late', async () => {
    const late = moments(3, 500).list.slice(1)
    expect(durations(await collect(late, { startMs: 0, endMs: 1500 }))).toEqual([1000, 500])
  })

  it('gives a Still Source when only one picture shows', async () => {
    const source = await collect(moments(2, 20_000).list, { startMs: 3000, endMs: 13_000 })
    expect(source).toMatchObject({ kind: 'still', picture: { height: 1 } })
  })

  it('stops as soon as it is no longer wanted', async () => {
    const { list, captured } = moments(10, 100)
    const controller = new AbortController()
    async function* cancelledAtThird() {
      for (const moment of list) {
        if (moment.startMs === 200) controller.abort()
        yield moment
      }
    }
    const reading = collect(cancelledAtThird(), { startMs: 0, endMs: 1000 }, controller.signal)
    await expect(reading).rejects.toThrow()
    expect(captured).toEqual([0, 1])
  })

  it('refuses to make a Source out of nothing', async () => {
    await expect(collect([], { startMs: 0, endMs: 1000 })).rejects.toThrow()
  })
})
