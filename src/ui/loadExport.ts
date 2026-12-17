import type { ParsedExport } from '../core/types'
import type { LoadStage, WorkerResponse } from '../worker/protocol'
import type { ExportErrorCode } from '../core/load'

export class LoadError extends Error {
  readonly code: ExportErrorCode | 'unknown'
  constructor(code: ExportErrorCode | 'unknown', detail?: string) {
    super(detail ?? code)
    this.code = code
  }
}

/** Poids de chaque étape dans la barre de progression globale. */
const STAGES: Record<LoadStage, [number, number]> = {
  read: [0, 0.4],
  unzip: [0.4, 0.88],
  parse: [0.88, 1],
}

const spawn = () =>
  new Worker(new URL('../worker/load.worker.ts', import.meta.url), { type: 'module' })

let warm: Worker | null = null

/**
 * Démarre un worker dès l'ouverture de la page : son script est ainsi déjà
 * téléchargé, et le site fonctionne même si l'on coupe le réseau ensuite.
 */
export function prewarmWorker(): void {
  warm ??= spawn()
}

/**
 * Charge un fichier d'export dans un Web Worker.
 * @param onProgress progression globale 0-1 et étape en cours
 */
export function loadExport(
  file: File,
  onProgress: (value: number, stage: LoadStage) => void,
): { promise: Promise<ParsedExport>; cancel: () => void } {
  const worker = warm ?? spawn()
  warm = null
  const promise = new Promise<ParsedExport>((resolve, reject) => {
    worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
      const msg = e.data
      if (msg.type === 'progress') {
        const [from, to] = STAGES[msg.stage]
        onProgress(from + (to - from) * msg.value, msg.stage)
      } else if (msg.type === 'done') {
        worker.terminate()
        resolve(msg.parsed)
      } else {
        worker.terminate()
        reject(new LoadError(msg.code, msg.detail))
      }
    }
    worker.onerror = (e) => {
      worker.terminate()
      reject(new LoadError('unknown', e.message))
    }
    worker.postMessage({ file })
  })
  return { promise, cancel: () => worker.terminate() }
}
