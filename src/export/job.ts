export interface ExportOptions {
  /** Aborting stops the work at once and rejects the job. */
  signal: AbortSignal
  /** Called with the share finished, from 0 to 1. */
  onProgress: (progress: number) => void
}

/** Makes one file. Every export format is one of these. */
export type ExportJob = (options: ExportOptions) => Promise<Blob>
