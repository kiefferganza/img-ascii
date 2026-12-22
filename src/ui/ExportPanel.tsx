import { firstPicture } from '../core/sequence'
import type { Settings, Source } from '../core/types'
import { exportGif } from '../export/exportGif'
import { exportVideo, videoExtension, videoSize } from '../export/exportVideo'
import { useExport } from './useExport'
import { useVideoCodec } from './useVideoCodec'

const NO_VIDEO = 'This browser cannot make a video of this Animation. Export a GIF instead.'

interface Props {
  source: Source | null
  settings: Settings
}

export function ExportPanel({ source, settings }: Props) {
  const { state, start, cancel } = useExport()
  const size = source && videoSize(firstPicture(source))
  const codec = useVideoCodec(size)
  const running = state.status === 'running'

  const startVideo = () => {
    if (!source || !size || !codec) return
    void start(
      (options) => exportVideo({ source, settings, size, codec }, options),
      `ascii-animation.${videoExtension(codec)}`,
    )
  }

  const startGif = () => {
    if (!source) return
    void start((options) => exportGif({ source, settings }, options), 'ascii-animation.gif')
  }

  return (
    <section className="export" aria-label="Export">
      <button
        type="button"
        disabled={!codec || running}
        aria-describedby={codec === null ? 'no-video' : undefined}
        onClick={startVideo}
      >
        Export video
      </button>
      <button type="button" disabled={!source || running} onClick={startGif}>
        Export GIF
      </button>
      {codec === null && <p id="no-video">{NO_VIDEO}</p>}
      {running && (
        <div className="progress">
          <progress aria-label="Export progress" value={state.progress} />
          <span>{Math.floor(state.progress * 100)}%</span>
          <button type="button" onClick={cancel}>
            Cancel
          </button>
        </div>
      )}
      {state.status === 'failed' && <p role="alert">{state.message}</p>}
    </section>
  )
}
