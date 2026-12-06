import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
	Sparkles,
	Trash2,
	Plus,
	Shuffle,
	Ticket as TicketIcon,
	Wallet,
	Info,
	BookmarkCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
	binomial,
	getSureballColour,
	SUREBALL_COLOURS,
	type SureballMarketDto,
	type SureballRoundSummaryDto,
	type SureballRulesDto,
	sureballPossibleWin,
} from '@/services/SureballService';
import { placeBet, bookBet } from '@/services/GameService';
import { sureballAudio } from '@/lib/sureball-audio';
import { generateUUID } from '@/lib/utils';
import useAuthStore from '@/store/authStore';
import { useQueryClient } from '@tanstack/react-query';
import { BookedTicketDialog } from '@/components/play/booked-ticket-dialog';
import { MiniDepositWidget } from '@/components/deposit/mini-deposit-widget';

export interface SureballSlipItem {
	uid: string;
	market: SureballMarketDto;
	label: string;
	balls: number[];
	lines: number;
	stakePerLine: number;
	amount: number;
	maxWin: number;
}

interface Props {
	rules: SureballRulesDto | undefined;
	playRound: SureballRoundSummaryDto | null | undefined;
	isNextRoundQueued: boolean;
	demoMode?: boolean;
	presetCommand?: { seq: number; balls: number[]; toggle?: boolean } | null;
	onDemoPlace?: (items: SureballSlipItem[], jackpotCode: string | null, totalStake: number) => void;
	onSelectedBallsChange?: (balls: number[]) => void;
	onPlacedSuccess?: () => void;
}

const QUICK_STAKES = [50, 100, 200, 500];

export function SureballPlaySlip({
	rules,
	playRound,
	isNextRoundQueued,
	demoMode = false,
	presetCommand,
	onDemoPlace,
	onSelectedBallsChange,
	onPlacedSuccess,
}: Props) {
	const { isAuthenticated, minimalUser: user, syncUser } = useAuthStore();
	const queryClient = useQueryClient();

	const [tab, setTab] = useState<'numbers' | 'colours' | 'side'>('numbers');
	const [selectedBalls, setSelectedBalls] = useState<number[]>([]);
	const [stakePerLine, setStakePerLine] = useState<number>(100);
	const [exactPosType, setExactPosType] = useState<'SB_FB_NUM' | 'SB_LB_NUM'>('SB_FB_NUM');
	const [slip, setSlip] = useState<SureballSlipItem[]>([]);
	const [submitting, setSubmitting] = useState(false);
	const [booking, setBooking] = useState(false);
	const [bookedId, setBookedId] = useState<number | null>(null);
	const [depositOpen, setDepositOpen] = useState(false);
	const [roundRolledNotice, setRoundRolledNotice] = useState<string | null>(null);
	const lastPlayRoundIdRef = useRef<number | null>(null);
	const stakeInitializedRef = useRef(false);

	useEffect(() => {
		if (!rules || stakeInitializedRef.current) return;
		stakeInitializedRef.current = true;
		const minS = rules.minStakePerLine ?? 50;
		const maxS = rules.maxStakePerLine ?? 500;
		setStakePerLine((prev) => Math.min(maxS, Math.max(minS, prev)));
	}, [rules]);

	useEffect(() => {
		const id = playRound?.dailyGameId ?? null;
		if (lastPlayRoundIdRef.current !== null && id !== null && id !== lastPlayRoundIdRef.current && slip.length > 0) {
			setRoundRolledNotice(playRound?.roundCode || `Round #${id}`);
		} else if (slip.length === 0) {
			setRoundRolledNotice(null);
		}
		lastPlayRoundIdRef.current = id;
	}, [playRound?.dailyGameId, playRound?.roundCode, slip.length]);

	const marketsByCode = useMemo(() => {
		const map = new Map<string, SureballMarketDto>();
		rules?.markets.forEach((m) => map.set(m.code.toUpperCase(), m));
		return map;
	}, [rules]);

	const minLineStake = rules?.minStakePerLine ?? 50;
	const maxLineStake = rules?.maxStakePerLine ?? 500;
	const maxPayout = rules?.maxPayout ?? 2_000_000;
	const jpMin = rules?.jackpotMinTicketStake ?? 200;

	const sbMarket = marketsByCode.get('SB');

	const currentLines = selectedBalls.length >= 6 ? binomial(selectedBalls.length, 6) : 0;
	const topMultiplier = useMemo(() => {
		const p6 = rules?.paytable?.find((p) => p.position === 6)?.multiplier;
		return p6 ?? sbMarket?.winFactor ?? 10000;
	}, [rules, sbMarket]);

	const toggleBall = (ball: number) => {
		sureballAudio.playBetClick();
		setSelectedBalls((prev) => {
			if (prev.includes(ball)) return prev.filter((b) => b !== ball);
			if (prev.length >= 10) {
				toast.error('Maximum 10 numbers (System 10 = 210 lines) per bet.');
				return prev;
			}
			return [...prev, ball].sort((a, b) => a - b);
		});
	};

	useEffect(() => {
		onSelectedBallsChange?.(selectedBalls);
	}, [selectedBalls, onSelectedBallsChange]);

	useEffect(() => {
		if (!presetCommand) return;
		if (presetCommand.toggle && presetCommand.balls.length === 1) {
			toggleBall(presetCommand.balls[0]);
			setTab('numbers');
			return;
		}
		const clean = Array.from(new Set(presetCommand.balls.filter((n) => n >= 1 && n <= 48)))
			.slice(0, 10)
			.sort((a, b) => a - b);
		if (clean.length > 0) {
			setSelectedBalls(clean);
			setTab('numbers');
		}
	}, [presetCommand]);

	const quickPick = (count: 6 | 7 | 8 | 9 | 10) => {
		sureballAudio.playBetClick();
		const pool = Array.from({ length: 48 }, (_, i) => i + 1);
		for (let i = pool.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[pool[i], pool[j]] = [pool[j], pool[i]];
		}
		setSelectedBalls(pool.slice(0, count).sort((a, b) => a - b));
	};

	const validateLineStake = () => {
		if (!Number.isFinite(stakePerLine) || stakePerLine < minLineStake || stakePerLine > maxLineStake) {
			toast.error(`Stake per line must be between ₦${minLineStake} and ₦${maxLineStake}.`);
			return false;
		}
		return true;
	};

	const addMainBetToSlip = () => {
		if (!sbMarket) return toast.error('Sure Balls market rules are still loading.');
		if (selectedBalls.length < 6) return toast.error('Pick 6 to 10 numbers.');
		if (!validateLineStake()) return;

		const lines = binomial(selectedBalls.length, 6);
		const amount = lines * stakePerLine;
		// The same figure the ticket prints (the server's base best case, capped)
		const maxWin = sureballPossibleWin('numbers', stakePerLine, { pickedCount: selectedBalls.length, paytable: rules?.paytable, maxPayout });
		const tag = selectedBalls.length === 6 ? '6 Numbers' : `System ${selectedBalls.length} (${lines} lines)`;

		sureballAudio.playBetClick();
		setSlip((prev) => [
			...prev,
			{
				uid: generateUUID(),
				market: sbMarket,
				label: `${tag}: ${selectedBalls.map((n) => String(n).padStart(2, '0')).join('-')}`,
				balls: [...selectedBalls],
				lines,
				stakePerLine,
				amount,
				maxWin,
			},
		]);
		setSelectedBalls([]);
	};

	const marketKey = (code: string, balls: number[]) => `${code.toUpperCase()}:${balls.join(',')}`;

	const selectedDirectKeys = useMemo(() => {
		const keys = new Set<string>();
		for (const item of slip) {
			if (item.market.code.toUpperCase() !== 'SB') {
				keys.add(marketKey(item.market.code, item.balls));
			}
		}
		return keys;
	}, [slip]);

	const toggleDirectMarketOnSlip = (code: string, balls: number[], customLabel?: string) => {
		const m = marketsByCode.get(code.toUpperCase());
		if (!m) return toast.error(`Market ${code} unavailable.`);

		const targetKey = marketKey(code, balls);
		const alreadySelected = selectedDirectKeys.has(targetKey);
		sureballAudio.playBetClick();

		if (alreadySelected) {
			setSlip((prev) => prev.filter((item) => marketKey(item.market.code, item.balls) !== targetKey));
			return;
		}

		if (!validateLineStake()) return;

		const maxWin = m.code.startsWith('SB_COL_')
			? sureballPossibleWin('colour', stakePerLine, { paytable: rules?.paytable, maxPayout })
			: sureballPossibleWin('side', stakePerLine, { sideMultiplier: m.winFactor, maxPayout });

		setSlip((prev) => [
			...prev,
			{
				uid: generateUUID(),
				market: m,
				label: customLabel || m.description,
				balls,
				lines: 1,
				stakePerLine,
				amount: stakePerLine,
				maxWin,
			},
		]);
	};

	const totalSlipStake = slip.reduce((s, x) => s + x.amount, 0);
	const qualifiesForJackpot = totalSlipStake >= jpMin;
	const minTicketStake = rules?.minTicketStake ?? minLineStake;
	const maxTicketStake = rules?.maxTicketStake ?? 50_000;

	const validateTicketTotals = () => {
		if (totalSlipStake < minTicketStake || totalSlipStake > maxTicketStake) {
			toast.error(`Total ticket stake must be between ₦${minTicketStake.toLocaleString()} and ₦${maxTicketStake.toLocaleString()}.`);
			return false;
		}
		return true;
	};

	const buildApiPayloadBets = () =>
		slip.map((item) => ({
			bet1: item.balls.length > 0 ? item.balls : [0],
			bet2: [0],
			betTypeId: item.market.id,
			stakeperline: item.stakePerLine,
			lines: item.lines,
			winningType: 1,
		}));

	const handleWager = async () => {
		if (!playRound) return toast.error('No open Sure Balls round right now.');
		if (slip.length === 0) return toast.error('Add at least one bet to your slip.');
		if (!validateTicketTotals()) return;
		if (roundRolledNotice) {
			setRoundRolledNotice(null);
		}
		if (demoMode) {
			const total = slip.reduce((s, x) => s + x.amount, 0);
			const jpCode = total >= jpMin ? String(Math.floor(1000 + Math.random() * 9000)) : null;
			toast.success(
				jpCode
					? `Demo ticket placed for ${playRound.roundCode}! Jackpot Code: ${jpCode}`
					: `Demo ticket placed for ${playRound.roundCode}!`
			);
			onDemoPlace?.(slip, jpCode, total);
			setSlip([]);
			return;
		}
		if (!isAuthenticated || !user) return toast.error('Please login to place your bet.');

		try {
			setSubmitting(true);
			const res = await placeBet(
				{
					customerID: user.customerId,
					dailyGameId: playRound.dailyGameId,
					ticketType: 1,
				},
				buildApiPayloadBets()
			);
			const placedTicket = res as unknown as { id?: number; sureballJackpotCode?: string; sureballRoundNumber?: number; sureballRoundCode?: string };
			const jpCode = placedTicket?.sureballJackpotCode;
			const drawNum = placedTicket?.sureballRoundNumber ?? playRound.roundNumber;
			const roundLabel = `Draw #${String(drawNum).padStart(3, '0')} (${placedTicket?.sureballRoundCode || playRound.roundCode})`;
			toast.success(
				jpCode
					? `${placedTicket?.id ? `Ticket #${placedTicket.id} · ` : ''}${roundLabel} placed! Jackpot Code: ${jpCode}`
					: `${placedTicket?.id ? `Ticket #${placedTicket.id} · ` : ''}${roundLabel} placed! Good luck!`
			);
			setSlip([]);
			await syncUser();
			await queryClient.invalidateQueries({ queryKey: ['sureballs'] });
			await queryClient.invalidateQueries({ queryKey: ['userProfile'] });
			onPlacedSuccess?.();
		} catch (err: unknown) {
			const msg = err instanceof Error ? err.message : 'Failed to place bet.';
			if (msg.toLowerCase().includes('insufficient')) {
				setDepositOpen(true);
			}
			toast.error(msg);
		} finally {
			setSubmitting(false);
		}
	};

	const handleBook = async () => {
		if (!playRound) return toast.error('No open Sure Balls round right now.');
		if (slip.length === 0) return toast.error('Add at least one bet to book.');
		if (!validateTicketTotals()) return;
		if (!isAuthenticated || !user) return toast.error('Please login to book a ticket.');

		try {
			setBooking(true);
			const res = await bookBet(
				{
					customerID: user.customerId,
					dailyGameId: playRound.dailyGameId,
					ticketType: 1,
				},
				buildApiPayloadBets()
			);
			if (res?.ticketId) {
				setBookedId(res.ticketId);
				toast.success(`Booked Ticket #${res.ticketId}`);
			}
		} catch (err: unknown) {
			toast.error(err instanceof Error ? err.message : 'Failed to book bet.');
		} finally {
			setBooking(false);
		}
	};

	return (
		<div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden flex flex-col">
			{/* Slip Header */}
			<div className="bg-gradient-to-r from-[#0A4B7F] to-[#12204D] text-white px-4 py-3 flex items-center justify-between gap-2">
				<div>
					<div className="text-[11px] uppercase tracking-wider text-cyan-200 font-semibold">
						{isNextRoundQueued ? 'Betting Closed — Queued For Next Draw' : 'Betting Open'}
					</div>
					<div className="font-bold text-sm flex items-center gap-2">
						{playRound ? (
							<>
								<span className="rounded bg-cyan-400/25 px-1.5 py-0.5 font-mono text-xs font-extrabold text-cyan-100 border border-cyan-300/40">
									DRAW #{String(playRound.roundNumber).padStart(3, '0')}
								</span>
								<span className="text-xs font-medium text-white/85 truncate">{playRound.roundCode}</span>
							</>
						) : (
							'Loading draw...'
						)}
					</div>
				</div>
				<Badge className="bg-amber-400/20 text-amber-200 border-amber-300/40 text-[11px]">
					Stake ₦{minLineStake}–₦{maxLineStake}/line
				</Badge>
			</div>

			{/* Market Category Tabs */}
			<div className="grid grid-cols-3 bg-slate-100 p-1 gap-1 border-b border-slate-200 text-xs font-bold">
				<button
					type="button"
					onClick={() => setTab('numbers')}
					className={`py-2 rounded-lg transition ${tab === 'numbers' ? 'bg-white text-[#0A4B7F] shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
				>
					6/48 & System
				</button>
				<button
					type="button"
					onClick={() => setTab('colours')}
					className={`py-2 rounded-lg transition ${tab === 'colours' ? 'bg-white text-[#0A4B7F] shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
				>
					8 Colours
				</button>
				<button
					type="button"
					onClick={() => setTab('side')}
					className={`py-2 rounded-lg transition ${tab === 'side' ? 'bg-white text-[#0A4B7F] shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
				>
					Side Markets
				</button>
			</div>

			{/* Market Selector Body */}
			<div className="p-3.5 sm:p-4 space-y-3.5">
				{/* Stake per line selector */}
				<div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
					<span className="text-xs font-bold text-slate-700">Stake / Line:</span>
					<div className="flex items-center gap-1.5 flex-wrap">
						{QUICK_STAKES.filter((s) => s >= minLineStake && s <= maxLineStake).map((s) => (
							<button
								key={s}
								type="button"
								onClick={() => {
									sureballAudio.playBetClick();
									setStakePerLine(s);
								}}
								className={`px-2.5 py-1 rounded-md text-xs font-bold border transition ${
									stakePerLine === s
										? 'bg-[#0A4B7F] text-white border-[#0A4B7F]'
										: 'bg-white text-slate-700 border-slate-300 hover:border-[#0A4B7F]'
								}`}
							>
								₦{s}
							</button>
						))}
						<Input
							type="number"
							min={minLineStake}
							max={maxLineStake}
							value={stakePerLine}
							onChange={(e) => setStakePerLine(Number(e.target.value) || 0)}
							className="w-20 h-7 text-xs font-bold text-right"
						/>
					</div>
				</div>

				{/* TAB 1: 6/48 Numbers + System 7..10 */}
				{tab === 'numbers' && (
					<div className="space-y-3">
						<div className="flex flex-wrap items-center justify-between gap-1.5">
							<div className="flex flex-wrap items-center gap-1">
								{([6, 7, 8, 9, 10] as const).map((cnt) => (
									<button
										key={cnt}
										type="button"
										onClick={() => quickPick(cnt)}
										className="inline-flex items-center gap-1 rounded-full bg-cyan-50 hover:bg-cyan-100 text-[#0A4B7F] border border-cyan-200 px-2.5 py-1 text-[11px] font-bold transition"
									>
										<Shuffle className="w-3 h-3" /> {cnt === 6 ? 'Quick 6' : `Sys ${cnt}`}
									</button>
								))}
							</div>
							{selectedBalls.length > 0 && (
								<button
									type="button"
									onClick={() => setSelectedBalls([])}
									className="text-xs text-rose-600 font-semibold hover:underline"
								>
									Clear ({selectedBalls.length})
								</button>
							)}
						</div>

						{/* 8 colour columns x 6 rows = 48 balls (column matches exact ball colour!) */}
						<div className="grid grid-cols-8 gap-1.5">
							{SUREBALL_COLOURS.map((col) => (
								<div key={col.id} className="flex flex-col items-center gap-1.5">
									<div
										className="w-full text-center text-[9px] font-bold uppercase tracking-tight py-0.5 rounded text-white truncate px-0.5"
										style={{ backgroundColor: col.hex, color: col.id === 6 ? '#1f2937' : '#ffffff' }}
									>
										{col.name}
									</div>
									{[0, 1, 2, 3, 4, 5].map((row) => {
										const ball = col.id + row * 8;
										const isSelected = selectedBalls.includes(ball);
										return (
											<button
												key={ball}
												type="button"
												onClick={() => toggleBall(ball)}
												className={`w-full aspect-square max-w-[38px] rounded-full text-xs font-extrabold transition-all flex items-center justify-center shadow-sm ${
													isSelected
														? 'scale-105 ring-2 ring-offset-1 ring-[#0A4B7F] text-white shadow-md'
														: 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300'
												}`}
												style={
													isSelected
														? {
																background: `radial-gradient(circle at 30% 30%, ${col.hex}, ${col.dark})`,
																color: '#ffffff',
															}
														: undefined
												}
											>
												{ball}
											</button>
										);
									})}
								</div>
							))}
						</div>

						<div className="flex items-center justify-between gap-2 bg-slate-900 text-white rounded-xl p-3">
							<div className="text-xs">
								<div className="text-slate-300">
									Selected: <strong className="text-white">{selectedBalls.length}/10</strong>{' '}
									{currentLines > 0 && (
										<span className="text-cyan-300 font-bold">• {currentLines} line{currentLines > 1 ? 's' : ''}</span>
									)}
								</div>
								<div className="text-sm font-bold text-amber-300">
									Bet Cost: ₦{(currentLines * stakePerLine).toLocaleString()}
								</div>
							</div>
							<Button
								type="button"
								disabled={selectedBalls.length < 6}
								onClick={addMainBetToSlip}
								className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold gap-1"
							>
								<Plus className="w-4 h-4" /> Add Bet
							</Button>
						</div>
					</div>
				)}

				{/* TAB 2: 8 Colour Bets */}
				{tab === 'colours' && (
					<div className="space-y-2.5">
						<p className="text-xs text-slate-600">
							Bet that <strong>all 6 balls of a colour</strong> will be drawn within the 35 main balls (eligible for Clover 2x/3x & Yellow Screen 2x!).
						</p>
						<div className="grid grid-cols-2 gap-2">
							{SUREBALL_COLOURS.map((col) => {
								const colBalls = [0, 1, 2, 3, 4, 5].map((i) => col.id + i * 8);
								const isSelected = selectedDirectKeys.has(marketKey(`SB_COL_${col.id}`, [0]));
								return (
									<button
										key={col.id}
										type="button"
										aria-pressed={isSelected}
										onClick={() => toggleDirectMarketOnSlip(`SB_COL_${col.id}`, [0], `All 6 ${col.name} (${colBalls.join(',')})`)}
										className={`flex flex-col items-start gap-1.5 rounded-xl border p-2.5 text-left transition shadow-sm ${
											isSelected
												? 'border-[#0A4B7F] bg-[#0A4B7F] text-white ring-2 ring-cyan-400/50'
												: 'border-slate-200 hover:border-[#0A4B7F] bg-white hover:bg-slate-50'
										}`}
									>
										<div className="w-full flex items-center justify-between">
											<span className={`inline-flex items-center gap-1.5 text-xs font-extrabold ${isSelected ? 'text-white' : 'text-slate-900'}`}>
												<span className="w-3 h-3 rounded-full ring-1 ring-white/40" style={{ backgroundColor: col.hex }} />
												{col.name}
											</span>
											<span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
												isSelected ? 'bg-amber-400 text-slate-950' : 'text-emerald-700 bg-emerald-50'
											}`}>
												{isSelected ? '✓ Selected' : `Up to ${topMultiplier.toLocaleString()}x`}
											</span>
										</div>
										<div className="flex items-center gap-1">
											{colBalls.map((b) => (
												<span
													key={b}
													className="w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center text-white"
													style={{ backgroundColor: col.hex, color: col.id === 6 ? '#1f2937' : '#ffffff' }}
												>
													{b}
												</span>
											))}
										</div>
									</button>
								);
							})}
						</div>
					</div>
				)}

				{/* TAB 3: Side / Outside Markets */}
				{tab === 'side' && (
					<div className="space-y-3 text-xs">
						{/* Fixed 50/50 side buttons */}
						{[
							{ title: 'First Ball (Ball #1)', codes: ['SB_FB_ODD', 'SB_FB_EVEN', 'SB_FB_OVER', 'SB_FB_UNDER'] },
							{ title: 'Last Ball (Ball #35)', codes: ['SB_LB_ODD', 'SB_LB_EVEN', 'SB_LB_OVER', 'SB_LB_UNDER'] },
							{ title: 'First 5 Balls Drawn', codes: ['SB_F5_OVER', 'SB_F5_UNDER', 'SB_F5_ODD_MORE', 'SB_F5_EVEN_MORE'] },
						].map((grp) => (
							<div key={grp.title} className="space-y-1.5">
								<div className="font-bold text-slate-700">{grp.title}</div>
								<div className="grid grid-cols-2 gap-1.5">
									{grp.codes.map((code) => {
										const m = marketsByCode.get(code);
										if (!m) return null;
										const isSelected = selectedDirectKeys.has(marketKey(code, [0]));
										return (
											<button
												key={code}
												type="button"
												aria-pressed={isSelected}
												onClick={() => toggleDirectMarketOnSlip(code, [0])}
												className={`flex items-center justify-between rounded-lg border px-2.5 py-2 text-left transition ${
													isSelected
														? 'border-[#0A4B7F] bg-[#0A4B7F] text-white shadow-sm ring-2 ring-cyan-400/50'
														: 'border-slate-200 hover:border-[#0A4B7F] bg-slate-50 hover:bg-cyan-50 text-slate-800'
												}`}
											>
												<span className={`font-semibold truncate pr-1 ${isSelected ? 'text-white' : 'text-slate-800'}`}>
													{isSelected ? `✓ ${m.description || m.nap}` : (m.description || m.nap)}
												</span>
												<span className={`font-extrabold shrink-0 ${isSelected ? 'text-amber-300' : 'text-[#0A4B7F]'}`}>
													{m.winFactor.toFixed(2)}x
												</span>
											</button>
										);
									})}
								</div>
							</div>
						))}

						{/* Exact Colour of 1st or Last Ball */}
						{[
							{ title: '1st Ball Exact Colour', prefix: 'SB_FB_COL_' },
							{ title: 'Last Ball Exact Colour', prefix: 'SB_LB_COL_' },
						].map((grp) => {
							const sample = marketsByCode.get(`${grp.prefix}1`);
							return (
								<div key={grp.prefix} className="space-y-1.5">
									<div className="flex items-center justify-between font-bold text-slate-700">
										<span>{grp.title}</span>
										{sample && <span className="text-[#0A4B7F]">{sample.winFactor.toFixed(2)}x</span>}
									</div>
									<div className="grid grid-cols-4 gap-1.5">
										{SUREBALL_COLOURS.map((col) => {
											const code = `${grp.prefix}${col.id}`;
											const isSelected = selectedDirectKeys.has(marketKey(code, [0]));
											return (
												<button
													key={col.id}
													type="button"
													aria-pressed={isSelected}
													onClick={() => toggleDirectMarketOnSlip(code, [0], `${grp.title}: ${col.name}`)}
													className={`rounded-lg py-1.5 px-2 text-[11px] font-bold shadow-sm transition ${
														isSelected
															? 'ring-2 ring-[#0A4B7F] ring-offset-1 scale-[1.03] brightness-110'
															: 'hover:opacity-90'
													}`}
													style={{ backgroundColor: col.hex, color: col.id === 6 ? '#1f2937' : '#ffffff' }}
												>
													{isSelected ? `✓ ${col.name}` : col.name}
												</button>
											);
										})}
									</div>
								</div>
							);
						})}

						{/* Exact Number of 1st or Last Ball */}
						<div className="space-y-1.5 pt-1 border-t border-slate-200">
							<div className="flex items-center justify-between">
								<span className="font-bold text-slate-700">
									Exact Ball Number ({marketsByCode.get(exactPosType)?.winFactor.toFixed(2) ?? '40.80'}x)
								</span>
								<div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-[11px] font-bold">
									<button
										type="button"
										onClick={() => setExactPosType('SB_FB_NUM')}
										className={`px-2 py-0.5 rounded ${exactPosType === 'SB_FB_NUM' ? 'bg-[#0A4B7F] text-white' : 'text-slate-600'}`}
									>
										1st Ball
									</button>
									<button
										type="button"
										onClick={() => setExactPosType('SB_LB_NUM')}
										className={`px-2 py-0.5 rounded ${exactPosType === 'SB_LB_NUM' ? 'bg-[#0A4B7F] text-white' : 'text-slate-600'}`}
									>
										Last Ball
									</button>
								</div>
							</div>
							<div className="grid grid-cols-8 gap-1 max-h-36 overflow-y-auto pr-0.5">
								{Array.from({ length: 48 }, (_, i) => i + 1).map((n) => {
									const col = getSureballColour(n);
									const isSelected = selectedDirectKeys.has(marketKey(exactPosType, [n]));
									return (
										<button
											key={n}
											type="button"
											aria-pressed={isSelected}
											onClick={() =>
												toggleDirectMarketOnSlip(
													exactPosType,
													[n],
													`${exactPosType === 'SB_FB_NUM' ? '1st Ball' : 'Last Ball'} Exact #${n}`
												)
											}
											className={`rounded-md py-1 text-[11px] font-bold border transition ${
												isSelected
													? 'bg-[#0A4B7F] text-white border-[#0A4B7F] ring-2 ring-cyan-400/50'
													: 'bg-slate-100 hover:bg-[#0A4B7F] hover:text-white border-slate-200'
											}`}
											style={{ borderBottomWidth: 2, borderBottomColor: col.hex }}
										>
											{n}
										</button>
									);
								})}
							</div>
						</div>
					</div>
				)}

				{/* Ticket Slip Queue */}
				<div className="border-t border-slate-200 pt-3 space-y-2.5">
					<div className="flex items-center justify-between">
						<span className="text-xs font-extrabold uppercase tracking-wide text-slate-700 flex items-center gap-1.5">
							<TicketIcon className="w-4 h-4 text-[#0A4B7F]" /> Ticket Slip ({slip.length})
						</span>
						{slip.length > 0 && (
							<button type="button" onClick={() => setSlip([])} className="text-[11px] text-rose-600 font-semibold hover:underline">
								Clear All
							</button>
						)}
					</div>

					{slip.length === 0 ? (
						<div className="text-center py-4 rounded-xl bg-slate-50 border border-dashed border-slate-300 text-xs text-slate-500">
							Select numbers, a colour, or side bets above to build your Sure Balls slip.
						</div>
					) : (
						<div className="space-y-1.5 max-h-44 overflow-y-auto pr-0.5">
							{slip.map((item) => (
								<div key={item.uid} className="flex items-center justify-between gap-2 bg-slate-50 rounded-lg px-2.5 py-1.5 border border-slate-200 text-xs">
									<div className="min-w-0">
										<div className="font-bold text-slate-800 truncate">{item.label}</div>
										<div className="text-[11px] text-slate-500">
											{item.lines} line{item.lines > 1 ? 's' : ''} × ₦{item.stakePerLine} = <strong className="text-slate-800">₦{item.amount.toLocaleString()}</strong>
										</div>
									</div>
									<button
										type="button"
										onClick={() => setSlip((prev) => prev.filter((x) => x.uid !== item.uid))}
										className="text-slate-400 hover:text-rose-600 shrink-0"
										aria-label="Remove bet"
									>
										<Trash2 className="w-3.5 h-3.5" />
									</button>
								</div>
							))}
						</div>
					)}

					{/* Jackpot qualification pill */}
					{slip.length > 0 && (
						<div
							className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-[11px] font-semibold ${
								qualifiesForJackpot
									? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
									: 'bg-amber-50 text-amber-800 border border-amber-200'
							}`}
						>
							{qualifiesForJackpot ? (
								<>
									<Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
									<span>Qualifies for a FREE Progressive Jackpot code!</span>
								</>
							) : (
								<>
									<Info className="w-3.5 h-3.5 text-amber-600 shrink-0" />
									<span>Add ₦{(jpMin - totalSlipStake).toLocaleString()} more to unlock a free Jackpot code!</span>
								</>
							)}
						</div>
					)}

					{/* Total & Action Buttons */}
					{roundRolledNotice && (
						<div className="rounded-lg bg-amber-50 border border-amber-300 px-3 py-2 text-[11px] text-amber-900 font-semibold">
							Previous draw closed — slip will target open round <strong>{roundRolledNotice}</strong>. Review before submitting.
						</div>
					)}

					<div className="flex items-center justify-between text-xs pt-1">
						<span className="text-slate-600">Total Ticket Stake:</span>
						<span className="text-base font-extrabold text-slate-900">₦{totalSlipStake.toLocaleString()}</span>
					</div>

					<div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
						<Button
							type="button"
							disabled={slip.length === 0 || submitting || booking || !playRound}
							onClick={handleWager}
							className="bg-[#0A4B7F] hover:bg-[#083B64] text-white font-bold gap-1.5"
						>
							<Wallet className="w-4 h-4" />
							{submitting ? 'Placing...' : 'Place Bet Now'}
						</Button>
						<Button
							type="button"
							variant="outline"
							disabled={slip.length === 0 || submitting || booking || !playRound}
							onClick={handleBook}
							className="font-bold gap-1.5 border-[#0A4B7F] text-[#0A4B7F]"
						>
							<BookmarkCheck className="w-4 h-4" />
							{booking ? 'Booking...' : 'Book Code'}
						</Button>
					</div>
				</div>
			</div>

			<BookedTicketDialog ticketId={bookedId} onClose={() => setBookedId(null)} />

			{depositOpen && (
				<div
					className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
					onClick={() => setDepositOpen(false)}
				>
					<div className="w-full max-w-md relative" onClick={(e) => e.stopPropagation()}>
						<MiniDepositWidget
							compact
							onSuccess={() => {
								setDepositOpen(false);
								syncUser();
							}}
						/>
						<button
							type="button"
							onClick={() => setDepositOpen(false)}
							className="mt-2 w-full rounded-xl bg-white/90 py-2 text-xs font-bold text-slate-700 hover:bg-white"
						>
							Close
						</button>
					</div>
				</div>
			)}
		</div>
	);
}
