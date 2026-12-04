import { beforeEach, describe, expect, it, vi } from 'vitest'

const get = vi.fn()
vi.mock('@/utils/apiClient', () => ({ default: { get: (...args: unknown[]) => get(...args) } }))

import {
	SUREBALLS_CLIENT_CLOSE_MARGIN_MS,
	binomial,
	fetchSureballHistory,
	fetchSureballRound,
	fetchSureballRules,
	fetchSureballState,
	fetchSureballTime,
	getSureballColour,
	lagosTimeToMs,
	roundEndMs,
	roundRevealMs,
	sureballPossibleWin,
	type SureballRoundSummaryDto,
} from './SureballService'

describe('Sure Balls colours', () => {
	it('gives every ball the colour the server uses: ball b is colour ((b - 1) % 8) + 1', () => {
		expect(getSureballColour(1).name).toBe('Red')
		expect(getSureballColour(9).name).toBe('Red')
		expect(getSureballColour(8).name).toBe('Black')
		expect(getSureballColour(48).name).toBe('Black')
		expect(getSureballColour(35).id).toBe(3)
	})

	it('falls back to the first colour for a ball outside 1-48', () => {
		expect(getSureballColour(0).id).toBe(1)
		expect(getSureballColour(-5).id).toBe(1)
	})
})

describe('binomial', () => {
	it('counts the lines of a system bet as the server does', () => {
		expect([6, 7, 8, 9, 10].map((n) => binomial(n, 6))).toEqual([1, 7, 28, 84, 210])
	})

	it('is zero for impossible choices and one for the trivial ones', () => {
		expect(binomial(5, 6)).toBe(0)
		expect(binomial(5, -1)).toBe(0)
		expect(binomial(9, 0)).toBe(1)
		expect(binomial(9, 9)).toBe(1)
	})
})

describe('round times', () => {
	it('reads a zone-less server time as Lagos time (UTC+01:00, no daylight saving)', () => {
		expect(lagosTimeToMs('2026-12-01T10:00:00')).toBe(Date.UTC(2026, 11, 1, 9, 0, 0))
		expect(lagosTimeToMs('2026-12-01T10:00:00Z')).toBe(Date.UTC(2026, 11, 1, 10, 0, 0))
		expect(lagosTimeToMs('2026-12-01T10:00:00+02:00')).toBe(Date.UTC(2026, 11, 1, 8, 0, 0))
	})

	it('gives 0 for a missing or unreadable time', () => {
		expect(lagosTimeToMs(undefined)).toBe(0)
		expect(lagosTimeToMs(null)).toBe(0)
		expect(lagosTimeToMs('')).toBe(0)
		expect(lagosTimeToMs('not a date')).toBe(0)
	})

	const round = (over: Partial<SureballRoundSummaryDto>) => over as SureballRoundSummaryDto

	it('prefers the Unix-millisecond fields and falls back to the strings', () => {
		expect(roundEndMs(round({ endUnixMs: 42, endDatetime: '2026-12-01T10:00:00' }))).toBe(42)
		expect(roundEndMs(round({ endDatetime: '2026-12-01T10:00:00' }))).toBe(Date.UTC(2026, 11, 1, 9, 0, 0))
		expect(roundRevealMs(round({ revealAtUnixMs: 7 }))).toBe(7)
		expect(roundRevealMs(round({ revealAt: '2026-12-01T10:00:30' }))).toBe(Date.UTC(2026, 11, 1, 9, 0, 30))
		expect(roundEndMs(null)).toBe(0)
		expect(roundRevealMs(undefined)).toBe(0)
	})

	it('stops selling five seconds before the server closes the round', () => {
		expect(SUREBALLS_CLIENT_CLOSE_MARGIN_MS).toBe(5000)
	})
})

describe('Sure Balls API calls', () => {
	beforeEach(() => {
		get.mockReset()
		get.mockResolvedValue({ data: { ok: true } })
	})

	it('reads each endpoint and returns its body', async () => {
		await expect(fetchSureballTime()).resolves.toEqual({ ok: true })
		await expect(fetchSureballRules()).resolves.toEqual({ ok: true })
		await expect(fetchSureballState()).resolves.toEqual({ ok: true })
		expect(get.mock.calls.map((c) => c[0])).toEqual(['v1/sureballs/time', 'v1/sureballs/rules', 'v1/sureballs/state'])
	})

	it('escapes the round code and leaves an empty date out of the history query', async () => {
		await fetchSureballRound('SUREBALLS-01-12-2026/037')
		expect(get).toHaveBeenLastCalledWith('v1/sureballs/round/SUREBALLS-01-12-2026%2F037')

		await fetchSureballHistory()
		expect(get).toHaveBeenLastCalledWith('v1/sureballs/history', { params: { page: 1, pageSize: 15, date: undefined } })
		await fetchSureballHistory(2, 30, '2026-12-01')
		expect(get).toHaveBeenLastCalledWith('v1/sureballs/history', { params: { page: 2, pageSize: 30, date: '2026-12-01' } })
	})
})

describe('sureballPossibleWin', () => {
	const paytable = [
		{ position: 6, multiplier: 10000 },
		{ position: 7, multiplier: 7500 },
		{ position: 8, multiplier: 5000 },
		{ position: 9, multiplier: 2500 },
		{ position: 10, multiplier: 1000 },
	]

	it('prints the same possible win as the server ticket (base best case, no clover or Yellow Screen)', () => {
		// The design's table: 6 -> 10,000x, 7 -> 55,000x, 8 -> 160,000x, 9 -> 300,000x, 10 -> 426,000x
		expect([6, 7, 8, 9, 10].map((n) => sureballPossibleWin('numbers', 1, { pickedCount: n, paytable }))).toEqual([
			10000, 55000, 160000, 300000, 426000,
		])
		expect(sureballPossibleWin('numbers', 100, { pickedCount: 6, paytable, maxPayout: 2_000_000 })).toBe(1_000_000)
	})

	it('caps at the payout cap and prices colour and side markets', () => {
		expect(sureballPossibleWin('numbers', 500, { pickedCount: 7, paytable, maxPayout: 2_000_000 })).toBe(2_000_000)
		expect(sureballPossibleWin('colour', 50, { paytable, maxPayout: 2_000_000 })).toBe(500_000)
		expect(sureballPossibleWin('side', 100, { sideMultiplier: 1.7, maxPayout: 2_000_000 })).toBeCloseTo(170)
		expect(sureballPossibleWin('numbers', 100, { pickedCount: 5, paytable })).toBe(0)
	})
})
