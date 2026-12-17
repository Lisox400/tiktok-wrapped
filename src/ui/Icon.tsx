/** Petites icônes SVG au trait, dessinées à la main pour rester dans le style. */
const PATHS = {
  'arrow-left': 'M15 5l-7 7 7 7',
  'arrow-right': 'M9 5l7 7-7 7',
  close: 'M6 6l12 12M18 6L6 18',
  play: 'M8 5.5v13l10-6.5z',
  pause: 'M8 5v14M16 5v14',
  download: 'M12 4v11m0 0l-5-5m5 5l5-5M5 20h14',
  share: 'M12 15V4m0 0L7.5 8.5M12 4l4.5 4.5M6 12v7h12v-7',
  replay: 'M4 12a8 8 0 1 0 2.5-5.8M4 4v4.5h4.5',
  upload: 'M12 20V9m0 0l-5 5m5-5l5 5M5 4h14',
  lock: 'M7 11V8a5 5 0 0 1 10 0v3M5.5 11h13v9.5h-13z',
  file: 'M7 3h7l5 5v13H7zM14 3v5h5',
  sparkle: 'M12 3v6m0 6v6M3 12h6m6 0h6',
} as const

export type IconName = keyof typeof PATHS

export function Icon({ name, className }: { name: IconName; className?: string }) {
  const filled = name === 'play'
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      aria-hidden="true"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={PATHS[name]} />
    </svg>
  )
}
