import { FONT_FAMILY } from './drawFrame'

const FONT_SIZE = 32
/** Room for wide characters such as emoji. */
const SIDE = FONT_SIZE * 2

let context: CanvasRenderingContext2D | null = null

/** How much ink a character puts on the canvas. Zero means it is invisible. */
export function measureInk(character: string): number {
  context ??= createContext()
  context.clearRect(0, 0, SIDE, SIDE)
  context.fillText(character, SIDE / 2, SIDE / 2)
  const { data } = context.getImageData(0, 0, SIDE, SIDE)
  let ink = 0
  for (let i = 3; i < data.length; i += 4) ink += data[i]
  return ink
}

function createContext(): CanvasRenderingContext2D {
  const canvas = document.createElement('canvas')
  canvas.width = SIDE
  canvas.height = SIDE
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('This browser has no 2D canvas')
  context.font = `${FONT_SIZE}px ${FONT_FAMILY}`
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  return context
}
