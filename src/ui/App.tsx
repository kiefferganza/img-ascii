import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createAnimation } from '../core/animation'
import type { Source } from '../core/types'
import { readSource, SourceError } from '../source/readSource'
import { CharacterSetControl } from './CharacterSetControl'
import { CopyButton } from './CopyButton'
import { EffectControl } from './EffectControl'
import { ExportPanel } from './ExportPanel'
import { DEFAULT_SETTINGS, type ChangeSettings } from './settings'
import { SourcePicker } from './SourcePicker'
import { usePlayback } from './usePlayback'

const FIRST_SAMPLE = '/samples/planet.png'

export function App() {
  const [source, setSource] = useState<Source | null>(null)
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  const [problem, setProblem] = useState<string | null>(null)
  const latestRequest = useRef(0)

  const changeSettings = useCallback<ChangeSettings>(
    (changes) => setSettings((current) => ({ ...current, ...changes })),
    [],
  )

  const open = useCallback(async (load: () => Promise<Blob>) => {
    const request = ++latestRequest.current
    const isLatest = () => request === latestRequest.current
    try {
      const next = await readSource(await load())
      if (!isLatest()) return
      setSource(next)
      setProblem(null)
    } catch (error) {
      if (!isLatest()) return
      setProblem(
        error instanceof SourceError ? error.message : 'Something went wrong opening that image.',
      )
    }
  }, [])

  const openFile = useCallback((file: File) => void open(async () => file), [open])

  useEffect(() => {
    void open(async () => (await fetch(FIRST_SAMPLE)).blob())
  }, [open])

  const animation = useMemo(() => source && createAnimation(source, settings), [source, settings])
  const { canvasRef, frameRef } = usePlayback(animation, settings.background, settings.effect)

  return (
    <main>
      <h1>img-ascii</h1>
      <canvas ref={canvasRef} role="img" aria-label="ASCII animation" />
      <CopyButton frameRef={frameRef} disabled={!animation} />
      {problem && <p role="alert">{problem}</p>}
      <EffectControl value={settings.effect} onChange={(effect) => changeSettings({ effect })} />
      <CharacterSetControl onChange={changeSettings} />
      <ExportPanel source={source} settings={settings} />
      <SourcePicker onFile={openFile} />
    </main>
  )
}
