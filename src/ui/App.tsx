import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createAnimation } from '../core/animation'
import type { Source } from '../core/types'
import { readSource } from '../source/readSource'
import { SourceError } from '../source/sourceError'
import { CharacterSetControl } from './CharacterSetControl'
import { Controls } from './Controls'
import { CopyButton } from './CopyButton'
import { EffectControl } from './EffectControl'
import { ExportPanel } from './ExportPanel'
import { DEFAULT_SETTINGS, firstEffect, type ChangeSettings } from './settings'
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
      return next
    } catch (error) {
      if (!isLatest()) return
      setProblem(
        error instanceof SourceError ? error.message : 'Something went wrong opening that file.',
      )
    }
  }, [])

  const openFile = useCallback(
    async (file: File) => {
      const opened = await open(async () => file)
      if (opened) changeSettings({ effect: firstEffect(opened) })
    },
    [open, changeSettings],
  )

  useEffect(() => {
    void open(async () => (await fetch(FIRST_SAMPLE)).blob())
  }, [open])

  const animation = useMemo(() => source && createAnimation(source, settings), [source, settings])
  const { canvasRef, frameRef, paused, togglePaused } = usePlayback(animation, source, settings)

  return (
    <main>
      <h1>img-ascii</h1>
      <canvas ref={canvasRef} role="img" aria-label="ASCII animation" />
      <button type="button" onClick={togglePaused}>
        {paused ? 'Play' : 'Pause'}
      </button>
      {problem && <p role="alert">{problem}</p>}
      <EffectControl value={settings.effect} onChange={(effect) => changeSettings({ effect })} />
      <Controls settings={settings} onChange={changeSettings} />
      <CharacterSetControl onChange={changeSettings} />
      <CopyButton frameRef={frameRef} disabled={!animation} />
      <ExportPanel source={source} settings={settings} />
      <SourcePicker onFile={openFile} />
    </main>
  )
}
