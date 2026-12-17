/**
 * Worker de chargement : lecture du fichier (FileReader), extraction du zip
 * et parsing, hors du thread principal pour garder l'interface fluide.
 * Rien n'est envoyé sur le réseau (et la CSP connect-src 'none' l'interdit).
 */
import { ExportError, extractExportJson } from '../core/load'
import { isEmptyExport, parseExport } from '../core/parser'
import type { WorkerRequest, WorkerResponse } from './protocol'

// Typé avec la lib DOM (partagée avec le reste de l'app) : dans un worker,
// self.postMessage(msg) envoie au thread principal.
const post = (msg: WorkerResponse) => self.postMessage(msg)

function readFile(file: File): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onprogress = (e) => {
      if (e.lengthComputable) post({ type: 'progress', stage: 'read', value: e.loaded / e.total })
    }
    reader.onload = () => resolve(reader.result as ArrayBuffer)
    reader.onerror = () => reject(reader.error)
    reader.readAsArrayBuffer(file)
  })
}

self.onmessage = async (e: MessageEvent<WorkerRequest>) => {
  const { file } = e.data
  try {
    const buffer = await readFile(file)
    post({ type: 'progress', stage: 'read', value: 1 })
    const json = await extractExportJson(new Uint8Array(buffer), file.name, (value) =>
      post({ type: 'progress', stage: 'unzip', value }),
    )
    post({ type: 'progress', stage: 'parse', value: 0 })
    const parsed = parseExport(json)
    if (isEmptyExport(parsed)) throw new ExportError('not-tiktok')
    post({ type: 'progress', stage: 'parse', value: 1 })
    post({ type: 'done', parsed })
  } catch (err) {
    post({
      type: 'error',
      code: err instanceof ExportError ? err.code : 'unknown',
      detail: err instanceof Error ? err.message : String(err),
    })
  }
}
