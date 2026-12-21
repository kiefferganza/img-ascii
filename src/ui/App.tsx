import { useCallback, useMemo, useState } from 'react'
import { createAnimation } from '../core/animation'
import type { Source } from '../core/types'
import { CharacterSetControl } from './CharacterSetControl'
import { Controls } from './Controls'
import { CopyButton } from './CopyButton'
import { EffectControl } from './EffectControl'
import { ExportPanel } from './ExportPanel'
import { DEFAULT_SETTINGS, firstEffect, type ChangeSettings } from './settings'
import { SourcePicker } from './SourcePicker'
import { StartControl } from './StartControl'
import { usePlayback } from './usePlayback'
import { useSource } from './useSource'

export function App() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)

  const changeSettings = useCallback<ChangeSettings>(
    (changes) => setSettings((current) => ({ ...current, ...changes })),
    [],
  )
  const applyFirstEffect = useCallback(
    (source: Source) => changeSettings({ effect: firstEffect(source) }),
    [changeSettings],
  )
  const { source, problem, reading, choice, openFile, moveStart } = useSource(applyFirstEffect)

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
      <StartControl choice={choice} onChange={moveStart} />
      <EffectControl value={settings.effect} onChange={(effect) => changeSettings({ effect })} />
      <Controls settings={settings} onChange={changeSettings} />
      <CharacterSetControl onChange={changeSettings} />
      <CopyButton frameRef={frameRef} disabled={!animation} />
      <ExportPanel source={source} settings={settings} />
      <SourcePicker onFile={openFile} reading={reading} />
    </main>
  )
}
