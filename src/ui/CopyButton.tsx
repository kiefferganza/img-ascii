import { useEffect, useRef, useState, type RefObject } from 'react'
import { frameText } from '../core/frameText'
import type { AsciiFrame } from '../core/types'
import { bringIntoView } from './bringIntoView'

const COPIED = 'Copied as text.'
const BLOCKED = 'Your browser blocked copying. Allow clipboard access for this page, then try again.'
const UNAVAILABLE = 'This browser cannot copy text from this page.'
const COPIED_MS = 2500

interface CopyButtonProps {
  frameRef: RefObject<AsciiFrame | null>
  disabled: boolean
}

/** Copies the ASCII Frame that is on screen when it is pressed. */
export function CopyButton({ frameRef, disabled }: CopyButtonProps) {
  const [message, setMessage] = useState('')
  const messageRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    if (message) bringIntoView(messageRef.current)
    if (message !== COPIED) return
    const timer = setTimeout(() => setMessage(''), COPIED_MS)
    return () => clearTimeout(timer)
  }, [message])

  const copy = async () => {
    const frame = frameRef.current
    if (!frame) return
    // Clearing first makes a screen reader announce a repeated message.
    setMessage('')
    // Browsers leave the clipboard out on pages not served over HTTPS, whatever the types say.
    if (!navigator.clipboard) return setMessage(UNAVAILABLE)
    try {
      await navigator.clipboard.writeText(frameText(frame))
      setMessage(COPIED)
    } catch {
      setMessage(BLOCKED)
    }
  }

  return (
    <div className="copy">
      <button type="button" disabled={disabled} onClick={() => void copy()}>
        Copy as text
      </button>
      <p ref={messageRef} role="status">{message}</p>
    </div>
  )
}
