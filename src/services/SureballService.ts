import apiClient from '@/utils/apiClient';

export interface SureballTimeDto {
	serverTimeUtc: string;
	serverTimeLocal: string;
	unixTimeMs: number;
}

export interface SureballPaytableTierDto {
	position: number;
	multiplier: number;
}

export interface SureballColourDto {
	colourId: number;
	name: string;
	hex: string;
	balls: number[];
}

export interface SureballMarketDto {
	id: number;
	code: string;
	nap: string;
	description: string;
	groupCode?: string | null;
	quickPlayCode?: number | null;
	winFactor: number;
	minStake: number;
	maxStake: number;
	minBalls: number;
	maxBalls: number;
}

export interface SureballRulesDto {
	gameId: number;
	gameCode: string;
	gameName: string;
	gameType: number;
	/** False while the game is switched off: hide Sure Balls, the API refuses bets. */
	isEnabled?: boolean;
	/** Jackpot code length (4 to 6) for rounds made from now on. */
	jackpotCodeDigits?: number;
	roundMinutes: number;
	holdPercent: number;
	activePaytableVersion: number;
	cloverEnabled: boolean;
	extra5ProbPercent: number;
	yellowProbPercent: number;
	jackpotContributionPct: number;
	jackpotSeed: number;
	jackpotMinTicketStake: number;
	jackpotPoolAmount: number;
	minStakePerLine: number;
	maxStakePerLine: number;
	minTicketStake: number;
	maxTicketStake: number;
	maxPayout: number;
	drandOffsetSeconds: number;
	revealDelaySeconds: number;
	ballIntervalMs: number;
	paytable: SureballPaytableTierDto[];
	colours: SureballColourDto[];
	markets: SureballMarketDto[];
}

export interface SureballRoundSummaryDto {
	dailyGameId: number;
	roundNumber: number;
	roundCode: string;
	date: string;
	startDatetime: string;
	endDatetime: string;
	revealAt: string;
	drawCompletedAt?: string | null;
	/** The same moments as Unix ms: use these, the strings are Lagos wall-clock times with no zone. */
	startUnixMs?: number;
	endUnixMs?: number;
	revealAtUnixMs?: number;
	drawCompletedAtUnixMs?: number | null;
	jackpotCodeDigits?: number;
	phase: 'UPCOMING' | 'OPEN' | 'BETTING_CLOSED' | 'DRAWING' | 'SETTLED' | 'VOIDED' | string;
	paytableVersion: number;
	holdPercent: number;
	isActive: boolean;
	isValidated: boolean;
	hasResult: boolean;
	winningOrder: number[];
	extra5Balls: number[];
	cloverPositions: number[];
	isYellowScreen: boolean;
	isExtra5Triggered: boolean;
	jackpotCodeDrawn?: string | null;
	jackpotPoolAtDraw?: number | null;
	drandRound?: number | null;
	drandRandomness?: string | null;
	drandSignature?: string | null;
	source?: string | null;
	paytable?: Record<number, number> | null;
}

export interface SureballStateDto {
	serverTimeUtc: string;
	serverTimeLocal: string;
	unixTimeMs: number;
	/** False while the game is switched off: hide Sure Balls, the API refuses bets. */
	isEnabled?: boolean;
	jackpotPoolAmount: number;
	holdPercent: number;
	activePaytableVersion: number;
	ballIntervalMs: number;
	revealDelaySeconds: number;
	activeRound?: SureballRoundSummaryDto | null;
	nextRound?: SureballRoundSummaryDto | null;
	lastRevealedRound?: SureballRoundSummaryDto | null;
	recentRounds: SureballRoundSummaryDto[];
}

export interface SureballHistoryResponseDto {
	page: number;
	pageSize: number;
	totalCount: number;
	totalPages: number;
	items: SureballRoundSummaryDto[];
}

export const SUREBALL_COLOURS: Array<{ id: number; name: string; hex: string; dark: string }> = [
	{ id: 1, name: 'Red', hex: '#E53935', dark: '#8E1411' },
	{ id: 2, name: 'Green', hex: '#43A047', dark: '#1B5E20' },
	{ id: 3, name: 'Blue', hex: '#1E88E5', dark: '#0D47A1' },
	{ id: 4, name: 'Purple', hex: '#8E24AA', dark: '#4A148C' },
	{ id: 5, name: 'Brown', hex: '#8D5524', dark: '#4E2A0B' },
	{ id: 6, name: 'Yellow', hex: '#FDD835', dark: '#C49000' },
	{ id: 7, name: 'Orange', hex: '#FB8C00', dark: '#B25800' },
	{ id: 8, name: 'Black', hex: '#37474F', dark: '#10181C' },
];

export function getSureballColour(ball: number) {
	const idx = ((ball - 1) % 8);
	return SUREBALL_COLOURS[idx >= 0 && idx < 8 ? idx : 0];
}

export function binomial(n: number, k: number): number {
	if (k < 0 || n < k) return 0;
	if (k === 0 || k === n) return 1;
	const kk = Math.min(k, n - k);
	let res = 1;
	for (let i = 1; i <= kk; i++) {
		res = (res * (n - kk + i)) / i;
	}
	return Math.round(res);
}

/**
 * The possible win the server prints on the ticket (SureballBookingRules.CalculateBetPossibleWin): the base best case,
 * without clovers or Yellow Screen, capped at the payout cap.
 * - 6 to 10 numbers: stake per line x the sum of C(r - 1, 5) x pays(r) for r = 6..n (the player's numbers drawn first)
 * - colour: stake x pays(6)
 * - side markets: stake x the market's multiplier (the rules' winFactor already follows the hold)
 */
export function sureballPossibleWin(
	kind: 'numbers' | 'colour' | 'side',
	stakePerLine: number,
	options: { pickedCount?: number; paytable?: SureballPaytableTierDto[]; sideMultiplier?: number; maxPayout?: number }
): number {
	const pays = (position: number) => options.paytable?.find((p) => p.position === position)?.multiplier ?? 0;
	let raw = 0;
	if (kind === 'numbers') {
		const n = options.pickedCount ?? 0;
		if (n < 6 || n > 10) return 0;
		let best = 0;
		for (let r = 6; r <= n; r++) best += binomial(r - 1, 5) * pays(r);
		raw = stakePerLine * best;
	} else if (kind === 'colour') {
		raw = stakePerLine * pays(6);
	} else {
		raw = stakePerLine * (options.sideMultiplier ?? 0);
	}
	const cap = options.maxPayout ?? 0;
	return cap > 0 ? Math.min(raw, cap) : raw;
}

export async function fetchSureballTime(): Promise<SureballTimeDto> {
	const res = await apiClient.get<SureballTimeDto>('v1/sureballs/time');
	return res.data;
}

export async function fetchSureballRules(): Promise<SureballRulesDto> {
	const res = await apiClient.get<SureballRulesDto>('v1/sureballs/rules');
	return res.data;
}

export async function fetchSureballState(): Promise<SureballStateDto> {
	const res = await apiClient.get<SureballStateDto>('v1/sureballs/state');
	return res.data;
}

export async function fetchSureballRound(code: string): Promise<SureballRoundSummaryDto> {
	const res = await apiClient.get<SureballRoundSummaryDto>(`v1/sureballs/round/${encodeURIComponent(code)}`);
	return res.data;
}

export async function fetchSureballHistory(page = 1, pageSize = 15, date?: string): Promise<SureballHistoryResponseDto> {
	const res = await apiClient.get<SureballHistoryResponseDto>('v1/sureballs/history', {
		params: { page, pageSize, date: date || undefined },
	});
	return res.data;
}

/** Lagos has no daylight saving: a zone-less API time is always UTC+01:00. */
export function lagosTimeToMs(value?: string | null): number {
	if (!value) return 0;
	const text = value.trim();
	const ms = Date.parse(/(Z|[+-]\d{2}:?\d{2})$/i.test(text) ? text : `${text}+01:00`);
	return Number.isNaN(ms) ? 0 : ms;
}

export const roundStartMs = (r?: SureballRoundSummaryDto | null) => (r ? r.startUnixMs ?? lagosTimeToMs(r.startDatetime) : 0);
export const roundEndMs = (r?: SureballRoundSummaryDto | null) => (r ? r.endUnixMs ?? lagosTimeToMs(r.endDatetime) : 0);
export const roundRevealMs = (r?: SureballRoundSummaryDto | null) => (r ? r.revealAtUnixMs ?? lagosTimeToMs(r.revealAt) : 0);

/** Betting stops a few seconds before the server's close, so slow networks don't get "Game not available". */
export const SUREBALLS_CLIENT_CLOSE_MARGIN_MS = 5_000;

export interface SureballLiveWinDto {
	roundCode: string;
	roundNumber: number;
	displayName: string;
	amount: number;
	isJackpot: boolean;
	wonAt: string;
}

export interface SureballBallFrequencyDto {
	ball: number;
	hitCount: number;
	colourId: number;
}

export interface SureballPopularPickDto {
	ball: number;
	pickCount: number;
	sharePercent: number;
}

export interface SureballSocialProofDto {
	sampledRoundsCount: number;
	sampledTicketsCount: number;
	recentWins: SureballLiveWinDto[];
	hotBalls: SureballBallFrequencyDto[];
	coldBalls: SureballBallFrequencyDto[];
	mostPickedBalls: SureballPopularPickDto[];
	/** Shown with the ball frequencies: past draws do not make any ball more or less likely. */
	frequencyNote?: string;
	generatedAtUtc: string;
}

export interface SureballDailyFreeShotClaimDto {
	id: number;
	shotDate: string;
	dailyGameId: number;
	roundCode: string;
	ticketId?: number | null;
	pickedBalls: number[];
	status: 'Pending' | 'Won' | 'Lost' | 'Voided' | string;
	nominalStake: number;
	maxWinCap: number;
	wonAmount: number;
	rolloverRequired: number;
	unlockedAmount?: number;
	createdAtUtc: string;
	settledAtUtc?: string | null;
	unlockedAtUtc?: string | null;
}

export interface SureballFreeShotStatusDto {
	enabled: boolean;
	canPlayToday: boolean;
	alreadyClaimedToday: boolean;
	nominalStake: number;
	maxWinCap: number;
	rolloverMultiplier: number;
	/** True when the account needs its first deposit before the free shot can be played. */
	requiresDeposit?: boolean;
	reason?: string | null;
	todayClaim?: SureballDailyFreeShotClaimDto | null;
}

export interface SureballFreeShotPlayResponseDto {
	success: boolean;
	message: string;
	claim?: SureballDailyFreeShotClaimDto | null;
}

export async function fetchSureballSocialProof(): Promise<SureballSocialProofDto> {
	const res = await apiClient.get<SureballSocialProofDto>('v1/sureballs/social-proof');
	return res.data;
}

export async function fetchSureballFreeShotStatus(): Promise<SureballFreeShotStatusDto> {
	const res = await apiClient.get<SureballFreeShotStatusDto>('v1/sureballs/free-shot/status');
	return res.data;
}

export async function playSureballFreeShot(payload: {
	dailyGameId?: number;
	balls: number[];
	channel?: 'Web' | 'Mobile';
}): Promise<SureballFreeShotPlayResponseDto> {
	try {
		const res = await apiClient.post<SureballFreeShotPlayResponseDto>('v1/sureballs/free-shot/play', payload);
		return res.data;
	} catch (err: unknown) {
		const data = (err as { response?: { data?: { message?: string; title?: string } } })?.response?.data;
		if (data?.message) return { success: false, message: data.message };
		if (data?.title) return { success: false, message: data.title };
		throw err;
	}
}
