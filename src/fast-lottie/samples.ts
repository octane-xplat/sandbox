export const rendererRevision = '543c31ccab46a3202ddf13c11975fff7f8dd2d31'

export const samples = [
  { id: 'heart', title: 'Airbnb heart', source: 'Airbnb Lottie for Android', format: 'JSON', file: 'airbnb-heart.json', frames: 116 },
  { id: 'wave', title: 'Google wave', source: 'Google Animated Noto Emoji', format: 'JSON', file: 'google-wave.json', frames: 74 },
  { id: 'sticker-1', title: 'Telegram sticker 1', source: 'Telegram Stickers Import sample', format: 'TGS', file: 'telegram-sticker1.tgs', frames: 145 },
  { id: 'sticker-2', title: 'Telegram sticker 2', source: 'Telegram Stickers Import sample', format: 'TGS', file: 'telegram-sticker2.tgs', frames: 180 },
] as const

export type Sample = (typeof samples)[number]

export type PlayerStatus = 'loading' | 'ready' | 'finished' | 'unavailable' | 'error'

export interface PlayerProps {
  sample: Sample
  sceneLabel?: string
  playing: boolean
  loop: boolean
  onStatus: (status: PlayerStatus) => void
}

// The four pinned compositions all start at zero and are authored at 60 fps.
export const sourceFps = 60
export const protocolVersion = 5
