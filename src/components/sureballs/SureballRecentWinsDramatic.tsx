import { Crown, Flame, Play, ShieldCheck, Sparkles, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatCurrency, maskPublicName } from '@/lib/utils';
import type { SureballSocialProofDto } from '@/services/SureballService';

interface SureballRecentWinsDramaticProps {
	data?: SureballSocialProofDto;
	onReplayRoundCode?: (roundCode: string) => void;
	onScrollToSlip?: () => void;
}

function formatWonRelative(iso?: string): string {
	if (!iso) return 'Just paid';
	const ms = Date.parse(iso);
	if (Number.isNaN(ms)) return 'Just paid';
	const diffMin = Math.max(0, Math.floor((Date.now() - ms) / 60_000));
	if (diffMin < 1) return 'Just now';
	if (diffMin < 60) return `${diffMin}m ago`;
	const diffHr = Math.floor(diffMin / 60);
	if (diffHr < 24) return `${diffHr}h ago`;
	return `${Math.floor(diffHr / 24)}d ago`;
}

export function SureballRecentWinsDramatic({
	data,
	onScrollToSlip,
}: SureballRecentWinsDramaticProps) {
	const wins = data?.recentWins ?? [];
	const sortedByAmount = [...wins].sort((a, b) => b.amount - a.amount);
	const heroWin = sortedByAmount[0];
	const feedWins = wins.filter((w) => w !== heroWin).slice(0, 6);

	return (
		<section
			aria-label="Recent Sure Balls Winners"
			className="rounded-3xl bg-gradient-to-br from-[#12062B] via-[#1E0B3E] to-[#0A2647] border border-amber-400/35 shadow-2xl shadow-purple-950/50 p-5 sm:p-7 text-white relative overflow-hidden"
		>
			{/* Dramatic Stage Lighting */}
			<div className="absolute -top-20 left-1/4 w-72 h-44 rounded-full bg-amber-400/20 blur-3xl pointer-events-none" />
			<div className="absolute -bottom-20 right-1/4 w-72 h-44 rounded-full bg-emerald-400/15 blur-3xl pointer-events-none" />

			<div className="relative z-10 space-y-5">
				{/* Header */}
				<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/15 pb-4">
					<div>
						<div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-emerald-300 mb-2">
							<span className="relative flex h-2 w-2">
								<span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
								<span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
							</span>
							Live Sure Balls Winner Wall
						</div>
						<h2 className="text-xl sm:text-2xl font-black tracking-tight flex items-center gap-2">
							<Trophy className="w-6 h-6 text-amber-400 shrink-0" />
							<span>Recent Sure Bets Cashouts</span>
						</h2>
						<p className="text-xs sm:text-sm text-white/75 mt-0.5">
							Verified winners across recent 10-minute rounds — player names partially masked for privacy.
						</p>
					</div>

					{onScrollToSlip && (
						<Button
							type="button"
							size="sm"
							onClick={onScrollToSlip}
							className="rounded-full bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-black px-5 shrink-0 shadow-lg shadow-amber-500/25"
						>
							<Play className="w-3.5 h-3.5 fill-current mr-1.5" /> Play Next Round
						</Button>
					)}
				</div>

				{wins.length === 0 ? (
					<div className="rounded-2xl bg-black/30 border border-white/15 p-6 text-center space-y-2">
						<Sparkles className="w-8 h-8 text-amber-300 mx-auto" />
						<p className="font-extrabold text-base text-white">New 10-Minute Draw About to Drop!</p>
						<p className="text-xs text-white/70 max-w-md mx-auto">
							Every paid ticket winning above stake appears live right here as soon as its 35-ball round settles.
						</p>
					</div>
				) : (
					<div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
						{/* Hero Big Cashout Spotlight */}
						{heroWin && (
							<div className="lg:col-span-5 rounded-2xl bg-gradient-to-br from-amber-500/20 via-purple-900/50 to-slate-950/90 border border-amber-400/50 p-5 flex flex-col justify-between gap-4 relative overflow-hidden">
								<div className="flex items-center justify-between gap-2">
									<span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 text-slate-950 px-3 py-1 text-[11px] font-black uppercase tracking-wider shadow">
										<Crown className="w-3.5 h-3.5" />
										{heroWin.isJackpot ? 'JACKPOT HIT!' : 'Top Recent Win'}
									</span>
									{heroWin.roundNumber > 0 && (
										<span className="rounded-lg bg-white/10 border border-white/20 px-2.5 py-0.5 text-[11px] font-mono font-bold text-cyan-200">
											Round #{String(heroWin.roundNumber).padStart(3, '0')}
										</span>
									)}
								</div>

								<div className="space-y-2">
									<div className="text-xs uppercase tracking-widest font-bold text-amber-200/90 flex items-center gap-1.5">
										<Flame className="w-4 h-4 text-amber-400" />
										Winner: <span className="text-white font-black text-sm">{maskPublicName(heroWin.displayName)}</span>
									</div>
									<div className="text-3xl sm:text-4xl font-black text-amber-300 tracking-tight tabular-nums drop-shadow">
										{formatCurrency(heroWin.amount)}
									</div>
								</div>

								<div className="flex items-center justify-between gap-2 pt-3 border-t border-white/15 text-[11px] text-white/80">
									<span className="inline-flex items-center gap-1 text-emerald-300 font-bold">
										<ShieldCheck className="w-3.5 h-3.5" /> Instant Wallet Credit
									</span>
									<span className="font-mono text-white/70">{formatWonRelative(heroWin.wonAt)}</span>
								</div>
							</div>
						)}

						{/* Multi-Card Live Winners Feed */}
						<div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
							{(feedWins.length > 0 ? feedWins : [heroWin]).filter(Boolean).map((win, idx) => (
								<div
									key={`${win.roundCode}-${idx}`}
									className={`rounded-2xl border p-3.5 flex items-center justify-between gap-3 transition ${
										win.isJackpot
											? 'bg-amber-400/15 border-amber-400/45'
											: 'bg-black/35 border-white/15 hover:border-emerald-400/40'
									}`}
								>
									<div className="flex items-center gap-3 min-w-0">
										<div className="h-9 w-9 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 text-slate-950 font-black text-xs flex items-center justify-center shrink-0 shadow">
											₦
										</div>
										<div className="min-w-0">
											<div className="flex items-center gap-1.5 flex-wrap">
												<span className="font-black text-sm text-white truncate">
													{maskPublicName(win.displayName)}
												</span>
												{win.isJackpot && (
													<span className="rounded bg-amber-400 text-slate-950 px-1.5 py-0.5 text-[9px] font-black uppercase">
														JACKPOT
													</span>
												)}
											</div>
											<div className="text-[11px] text-white/65 flex items-center gap-1.5 mt-0.5">
												{win.roundNumber > 0 && (
													<span className="font-mono text-cyan-200">
														Draw #{String(win.roundNumber).padStart(3, '0')}
													</span>
												)}
												<span>•</span>
												<span>{formatWonRelative(win.wonAt)}</span>
											</div>
										</div>
									</div>

									<div className="text-right shrink-0">
										<div className="text-sm sm:text-base font-black text-emerald-300 tabular-nums">
											{formatCurrency(win.amount)}
										</div>
										<div className="text-[10px] font-semibold text-white/55">Paid</div>
									</div>
								</div>
							))}
						</div>
					</div>
				)}
			</div>
		</section>
	);
}
