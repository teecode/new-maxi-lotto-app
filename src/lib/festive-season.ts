// Seasonal theming for the landing page, every year, on Lagos time:
//   15–31 December  Christmas ("Season's Greetings"), with a countdown to midnight on the 31st
//   1–10 January    Happy New Year
// Nothing here names a year: the dates come from the clock, so it comes back on its own.

/** WAT is UTC+1 all year round (Nigeria has no daylight saving). */
const LAGOS_OFFSET_MS = 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

export type FestiveTheme = 'christmas' | 'new-year'

export type FestivePhase =
  | 'advent' // 15–23 Dec
  | 'christmas-eve' // 24 Dec
  | 'christmas-day' // 25 Dec
  | 'boxing-day' // 26 Dec
  | 'season' // 27–30 Dec
  | 'new-years-eve' // 31 Dec
  | 'new-years-day' // 1 Jan
  | 'new-year' // 2–10 Jan

export interface FestiveSeason {
  theme: FestiveTheme
  phase: FestivePhase
  /** The year being welcomed: next year in December, this year in January. */
  year: number
  eyebrow: string
  title: string
  message: string
  /** A short line such as "Christmas in 6 days"; null when there is nothing to count. */
  chip: string | null
  /** On New Year's Eve: the moment (ms since epoch) Lagos reaches midnight. */
  countdownTo: number | null
}

interface LagosDate {
  year: number
  /** 1–12 */
  month: number
  day: number
}

export function lagosDate(now: Date): LagosDate {
  const lagos = new Date(now.getTime() + LAGOS_OFFSET_MS)
  return { year: lagos.getUTCFullYear(), month: lagos.getUTCMonth() + 1, day: lagos.getUTCDate() }
}

/** Milliseconds until the next midnight in Lagos, when the phase can change. */
export function msToNextLagosMidnight(now: Date): number {
  const lagosMs = now.getTime() + LAGOS_OFFSET_MS
  return DAY_MS - (((lagosMs % DAY_MS) + DAY_MS) % DAY_MS)
}

/** When Lagos reaches 1 January of `year`, in ms since epoch. */
function lagosNewYearAt(year: number): number {
  return Date.UTC(year, 0, 1) - LAGOS_OFFSET_MS
}

const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`

export function getFestiveSeason(now: Date = new Date()): FestiveSeason | null {
  const { year, month, day } = lagosDate(now)

  if (month === 12 && day >= 15) {
    const next = year + 1
    const base = { theme: 'christmas' as const, year: next, countdownTo: null }
    if (day <= 23)
      return {
        ...base,
        phase: 'advent',
        eyebrow: "Season's Greetings",
        title: 'Merry Christmas from MaxiLotto',
        message: 'Wishing you and your family joy, peace and lucky numbers this festive season.',
        chip: `Christmas in ${days(25 - day)}`,
      }
    if (day === 24)
      return {
        ...base,
        phase: 'christmas-eve',
        eyebrow: 'Christmas Eve',
        title: 'Christmas is almost here!',
        message: 'From all of us at MaxiLotto, have a joyful Christmas Eve with the people you love.',
        chip: 'Christmas is tomorrow',
      }
    if (day === 25)
      return {
        ...base,
        phase: 'christmas-day',
        eyebrow: 'Christmas Day',
        title: 'Merry Christmas!',
        message: 'Joy, peace and good fortune to you and your family today and always.',
        chip: null,
      }
    if (day === 26)
      return {
        ...base,
        phase: 'boxing-day',
        eyebrow: 'Boxing Day',
        title: 'Happy Boxing Day!',
        message: 'Still celebrating? So are we. Thank you for being part of the MaxiLotto family this year.',
        chip: `${next} in ${days(32 - day)}`,
      }
    if (day <= 30)
      return {
        ...base,
        phase: 'season',
        eyebrow: "Season's Greetings",
        title: `Here's to a bright ${next}`,
        message: `Thank you for playing with us this year. Wishing you a happy and prosperous ${next}.`,
        chip: `${next} in ${days(32 - day)}`,
      }
    return {
      ...base,
      phase: 'new-years-eve',
      eyebrow: "New Year's Eve",
      title: `Goodbye ${year}, hello ${next}!`,
      message: 'Thank you for an amazing year with MaxiLotto. Count down to midnight with us.',
      chip: null,
      countdownTo: lagosNewYearAt(next),
    }
  }

  if (month === 1 && day <= 10) {
    const base = { theme: 'new-year' as const, year, chip: null, countdownTo: null }
    if (day === 1)
      return {
        ...base,
        phase: 'new-years-day',
        eyebrow: "New Year's Day",
        title: `Happy New Year ${year}!`,
        message: `A fresh year and fresh numbers. Wishing you good health, happiness and prosperity in ${year}.`,
      }
    return {
      ...base,
      phase: 'new-year',
      eyebrow: 'Happy New Year',
      title: `Happy New Year ${year}!`,
      message: `Wishing you good health, happiness and prosperity all year long. Thank you for starting ${year} with MaxiLotto.`,
    }
  }

  return null
}

/**
 * `?festive=MM-DD` shows the landing page as it looks on that date (Lagos), at the current time of
 * day, so a theme can be checked before its dates come round; `?festive=off` hides it.
 * Returns undefined when the address does not ask for a preview.
 */
export function festivePreview(search: string, now: Date = new Date()): Date | null | undefined {
  const value = new URLSearchParams(search).get('festive')
  if (value === null) return undefined
  if (value === 'off') return null
  const match = /^(\d{1,2})-(\d{1,2})$/.exec(value.trim())
  if (!match) return undefined
  const month = Number(match[1])
  const day = Number(match[2])
  if (month < 1 || month > 12 || day < 1 || day > 31) return undefined
  const { year } = lagosDate(now)
  const timeOfDay = DAY_MS - msToNextLagosMidnight(now)
  // A January date previewed in December means the coming January, so "the year being welcomed" is right.
  const previewYear = month === 1 && lagosDate(now).month === 12 ? year + 1 : year
  return new Date(Date.UTC(previewYear, month - 1, day) - LAGOS_OFFSET_MS + timeOfDay)
}

/** hh:mm:ss (or mm:ss in the last hour) until `target`. */
export function formatCountdown(msLeft: number): string {
  const total = Math.max(0, Math.ceil(msLeft / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`
}
