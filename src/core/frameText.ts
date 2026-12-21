import type { AsciiFrame } from './types'

/**
 * The ASCII Frame as plain text, one line per row.
 * Spaces at the end of a row are dropped: they are invisible, and make long lines wrap when pasted.
 */
export function frameText({ columns, rows, characters }: AsciiFrame): string {
  return Array.from({ length: rows }, (_, row) =>
    characters
      .slice(row * columns, (row + 1) * columns)
      .join('')
      .replace(/ +$/, ''),
  ).join('\n')
}
