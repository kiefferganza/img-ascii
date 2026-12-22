import { useCallback, useEffect, useRef, useState } from 'react'
import type { Source } from '../core/types'
import { isOverLimit } from '../source/excerpt'
import { readSource, type Reading } from '../source/readSource'
import { SourceError } from '../source/sourceError'
import { SAMPLES, type Sample } from './samples'

interface Opened extends Reading {
  /** Null for a Source the visitor supplied. */
  sample: Sample | null
  /** Kept only while another part of it can be chosen. */
  file: Blob | null
}

interface OpenOptions {
  sample?: Sample | null
  startMs?: number
  onOpen?: (source: Source) => void
}

/** Reads one file at a time. Asking for another stops the one before it. */
export function useSource(onNewSource: (source: Source) => void) {
  const [opened, setOpened] = useState<Opened | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  /** The start asked for while it is still being read. */
  const [wantedStartMs, setWantedStartMs] = useState<number | null>(null)
  /** The Sample asked for while it is still being read. */
  const [wantedSample, setWantedSample] = useState<Sample | null>(null)
  const [reading, setReading] = useState<'sample' | 'file' | null>(null)
  const latest = useRef<{ controller: AbortController; finished: Promise<void> } | null>(null)

  const open = useCallback(
    (
      load: (signal: AbortSignal) => Promise<Blob>,
      { sample = null, startMs, onOpen }: OpenOptions = {},
    ) => {
      setReading(sample ? 'sample' : 'file')
      setWantedSample(sample)
      setWantedStartMs(startMs ?? null)
      const before = latest.current
      before?.controller.abort()
      const controller = new AbortController()
      const { signal } = controller

      const run = async () => {
        // Waiting for the stopped one keeps two decoders from ever working at once.
        await before?.finished
        if (signal.aborted) return
        let next: Opened | null = null
        let message: string | null = null
        try {
          const file = await load(signal)
          const result = await readSource(file, startMs, signal)
          next = { ...result, sample, file: isOverLimit(result.lengthMs) ? file : null }
        } catch (error) {
          message =
            error instanceof SourceError ? error.message : 'Something went wrong opening that file.'
        }
        if (signal.aborted) return
        if (next) {
          setOpened(next)
          onOpen?.(next.source)
        }
        setProblem(message)
        setWantedSample(null)
        setWantedStartMs(null)
        setReading(null)
      }
      latest.current = { controller, finished: run() }
    },
    [],
  )

  const openSample = useCallback(
    (sample: Sample, onOpen?: (source: Source) => void) =>
      open((signal) => fetchSample(sample, signal), { sample, onOpen }),
    [open],
  )

  // The settings already suit the first Sample, and a visitor may change them while it loads.
  useEffect(() => openSample(SAMPLES[0]), [openSample])

  const chooseSample = useCallback(
    (sample: Sample) => openSample(sample, onNewSource),
    [openSample, onNewSource],
  )

  const openFile = useCallback(
    (file: File) => open(async () => file, { onOpen: onNewSource }),
    [open, onNewSource],
  )

  const moveStart = useCallback(
    (startMs: number) => {
      const file = opened?.file
      if (file) open(async () => file, { sample: opened.sample, startMs })
    },
    [open, opened],
  )

  return {
    source: opened?.source ?? null,
    sample: wantedSample ?? opened?.sample ?? null,
    problem,
    reading,
    /** Set only for a Source over the limit, where a visitor can choose the part to use. */
    choice: opened?.file
      ? { lengthMs: opened.lengthMs, startMs: wantedStartMs ?? opened.startMs }
      : null,
    chooseSample,
    openFile,
    moveStart,
  }
}

async function fetchSample({ file }: Sample, signal: AbortSignal): Promise<Blob> {
  const response = await fetch(file, { signal })
  if (!response.ok) throw new SourceError('That Sample could not be loaded. Try again.')
  return response.blob()
}
