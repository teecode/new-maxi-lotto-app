import { Link } from '@tanstack/react-router';
import { ArrowRight, BookOpen, Clock, Gift, History, Play, ShieldCheck, Sparkles, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useSureballHistory, useSureballRules, useSureballState } from '@/hooks/useSureballs';
import {
	getSureballColour,
	roundEndMs,
	roundStartMs,
	SUREBALLS_CLIENT_CLOSE_MARGIN_MS,
} from '@/services/SureballService';
import { formatCurrency } from '@/lib/utils';

function formatCountdown(ms: number): string {
	const totalSec = Math.max(0, Math.floor(ms / 1000));
	const m = Math.floor(totalSec / 60);
	const s = totalSec % 60;
	return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function SureballLandingSpotlight() {
	const { data: rules } = useSureballRules();
	const { data: state, serverNowMs } = useSureballState();
	const { data: history } = useSureballHistory(1, 3);

	const isPaused = rules?.isEnabled === false || state?.isEnabled === false;
	const candidates = [state?.activeRound, state?.nextRound].filter(Boolean);
	const playRound =
		candidates.find(
			(r) =>
				r &&
				serverNowMs >= roundStartMs(r) &&
				serverNowMs < roundEndMs(r) - SUREBALLS_CLIENT_CLOSE_MARGIN_MS,
		) ??
		state?.activeRound ??
		null;

	const countdownMs = playRound
		? Math.max(0, roundEndMs(playRound) - SUREBALLS_CLIENT_CLOSE_MARGIN_MS - serverNowMs)
		: 0;

	const latestSettled = state?.lastRevealedRound ?? history?.items?.[0] ?? null;
	const jackpotPool = state?.jackpotPoolAmount ?? rules?.jackpotPoolAmount ?? 10000;

	return (
		<section
			aria-label="Sure Balls 6/48 live fast-draw game"
			className="relative overflow-hidden bg-gradient-to-br from-[#14072E] via-[#220E4B] to-[#0A2552] py-10 sm:py-12 text-white border-b border-purple-400/25"
		>
			<div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-amber-400/15 blur-3xl" aria-hidden />
			<div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-cyan-400/15 blur-3xl" aria-hidden />

			<div className="container relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
				{/* Left: Headline, Features & Action CTAs */}
				<div className="lg:col-span-7 space-y-4">
					<div className="flex flex-wrap items-center gap-2">
						<span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 text-slate-950 px-3 py-1 text-xs font-black uppercase tracking-wider shadow">
							<Sparkles className="w-3.5 h-3.5" />
							Sure Balls 6/48
						</span>
						<span className="rounded-full border border-emerald-400/40 bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-200">
							{isPaused ? 'Paused · Past Results Available' : 'Live Draw Every 10 Mins · 05:00–24:00 WAT'}
						</span>
					</div>

					<h2 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight">
						Pick 6–10 Numbers &amp; Watch{' '}
						<span className="text-[#FFF100]">35 Balls Draw Live</span> — Win up to{' '}
						<span className="text-[#43f7c8]">10,000×</span>
					</h2>

					<p className="text-sm sm:text-base text-purple-100/90 max-w-2xl leading-relaxed">
						Nigeria&apos;s fast-draw studio game: play Straight 6, System 7–10, 8 Colour sets or Side Bets. Hit early positions for huge multipliers plus 2×/3× Bonus Clovers, 2× Yellow Screen, +5 Ball stake-back &amp; a shared Progressive Jackpot.
					</p>

					<div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
						<div className="rounded-xl bg-white/10 border border-white/15 p-3">
							<div className="text-xs font-extrabold text-amber-300 flex items-center gap-1">
								<Trophy className="w-3.5 h-3.5" /> Progressive Jackpot
							</div>
							<div className="text-sm font-black mt-0.5 tabular-nums">{formatCurrency(jackpotPool)}</div>
						</div>
						<div className="rounded-xl bg-white/10 border border-white/15 p-3">
							<div className="text-xs font-extrabold text-emerald-300 flex items-center gap-1">
								<Sparkles className="w-3.5 h-3.5" /> Clovers &amp; Yellow
							</div>
							<div className="text-xs font-semibold text-white/90 mt-0.5">Up to 3× &amp; 2× boosts</div>
						</div>
						<div className="rounded-xl bg-white/10 border border-white/15 p-3">
							<div className="text-xs font-extrabold text-cyan-300 flex items-center gap-1">
								<Gift className="w-3.5 h-3.5" /> Daily Free Shot
							</div>
							<div className="text-xs font-semibold text-white/90 mt-0.5">₦0 logged-in free entry</div>
						</div>
						<div className="rounded-xl bg-white/10 border border-white/15 p-3">
							<div className="text-xs font-extrabold text-purple-200 flex items-center gap-1">
								<ShieldCheck className="w-3.5 h-3.5" /> From ₦50/line
							</div>
							<div className="text-xs font-semibold text-white/90 mt-0.5">Max ₦2,000,000 payout</div>
						</div>
					</div>

					<div className="flex flex-wrap items-center gap-3 pt-1">
						<Button
							asChild
							size="lg"
							className="h-11 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-6 shadow-lg"
						>
							<Link to="/sure-balls">
								<Play className="w-4 h-4 mr-1.5 fill-current" />
								Play Sure Balls Live
								<ArrowRight className="w-4 h-4 ml-1.5" />
							</Link>
						</Button>
						<Button
							asChild
							variant="outline"
							size="lg"
							className="h-11 rounded-full border-white/25 bg-white/10 hover:bg-white/20 text-white font-bold px-5"
						>
							<Link to="/sure-balls" hash="results">
								<History className="w-4 h-4 mr-1.5" />
								View Past Results
							</Link>
						</Button>
						<Button
							asChild
							variant="ghost"
							size="lg"
							className="h-11 rounded-full text-cyan-200 hover:text-white hover:bg-white/10 font-bold px-4"
						>
							<Link to="/learn/sure-balls">
								<BookOpen className="w-4 h-4 mr-1.5" />
								Learn 6/48 Rules
							</Link>
						</Button>
					</div>
				</div>

				{/* Right: Live Round Ticker & Latest Drawn Balls Card */}
				<div className="lg:col-span-5">
					<div className="rounded-2xl bg-[#0B1028]/90 border border-purple-300/25 p-5 shadow-2xl space-y-4">
						<div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
							<div>
								<p className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
									{playRound ? `Open Round · Draw #${String(playRound.roundNumber).padStart(3, '0')}` : 'Live 6/48 Schedule'}
								</p>
								<p className="font-mono text-sm font-bold text-white mt-0.5">
									{isPaused ? 'Draws Paused' : playRound?.roundCode ?? 'Every 10 mins (05:00–24:00 WAT)'}
								</p>
							</div>
							<div className="rounded-xl bg-amber-400/15 border border-amber-400/40 px-3 py-1.5 text-center shrink-0">
								<div className="text-[10px] font-bold uppercase text-amber-300 flex items-center gap-1 justify-center">
									<Clock className="w-3 h-3" /> {playRound ? 'Closes In' : 'Cadence'}
								</div>
								<div className="font-mono text-base font-black text-white">
									{playRound ? formatCountdown(countdownMs) : '10:00'}
								</div>
							</div>
						</div>

						{latestSettled?.winningOrder?.length ? (
							<div className="space-y-2.5">
								<div className="flex items-center justify-between text-xs">
									<span className="font-bold text-slate-300">
										Latest Draw #{String(latestSettled.roundNumber).padStart(3, '0')} (First 10 of 35)
									</span>
									{latestSettled.jackpotCodeDrawn && (
										<span className="font-mono font-bold text-amber-300">
											JP: {latestSettled.jackpotCodeDrawn}
										</span>
									)}
								</div>
								<div className="flex flex-wrap gap-1.5">
									{latestSettled.winningOrder.slice(0, 10).map((b, i) => {
										const col = getSureballColour(b);
										return (
											<span
												key={`spot-ball-${i}`}
												className="inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-black shadow border border-white/25"
												style={{ backgroundColor: col.hex, color: col.id === 6 ? '#111827' : '#ffffff' }}
											>
												{b}
											</span>
										);
									})}
								</div>
								<div className="flex items-center justify-between pt-1 text-[11px] text-slate-400">
									<span>
										{latestSettled.isYellowScreen ? '★ Yellow Screen 2× · ' : ''}
										{latestSettled.isExtra5Triggered ? '+5 Bonus Triggered · ' : ''}
										Watch full 35-ball replay
									</span>
									<Link to="/sure-balls" hash="results" className="text-cyan-300 font-bold hover:underline">
										All results →
									</Link>
								</div>
							</div>
						) : (
							<div className="rounded-xl bg-white/5 border border-white/10 p-4 text-center space-y-2">
								<p className="text-xs font-semibold text-purple-100">
									Watch 35 colourful balls drop live with 60fps studio animation, Bonus Clovers &amp; instant payouts.
								</p>
								<Link
									to="/sure-balls"
									className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-300 hover:underline"
								>
									Open Live Studio Board <ArrowRight className="w-3.5 h-3.5" />
								</Link>
							</div>
						)}
					</div>
				</div>
			</div>
		</section>
	);
}
