import { useCallback, useMemo, useState } from 'react'
import { createAnimation } from '../core/animation'
import type { Source } from '../core/types'
import { CharacterSetControl } from './CharacterSetControl'
import { Controls } from './Controls'
import { CopyButton } from './CopyButton'
import { Credits } from './Credits'
import { EffectControl } from './EffectControl'
import { ExportPanel } from './ExportPanel'
import { firstEffect, firstSettings, type ChangeSettings } from './settings'
import { SourcePicker } from './SourcePicker'
import { StartControl } from './StartControl'
import { useArtSize } from './useArtSize'
import { usePlayback } from './usePlayback'
import { useSource } from './useSource'

export function App() {
  const [settings, setSettings] = useState(firstSettings)

  const changeSettings = useCallback<ChangeSettings>(
    (changes) => setSettings((current) => ({ ...current, ...changes })),
    [],
  )
  const applyFirstEffect = useCallback(
    (source: Source) => changeSettings({ effect: firstEffect(source) }),
    [changeSettings],
  )
  const { source, sample, problem, reading, choice, chooseSample, openFile, moveStart } =
    useSource(applyFirstEffect)

  const animation = useMemo(() => source && createAnimation(source, settings), [source, settings])
  const { stageRef, size } = useArtSize(source)
  const { canvasRef, frameRef, paused, togglePaused } = usePlayback(
    animation,
    source,
    settings,
    size,
  )

  return (
    <main>
      <div ref={stageRef} className="stage" style={{ background: settings.background }}>
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={sample ? `ASCII animation of ${sample.alt}` : 'ASCII animation'}
          style={size?.style}
        />
      </div>
      <StartControl choice={choice} onChange={moveStart} />
      <div className="panel">
        <header>
          <h1>img-ascii</h1>
          <button type="button" onClick={togglePaused}>
            {paused ? 'Play' : 'Pause'}
          </button>
          <p>Turn an image, GIF or short video into animated ASCII art.</p>
        </header>
        <SourcePicker
          sample={sample}
          reading={reading}
          problem={problem}
          onSample={chooseSample}
          onFile={openFile}
        />
        <EffectControl value={settings.effect} onChange={(effect) => changeSettings({ effect })} />
        <Controls settings={settings} onChange={changeSettings} />
        <CharacterSetControl onChange={changeSettings} />
        <div className="output">
          <CopyButton frameRef={frameRef} disabled={!animation} />
          <ExportPanel source={source} settings={settings} />
        </div>
      </div>
      <Credits />
    </main>
  )
}
