/** Red, green and blue bytes of a #rrggbb colour. */
export function parseColour(hex: string): [red: number, green: number, blue: number] {
  const value = parseInt(hex.slice(1), 16)
  return [value >> 16, (value >> 8) & 255, value & 255]
}

/** Perceived brightness from 0 to 1. */
export function brightness(red: number, green: number, blue: number): number {
  return (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255
}

export function isLight(hex: string): boolean {
  return brightness(...parseColour(hex)) > 0.5
}
