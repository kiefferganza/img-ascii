import { useEffect, useRef, useState } from 'react'
import { ACCEPTED_TYPES } from '../source/readSource'

interface Props {
  onFile: (file: File) => void
  reading: boolean
}

/** Accepts a file from the button or dropped anywhere on the page. */
export function SourcePicker({ onFile, reading }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  useEffect(() => {
    const over = (event: DragEvent) => {
      event.preventDefault()
      setDragging(true)
    }
    const leave = (event: DragEvent) => {
      if (!event.relatedTarget) setDragging(false)
    }
    const drop = (event: DragEvent) => {
      event.preventDefault()
      setDragging(false)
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
    <section className="picker" data-dragging={dragging}>
      <button type="button" onClick={() => inputRef.current?.click()}>
        Choose an image, GIF or video
      </button>
      <p>or drop one anywhere on the page. It never leaves your device.</p>
      <p role="status">{reading && 'Reading your file…'}</p>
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
    </section>
  )
}
