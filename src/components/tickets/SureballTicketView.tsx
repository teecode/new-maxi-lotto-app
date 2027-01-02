import { Link } from '@tanstack/react-router';
import { Award, CheckCircle2, Clock, Hash, Play, ShieldCheck, Sparkles, Ticket as TicketIcon, Trophy } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { formatCurrency } from '@/lib/utils';
import { fullDateTimeFormat } from '@/lib/game-time';
import {
	fetchSureballRound,
	getSureballColour,
	SUREBALL_COLOURS,
	type SureballRoundSummaryDto,
} from '@/services/SureballService';
import type { GameTicket } from '@/types/game';
import { useQuery } from '@tanstack/react-query';

export function isSureballTicket(ticket: GameTicket): boolean {
	return Boolean(
		ticket.sureballRoundCode ||
			ticket.sureballRoundNumber ||
			ticket.sureballJackpotCode ||
			ticket.game?.name?.toUpperCase().includes('SURE BALL'),
	);
}

export function extractSureballRoundNumber(
	ticket: GameTicket,
	round?: SureballRoundSummaryDto | null,
): number | null {
	if (round?.roundNumber && round.roundNumber > 0) return round.roundNumber;
	if (ticket.sureballRoundNumber && ticket.sureballRoundNumber > 0) return ticket.sureballRoundNumber;
	if (ticket.sureballRoundCode) {
		const m = ticket.sureballRoundCode.match(/-(\d{1,4})$/);
		if (m) return Number(m[1]);
	}
	return null;
}

function getColourFromBetCode(code?: string): (typeof SUREBALL_COLOURS)[number] | undefined {
	if (!code) return undefined;
	const match = code.toUpperCase().match(/^SB_(?:COL|FB_COL|LB_COL)_(\d+)$/);
	if (!match) return undefined;
	const colId = Number(match[1]);
	return SUREBALL_COLOURS.find((c) => c.id === colId);
}

export function SureballTicketView({
	ticket,
	compact = false,
}: {
	ticket: GameTicket;
	compact?: boolean;
}) {
	const { data: round } = useQuery({
		queryKey: ['sureballs', 'round', ticket.sureballRoundCode],
		queryFn: () => fetchSureballRound(ticket.sureballRoundCode!),
		enabled: Boolean(ticket.sureballRoundCode),
		staleTime: 60_000,
	});

	const roundNumber = extractSureballRoundNumber(ticket, round);
	const roundCode = ticket.sureballRoundCode || round?.roundCode || null;
	const statusName = ticket.status?.name || 'Undecided';
	const isWon = statusName === 'Won' || statusName === 'Paid';
	const isLost = statusName === 'Lost';
	const isFreeShot = ticket.amount === 0;
	const jpWon = ticket.sureballJackpotWonAmount ?? 0;

	const drawnPosByBall = new Map<number, number>();
	round?.winningOrder?.forEach((ball, idx) => drawnPosByBall.set(ball, idx + 1));
	const extra5Set = new Set<number>(round?.extra5Balls ?? []);
	const cloverSet = new Set<number>(round?.cloverPositions ?? []);

	return (
		<div className="bg-white">
			{/* Signature Sure Balls 6/48 Header */}
			<div className="bg-gradient-to-br from-[#14072E] via-[#26114E] to-[#0A4B7F] text-white p-5 sm:p-6 relative overflow-hidden">
				<div className="absolute -top-10 -left-10 w-40 h-40 rounded-full bg-amber-400/15 blur-2xl pointer-events-none" />
				<div className="absolute -bottom-12 -right-10 w-48 h-48 rounded-full bg-purple-500/20 blur-2xl pointer-events-none" />

				<div className="relative z-10 flex flex-col items-center text-center gap-2.5">
					<div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 border border-amber-300/40 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-amber-300">
						<Sparkles className="w-3.5 h-3.5" /> Sure Balls 6/48 Ticket
					</div>

					<div className="flex items-center gap-2 flex-wrap justify-center">
						<h2 className={compact ? 'text-xl font-black' : 'text-2xl sm:text-3xl font-black'}>
							{roundNumber ? `Round #${String(roundNumber).padStart(3, '0')}` : ticket.game?.name || 'Sure Balls 6/48'}
						</h2>
						<Badge
							className={`px-3 py-0.5 text-xs font-black uppercase tracking-wider border-0 ${
								isWon
									? 'bg-emerald-400 text-slate-950'
									: isLost
										? 'bg-rose-500 text-white'
										: 'bg-white/20 text-white'
							}`}
						>
							{statusName}
						</Badge>
						{isFreeShot && (
							<Badge className="bg-purple-400 text-slate-950 font-black text-[10px] uppercase">
								Daily Free 6/48 Shot
							</Badge>
						)}
					</div>

					<div className="flex flex-wrap items-center justify-center gap-2 text-xs text-white/80 font-mono">
						<span className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 border border-white/15">
							<TicketIcon className="w-3.5 h-3.5 text-cyan-300" />
							Ticket #{ticket.id}
						</span>
						{roundCode && (
							<span className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 border border-white/15">
								<Hash className="w-3.5 h-3.5 text-amber-300" />
								{roundCode}
							</span>
						)}
					</div>

					{/* Round Bonus Badges (when settled/revealed) */}
					{round?.hasResult && (
						<div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
							{round.isYellowScreen && (
								<span className="inline-flex items-center gap-1 rounded-full bg-amber-400 text-slate-950 px-2.5 py-0.5 text-[11px] font-black">
									<Sparkles className="w-3 h-3" /> Yellow Screen 2× Round
								</span>
							)}
							{round.isExtra5Triggered && (
								<span className="inline-flex items-center gap-1 rounded-full bg-cyan-400/20 border border-cyan-300/40 text-cyan-200 px-2.5 py-0.5 text-[11px] font-bold">
									+5 Bonus Saver Active
								</span>
							)}
							{round.cloverPositions?.length > 0 && (
								<span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 border border-emerald-300/40 text-emerald-200 px-2.5 py-0.5 text-[11px] font-bold">
									♣ Clovers at #{round.cloverPositions.join(' & #')}
								</span>
							)}
							{round.drandRound && (
								<span className="inline-flex items-center gap-1 rounded-full bg-white/10 border border-white/15 text-white/80 px-2.5 py-0.5 text-[11px] font-mono">
									<ShieldCheck className="w-3 h-3 text-emerald-300" /> drand #{round.drandRound}
								</span>
							)}
						</div>
					)}
				</div>
			</div>

			{/* Progressive Jackpot Highlight Banner */}
			{ticket.sureballJackpotCode ? (
				<div className="mx-4 sm:mx-6 -mt-4 relative z-20 rounded-2xl bg-gradient-to-r from-amber-50 via-yellow-50 to-amber-100 border-2 border-amber-300 p-3.5 sm:p-4 shadow-md flex flex-wrap items-center justify-between gap-3">
					<div className="flex items-center gap-3">
						<div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400 text-slate-950 shadow-sm shrink-0">
							<Trophy className="w-5 h-5" />
						</div>
						<div>
							<p className="text-[10px] font-black uppercase tracking-wider text-amber-800">
								Progressive Jackpot Entry Code
							</p>
							<div className="flex items-center gap-1.5 mt-0.5">
								{ticket.sureballJackpotCode.split('').map((digit, i) => (
									<span
										key={i}
										className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-slate-950 text-amber-300 font-mono text-sm font-black shadow-inner"
									>
										{digit}
									</span>
								))}
							</div>
						</div>
					</div>

					<div className="text-right">
						{jpWon > 0 ? (
							<div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 text-white px-3 py-1 text-xs font-black shadow">
								<Award className="w-4 h-4" /> JACKPOT WON: {formatCurrency(jpWon)}
							</div>
						) : round?.jackpotCodeDrawn ? (
							<div>
								<p className="text-[10px] font-bold uppercase text-amber-800">Winning Round Code</p>
								<p className="font-mono text-sm font-black text-slate-900 tracking-widest">
									{round.jackpotCodeDrawn}
								</p>
							</div>
						) : (
							<span className="inline-flex items-center gap-1 text-xs font-bold text-amber-900">
								<Clock className="w-3.5 h-3.5" /> Matches at round close
							</span>
						)}
					</div>
				</div>
			) : !isFreeShot ? (
				<div className="mx-4 sm:mx-6 mt-4 rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2 text-xs text-slate-600 flex items-center gap-2">
					<Trophy className="w-4 h-4 text-amber-500 shrink-0" />
					<span>No Jackpot code on this slip (tickets of ₦200 or more include a free Progressive Jackpot code).</span>
				</div>
			) : null}

			{/* Ticket Totals Summary Strip */}
			<div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 sm:p-6 border-b border-slate-100">
				<div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
					<p className="text-[10px] font-bold uppercase text-slate-400">Placed</p>
					<p className="text-xs sm:text-sm font-bold text-[#0A4B7F] mt-0.5">
						{fullDateTimeFormat(ticket.dateRegistered)}
					</p>
				</div>
				<div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
					<p className="text-[10px] font-bold uppercase text-slate-400">Round No.</p>
					<p className="text-xs sm:text-sm font-black font-mono text-[#0A4B7F] mt-0.5">
						{roundNumber ? `#${String(roundNumber).padStart(3, '0')}` : 'Live 6/48'}
					</p>
				</div>
				<div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
					<p className="text-[10px] font-bold uppercase text-slate-400">Total Stake</p>
					<p className="text-xs sm:text-sm font-black text-[#0A4B7F] mt-0.5">
						{isFreeShot ? 'FREE SHOT' : formatCurrency(ticket.amount)}
					</p>
				</div>
				<div
					className={`rounded-xl border p-3 ${
						isWon ? 'bg-emerald-50 border-emerald-200' : 'bg-blue-50/70 border-blue-100'
					}`}
				>
					<p className="text-[10px] font-bold uppercase text-slate-500">
						{isWon ? 'Won Amount' : 'Max Possible Win'}
					</p>
					<p className={`text-sm sm:text-base font-black mt-0.5 ${isWon ? 'text-emerald-700' : 'text-[#0A4B7F]'}`}>
						{isWon ? formatCurrency(ticket.wonAmount) : formatCurrency(ticket.possibleWin)}
					</p>
				</div>
			</div>

			{/* Betslips */}
			<div className="p-4 sm:p-6 space-y-4">
				<div className="flex flex-wrap items-center justify-between gap-2">
					<h3 className="flex items-center gap-2 font-black text-sm sm:text-base text-[#0A4B7F]">
						<span className="w-1.5 h-5 bg-amber-400 rounded-full block" />
						Your Selections ({ticket.betslips.length})
					</h3>
					{round?.hasResult && (
						<div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500">
							<span className="inline-flex items-center gap-1">
								<span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" /> Drawn in 35
							</span>
							{round.isExtra5Triggered && (
								<span className="inline-flex items-center gap-1">
									<span className="w-2.5 h-2.5 rounded-full bg-cyan-500 inline-block" /> +5 Saver
								</span>
							)}
						</div>
					)}
				</div>

				<div className="space-y-3">
					{ticket.betslips.map((slip, index) => {
						const colourMeta = getColourFromBetCode(slip.betType?.code);
						const pickedBalls = (slip.bet1 ?? []).filter((b) => b > 0);
						const displayBalls =
							pickedBalls.length > 0
								? pickedBalls
								: slip.betType?.code?.toUpperCase().startsWith('SB_COL_') && colourMeta
									? SUREBALL_COLOURS.find((c) => c.id === colourMeta.id)
										? Array.from({ length: 6 }, (_, i) => colourMeta.id + i * 8)
										: []
									: [];
						const slipWon = slip.status?.name === 'Won' || (slip.wonAmount ?? 0) > 0;

						return (
							<div
								key={slip.id ?? index}
								className={`rounded-2xl border overflow-hidden transition ${
									slipWon ? 'border-emerald-300 bg-emerald-50/30 shadow-sm' : 'border-slate-200 bg-white'
								}`}
							>
								<div className="px-4 py-2.5 bg-slate-50 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
									<div className="flex items-center gap-2 flex-wrap">
										{colourMeta && (
											<span
												className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
												style={{ backgroundColor: colourMeta.hex }}
											/>
										)}
										<span className="font-black text-xs sm:text-sm text-[#0A4B7F]">
											{slip.betType?.description || slip.betType?.name || slip.betType?.code}
										</span>
										<Badge variant="outline" className="text-[10px] font-mono bg-white">
											{slip.betType?.code}
										</Badge>
										{slip.lines > 1 && (
											<Badge className="bg-purple-100 text-purple-900 border-0 text-[10px] font-bold">
												System · {slip.lines} lines
											</Badge>
										)}
									</div>

									<Badge
										className={`text-[10px] font-bold border-0 ${
											slipWon
												? 'bg-emerald-500 text-white'
												: slip.status?.name === 'Lost'
													? 'bg-rose-100 text-rose-700'
													: 'bg-slate-200 text-slate-700'
										}`}
									>
										{slipWon && (slip.wonAmount ?? 0) > 0
											? `Won ${formatCurrency(slip.wonAmount)}`
											: slip.status?.name || 'Undecided'}
									</Badge>
								</div>

								<div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
									<div className="flex-1">
										{displayBalls.length > 0 ? (
											<div className="flex flex-wrap gap-2">
												{displayBalls.map((ball, bIdx) => {
													const col = getSureballColour(ball);
													const drawPos = drawnPosByBall.get(ball);
													const inExtra5 = extra5Set.has(ball);
													const hasClover = drawPos ? cloverSet.has(drawPos) : false;
													const notDrawnYet = round?.hasResult && !drawPos && !inExtra5;

													return (
														<div key={`${ball}-${bIdx}`} className="relative flex flex-col items-center">
															<div
																className={`h-9 w-9 rounded-full flex items-center justify-center font-black text-sm shadow-sm transition ${
																	drawPos
																		? 'ring-2 ring-emerald-500 ring-offset-2'
																		: inExtra5
																			? 'ring-2 ring-cyan-500 ring-offset-2'
																			: notDrawnYet
																				? 'opacity-40 grayscale-[40%]'
																				: ''
																}`}
																style={{
																	backgroundColor: col.hex,
																	color: col.id === 6 ? '#111827' : '#ffffff',
																}}
															>
																{ball}
															</div>
															{hasClover && (
																<span
																	title="Hit on a Bonus Clover slot!"
																	className="absolute -top-1.5 -right-1.5 bg-emerald-600 text-white text-[9px] font-black rounded-full w-4 h-4 flex items-center justify-center shadow"
																>
																	♣
																</span>
															)}
															{drawPos && (
																<span className="mt-1 text-[9px] font-mono font-bold text-emerald-700">
																	#{drawPos}
																</span>
															)}
															{!drawPos && inExtra5 && (
																<span className="mt-1 text-[9px] font-mono font-bold text-cyan-700">
																	+5
																</span>
															)}
														</div>
													);
												})}
											</div>
										) : (
											<div className="inline-flex items-center gap-2 rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-xs sm:text-sm font-bold text-[#0A4B7F]">
												<CheckCircle2 className="w-4 h-4 text-[#0185B6]" />
												<span>{slip.betType?.description || slip.betType?.code}</span>
												{slip.betType?.winFactor > 0 && (
													<span className="rounded bg-amber-100 text-amber-900 px-1.5 py-0.5 text-[11px] font-mono font-black">
														{slip.betType.winFactor}×
													</span>
												)}
											</div>
										)}
									</div>

									<div className="flex sm:flex-col items-end justify-between sm:justify-center gap-1 shrink-0 border-t sm:border-t-0 pt-2.5 sm:pt-0 border-slate-100">
										<div className="text-[11px] text-slate-500">
											{slip.lines} {slip.lines === 1 ? 'line' : 'lines'} × ₦{slip.stakePerLine.toLocaleString()}
										</div>
										<div className="text-lg font-black font-mono text-teal-700 bg-teal-50 border border-teal-100 rounded-lg px-2.5 py-0.5">
											{isFreeShot ? '₦0 (Free)' : formatCurrency(slip.amount)}
										</div>
									</div>
								</div>
							</div>
						);
					})}
				</div>

				{/* Compact Round Draw Sequence Footer (when drawn) */}
				{round?.hasResult && round.winningOrder?.length > 0 && (
					<div className="rounded-2xl bg-slate-900 text-white p-4 space-y-2.5">
						<div className="flex flex-wrap items-center justify-between gap-2">
							<span className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
								Official Draw Sequence · Round #{String(round.roundNumber).padStart(3, '0')}
							</span>
							<Link
								to="/sure-balls"
								className="inline-flex items-center gap-1 text-[11px] font-bold text-cyan-300 hover:text-cyan-200"
							>
								<Play className="w-3 h-3 fill-current" /> Watch / Replay Draws
							</Link>
						</div>
						<div className="flex flex-wrap gap-1.5">
							{round.winningOrder.map((ball, i) => {
								const pos = i + 1;
								const col = getSureballColour(ball);
								const isClover = cloverSet.has(pos);
								return (
									<span
										key={`draw-${pos}`}
										title={`Ball #${pos}: ${ball}${isClover ? ' (Bonus Clover)' : ''}`}
										className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-[10px] font-black relative ${
											isClover ? 'ring-2 ring-emerald-400' : ''
										}`}
										style={{
											backgroundColor: col.hex,
											color: col.id === 6 ? '#111827' : '#ffffff',
										}}
									>
										{ball}
									</span>
								);
							})}
							{round.isExtra5Triggered &&
								round.extra5Balls?.map((ball, i) => {
									const col = getSureballColour(ball);
									return (
										<span
											key={`e5-${i}`}
											title={`+5 Saver Ball: ${ball}`}
											className="inline-flex items-center justify-center w-6 h-6 rounded-full text-[10px] font-black ring-2 ring-cyan-400"
											style={{
												backgroundColor: col.hex,
												color: col.id === 6 ? '#111827' : '#ffffff',
											}}
										>
											{ball}
										</span>
									);
								})}
						</div>
					</div>
				)}
			</div>
		</div>
	);
}
