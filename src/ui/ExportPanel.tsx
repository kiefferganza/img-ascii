import { useEffect, useRef, type MouseEvent } from 'react'
import { firstPicture } from '../core/sequence'
import type { Settings, Source } from '../core/types'
import { exportGif } from '../export/exportGif'
import { exportVideo, videoExtension, videoSize } from '../export/exportVideo'
import { bringIntoView } from './bringIntoView'
import { toPercent, useExport } from './useExport'
import { useVideoCodec } from './useVideoCodec'

const NO_VIDEO = 'This browser cannot make a video of this Animation. Export a GIF instead.'

interface Props {
  source: Source | null
  settings: Settings
}

export function ExportPanel({ source, settings }: Props) {
  const { state, announcement, start, cancel } = useExport()
  const size = source && videoSize(firstPicture(source))
  const codec = useVideoCodec(size)
  const running = state.status === 'running'

  const pressed = useRef<HTMLButtonElement | null>(null)
  const onCancel = useRef(false)

  // The Cancel button disappears with the export, and would take the keyboard focus with it.
  useEffect(() => {
    if (running || !onCancel.current) return
    onCancel.current = false
    pressed.current?.focus()
  }, [running])

  const startVideo = ({ currentTarget }: MouseEvent<HTMLButtonElement>) => {
    if (!source || !size || !codec || running) return
    pressed.current = currentTarget
    void start(
      (options) => exportVideo({ source, settings, size, codec }, options),
      'video',
      `ascii-animation.${videoExtension(codec)}`,
    )
  }

  const startGif = ({ currentTarget }: MouseEvent<HTMLButtonElement>) => {
    if (!source || running) return
    pressed.current = currentTarget
    void start(
      (options) => exportGif({ source, settings }, options),
      'GIF',
      'ascii-animation.gif',
    )
  }

  return (
    <section className="export" aria-label="Export">
      {/* During an export these are only marked as disabled, which lets them keep the focus. */}
      <button
        type="button"
        disabled={!codec}
        aria-disabled={running}
        aria-describedby={codec === null ? 'no-video' : undefined}
        onClick={startVideo}
      >
        Export video
      </button>
      <button type="button" disabled={!source} aria-disabled={running} onClick={startGif}>
        Export GIF
      </button>
      {codec === null && <p id="no-video">{NO_VIDEO}</p>}
      {running && (
        <div className="progress" ref={bringIntoView}>
          <progress aria-label="Export progress" value={state.progress} />
          <span>{toPercent(state.progress)}</span>
          <button
            type="button"
            onClick={cancel}
            onFocus={() => (onCancel.current = true)}
            onBlur={() => (onCancel.current = false)}
          >
            Cancel
          </button>
        </div>
      )}
      <p role="status" className={running ? 'visually-hidden' : undefined}>
        {announcement}
      </p>
      {state.status === 'failed' && <p role="alert">{state.message}</p>}
    </section>
  )
}
