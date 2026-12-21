declare module 'gifenc' {
  export type Rgb = [red: number, green: number, blue: number]

  export interface FrameOptions {
    /** Required on the first frame, where it becomes the palette for every frame without its own. */
    palette?: Rgb[]
    /** Milliseconds, stored as hundredths of a second. */
    delay?: number
    /** Read from the first frame only. 0 repeats forever. */
    repeat?: number
  }

  export interface Encoder {
    writeFrame(index: Uint8Array, width: number, height: number, options?: FrameOptions): void
    finish(): void
    bytes(): Uint8Array<ArrayBuffer>
  }

  export function GIFEncoder(): Encoder
  export function quantize(rgba: Uint8ClampedArray, maxColors: number): Rgb[]
  export function nearestColorIndex(colors: Rgb[], pixel: Rgb): number
}
