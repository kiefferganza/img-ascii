import { describe, expect, it } from 'vitest'
import { exportSize, frameTimes, gifDelays } from './plan'

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)

describe('frameTimes', () => {
  it('spreads one loop evenly without repeating its first moment at the end', () => {
    expect(frameTimes(1000, 4)).toEqual([0, 250, 500, 750])
  })

  it.each([
    { loopMs: 4000, fps: 15, frames: 60 },
    { loopMs: 4000, fps: 30, frames: 120 },
    { loopMs: 20_000, fps: 15, frames: 300 },
  ])('gives $frames frames for $loopMs ms at $fps per second', ({ loopMs, fps, frames }) => {
    expect(frameTimes(loopMs, fps)).toHaveLength(frames)
  })

  it('uses the nearest whole number of frames for a loop that does not divide evenly', () => {
    expect(frameTimes(290, 10)).toEqual([0, 290 / 3, 580 / 3])
  })

  it('gives a very short loop one frame', () => {
    expect(frameTimes(10, 15)).toEqual([0])
  })
})

describe('gifDelays', () => {
  it('spreads the rounding so the total matches the loop', () => {
    expect(gifDelays(400, 6)).toEqual([7, 6, 7, 7, 6, 7])
  })

  it.each([
    { loopMs: 4000, frames: 60, total: 400 },
    { loopMs: 2666.67, frames: 40, total: 267 },
    { loopMs: 20_000, frames: 300, total: 2000 },
  ])('lasts $total hundredths for a loop of $loopMs ms', ({ loopMs, frames, total }) => {
    expect(sum(gifDelays(loopMs, frames))).toBe(total)
  })
})

describe('exportSize', () => {
  it.each([
    { name: 'wide', width: 1920, height: 1080, longSide: 640, size: { width: 640, height: 360 } },
    { name: 'tall', width: 300, height: 900, longSide: 640, size: { width: 213, height: 640 } },
    { name: 'square', width: 50, height: 50, longSide: 1080, size: { width: 1080, height: 1080 } },
    { name: 'thin', width: 5000, height: 1, longSide: 640, size: { width: 640, height: 1 } },
  ])('fits a $name Source to the long side', ({ width, height, longSide, size }) => {
    expect(exportSize({ width, height }, longSide)).toEqual(size)
  })

  it.each([
    { name: 'wide', width: 1920, height: 1080, size: { width: 1080, height: 608 } },
    { name: 'tall', width: 300, height: 900, size: { width: 360, height: 1080 } },
    { name: 'nearly square', width: 1000, height: 999, size: { width: 1080, height: 1078 } },
    { name: 'thin', width: 5000, height: 1, size: { width: 1080, height: 2 } },
  ])('gives a $name Source sides that divide by two when asked', ({ width, height, size }) => {
    expect(exportSize({ width, height }, 1080, 2)).toEqual(size)
  })
})
