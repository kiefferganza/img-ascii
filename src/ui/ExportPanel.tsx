import type { Settings, Source } from '../core/types'
import { exportGif } from '../export/exportGif'
import { useExport } from './useExport'

interface Props {
  source: Source | null
  settings: Settings
}

export function ExportPanel({ source, settings }: Props) {
  const { state, start, cancel } = useExport()
  const running = state.status === 'running'

  const startGif = () => {
    if (!source) return
    void start((options) => exportGif({ source, settings }, options), 'ascii-animation.gif')
  }

  return (
    <section className="export" aria-label="Export">
      <button type="button" disabled={!source || running} onClick={startGif}>
        Export GIF
      </button>
      {running && (
        <>
          <progress aria-label="Export progress" value={state.progress} />
          <span>{Math.floor(state.progress * 100)}%</span>
          <button type="button" onClick={cancel}>
            Cancel
          </button>
        </>
      )}
      {state.status === 'failed' && <p role="alert">{state.message}</p>}
    </section>
  )
}
