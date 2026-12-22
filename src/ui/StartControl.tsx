import { MAX_LENGTH_MS, START_STEP_MS } from '../source/excerpt'

interface Props {
  /** Null when the whole Source is used. */
  choice: { lengthMs: number; startMs: number } | null
  onChange: (startMs: number) => void
}

const seconds = (ms: number) => (ms / 1000).toFixed(1)

const LIMIT = MAX_LENGTH_MS / 1000

export function StartControl({ choice, onChange }: Props) {
  return (
    <section className="start" aria-label="Part to use">
      {/* Always present, because screen readers announce only changes inside it. */}
      <p role="status">
        {choice &&
          `This lasts ${seconds(choice.lengthMs)} seconds, so only ${
            choice.startMs === 0 ? `the first ${LIMIT}` : `${LIMIT} of them`
          } are used.`}
      </p>
      {choice && (
        <div className="control">
          <label htmlFor="start">Start</label>
          <input
            id="start"
            type="range"
            min={0}
            max={Math.ceil((choice.lengthMs - MAX_LENGTH_MS) / START_STEP_MS) * START_STEP_MS}
            step={START_STEP_MS}
            value={choice.startMs}
            aria-valuetext={`${seconds(choice.startMs)} seconds`}
            onChange={(event) => onChange(event.target.valueAsNumber)}
          />
          <output htmlFor="start">
            {seconds(choice.startMs)} to {seconds(choice.startMs + MAX_LENGTH_MS)} s
          </output>
        </div>
      )}
    </section>
  )
}
