import { Flame, Info, Snowflake, Sparkles, Trophy, Users } from 'lucide-react';
import { getSureballColour, type SureballSocialProofDto } from '@/services/SureballService';
import { formatCurrency, maskPublicName } from '@/lib/utils';

interface SureballSocialProofBarProps {
	data?: SureballSocialProofDto;
	onToggleBall?: (ball: number) => void;
	onLoadPresetBalls?: (balls: number[], label: string) => void;
	selectedBalls?: number[];
}

export function SureballSocialProofBar({
	data,
	onToggleBall,
	onLoadPresetBalls,
	selectedBalls = [],
}: SureballSocialProofBarProps) {
	if (!data) return null;

	const hotTopSix = data.hotBalls.slice(0, 6).map((b) => b.ball);
	const coldTopSix = data.coldBalls.slice(0, 6).map((b) => b.ball);
	const pickedTopSix = data.mostPickedBalls.slice(0, 6).map((b) => b.ball);

	return (
		<div className="space-y-3">
			{/* Dramatic Live Wins Ticker */}
			<div className="rounded-2xl bg-gradient-to-r from-[#1A0938] via-[#0B2D39] to-[#1A0938] border border-amber-400/40 px-3.5 py-2.5 text-white flex items-center gap-3 overflow-hidden shadow-lg shadow-black/25">
				<span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400 text-slate-950 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider shrink-0 shadow">
					<span className="w-1.5 h-1.5 rounded-full bg-slate-950 animate-ping" />
					<Trophy className="w-3 h-3" /> Live Wins
				</span>
				<div className="flex-1 overflow-x-auto no-scrollbar">
					{data.recentWins.length > 0 ? (
						<div className="flex items-center gap-3 whitespace-nowrap text-xs">
							{data.recentWins.map((win, idx) => (
								<div
									key={`${win.roundCode}-${idx}`}
									className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1 border ${
										win.isJackpot
											? 'bg-amber-400/20 border-amber-400/60'
											: 'bg-black/35 border-white/10'
									}`}
								>
									<Sparkles className="w-3 h-3 text-amber-300 shrink-0" />
									<span className="font-extrabold text-white">{maskPublicName(win.displayName)}</span>
									<span className="text-slate-300">cashed</span>
									<span className="font-black text-amber-300 tabular-nums">
										{formatCurrency(win.amount)}
									</span>
									{win.roundNumber > 0 && (
										<span className="text-[10px] rounded bg-white/10 px-1.5 py-0.5 text-cyan-200 font-mono">
											#{String(win.roundNumber).padStart(3, '0')}
										</span>
									)}
									{win.isJackpot && (
										<span className="text-[10px] rounded bg-amber-400 text-slate-950 font-black px-1.5 py-0.5">
											JACKPOT
										</span>
									)}
								</div>
							))}
						</div>
					) : (
						<div className="text-xs text-slate-200 truncate">
							Draws every 10 minutes • Hit 6 of 48 balls to win up to 10,000× + Progressive Jackpot!
						</div>
					)}
				</div>
			</div>

			{/* Hot, Cold & Most Picked Strip */}
			{(data.hotBalls.length > 0 || data.coldBalls.length > 0 || data.mostPickedBalls.length > 0) && (
				<div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-white">
					{/* Hot Numbers */}
					{data.hotBalls.length > 0 && (
						<div className="rounded-xl bg-white/10 backdrop-blur-md border border-orange-300/25 p-2.5 space-y-2">
							<div className="flex items-center justify-between gap-2">
								<span className="text-[11px] font-extrabold text-orange-300 flex items-center gap-1">
									<Flame className="w-3.5 h-3.5" /> Drawn Most
									{data.sampledRoundsCount > 0 && (
										<span className="text-[10px] font-normal text-white/60">({data.sampledRoundsCount} draws)</span>
									)}
								</span>
								{hotTopSix.length === 6 && onLoadPresetBalls && (
									<button
										type="button"
										onClick={() => onLoadPresetBalls(hotTopSix, 'Drawn most lately')}
										className="text-[10px] font-bold rounded-full bg-orange-400/20 hover:bg-orange-400/35 text-orange-200 border border-orange-300/35 px-2 py-0.5 transition"
									>
										Load 6
									</button>
								)}
							</div>
							<div className="flex flex-wrap gap-1">
								{data.hotBalls.slice(0, 6).map((item) => {
									const col = getSureballColour(item.ball);
									const active = selectedBalls.includes(item.ball);
									return (
										<button
											key={`hot-${item.ball}`}
											type="button"
											onClick={() => onToggleBall?.(item.ball)}
											title={`Drawn ${item.hitCount} times — click to add/remove`}
											className={`inline-flex items-center gap-1 rounded-full pl-1 pr-1.5 py-0.5 text-[11px] font-bold border transition ${
												active ? 'bg-amber-400 text-slate-950 border-white' : 'bg-black/30 text-white border-white/15 hover:border-orange-300'
											}`}
										>
											<span
												className="w-4 h-4 rounded-full inline-flex items-center justify-center text-[10px] font-black"
												style={{ backgroundColor: col.hex, color: col.id === 6 ? '#1f2937' : '#ffffff' }}
											>
												{item.ball}
											</span>
											<span className="text-[9px] opacity-80">{item.hitCount}×</span>
										</button>
									);
								})}
							</div>
						</div>
					)}

					{/* Cold Numbers */}
					{data.coldBalls.length > 0 && (
						<div className="rounded-xl bg-white/10 backdrop-blur-md border border-cyan-300/25 p-2.5 space-y-2">
							<div className="flex items-center justify-between gap-2">
								<span className="text-[11px] font-extrabold text-cyan-300 flex items-center gap-1">
									<Snowflake className="w-3.5 h-3.5" /> Drawn Least
								</span>
								{coldTopSix.length === 6 && onLoadPresetBalls && (
									<button
										type="button"
										onClick={() => onLoadPresetBalls(coldTopSix, 'Drawn least lately')}
										className="text-[10px] font-bold rounded-full bg-cyan-400/20 hover:bg-cyan-400/35 text-cyan-200 border border-cyan-300/35 px-2 py-0.5 transition"
									>
										Load 6
									</button>
								)}
							</div>
							<div className="flex flex-wrap gap-1">
								{data.coldBalls.slice(0, 6).map((item) => {
									const col = getSureballColour(item.ball);
									const active = selectedBalls.includes(item.ball);
									return (
										<button
											key={`cold-${item.ball}`}
											type="button"
											onClick={() => onToggleBall?.(item.ball)}
											title={`Drawn ${item.hitCount} times — click to add/remove`}
											className={`inline-flex items-center gap-1 rounded-full pl-1 pr-1.5 py-0.5 text-[11px] font-bold border transition ${
												active ? 'bg-amber-400 text-slate-950 border-white' : 'bg-black/30 text-white border-white/15 hover:border-cyan-300'
											}`}
										>
											<span
												className="w-4 h-4 rounded-full inline-flex items-center justify-center text-[10px] font-black"
												style={{ backgroundColor: col.hex, color: col.id === 6 ? '#1f2937' : '#ffffff' }}
											>
												{item.ball}
											</span>
											<span className="text-[9px] opacity-80">{item.hitCount}×</span>
										</button>
									);
								})}
							</div>
						</div>
					)}

					{/* Most Picked by Players */}
					<div className="rounded-xl bg-white/10 backdrop-blur-md border border-purple-300/25 p-2.5 space-y-2">
						<div className="flex items-center justify-between gap-2">
							<span className="text-[11px] font-extrabold text-purple-200 flex items-center gap-1">
								<Users className="w-3.5 h-3.5" /> Most Picked
							</span>
							{pickedTopSix.length === 6 && onLoadPresetBalls ? (
								<button
									type="button"
									onClick={() => onLoadPresetBalls(pickedTopSix, 'Top 6 Player Picks')}
									className="text-[10px] font-bold rounded-full bg-purple-400/20 hover:bg-purple-400/35 text-purple-100 border border-purple-300/35 px-2 py-0.5 transition"
								>
									Load 6
								</button>
							) : null}
						</div>
						{data.mostPickedBalls.length > 0 ? (
							<div className="flex flex-wrap gap-1">
								{data.mostPickedBalls.slice(0, 6).map((item) => {
									const col = getSureballColour(item.ball);
									const active = selectedBalls.includes(item.ball);
									return (
										<button
											key={`pop-${item.ball}`}
											type="button"
											onClick={() => onToggleBall?.(item.ball)}
											title={`${item.sharePercent}% of recent picks`}
											className={`inline-flex items-center gap-1 rounded-full pl-1 pr-1.5 py-0.5 text-[11px] font-bold border transition ${
												active ? 'bg-amber-400 text-slate-950 border-white' : 'bg-black/30 text-white border-white/15 hover:border-purple-300'
											}`}
										>
											<span
												className="w-4 h-4 rounded-full inline-flex items-center justify-center text-[10px] font-black"
												style={{ backgroundColor: col.hex, color: col.id === 6 ? '#1f2937' : '#ffffff' }}
											>
												{item.ball}
											</span>
											<span className="text-[9px] opacity-80">{item.sharePercent}%</span>
										</button>
									);
								})}
							</div>
						) : (
							<p className="text-[11px] text-white/70">Player favourites update live as bets come in.</p>
						)}
					</div>
				</div>
			)}

			{(data.hotBalls.length > 0 || data.coldBalls.length > 0) && (
				<p className="flex items-start gap-1.5 text-[11px] leading-snug text-white/70">
					<Info className="w-3.5 h-3.5 shrink-0 mt-px" />
					{data.frequencyNote ||
						'Every Sure Balls draw is random and independent. How often a ball came up before does not make it more or less likely next time.'}
				</p>
			)}
		</div>
	);
}
