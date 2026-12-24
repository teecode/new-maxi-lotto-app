import { describe, expect, it } from 'vitest'
import { festivePreview, formatCountdown, getFestiveSeason, msToNextLagosMidnight } from './festive-season'

// Lagos is UTC+1, so Lagos midnight on a date is 23:00 UTC the day before.
const at = (iso: string) => new Date(iso)

describe('getFestiveSeason', () => {
  it('starts at Lagos midnight on 15 December, not UTC midnight', () => {
    expect(getFestiveSeason(at('2026-12-14T22:59:59Z'))).toBeNull()
    const first = getFestiveSeason(at('2026-12-14T23:00:00Z'))
    expect(first).toMatchObject({ theme: 'christmas', phase: 'advent', year: 2027, chip: 'Christmas in 10 days' })
  })

  it('counts down to Christmas and changes its words on the 24th, 25th and 26th', () => {
    expect(getFestiveSeason(at('2026-12-23T12:00:00Z'))?.chip).toBe('Christmas in 2 days')
    expect(getFestiveSeason(at('2026-12-24T12:00:00Z'))).toMatchObject({ phase: 'christmas-eve', chip: 'Christmas is tomorrow' })
    expect(getFestiveSeason(at('2026-12-25T12:00:00Z'))).toMatchObject({ phase: 'christmas-day', title: 'Merry Christmas!', chip: null })
    expect(getFestiveSeason(at('2026-12-26T12:00:00Z'))).toMatchObject({ phase: 'boxing-day', chip: '2027 in 6 days' })
    expect(getFestiveSeason(at('2026-12-30T12:00:00Z'))).toMatchObject({ phase: 'season', chip: '2027 in 2 days' })
  })

  it("counts to Lagos midnight on New Year's Eve, then switches to the New Year theme", () => {
    const eve = getFestiveSeason(at('2026-12-31T12:00:00Z'))
    expect(eve).toMatchObject({ theme: 'christmas', phase: 'new-years-eve', title: 'Goodbye 2026, hello 2027!' })
    expect(eve?.countdownTo).toBe(Date.parse('2026-12-31T23:00:00Z'))

    expect(getFestiveSeason(at('2026-12-31T22:59:59Z'))?.phase).toBe('new-years-eve')
    expect(getFestiveSeason(at('2026-12-31T23:00:00Z'))).toMatchObject({
      theme: 'new-year',
      phase: 'new-years-day',
      year: 2027,
      title: 'Happy New Year 2027!',
      countdownTo: null,
    })
  })

  it('keeps the New Year theme to the end of 10 January (Lagos) and then stops', () => {
    expect(getFestiveSeason(at('2027-01-02T08:00:00Z'))?.phase).toBe('new-year')
    expect(getFestiveSeason(at('2027-01-10T22:59:59Z'))?.theme).toBe('new-year')
    expect(getFestiveSeason(at('2027-01-10T23:00:00Z'))).toBeNull()
  })

  it('is off the rest of the year, and comes back every year by itself', () => {
    for (const iso of ['2026-11-30T12:00:00Z', '2027-02-14T12:00:00Z', '2027-07-01T12:00:00Z', '2027-12-14T12:00:00Z'])
      expect(getFestiveSeason(at(iso))).toBeNull()
    expect(getFestiveSeason(at('2031-12-20T12:00:00Z'))).toMatchObject({ theme: 'christmas', year: 2032 })
    expect(getFestiveSeason(at('2032-01-05T12:00:00Z'))).toMatchObject({ theme: 'new-year', year: 2032 })
  })
})

describe('msToNextLagosMidnight', () => {
  it('measures to midnight in Lagos', () => {
    expect(msToNextLagosMidnight(at('2026-12-24T22:59:00Z'))).toBe(60_000)
    expect(msToNextLagosMidnight(at('2026-12-24T23:00:00Z'))).toBe(24 * 3600 * 1000)
  })
})

describe('festivePreview', () => {
  const now = at('2026-12-24T09:30:00Z') // 10:30 in Lagos

  it('ignores addresses without the switch, and turns the theme off with ?festive=off', () => {
    expect(festivePreview('', now)).toBeUndefined()
    expect(festivePreview('?code=123', now)).toBeUndefined()
    expect(festivePreview('?festive=off', now)).toBeNull()
    expect(festivePreview('?festive=13-40', now)).toBeUndefined()
    expect(festivePreview('?festive=tomorrow', now)).toBeUndefined()
  })

  it('moves to that Lagos date at the same time of day; a January date in December means the coming January', () => {
    expect(festivePreview('?festive=12-31', now)?.toISOString()).toBe('2026-12-31T09:30:00.000Z')
    expect(festivePreview('?festive=01-05', now)?.toISOString()).toBe('2027-01-05T09:30:00.000Z')
    expect(getFestiveSeason(festivePreview('?festive=01-05', now)!)).toMatchObject({ theme: 'new-year', year: 2027 })
  })
})

describe('formatCountdown', () => {
  it('shows hours only while there are any', () => {
    expect(formatCountdown(3_661_000)).toBe('01:01:01')
    expect(formatCountdown(59_500)).toBe('01:00')
    expect(formatCountdown(-5)).toBe('00:00')
  })
})
