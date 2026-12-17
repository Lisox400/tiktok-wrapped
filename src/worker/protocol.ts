import type { ExportErrorCode } from '../core/load'
import type { ParsedExport } from '../core/types'

export type LoadStage = 'read' | 'unzip' | 'parse'

export interface WorkerRequest {
  file: File
}

export type WorkerResponse =
  | { type: 'progress'; stage: LoadStage; value: number }
  | { type: 'done'; parsed: ParsedExport }
  | { type: 'error'; code: ExportErrorCode | 'unknown'; detail?: string }
