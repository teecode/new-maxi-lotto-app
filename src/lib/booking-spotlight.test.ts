import { describe, expect, it } from 'vitest';
import {
	avatarLetter,
	closesInText,
	compactNaira,
	isJustBooked,
	lagosDayTime,
	minutesLeft,
	payoutMultiple,
	playerName,
} from './booking-spotlight';

// 2026-12-23 12:00 in Lagos (UTC+1, no daylight saving)
const NOON_LAGOS = Date.parse('2026-12-23T11:00:00Z');

describe('booking spotlight helpers', () => {
	it('shortens naira amounts for the ticker', () => {
		expect(compactNaira(850)).toBe('₦850');
		expect(compactNaira(72_000)).toBe('₦72K');
		expect(compactNaira(1_250_000)).toBe('₦1.3M');
		expect(compactNaira(0)).toBe('₦0');
		expect(compactNaira(Number.NaN)).toBe('₦0');
	});

	it('shows how many times the stake a booking would have paid', () => {
		expect(payoutMultiple(100, 24_000)).toBe('240×');
		expect(payoutMultiple(100, 1_250)).toBe('13×');
		expect(payoutMultiple(100, 150)).toBe('1.5×');
		expect(payoutMultiple(100, 200)).toBe('2×');
		expect(payoutMultiple(50, 1_200_000)).toBe('24,000×');
		expect(payoutMultiple(0, 500)).toBe('');
		expect(payoutMultiple(100, 0)).toBe('');
	});

	it('counts down to the draw closing', () => {
		expect(closesInText('2026-12-23T11:04:30Z', NOON_LAGOS)).toBe('Closes in 4 min');
		expect(closesInText('2026-12-23T12:20:00Z', NOON_LAGOS)).toBe('Closes in 1h 20m');
		expect(closesInText('2026-12-23T11:00:30Z', NOON_LAGOS)).toBe('Closing now');
		expect(closesInText('2026-12-23T10:59:00Z', NOON_LAGOS)).toBe('Closed');
		expect(closesInText('not a date', NOON_LAGOS)).toBe('Closed');
		expect(closesInText('2026-12-25T18:45:00Z', NOON_LAGOS)).toBe('Closes Fri 25 Dec, 7:45 PM');
		expect(minutesLeft('2026-12-23T11:30:00Z', NOON_LAGOS)).toBe(30);
		expect(minutesLeft('2026-12-23T10:30:00Z', NOON_LAGOS)).toBe(-30);
	});

	it('names days in Lagos time, whatever the browser zone', () => {
		expect(lagosDayTime('2026-12-23T18:45:00Z', NOON_LAGOS)).toBe('Today, 7:45 PM');
		// 23:30 UTC on the 22nd is 00:30 on the 23rd in Lagos
		expect(lagosDayTime('2026-12-22T23:30:00Z', NOON_LAGOS)).toBe('Today, 12:30 AM');
		expect(lagosDayTime('2026-12-22T08:00:00Z', NOON_LAGOS)).toBe('Yesterday, 9:00 AM');
		expect(lagosDayTime('2026-12-24T08:00:00Z', NOON_LAGOS)).toBe('Tomorrow, 9:00 AM');
		expect(lagosDayTime('2026-12-21T18:45:00Z', NOON_LAGOS)).toBe('Mon 21 Dec, 7:45 PM');
	});

	it('marks bookings made in the last few minutes', () => {
		expect(isJustBooked('2026-12-23T10:57:00Z', NOON_LAGOS)).toBe(true);
		expect(isJustBooked('2026-12-23T10:50:00Z', NOON_LAGOS)).toBe(false);
		expect(isJustBooked('2026-12-23T11:00:20Z', NOON_LAGOS)).toBe(true); // a clock a little behind the server
		expect(isJustBooked('garbage', NOON_LAGOS)).toBe(false);
	});

	it('names anonymous bookings', () => {
		expect(playerName(null)).toBe('Anonymous');
		expect(playerName('  ')).toBe('Anonymous');
		expect(playerName('ki***ee')).toBe('ki***ee');
		expect(avatarLetter('ki***ee')).toBe('K');
		expect(avatarLetter('080****4567')).toBe('');
		expect(avatarLetter(null)).toBe('');
	});
});
