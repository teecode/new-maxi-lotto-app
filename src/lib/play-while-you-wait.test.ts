import { describe, expect, it } from 'vitest';
import {
	adaptLottoBallsForSureballs,
	formatTimeUntilDraw,
	parseImportedSureballParam,
	shouldShowPlayWhileYouWait,
} from './play-while-you-wait';

describe('adaptLottoBallsForSureballs', () => {
	it('preserves valid 1..48 picks and wraps numbers above 48 cleanly into 6 distinct 1..48 numbers', () => {
		const res = adaptLottoBallsForSureballs([7, 19, 34, 68, 82], () => 0);
		expect(res.carriedOver).toEqual([7, 19, 34]);
		expect(res.finalSix).toHaveLength(6);
		expect(new Set(res.finalSix).size).toBe(6);
		expect(res.finalSix.every((n) => n >= 1 && n <= 48)).toBe(true);
		expect(res.finalSix).toEqual(expect.arrayContaining([7, 19, 34]));
	});

	it('avoids collisions when wrapping >48 picks that collide with existing <=48 numbers', () => {
		// 60 -> ((60-1)%48)+1 = 12, which is already in carriedOver
		const res = adaptLottoBallsForSureballs([12, 60], () => 0);
		expect(res.carriedOver).toEqual([12]);
		expect(res.adjustedFromHighBalls).toEqual([{ original: 60, mapped: 13 }]);
		expect(res.finalSix).toHaveLength(6);
		expect(new Set(res.finalSix).size).toBe(6);
	});
});

describe('shouldShowPlayWhileYouWait', () => {
	const now = new Date('2026-12-04T12:00:00+01:00').getTime();

	it('triggers when no recent prompt, user has not played Sure Balls in 24h, and draw is > 30m away', () => {
		expect(
			shouldShowPlayWhileYouWait({
				nowMs: now,
				drawEndTimeMs: now + 3 * 3600_000,
				lastShownAtMs: 0,
				lastPlayedSureballsAtMs: 0,
				dismissCount: 0,
			})
		).toBe(true);
	});

	it('suppresses when the 5/90 draw closes in 30 minutes or less', () => {
		expect(
			shouldShowPlayWhileYouWait({
				nowMs: now,
				drawEndTimeMs: now + 20 * 60_000,
				lastShownAtMs: 0,
				lastPlayedSureballsAtMs: 0,
				dismissCount: 0,
			})
		).toBe(false);
	});

	it('suppresses when user played Sure Balls in the last 24h', () => {
		expect(
			shouldShowPlayWhileYouWait({
				nowMs: now,
				drawEndTimeMs: now + 4 * 3600_000,
				lastShownAtMs: 0,
				lastPlayedSureballsAtMs: now - 4 * 3600_000,
				dismissCount: 0,
			})
		).toBe(false);
	});

	it('enforces 24h cooldown normally and 7d backoff after 3 dismissals', () => {
		expect(
			shouldShowPlayWhileYouWait({
				nowMs: now,
				drawEndTimeMs: now + 4 * 3600_000,
				lastShownAtMs: now - 12 * 3600_000,
				lastPlayedSureballsAtMs: 0,
				dismissCount: 1,
			})
		).toBe(false);

		expect(
			shouldShowPlayWhileYouWait({
				nowMs: now,
				drawEndTimeMs: now + 4 * 3600_000,
				lastShownAtMs: now - 48 * 3600_000,
				lastPlayedSureballsAtMs: 0,
				dismissCount: 3,
			})
		).toBe(false);

		expect(
			shouldShowPlayWhileYouWait({
				nowMs: now,
				drawEndTimeMs: now + 4 * 3600_000,
				lastShownAtMs: now - 8 * 24 * 3600_000,
				lastPlayedSureballsAtMs: 0,
				dismissCount: 3,
			})
		).toBe(true);
	});
});

describe('parseImportedSureballParam & formatTimeUntilDraw', () => {
	it('parses unique 1..48 integers up to 10 picks', () => {
		expect(parseImportedSureballParam('7, 49, 0, 7, 12, abc, 48')).toEqual([7, 12, 48]);
	});

	it('formats hours and minutes until Lagos draw close', () => {
		const now = Date.parse('2026-12-04T12:00:00+01:00');
		expect(formatTimeUntilDraw('2026-12-04T15:30:00', now)).toBe('3h 30m');
	});
});
