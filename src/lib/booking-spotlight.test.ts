import { describe, expect, it } from 'vitest';
import type { BetType } from '@/types/game';
import type { BookedCode } from '@/types/booking';
import {
	avatarLetter,
	bookedCodeToAccumulator,
	bookedCodeToSlip,
	bookingCodeLink,
	bookingVerb,
	closesInText,
	handleOf,
	rankOf,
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

const betType = (betTypeID: number, code: string, nap: string, extra: Partial<BetType> = {}): BetType => ({
	betTypeID,
	nap,
	napDescription: code,
	code,
	description: code,
	groupCode: '',
	quickPlayCode: 0,
	winFactor: 240,
	minimumNumberOfBalls: 2,
	maximumNumberOfBalls: 2,
	minimumStake: 10,
	maximumStake: 50000,
	...extra,
});

const booked = (bets: BookedCode['bets'], extra: Partial<BookedCode> = {}): BookedCode => ({
	bookingCode: '10004116',
	dailyGameId: 42,
	gameName: 'MAXI MONDAY',
	isSureBalls: false,
	isOpen: true,
	closesAt: '2026-12-23T18:00:00Z',
	ticketType: 1,
	type: 'single',
	stake: 400,
	bets,
	...extra,
});

describe('loading a booking code onto the slip', () => {
	const types = [
		betType(2, '2 DIRECT', '2'),
		betType(30, 'AGAINST SINGLES', 'AGS', { minimumNumberOfBalls: 1, maximumNumberOfBalls: 10 }),
		betType(40, 'BANKER', 'BK', { minimumNumberOfBalls: 1, maximumNumberOfBalls: 1 }),
	];

	it('turns each bet back into what the slip holds, using today\'s bet types', () => {
		const { bets, skipped } = bookedCodeToSlip(
			booked([
				{ betTypeId: 2, bet1: [5, 15], bet2: [], stakePerLine: 200, lines: 1, winningType: 1, possibleWin: 48000 },
				{ betTypeId: 30, bet1: [7], bet2: [88, 90], stakePerLine: 100, lines: 2, winningType: 3, possibleWin: 12000 },
				{ betTypeId: 40, bet1: [9], bet2: [1, 90], stakePerLine: 10, lines: 89, winningType: 2, possibleWin: 2400 },
			]),
			types,
		);
		expect(skipped).toBe(0);
		expect(bets).toHaveLength(3);
		expect(bets[0]).toMatchObject({ selectedBalls: [5, 15], againstBalls: [], bankerBalls: [], stake: 200, amount: 200, numberOfLines: 1, maxWinning: 48000, winningType: 1 });
		expect(bets[0].betType.betTypeID).toBe(2);
		expect(bets[1]).toMatchObject({ selectedBalls: [7], againstBalls: [88, 90], stake: 200, amount: 100, numberOfLines: 2, winningType: 3 });
		expect(bets[2]).toMatchObject({ selectedBalls: [9], bankerBalls: [9], againstBalls: [], stake: 890, numberOfLines: 89, winningType: 2 });
	});

	it('leaves out bets whose bet type is no longer offered or that have no numbers', () => {
		const { bets, skipped } = bookedCodeToSlip(
			booked([
				{ betTypeId: 99, bet1: [1, 2], bet2: [], stakePerLine: 100, lines: 1, winningType: 1, possibleWin: 0 },
				{ betTypeId: 2, bet1: [], bet2: [], stakePerLine: 100, lines: 1, winningType: 1, possibleWin: 0 },
				{ betTypeId: 2, bet1: [3, 4], bet2: [], stakePerLine: 100, lines: 1, winningType: 0, possibleWin: 0 },
			]),
			types,
		);
		expect(skipped).toBe(2);
		expect(bets).toHaveLength(1);
		expect(bets[0].winningType).toBe(1);
	});

	it('gives an accumulator its legs, one stake and its draw set', () => {
		const accTypes = [betType(501, 'HI_LO', 'HL'), betType(502, 'OE', 'OE', { description: 'First ball odd' })];
		const result = bookedCodeToAccumulator(
			booked(
				[
					{ betTypeId: 501, bet1: [], bet2: [], stakePerLine: 300, lines: 1, winningType: 2, possibleWin: 0 },
					{ betTypeId: 502, bet1: [], bet2: [], stakePerLine: 300, lines: 1, winningType: 2, possibleWin: 0 },
					{ betTypeId: 777, bet1: [], bet2: [], stakePerLine: 300, lines: 1, winningType: 2, possibleWin: 0 },
					{ betTypeId: 501, bet1: [], bet2: [], stakePerLine: 300, lines: 1, winningType: 2, possibleWin: 0 },
				],
				{ type: 'accumulator', ticketType: 2, stake: 300 },
			),
			accTypes,
		);
		expect(result.legs.map((l) => l.betType.betTypeID)).toEqual([501, 502]);
		expect(result.legs[1].selectionName).toBe('First ball odd');
		expect(result).toMatchObject({ stake: 300, winningType: 2, skipped: 1 });
	});
});

describe('closing-soon feed words', () => {
	it('picks the same lively verb for a code every time', () => {
		expect(bookingVerb('10004116')).toBe(bookingVerb('10004116'));
		const verbs = new Set(['10004101', '10004102', '10004103', '10004104', '10004105'].map(bookingVerb));
		expect(verbs.size).toBeGreaterThan(1);
	});

	it('shows a handle, or Anonymous', () => {
		expect(handleOf('ki***ee')).toBe('@ki***ee');
		expect(handleOf(null)).toBe('Anonymous');
		expect(handleOf('  ')).toBe('Anonymous');
	});

	it('names every rank and falls back to the guest one', () => {
		expect(rankOf('king').label).toBe('King');
		expect(rankOf('hotHand').label).toBe('Hot Hand');
		expect(rankOf('guest').label).toBe('Mystery');
		expect(rankOf('nonsense').label).toBe('Mystery');
		expect(rankOf(null).label).toBe('Mystery');
	});

	it('links a code to the Play page', () => {
		expect(bookingCodeLink('10004116', 'https://maxilotto.ng')).toBe('https://maxilotto.ng/play?code=10004116');
	});
});
