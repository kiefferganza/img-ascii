import { SAMPLES } from './samples'

export function Credits() {
  return (
    <footer>
      <span>Samples:</span>
      {SAMPLES.map(
        ({ name, credit }) =>
          credit && (
            <a key={name} href={credit.url} target="_blank" rel="noreferrer">
              {credit.text}
            </a>
          ),
      )}
    </footer>
  )
}
