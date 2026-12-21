import { useCallback, useEffect, useRef, useState } from 'react'
import type { Source } from '../core/types'
import { isOverLimit } from '../source/excerpt'
import { readSource, type Reading } from '../source/readSource'
import { SourceError } from '../source/sourceError'

const FIRST_SAMPLE = '/samples/planet.png'

interface Opened extends Reading {
  /** Kept only while another part of it can be chosen. */
  file: Blob | null
}

/** Reads one file at a time. Asking for another stops the one before it. */
export function useSource(onNewSource: (source: Source) => void) {
  const [opened, setOpened] = useState<Opened | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  /** The start asked for while it is still being read. */
  const [wantedStartMs, setWantedStartMs] = useState<number | null>(null)
  const [reading, setReading] = useState(false)
  const latest = useRef<{ controller: AbortController; finished: Promise<void> } | null>(null)

  const open = useCallback(
    (load: (signal: AbortSignal) => Promise<Blob>, startMs = 0, onOpen?: (source: Source) => void) => {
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
          next = { ...result, file: isOverLimit(result.lengthMs) ? file : null }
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
        setWantedStartMs(null)
        setReading(false)
      }
      latest.current = { controller, finished: run() }
    },
    [],
  )

  useEffect(() => {
    open(async (signal) => (await fetch(FIRST_SAMPLE, { signal })).blob())
  }, [open])

  const openFile = useCallback(
    (file: File) => {
      setReading(true)
      open(async () => file, 0, onNewSource)
    },
    [open, onNewSource],
  )

  const file = opened?.file
  const moveStart = useCallback(
    (startMs: number) => {
      if (!file) return
      setReading(true)
      setWantedStartMs(startMs)
      open(async () => file, startMs)
    },
    [open, file],
  )

  return {
    source: opened?.source ?? null,
    problem,
    reading,
    /** Set only for a Source over the limit, where a visitor can choose the part to use. */
    choice: opened?.file
      ? { lengthMs: opened.lengthMs, startMs: wantedStartMs ?? opened.startMs }
      : null,
    openFile,
    moveStart,
  }
}
