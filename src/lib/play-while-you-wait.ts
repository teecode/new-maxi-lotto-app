export const PLAY_WHILE_YOU_WAIT_STORAGE = {
	lastShownAt: 'ml_sb_wait_last_shown_ms',
	dismissCount: 'ml_sb_wait_dismiss_count',
	lastPlayedSbAt: 'ml_sb_last_played_ms',
} as const;

const MIN_DRAW_GAP_MS = 30 * 60_000; // Only trigger when main 5/90 draw is > 30 mins away
const DEFAULT_COOLDOWN_MS = 24 * 3600_000; // Max 1 automatic prompt every 24h
const BACKOFF_COOLDOWN_MS = 7 * 24 * 3600_000; // After 3 dismissals without conversion, back off to 7 days
const BACKOFF_THRESHOLD = 3;

export interface AdaptedNumbersResult {
	carriedOver: number[];
	adjustedFromHighBalls: Array<{ original: number; mapped: number }>;
	filledRandom: number[];
	finalSix: number[];
}

/**
 * Converts traditional 5/90 ball picks (1..90) into a ready-to-play Sure Balls 6/48 line (6 distinct balls 1..48):
 * 1) Keeps up to 6 unique balls already in 1..48.
 * 2) Wraps any balls > 48 cleanly via ((n - 1) % 48) + 1 without collisions.
 * 3) Tops up any remaining slots up to 6 from unused numbers in 1..48.
 */
export function adaptLottoBallsForSureballs(
	lottoBalls: number[],
	randomFn: () => number = Math.random
): AdaptedNumbersResult {
	const uniqueInput = Array.from(new Set(lottoBalls.filter((n) => Number.isInteger(n) && n >= 1 && n <= 90)));
	const chosen = new Set<number>();
	const carriedOver: number[] = [];
	const adjustedFromHighBalls: Array<{ original: number; mapped: number }> = [];

	for (const n of uniqueInput) {
		if (chosen.size >= 6) break;
		if (n <= 48) {
			chosen.add(n);
			carriedOver.push(n);
		}
	}

	for (const n of uniqueInput) {
		if (chosen.size >= 6) break;
		if (n > 48) {
			let candidate = ((n - 1) % 48) + 1;
			while (chosen.has(candidate)) {
				candidate = (candidate % 48) + 1;
			}
			chosen.add(candidate);
			adjustedFromHighBalls.push({ original: n, mapped: candidate });
		}
	}

	const pool = Array.from({ length: 48 }, (_, i) => i + 1).filter((n) => !chosen.has(n));
	const filledRandom: number[] = [];
	while (chosen.size < 6 && pool.length > 0) {
		const idx = Math.floor(randomFn() * pool.length);
		const [picked] = pool.splice(idx, 1);
		chosen.add(picked);
		filledRandom.push(picked);
	}

	return {
		carriedOver: carriedOver.sort((a, b) => a - b),
		adjustedFromHighBalls,
		filledRandom: filledRandom.sort((a, b) => a - b),
		finalSix: Array.from(chosen).sort((a, b) => a - b),
	};
}

export interface WaitTriggerCheckInput {
	nowMs: number;
	drawEndTimeMs?: number | null;
	lastShownAtMs: number;
	lastPlayedSureballsAtMs: number;
	dismissCount: number;
}

/**
 * Decides whether to show the "Play While You Wait" prompt right after a 5/90 bet:
 * - Suppressed if user played Sure Balls within the last 24h (don't nag active players)
 * - Suppressed if the 5/90 draw closes within 30 minutes
 * - Cooldown of 24h normally, backing off to 7 days after 3 dismissals
 */
export function shouldShowPlayWhileYouWait({
	nowMs,
	drawEndTimeMs,
	lastShownAtMs,
	lastPlayedSureballsAtMs,
	dismissCount,
}: WaitTriggerCheckInput): boolean {
	if (lastPlayedSureballsAtMs > 0 && nowMs - lastPlayedSureballsAtMs < DEFAULT_COOLDOWN_MS) {
		return false;
	}
	if (drawEndTimeMs && drawEndTimeMs > 0 && drawEndTimeMs - nowMs <= MIN_DRAW_GAP_MS) {
		return false;
	}
	const cooldown = dismissCount >= BACKOFF_THRESHOLD ? BACKOFF_COOLDOWN_MS : DEFAULT_COOLDOWN_MS;
	if (lastShownAtMs > 0 && nowMs - lastShownAtMs < cooldown) {
		return false;
	}
	return true;
}

export function formatTimeUntilDraw(endDateTime?: string | null, nowMs: number = Date.now()): string {
	if (!endDateTime) return 'hours';
	const text = endDateTime.trim();
	const targetMs = Date.parse(/(Z|[+-]\d{2}:?\d{2})$/i.test(text) ? text : `${text}+01:00`);
	if (Number.isNaN(targetMs) || targetMs <= nowMs) return 'hours';
	const totalMins = Math.round((targetMs - nowMs) / 60_000);
	if (totalMins < 60) return `${totalMins} min`;
	const hrs = Math.floor(totalMins / 60);
	const mins = totalMins % 60;
	return mins > 0 ? `${hrs}h ${mins}m` : `${hrs} hr${hrs > 1 ? 's' : ''}`;
}

export function parseImportedSureballParam(raw?: string | null): number[] {
	if (!raw) return [];
	return Array.from(
		new Set(
			raw
				.split(',')
				.map((s) => Number.parseInt(s.trim(), 10))
				.filter((n) => Number.isInteger(n) && n >= 1 && n <= 48)
		)
	)
		.slice(0, 10)
		.sort((a, b) => a - b);
}

export function markSureballsPlayedNow() {
	if (typeof window === 'undefined') return;
	try {
		window.localStorage.setItem(PLAY_WHILE_YOU_WAIT_STORAGE.lastPlayedSbAt, String(Date.now()));
	} catch {
		// ignore storage quota errors
	}
}
