export interface GifSummary {
  signature: string
  width: number
  height: number
  frames: number
  /** Hundredths of a second. */
  duration: number
  /** 0 repeats forever, and undefined plays once. */
  repeat: number | undefined
}

/** Walks a GIF's blocks from its header to its trailer, and throws if they do not add up. */
export function readGif(bytes: Buffer): GifSummary {
  const summary: GifSummary = {
    signature: bytes.toString('latin1', 0, 6),
    width: bytes.readUInt16LE(6),
    height: bytes.readUInt16LE(8),
    frames: 0,
    duration: 0,
    repeat: undefined,
  }
  const colourTableLength = (flags: number) => (flags & 0x80 ? 3 * 2 ** ((flags & 7) + 1) : 0)
  const skipSubBlocks = (at: number) => {
    while (bytes[at] !== 0) at += bytes[at] + 1
    return at + 1
  }

  let at = 13 + colourTableLength(bytes[10])
  while (bytes[at] !== 0x3b) {
    if (bytes[at] === 0x2c) {
      summary.frames++
      at = skipSubBlocks(at + 10 + colourTableLength(bytes[at + 9]) + 1)
    } else if (bytes[at] === 0x21) {
      if (bytes[at + 1] === 0xf9) summary.duration += bytes.readUInt16LE(at + 4)
      if (bytes.toString('latin1', at + 3, at + 14) === 'NETSCAPE2.0') {
        summary.repeat = bytes.readUInt16LE(at + 16)
      }
      at = skipSubBlocks(at + 2)
    } else {
      throw new Error(`Unexpected GIF block ${bytes[at]} at byte ${at} of ${bytes.length}`)
    }
  }
  if (at !== bytes.length - 1) throw new Error('Bytes follow the end of the GIF')
  return summary
}
