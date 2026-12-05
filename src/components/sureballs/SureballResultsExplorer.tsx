import { useMemo, useState } from 'react';
import { Link } from '@tanstack/react-router';
import {
	Calendar,
	ChevronDown,
	ChevronLeft,
	ChevronRight,
	ChevronUp,
	Play,
	RotateCcw,
	Search,
	ShieldCheck,
	Sparkles,
	Trophy,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useSureballHistory } from '@/hooks/useSureballs';
import {
	getSureballColour,
	lagosTimeToMs,
	type SureballHistoryResponseDto,
	type SureballRoundSummaryDto,
} from '@/services/SureballService';

type BonusFilter = 'all' | 'yellow' | 'extra5' | 'jackpot';

interface SureballResultsExplorerProps {
	demoHistory?: SureballHistoryResponseDto;
	activeReplayId?: number | null;
	onReplay?: (round: SureballRoundSummaryDto) => void;
}

function formatWatTimestamp(round: SureballRoundSummaryDto): string {
	const ms = round.drawCompletedAtUnixMs ?? lagosTimeToMs(round.drawCompletedAt || round.revealAt || round.endDatetime);
	if (!ms) return round.date?.slice(0, 10) || '';
	return new Date(ms).toLocaleString('en-NG', {
		timeZone: 'Africa/Lagos',
		day: '2-digit',
		month: 'short',
		hour: '2-digit',
		minute: '2-digit',
	});
}

export function SureballResultsExplorer({
	demoHistory,
	activeReplayId,
	onReplay,
}: SureballResultsExplorerProps) {
	const [page, setPage] = useState(1);
	const [dateFilter, setDateFilter] = useState<string>('');
	const [searchQuery, setSearchQuery] = useState<string>('');
	const [bonusFilter, setBonusFilter] = useState<BonusFilter>('all');
	const [expandedIds, setExpandedIds] = useState<Record<number, boolean>>({});

	const pageSize = 10;
	const { data: liveHistory, isLoading, isFetching } = useSureballHistory(
		page,
		pageSize,
		dateFilter || undefined,
	);

	const history = demoHistory ?? liveHistory;

	const filteredItems = useMemo(() => {
		const raw = history?.items ?? [];
		const q = searchQuery.trim().toUpperCase();
		return raw.filter((item) => {
			if (bonusFilter === 'yellow' && !item.isYellowScreen) return false;
			if (bonusFilter === 'extra5' && !item.isExtra5Triggered) return false;
			if (bonusFilter === 'jackpot' && !item.jackpotCodeDrawn) return false;
			if (q) {
				const haystack = `${item.roundNumber} #${String(item.roundNumber).padStart(3, '0')} ${item.roundCode} ${item.jackpotCodeDrawn ?? ''}`.toUpperCase();
				if (!haystack.includes(q)) return false;
			}
			return true;
		});
	}, [history?.items, bonusFilter, searchQuery]);

	const toggleExpand = (id: number) => {
		setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
	};

	const totalPages = history?.totalPages ?? 1;

	return (
		<div className="space-y-4">
			{/* Filter Toolbar */}
			<div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
				<div className="flex flex-wrap items-center gap-2">
					<div className="relative flex items-center">
						<Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
						<input
							type="date"
							aria-label="Filter Sure Balls draws by date"
							value={dateFilter}
							onChange={(e) => {
								setDateFilter(e.target.value);
								setPage(1);
							}}
							className="h-9 rounded-lg border border-slate-200 bg-white pl-8 pr-2.5 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0185B6]/40"
						/>
					</div>

					{dateFilter && (
						<Button
							type="button"
							variant="ghost"
							size="sm"
							onClick={() => {
								setDateFilter('');
								setPage(1);
							}}
							className="h-9 px-2.5 text-xs text-slate-600"
						>
							<RotateCcw className="w-3.5 h-3.5 mr-1" /> All Dates
						</Button>
					)}

					<div className="relative flex items-center">
						<Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
						<input
							type="text"
							placeholder="Draw # or Jackpot..."
							value={searchQuery}
							onChange={(e) => setSearchQuery(e.target.value)}
							className="h-9 w-44 rounded-lg border border-slate-200 bg-white pl-8 pr-2.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0185B6]/40"
						/>
					</div>
				</div>

				<div className="flex flex-wrap items-center gap-1.5">
					{(
						[
							{ id: 'all', label: 'All Draws' },
							{ id: 'yellow', label: '2× Yellow Screen' },
							{ id: 'extra5', label: '+5 Bonus' },
							{ id: 'jackpot', label: 'Jackpot Code' },
						] as const
					).map((chip) => (
						<button
							key={chip.id}
							type="button"
							onClick={() => setBonusFilter(chip.id)}
							className={`rounded-full px-3 py-1 text-[11px] font-bold transition cursor-pointer ${
								bonusFilter === chip.id
									? 'bg-[#0A4B7F] text-white shadow-sm'
									: 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
							}`}
						>
							{chip.label}
						</button>
					))}
				</div>
			</div>

			{/* Draw Cards */}
			{isLoading && !history ? (
				<div className="text-center py-10 text-sm text-slate-500">Loading Sure Balls draw history…</div>
			) : filteredItems.length === 0 ? (
				<div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 py-10 text-center space-y-2">
					<p className="text-sm font-semibold text-slate-700">
						No Sure Balls draws matched this filter.
					</p>
					<p className="text-xs text-slate-500">
						Try clearing the date filter or switching back to All Draws.
					</p>
				</div>
			) : (
				<div className="space-y-3">
					{filteredItems.map((item) => {
						const expanded = !!expandedIds[item.dailyGameId];
						const clovers = new Set(item.cloverPositions ?? []);
						const ballsToShow = expanded
							? (item.winningOrder ?? []).slice(0, 35)
							: (item.winningOrder ?? []).slice(0, 10);
						const isReplayingThis = activeReplayId === item.dailyGameId;

						return (
							<div
								key={item.dailyGameId}
								className={`rounded-2xl border p-3.5 sm:p-4 transition ${
									isReplayingThis
										? 'border-amber-400 bg-amber-50/50 shadow-sm'
										: 'border-slate-200 bg-white hover:border-slate-300'
								}`}
							>
								<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
									<div className="flex flex-wrap items-center gap-2">
										<span className="rounded-md bg-[#0A4B7F]/10 px-2.5 py-0.5 font-mono text-xs font-extrabold text-[#0A4B7F]">
											Draw #{String(item.roundNumber).padStart(3, '0')}
										</span>
										<span className="font-mono font-bold text-xs text-slate-800">{item.roundCode}</span>
										<span className="text-[11px] text-slate-500">{formatWatTimestamp(item)} WAT</span>
										{item.isYellowScreen && (
											<Badge className="bg-amber-100 text-amber-800 border-amber-300 text-[10px]">
												<Sparkles className="w-2.5 h-2.5 mr-1" /> 2× Yellow
											</Badge>
										)}
										{item.isExtra5Triggered && (
											<Badge className="bg-orange-100 text-orange-800 border-orange-300 text-[10px]">
												+5 Balls
											</Badge>
										)}
										{item.jackpotCodeDrawn && (
											<Badge className="bg-purple-100 text-purple-800 border-purple-300 text-[10px] font-mono">
												<Trophy className="w-2.5 h-2.5 mr-1" /> JP: {item.jackpotCodeDrawn}
											</Badge>
										)}
										{item.drandRound && (
											<span className="inline-flex items-center gap-1 text-[10px] text-slate-500 font-mono">
												<ShieldCheck className="w-3 h-3 text-emerald-600" />
												drand #{item.drandRound}
											</span>
										)}
									</div>

									<div className="flex items-center gap-2 shrink-0">
										{(item.winningOrder?.length ?? 0) > 10 && (
											<Button
												type="button"
												size="sm"
												variant="ghost"
												onClick={() => toggleExpand(item.dailyGameId)}
												className="h-8 px-2.5 text-xs font-bold text-[#0185B6] hover:text-[#0A4B7F]"
											>
												{expanded ? (
													<>
														<ChevronUp className="w-3.5 h-3.5 mr-1" /> Collapse
													</>
												) : (
													<>
														<ChevronDown className="w-3.5 h-3.5 mr-1" /> All 35+5 Balls
													</>
												)}
											</Button>
										)}

										{onReplay ? (
											<Button
												type="button"
												size="sm"
												variant={isReplayingThis ? 'primary' : 'outline'}
												onClick={() => onReplay(item)}
												className={`h-8 gap-1 text-xs font-bold ${
													isReplayingThis ? 'bg-amber-500 hover:bg-amber-600 text-slate-950' : ''
												}`}
											>
												<Play className="w-3 h-3" /> {isReplayingThis ? 'Replaying' : 'Replay'}
											</Button>
										) : (
											<Button asChild size="sm" variant="outline" className="h-8 gap-1 text-xs font-bold">
												<Link to="/sure-balls">
													<Play className="w-3 h-3" /> Play &amp; Replay
												</Link>
											</Button>
										)}
									</div>
								</div>

								{/* Drawn Numbers Grid */}
								{ballsToShow.length > 0 && (
									<div className="mt-3 space-y-2">
										<div className="flex flex-wrap items-center gap-1.5">
											{ballsToShow.map((b, i) => {
												const pos = i + 1;
												const isClover = clovers.has(pos);
												const col = getSureballColour(b);
												return (
													<div
														key={`${item.dailyGameId}-b-${pos}`}
														className="flex flex-col items-center"
														title={`Position ${pos}${isClover ? ' (Bonus Clover)' : ''}`}
													>
														<span
															className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-extrabold shadow-sm ${
																isClover ? 'ring-2 ring-emerald-500 ring-offset-1' : ''
															}`}
															style={{ backgroundColor: col.hex, color: col.id === 6 ? '#1f2937' : '#ffffff' }}
														>
															{b}
														</span>
														{expanded && (
															<span className={`text-[9px] mt-0.5 font-mono ${isClover ? 'text-emerald-700 font-extrabold' : 'text-slate-400'}`}>
																{isClover ? `${pos}♣` : `#${pos}`}
															</span>
														)}
													</div>
												);
											})}
											{!expanded && (item.winningOrder?.length ?? 0) > 10 && (
												<button
													type="button"
													onClick={() => toggleExpand(item.dailyGameId)}
													className="text-xs font-semibold text-[#0185B6] hover:underline px-2 cursor-pointer"
												>
													+{item.winningOrder.length - 10} more balls
												</button>
											)}
										</div>

										{expanded && (item.extra5Balls?.length ?? 0) > 0 && (
											<div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
												<span className="text-[11px] font-extrabold uppercase tracking-wider text-orange-700 mr-1">
													+5 Bonus (36–40):
												</span>
												{item.extra5Balls.map((b, i) => {
													const col = getSureballColour(b);
													return (
														<span
															key={`${item.dailyGameId}-ex-${i}`}
															className="inline-flex items-center justify-center w-6 h-6 rounded-full text-[11px] font-bold border border-orange-300"
															style={{ backgroundColor: col.hex, color: col.id === 6 ? '#1f2937' : '#ffffff' }}
														>
															{b}
														</span>
													);
												})}
											</div>
										)}
									</div>
								)}
							</div>
						);
					})}
				</div>
			)}

			{/* Pagination Footer */}
			{!demoHistory && totalPages > 1 && (
				<div className="flex items-center justify-between pt-2 border-t border-slate-200 text-xs text-slate-600">
					<span>
						Page <strong>{page}</strong> of <strong>{totalPages}</strong> ({history?.totalCount ?? filteredItems.length} draws)
						{isFetching ? ' · Updating…' : ''}
					</span>
					<div className="flex items-center gap-1.5">
						<Button
							type="button"
							variant="outline"
							size="sm"
							disabled={page <= 1}
							onClick={() => setPage((p) => Math.max(1, p - 1))}
							className="h-8 px-2.5 text-xs"
						>
							<ChevronLeft className="w-3.5 h-3.5 mr-0.5" /> Prev
						</Button>
						<Button
							type="button"
							variant="outline"
							size="sm"
							disabled={page >= totalPages}
							onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
							className="h-8 px-2.5 text-xs"
						>
							Next <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
						</Button>
					</div>
				</div>
			)}
		</div>
	);
}
