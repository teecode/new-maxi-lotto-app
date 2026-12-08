import { describe, expect, it } from 'vitest'
import { closesInLabel, drawClockLabel, drawDayLabel, gameTimeMs } from './game-time'

// The API's local time format
const at = (d: Date) => {
  const h = d.getHours()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${h % 12 || 12}:${pad(d.getMinutes())}:${pad(d.getSeconds())} ${h < 12 ? 'AM' : 'PM'}`
}

const now = new Date(2026, 11, 8, 15, 0, 0).getTime()
const later = (minutes: number) => at(new Date(now + minutes * 60_000))

describe('draw time labels', () => {
  it('reads the API time', () => {
    expect(gameTimeMs('2026-12-08 4:27:28 PM')).toBe(new Date(2026, 11, 8, 16, 27, 28).getTime())
  })

  it('counts down to the close', () => {
    expect(closesInLabel(later(95), now)).toBe('1h 35m')
    expect(closesInLabel(later(8), now)).toBe('8m')
    expect(closesInLabel(later(0.5), now)).toBe('30s')
    expect(closesInLabel(later(60 * 24 + 90), now)).toBe('1d 1h')
  })

  it('has no countdown once the draw has closed', () => {
    expect(closesInLabel(later(-1), now)).toBeNull()
    expect(closesInLabel(later(0), now)).toBeNull()
  })

  it('names the day and the time', () => {
    expect(drawDayLabel(later(60), now)).toBe('Today')
    expect(drawDayLabel(later(60 * 12), now)).toBe('Tomorrow')
    expect(drawDayLabel('2026-12-10 3:19:00 PM', now)).toBe('Thu 10 Dec')
    expect(drawClockLabel('2026-12-08 4:27:28 PM')).toBe('4:27 PM')
  })
})
