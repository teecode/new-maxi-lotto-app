import {
	SUREBALL_COLOURS,
	type SureballHistoryResponseDto,
	type SureballMarketDto,
	type SureballRoundSummaryDto,
	type SureballRulesDto,
	type SureballStateDto,
} from '@/services/SureballService';

const DEMO_PAYTABLE: Array<{ position: number; multiplier: number }> = [
	{ position: 6, multiplier: 10000 },
	{ position: 7, multiplier: 7500 },
	{ position: 8, multiplier: 5000 },
	{ position: 9, multiplier: 2500 },
	{ position: 10, multiplier: 1000 },
	{ position: 11, multiplier: 500 },
	{ position: 12, multiplier: 300 },
	{ position: 13, multiplier: 200 },
	{ position: 14, multiplier: 150 },
	{ position: 15, multiplier: 100 },
	{ position: 16, multiplier: 80 },
	{ position: 17, multiplier: 65 },
	{ position: 18, multiplier: 50 },
	{ position: 19, multiplier: 40 },
	{ position: 20, multiplier: 30 },
	{ position: 21, multiplier: 22 },
	{ position: 22, multiplier: 17 },
	{ position: 23, multiplier: 13 },
	{ position: 24, multiplier: 10 },
	{ position: 25, multiplier: 8 },
	{ position: 26, multiplier: 6 },
	{ position: 27, multiplier: 5 },
	{ position: 28, multiplier: 4 },
	{ position: 29, multiplier: 3 },
	{ position: 30, multiplier: 2 },
	{ position: 31, multiplier: 2 },
	{ position: 32, multiplier: 1.5 },
	{ position: 33, multiplier: 1.5 },
	{ position: 34, multiplier: 1 },
	{ position: 35, multiplier: 1 },
];

function buildMarkets(): SureballMarketDto[] {
	const markets: SureballMarketDto[] = [
		{
			id: 9001,
			code: 'SB',
			nap: 'SB',
			description: 'Pick 6 to 10 numbers from 1-48',
			groupCode: 'SB_MAIN',
			quickPlayCode: 600,
			winFactor: 10000,
			minStake: 50,
			maxStake: 500,
			minBalls: 6,
			maxBalls: 10,
		},
	];

	SUREBALL_COLOURS.forEach((col, i) => {
		markets.push({
			id: 9010 + i,
			code: `SB_COL_${col.id}`,
			nap: `COL${col.id}`,
			description: `All 6 ${col.name} balls in 35`,
			groupCode: 'SB_COLOUR',
			quickPlayCode: 610 + col.id,
			winFactor: 10000,
			minStake: 50,
			maxStake: 500,
			minBalls: 0,
			maxBalls: 0,
		});
		markets.push({
			id: 9100 + i,
			code: `SB_FB_COL_${col.id}`,
			nap: `FBC${col.id}`,
			description: `1st Ball is ${col.name}`,
			groupCode: 'SB_SIDE',
			quickPlayCode: 650 + col.id,
			winFactor: 6.8,
			minStake: 50,
			maxStake: 500,
			minBalls: 0,
			maxBalls: 0,
		});
		markets.push({
			id: 9110 + i,
			code: `SB_LB_COL_${col.id}`,
			nap: `LBC${col.id}`,
			description: `35th Ball is ${col.name}`,
			groupCode: 'SB_SIDE',
			quickPlayCode: 660 + col.id,
			winFactor: 6.8,
			minStake: 50,
			maxStake: 500,
			minBalls: 0,
			maxBalls: 0,
		});
	});

	const sides: Array<[string, string, number, number, number]> = [
		['SB_FB_ODD', 'First Ball Odd', 1.7, 0, 0],
		['SB_FB_EVEN', 'First Ball Even', 1.7, 0, 0],
		['SB_FB_OVER', 'First Ball Over 24.5', 1.7, 0, 0],
		['SB_FB_UNDER', 'First Ball Under 24.5', 1.7, 0, 0],
		['SB_LB_ODD', 'Last Ball Odd', 1.7, 0, 0],
		['SB_LB_EVEN', 'Last Ball Even', 1.7, 0, 0],
		['SB_LB_OVER', 'Last Ball Over 24.5', 1.7, 0, 0],
		['SB_LB_UNDER', 'Last Ball Under 24.5', 1.7, 0, 0],
		['SB_F5_OVER', 'First 5 Sum Over 122.5', 1.7, 0, 0],
		['SB_F5_UNDER', 'First 5 Sum Under 122.5', 1.7, 0, 0],
		['SB_F5_ODD_MORE', 'First 5 More Odd', 1.7, 0, 0],
		['SB_F5_EVEN_MORE', 'First 5 More Even', 1.7, 0, 0],
		['SB_FB_NUM', 'Exact First Ball Number', 40.8, 1, 1],
		['SB_LB_NUM', 'Exact Last Ball (35th)', 40.8, 1, 1],
	];

	sides.forEach(([code, desc, winFactor, minBalls, maxBalls], idx) => {
		markets.push({
			id: 9200 + idx,
			code,
			nap: code,
			description: desc,
			groupCode: 'SB_SIDE',
			quickPlayCode: 700 + idx,
			winFactor,
			minStake: 50,
			maxStake: 500,
			minBalls,
			maxBalls,
		});
	});

	return markets;
}

export function deterministicDraw40(seed: number): number[] {
	const arr = Array.from({ length: 48 }, (_, i) => i + 1);
	let x = (seed ^ 0x9e3779b9) >>> 0;
	for (let i = arr.length - 1; i > 0; i--) {
		x = (Math.imul(1664525, x) + 1013904223) >>> 0;
		const j = x % (i + 1);
		[arr[i], arr[j]] = [arr[j], arr[i]];
	}
	return arr.slice(0, 40);
}

export function buildDemoSureballRules(): SureballRulesDto {
	return {
		gameId: 999,
		gameCode: 'SUREBALLS',
		gameName: 'SURE BALLS',
		gameType: 3,
		roundMinutes: 10,
		holdPercent: 15,
		activePaytableVersion: 1,
		cloverEnabled: true,
		extra5ProbPercent: 10,
		yellowProbPercent: 4,
		jackpotContributionPct: 1.5,
		jackpotSeed: 10000,
		jackpotMinTicketStake: 200,
		jackpotPoolAmount: 28450,
		minStakePerLine: 50,
		maxStakePerLine: 500,
		minTicketStake: 50,
		maxTicketStake: 50000,
		maxPayout: 2000000,
		drandOffsetSeconds: 10,
		revealDelaySeconds: 30,
		ballIntervalMs: 1800,
		paytable: DEMO_PAYTABLE,
		colours: SUREBALL_COLOURS.map((c) => ({
			colourId: c.id,
			name: c.name,
			hex: c.hex,
			balls: Array.from({ length: 6 }, (_, k) => c.id + k * 8),
		})),
		markets: buildMarkets(),
	};
}

export function buildDemoSureballState(
	nowMs: number,
	revealAtMs: number,
	opts: { yellowScreen: boolean; extra5: boolean; drawSeed?: number }
): SureballStateDto {
	const balls = deterministicDraw40(opts.drawSeed ?? 1064);
	const intervalMs = 1800;
	const drawnCount = opts.extra5 ? 40 : 35;
	const drawCompletedAtMs = revealAtMs + drawnCount * intervalMs;
	const phase = nowMs < drawCompletedAtMs ? 'DRAWING' : 'SETTLED';

	const liveStageRound: SureballRoundSummaryDto = {
		dailyGameId: 9063,
		roundNumber: 63,
		roundCode: 'SUREBALLS-01-12-2026-063',
		date: new Date(nowMs).toISOString().slice(0, 10),
		startDatetime: new Date(revealAtMs - 10 * 60_000).toISOString(),
		endDatetime: new Date(revealAtMs - 30_000).toISOString(),
		revealAt: new Date(revealAtMs).toISOString(),
		drawCompletedAt: new Date(drawCompletedAtMs).toISOString(),
		phase,
		paytableVersion: 1,
		holdPercent: 15,
		isActive: false,
		isValidated: true,
		hasResult: true,
		winningOrder: balls.slice(0, 35),
		extra5Balls: opts.extra5 ? balls.slice(35, 40) : [],
		cloverPositions: [14, 27],
		isYellowScreen: opts.yellowScreen,
		isExtra5Triggered: opts.extra5,
		jackpotCodeDrawn: '4821',
		jackpotPoolAtDraw: 28450,
		drandRound: 13842900,
		source: 'drand',
	};

	const activeOpenRound: SureballRoundSummaryDto = {
		dailyGameId: 9064,
		roundNumber: 64,
		roundCode: 'SUREBALLS-01-12-2026-064',
		date: new Date(nowMs).toISOString().slice(0, 10),
		startDatetime: new Date(nowMs - 2 * 60_000).toISOString(),
		endDatetime: new Date(nowMs + 8 * 60_000).toISOString(),
		revealAt: new Date(nowMs + 8 * 60_000 + 30_000).toISOString(),
		phase: 'OPEN',
		paytableVersion: 1,
		holdPercent: 15,
		isActive: true,
		isValidated: false,
		hasResult: false,
		winningOrder: [],
		extra5Balls: [],
		cloverPositions: [],
		isYellowScreen: false,
		isExtra5Triggered: false,
	};

	const pastRounds = buildDemoHistory(nowMs).items;

	return {
		serverTimeUtc: new Date(nowMs).toISOString(),
		serverTimeLocal: new Date(nowMs).toISOString(),
		unixTimeMs: nowMs,
		jackpotPoolAmount: 28450,
		holdPercent: 15,
		activePaytableVersion: 1,
		ballIntervalMs: intervalMs,
		revealDelaySeconds: 30,
		activeRound: activeOpenRound,
		nextRound: activeOpenRound,
		lastRevealedRound: liveStageRound,
		recentRounds: [liveStageRound, ...pastRounds],
	};
}

export function buildDemoHistory(nowMs: number): SureballHistoryResponseDto {
	const defs = [
		{ id: 9062, no: 62, code: 'SUREBALLS-01-12-2026-062', yellow: true, extra5: true, jp: '7193', minsAgo: 20 },
		{ id: 9061, no: 61, code: 'SUREBALLS-01-12-2026-061', yellow: false, extra5: false, jp: '0944', minsAgo: 30 },
		{ id: 9060, no: 60, code: 'SUREBALLS-01-12-2026-060', yellow: false, extra5: true, jp: '5512', minsAgo: 40 },
		{ id: 9059, no: 59, code: 'SUREBALLS-01-12-2026-059', yellow: false, extra5: false, jp: '2087', minsAgo: 50 },
	];

	const items: SureballRoundSummaryDto[] = defs.map((d) => {
		const balls = deterministicDraw40(d.id);
		const endMs = nowMs - d.minsAgo * 60_000;
		const revealMs = endMs + 30_000;
		return {
			dailyGameId: d.id,
			roundNumber: d.no,
			roundCode: d.code,
			date: new Date(nowMs).toISOString().slice(0, 10),
			startDatetime: new Date(endMs - 10 * 60_000).toISOString(),
			endDatetime: new Date(endMs).toISOString(),
			revealAt: new Date(revealMs).toISOString(),
			drawCompletedAt: new Date(revealMs + 35 * 1800).toISOString(),
			phase: 'SETTLED',
			paytableVersion: 1,
			holdPercent: 15,
			isActive: false,
			isValidated: true,
			hasResult: true,
			winningOrder: balls.slice(0, 35),
			extra5Balls: d.extra5 ? balls.slice(35, 40) : [],
			cloverPositions: [11, 24],
			isYellowScreen: d.yellow,
			isExtra5Triggered: d.extra5,
			jackpotCodeDrawn: d.jp,
			jackpotPoolAtDraw: 28100,
			drandRound: 13842700 + d.no,
			source: 'drand',
		};
	});

	return {
		page: 1,
		pageSize: 15,
		totalCount: items.length,
		totalPages: 1,
		items,
	};
}

export function buildDemoSocialProof() {
	const nowIso = new Date().toISOString();
	return {
		sampledRoundsCount: 50,
		sampledTicketsCount: 120,
		recentWins: [
			{ roundCode: 'DEMO-062', roundNumber: 62, displayName: 'Chidi Okafor', amount: 125000, isJackpot: false, wonAt: nowIso },
			{ roundCode: 'DEMO-061', roundNumber: 61, displayName: 'Adebayo Musa', amount: 42500, isJackpot: false, wonAt: nowIso },
			{ roundCode: 'DEMO-060', roundNumber: 60, displayName: 'Ngozi Eze', amount: 284000, isJackpot: true, wonAt: nowIso },
			{ roundCode: 'DEMO-059', roundNumber: 59, displayName: '08031234567', amount: 18000, isJackpot: false, wonAt: nowIso },
		],
		hotBalls: [
			{ ball: 7, hitCount: 42, colourId: 7 },
			{ ball: 19, hitCount: 41, colourId: 3 },
			{ ball: 24, hitCount: 40, colourId: 8 },
			{ ball: 33, hitCount: 39, colourId: 1 },
			{ ball: 12, hitCount: 39, colourId: 4 },
			{ ball: 45, hitCount: 38, colourId: 5 },
		],
		coldBalls: [
			{ ball: 4, hitCount: 28, colourId: 4 },
			{ ball: 15, hitCount: 29, colourId: 7 },
			{ ball: 29, hitCount: 30, colourId: 5 },
			{ ball: 38, hitCount: 30, colourId: 6 },
			{ ball: 41, hitCount: 31, colourId: 1 },
			{ ball: 2, hitCount: 31, colourId: 2 },
		],
		mostPickedBalls: [
			{ ball: 7, pickCount: 64, sharePercent: 9.2 },
			{ ball: 14, pickCount: 58, sharePercent: 8.3 },
			{ ball: 21, pickCount: 53, sharePercent: 7.6 },
			{ ball: 28, pickCount: 49, sharePercent: 7.0 },
			{ ball: 35, pickCount: 44, sharePercent: 6.3 },
			{ ball: 42, pickCount: 40, sharePercent: 5.7 },
		],
		frequencyNote: 'Demo figures. Every Sure Balls draw is random and independent.',
		generatedAtUtc: nowIso,
	};
}
