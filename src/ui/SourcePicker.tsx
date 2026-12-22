import { useEffect, useRef, useState } from 'react'
import { ACCEPTED_TYPES } from '../source/readSource'
import { SAMPLES, type Sample } from './samples'

interface Props {
  /** Null when the visitor supplied the Source. */
  sample: Sample | null
  reading: 'sample' | 'file' | null
  problem: string | null
  onSample: (sample: Sample) => void
  onFile: (file: File) => void
}

const READING = { sample: 'Opening the Sample…', file: 'Reading your file…' }

const hasFile = (event: DragEvent) => event.dataTransfer?.types.includes('Files')

/** Offers the Samples, and accepts a file from the button or dropped anywhere on the page. */
export function SourcePicker({ sample, reading, problem, onSample, onFile }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  useEffect(() => {
    const over = (event: DragEvent) => {
      if (!hasFile(event)) return
      event.preventDefault()
      setDragging(true)
    }
    const leave = (event: DragEvent) => {
      if (!event.relatedTarget) setDragging(false)
    }
    const drop = (event: DragEvent) => {
      setDragging(false)
      if (!hasFile(event)) return
      event.preventDefault()
      const file = event.dataTransfer?.files[0]
      if (file) onFile(file)
    }
    window.addEventListener('dragover', over)
    window.addEventListener('dragleave', leave)
    window.addEventListener('drop', drop)
    return () => {
      window.removeEventListener('dragover', over)
      window.removeEventListener('dragleave', leave)
      window.removeEventListener('drop', drop)
    }
  }, [onFile])

  return (
    <section className="picker" aria-label="Source">
      <fieldset className="samples">
        <legend>Samples</legend>
        {SAMPLES.map((choice) => (
          <label key={choice.name} title={choice.name}>
            <input
              type="radio"
              name="sample"
              aria-label={choice.name}
              checked={choice === sample}
              onChange={() => onSample(choice)}
            />
            <img src={choice.thumbnail} alt="" width={160} height={160} draggable={false} />
          </label>
        ))}
      </fieldset>
      <p role="status">{reading && READING[reading]}</p>
      <button type="button" onClick={() => inputRef.current?.click()}>
        Choose an image, GIF or video
      </button>
      <div className="note">
        {problem ? (
          <p role="alert">{problem}</p>
        ) : (
          <p>or drop one anywhere on the page. It never leaves your device.</p>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        aria-label="Image file, GIF or video"
        accept={ACCEPTED_TYPES.join(',')}
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) onFile(file)
        }}
      />
      {dragging && (
        <div className="drop">
          <p>Drop your file to turn it into ASCII art</p>
        </div>
      )}
    </section>
  )
}
