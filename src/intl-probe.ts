import { intlFormatDistance } from 'date-fns'

export const locale = 'en'
export const createdAt = new Date('2026-11-25T12:00:00.000Z')
const observedAt = new Date('2026-11-28T12:00:00.000Z')
export const days = (createdAt.getTime() - observedAt.getTime()) / 86_400_000
export const dateOptions = { dateStyle: 'medium', timeZone: 'UTC' } as const
const relativeOptions = { style: 'narrow', numeric: 'always' } as const

export function measure(format: () => string) {
  try {
    return format()
  } catch (error) {
    return error instanceof Error ? error.toString() : String(error)
  }
}

export function sampleIntl() {
  return {
    'typeof Intl': typeof Intl,
    'typeof RelativeTimeFormat': typeof globalThis.Intl?.RelativeTimeFormat,
    'RelativeTimeFormat': measure(() =>
      new Intl.RelativeTimeFormat(locale, relativeOptions).format(days, 'day'),
    ),
    'date-fns': measure(() =>
      intlFormatDistance(createdAt, observedAt, { locale, ...relativeOptions }),
    ),
    'DateTimeFormat': measure(() => new Intl.DateTimeFormat(locale, dateOptions).format(createdAt)),
    'NumberFormat': measure(() => new Intl.NumberFormat(locale).format(1234)),
  }
}
