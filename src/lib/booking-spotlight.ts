import { toast } from 'sonner';
import type { BetList, BetType } from '@/types/game';
import type { BookedCode, BookerRank } from '@/types/booking';

const LAGOS = 'Africa/Lagos';
const MINUTE = 60_000;

/** "₦1.2M", "₦72K", "₦850": short enough for the live ticker. */
export const compactNaira = (amount: number): string => {
	if (!Number.isFinite(amount) || amount <= 0) return '₦0';
	return `₦${new Intl.NumberFormat('en-NG', { notation: 'compact', maximumFractionDigits: amount >= 1_000_000 ? 1 : 0 }).format(amount)}`;
};

/** "₦24,000", "₦1,250.50": whole naira without the ".00" that formatCurrency always adds. */
export const wholeNaira = (amount: number): string =>
	new Intl.NumberFormat('en-NG', {
		style: 'currency',
		currency: 'NGN',
		minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
		maximumFractionDigits: 2,
	}).format(Number.isFinite(amount) ? amount : 0);

/** How many times the stake a booking would have paid: "240×". Empty when there is no stake. */
export const payoutMultiple = (stake: number, won: number): string => {
	if (!(stake > 0) || !(won > 0)) return '';
	const times = won / stake;
	const shown = times >= 100 ? Math.round(times).toLocaleString('en-NG') : times >= 10 ? times.toFixed(0) : times.toFixed(1).replace(/\.0$/, '');
	return `${shown}×`;
};

/** Minutes left before the draw closes, from the API's UTC time. Negative once closed. */
export const minutesLeft = (closesAtIso: string, nowMs = Date.now()): number =>
	Math.floor((Date.parse(closesAtIso) - nowMs) / MINUTE);

/** "Closes in 1h 20m", "Closes in 4 min", "Closing now", "Closed". */
export const closesInText = (closesAtIso: string, nowMs = Date.now()): string => {
	const ms = Date.parse(closesAtIso) - nowMs;
	if (!Number.isFinite(ms) || ms <= 0) return 'Closed';
	const mins = Math.floor(ms / MINUTE);
	if (mins < 1) return 'Closing now';
	if (mins < 60) return `Closes in ${mins} min`;
	const hours = Math.floor(mins / 60);
	if (hours < 24) return `Closes in ${hours}h ${mins % 60}m`;
	return `Closes ${lagosDayTime(closesAtIso, nowMs)}`;
};

const dayKey = (ms: number) => new Intl.DateTimeFormat('en-CA', { timeZone: LAGOS, year: 'numeric', month: '2-digit', day: '2-digit' }).format(ms);

/** "Today, 7:45 PM", "Yesterday, 9:00 AM", "Mon 21 Dec, 7:45 PM" in Lagos time. */
export const lagosDayTime = (iso: string, nowMs = Date.now()): string => {
	const ms = Date.parse(iso);
	if (!Number.isFinite(ms)) return '';
	const time = new Intl.DateTimeFormat('en-NG', { timeZone: LAGOS, hour: 'numeric', minute: '2-digit', hour12: true }).format(ms).toUpperCase();
	const key = dayKey(ms);
	if (key === dayKey(nowMs)) return `Today, ${time}`;
	if (key === dayKey(nowMs - 24 * 60 * MINUTE)) return `Yesterday, ${time}`;
	if (key === dayKey(nowMs + 24 * 60 * MINUTE)) return `Tomorrow, ${time}`;
	const day = new Intl.DateTimeFormat('en-GB', { timeZone: LAGOS, weekday: 'short', day: 'numeric', month: 'short' }).format(ms);
	return `${day}, ${time}`;
};

/** Booked within the last few minutes: the ticker marks these "Just in". */
export const isJustBooked = (bookedAtIso: string, nowMs = Date.now(), withinMinutes = 5): boolean => {
	const ms = Date.parse(bookedAtIso);
	return Number.isFinite(ms) && nowMs - ms >= -MINUTE && nowMs - ms < withinMinutes * MINUTE;
};

/** First letter of a public name, or '' when it has none (anonymous, or a masked phone number). */
export const avatarLetter = (player: string | null | undefined): string => {
	const first = player?.trim().match(/[A-Za-z]/)?.[0];
	return first ? first.toUpperCase() : '';
};

export const playerName = (player: string | null | undefined): string => player?.trim() || 'Anonymous';

/** Copies a booking code and says where it can be played. */
export const copyBookingCode = async (code: string): Promise<boolean> => {
	try {
		await navigator.clipboard.writeText(code);
		toast.success(`Booking code ${code} copied`, { description: 'Play it here under Play 5/90, or at any MaxiLotto shop, before the draw closes.' });
		return true;
	} catch {
		toast.error(`Could not copy automatically. The code is ${code}.`);
		return false;
	}
};

/** The website address that opens a booking code on the slip (the Play page sends accumulator codes on). */
export const bookingCodeLink = (code: string, origin = typeof window !== 'undefined' ? window.location.origin : 'https://maxilotto.ng'): string =>
	`${origin}/play?code=${encodeURIComponent(code)}`;

/** Shares a booking code where the phone allows it, otherwise copies it. */
export const shareBookingCode = async (code: string, gameName: string): Promise<void> => {
	const url = bookingCodeLink(code);
	const text = `My MaxiLotto booking code for ${gameName}: ${code}. Play it online at ${url} or at any MaxiLotto shop before the draw closes.`;
	if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
		try {
			await navigator.share({ title: 'MaxiLotto booking code', text, url });
			return;
		} catch (error) {
			// Closing the share sheet is not a failure
			if ((error as DOMException)?.name === 'AbortError') return;
		}
	}
	await copyBookingCode(code);
};

/** How each booker rank reads, best first. Crowns are bookings the draws would have paid in the last 30 days. */
export const BOOKER_RANKS: Record<BookerRank, { label: string; hint: string }> = {
	king: { label: 'King', hint: "Holds this week's top Forecast King booking" },
	legend: { label: 'Legend', hint: '10+ crowns in 30 days' },
	oracle: { label: 'Oracle', hint: '5–9 crowns in 30 days' },
	sharpshooter: { label: 'Sharpshooter', hint: '2–4 crowns in 30 days' },
	hotHand: { label: 'Hot Hand', hint: '1 crown in 30 days' },
	rookie: { label: 'Rookie', hint: 'No crown yet: the next draw could change that' },
	guest: { label: 'Mystery', hint: 'Booked without signing in' },
};

export const rankOf = (rank: string | null | undefined) =>
	BOOKER_RANKS[(rank ?? 'guest') as BookerRank] ?? BOOKER_RANKS.guest;

const VERBS = ['booked', 'locked in', 'is backing', 'dropped', 'fancies'] as const;

/** A lively verb for a feed line ("@ki***ee locked in 10004116 for MAXI MONDAY"), the same one each time for a code. */
export const bookingVerb = (code: string): string => {
	let sum = 0;
	for (const ch of code) sum += ch.charCodeAt(0);
	return VERBS[sum % VERBS.length];
};

/** "@ki***ee", or "Anonymous" for a booking made without signing in. */
export const handleOf = (player: string | null | undefined): string => (player?.trim() ? `@${player.trim()}` : 'Anonymous');

const isAgainst = (betType: BetType) => betType.nap === 'AGS' || betType.nap === 'AG' || betType.code.toUpperCase().includes('AGAINST');
const isBanker = (betType: BetType) => betType.code.toUpperCase().includes('BANKER');

/**
 * A loaded booking code as bet slip entries (the reverse of what usePlaceBet sends), using today's bet types.
 * Bets whose bet type is no longer offered are left out and counted in `skipped`.
 */
export const bookedCodeToSlip = (booked: BookedCode, betTypes: BetType[]): { bets: BetList[]; skipped: number } => {
	const byId = new Map(betTypes.map((b) => [b.betTypeID, b]));
	const bets: BetList[] = [];
	let skipped = 0;
	for (const bet of booked.bets) {
		const betType = byId.get(bet.betTypeId);
		const lines = bet.lines > 0 ? bet.lines : 1;
		if (!betType || bet.bet1.length === 0) {
			skipped++;
			continue;
		}
		const banker = isBanker(betType);
		bets.push({
			betType,
			selectedBalls: [...bet.bet1],
			bankerBalls: banker ? [...bet.bet1] : [],
			againstBalls: !banker && isAgainst(betType) ? [...bet.bet2] : [],
			stake: bet.stakePerLine * lines,
			amount: bet.stakePerLine,
			maxWinning: bet.possibleWin,
			numberOfLines: lines,
			winningType: bet.winningType || 1,
		});
	}
	return { bets, skipped };
};

/** The legs of a loaded accumulator code (bet types still offered, each once), its one stake and its draw set. */
export const bookedCodeToAccumulator = (
	booked: BookedCode,
	betTypes: BetType[],
): { legs: { betType: BetType; selectionName: string }[]; stake: number; winningType: number; skipped: number } => {
	const byId = new Map(betTypes.map((b) => [b.betTypeID, b]));
	const legs: { betType: BetType; selectionName: string }[] = [];
	let skipped = 0;
	for (const bet of booked.bets) {
		const betType = byId.get(bet.betTypeId);
		if (!betType) {
			skipped++;
			continue;
		}
		// A selection is on the slip once (the Accumulator page toggles it)
		if (legs.some((leg) => leg.betType.betTypeID === betType.betTypeID)) continue;
		legs.push({ betType, selectionName: betType.description || betType.code });
	}
	return { legs, stake: booked.stake || booked.bets[0]?.stakePerLine || 0, winningType: booked.bets[0]?.winningType || 1, skipped };
};
