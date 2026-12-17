/**
 * Extraction du JSON depuis le fichier déposé (.zip ou .json).
 * Travaille sur des octets déjà lus : la lecture du fichier (FileReader) est
 * faite côté UI. Aucune donnée ne quitte la mémoire du navigateur.
 */
import JSZip from 'jszip'

export type ExportErrorCode =
  | 'txt-format' // export demandé au format TXT au lieu de JSON
  | 'no-json' // zip sans fichier JSON
  | 'invalid-json' // JSON illisible
  | 'not-tiktok' // JSON valide mais sans données TikTok reconnaissables
  | 'unsupported-file' // ni .zip ni .json
  | 'corrupt-zip'

export class ExportError extends Error {
  readonly code: ExportErrorCode
  constructor(code: ExportErrorCode, message?: string) {
    super(message ?? code)
    this.name = 'ExportError'
    this.code = code
  }
}

/** Callback de progression, valeur entre 0 et 1. */
export type Progress = (fraction: number) => void

const ZIP_MAGIC = [0x50, 0x4b, 0x03, 0x04]

function isZip(bytes: Uint8Array): boolean {
  return ZIP_MAGIC.every((b, i) => bytes[i] === b)
}

/**
 * Transforme les octets d'un fichier d'export en objet JSON.
 * @param name nom du fichier, pour les messages d'erreur (extension .txt…)
 */
export async function extractExportJson(
  bytes: Uint8Array,
  name: string,
  onProgress: Progress = () => {},
): Promise<unknown> {
  const lower = name.toLowerCase()

  if (isZip(bytes)) {
    let zip: JSZip
    try {
      zip = await JSZip.loadAsync(bytes)
    } catch {
      throw new ExportError('corrupt-zip')
    }
    const files = Object.values(zip.files).filter((f) => !f.dir)
    const jsons = files.filter((f) => f.name.toLowerCase().endsWith('.json'))
    if (jsons.length === 0) {
      const hasTxt = files.some((f) => f.name.toLowerCase().endsWith('.txt'))
      throw new ExportError(hasTxt ? 'txt-format' : 'no-json')
    }
    // L'export "Toutes les données" contient un seul gros user_data*.json :
    // on privilégie ce nom s'il y a plusieurs fichiers JSON.
    jsons.sort((a, b) => Number(/user_data/i.test(b.name)) - Number(/user_data/i.test(a.name)))
    const text = await jsons[0].async('string', (meta) => onProgress(meta.percent / 100))
    onProgress(1)
    return parseJsonText(text)
  }

  if (lower.endsWith('.txt')) throw new ExportError('txt-format')

  const text = new TextDecoder('utf-8').decode(bytes)
  const trimmed = text.trimStart()
  if (lower.endsWith('.json') || trimmed.startsWith('{') || trimmed.startsWith('[')) {
    onProgress(1)
    return parseJsonText(text)
  }
  throw new ExportError('unsupported-file')
}

function parseJsonText(text: string): unknown {
  try {
    // Retire un éventuel BOM UTF-8.
    return JSON.parse(text.charCodeAt(0) === 0xfeff ? text.slice(1) : text)
  } catch {
    throw new ExportError('invalid-json')
  }
}
