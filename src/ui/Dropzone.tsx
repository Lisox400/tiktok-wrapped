/** Zone de dépôt du fichier d'export (.zip ou .json), utilisable au clavier. */
import { useRef, useState } from 'react'
import { Icon } from './Icon'

export function Dropzone({ onFile }: { onFile: (file: File) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)

  return (
    <div
      className={`dropzone${over ? ' is-over' : ''}`}
      onDragEnter={(e) => {
        e.preventDefault()
        setOver(true)
      }}
      onDragOver={(e) => {
        e.preventDefault()
        e.dataTransfer.dropEffect = 'copy'
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false)
      }}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        const file = e.dataTransfer.files[0]
        if (file) onFile(file)
      }}
    >
      <input
        ref={input}
        id="export-file"
        type="file"
        accept=".zip,.json,application/zip,application/json"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) onFile(file)
          e.target.value = ''
        }}
      />
      <span className="dropzone__icon" aria-hidden="true">
        <Icon name="upload" />
      </span>
      <label htmlFor="export-file" className="dropzone__label">
        <span className="dropzone__cta">Choisir mon export</span>
        <span className="dropzone__sub">
          ou glisse ici le <strong>.zip</strong> ou le <strong>.json</strong> de TikTok
        </span>
      </label>
    </div>
  )
}
