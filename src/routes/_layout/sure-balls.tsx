import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
	Sparkles,
	ShieldCheck,
	Trophy,
	Clock,
	Play,
	HelpCircle,
	History,
	Ticket as TicketIcon,
	X,
	RotateCcw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { SureballBroadcastCanvas } from '@/components/sureballs/SureballBroadcastCanvas';
import { SureballPlaySlip, type SureballSlipItem } from '@/components/sureballs/SureballPlaySlip';
import { SureballSocialProofBar } from '@/components/sureballs/SureballSocialProofBar';
import { SureballDailyFreeShotCard } from '@/components/sureballs/SureballDailyFreeShotCard';
import {
	useSureballFreeShotStatus,
	useSureballHistory,
	useSureballRules,
	useSureballSocialProof,
	useSureballState,
} from '@/hooks/useSureballs';
import { fetchUserTickets } from '@/services/GameService';
import {
	getSureballColour,
	lagosTimeToMs,
	roundEndMs,
	SUREBALLS_CLIENT_CLOSE_MARGIN_MS,
	type SureballRoundSummaryDto,
} from '@/services/SureballService';
import { buildDemoHistory, buildDemoSocialProof, buildDemoSureballRules, buildDemoSureballState } from '@/services/sureballDemo';
import { markSureballsPlayedNow, parseImportedSureballParam } from '@/lib/play-while-you-wait';
import { ContentSections, RichText } from '@/components/content/content-sections';
import { FaqList } from '@/components/faq-data';
import { SURE_BALLS_GUIDE } from '@/content/sure-balls';
import useAuthStore from '@/store/authStore';

export const Route = createFileRoute('/_layout/sure-balls')({
	component: SureBallsPage,
	validateSearch: (search: Record<string, unknown>): { demo?: string; balls?: string; src?: string } => ({
		...(search.demo !== undefined ? { demo: String(search.demo) } : {}),
		...(search.balls !== undefined ? { balls: String(search.balls) } : {}),
		...(search.src !== undefined ? { src: String(search.src) } : {}),
	}),
});

function SureBallsPage() {
	const navigate = useNavigate();
	const { demo, balls: importedBallsParam, src: arrivalSrc } = Route.useSearch();
	const { isAuthenticated } = useAuthStore();
	const [demoEnabled, setDemoEnabled] = useState(() => demo === '1' || demo === 'true');
	const [demoNowMs, setDemoNowMs] = useState(() => Date.now());
	const [demoRevealAtMs, setDemoRevealAtMs] = useState(() => Date.now() - 2500);
	const [demoYellow, setDemoYellow] = useState(false);
	const [demoExtra5, setDemoExtra5] = useState(true);
	const [demoSeed, setDemoSeed] = useState(1064);
	const [previewBalls, setPreviewBalls] = useState<number[]>([]);
	const [replayRequestKey, setReplayRequestKey] = useState(0);
	const [presetCommand, setPresetCommand] = useState<{ seq: number; balls: number[]; toggle?: boolean } | null>(null);
	const [importBannerDismissed, setImportBannerDismissed] = useState(false);
	const [demoPlacedTickets, setDemoPlacedTickets] = useState<
		Array<{ id: number; roundCode: string; amount: number; jackpotCode: string | null; balls: number[] }>
	>([]);

	useEffect(() => {
		if (demo === '1' || demo === 'true') setDemoEnabled(true);
	}, [demo]);

	useEffect(() => {
		const parsed = parseImportedSureballParam(importedBallsParam);
		if (parsed.length > 0) {
			setPresetCommand({ seq: Date.now(), balls: parsed });
			setImportBannerDismissed(false);
		}
	}, [importedBallsParam]);

	useEffect(() => {
		if (!demoEnabled) return;
		const id = window.setInterval(() => setDemoNowMs(Date.now()), 250);
		return () => window.clearInterval(id);
	}, [demoEnabled]);

	const { data: liveRules } = useSureballRules();
	const { data: liveState, serverNowMs: liveServerNowMs } = useSureballState();

	// The demo only runs while Sure Balls is switched on (it must not show the game before launch or while it is off)
	useEffect(() => {
		if (demoEnabled && liveRules && liveRules.isEnabled === false) setDemoEnabled(false);
	}, [demoEnabled, liveRules]);
	const { data: liveHistory } = useSureballHistory(1, 15);
	const { data: liveSocialProof } = useSureballSocialProof();
	const { data: freeShotStatus } = useSureballFreeShotStatus(isAuthenticated && !demoEnabled);

	const demoRules = useMemo(() => (demoEnabled ? buildDemoSureballRules() : undefined), [demoEnabled]);
	const demoState = useMemo(
		() =>
			demoEnabled
				? buildDemoSureballState(demoNowMs, demoRevealAtMs, {
						yellowScreen: demoYellow,
						extra5: demoExtra5,
						drawSeed: demoSeed,
					})
				: undefined,
		[demoEnabled, demoNowMs, demoRevealAtMs, demoYellow, demoExtra5, demoSeed]
	);
	const demoHistory = useMemo(() => (demoEnabled ? buildDemoHistory(demoNowMs) : undefined), [demoEnabled, demoNowMs]);
	const demoSocialProof = useMemo(() => (demoEnabled ? buildDemoSocialProof() : undefined), [demoEnabled]);

	const rules = demoEnabled ? demoRules : liveRules;
	const state = demoEnabled ? demoState : liveState;
	const history = demoEnabled ? demoHistory : liveHistory;
	const socialProof = demoEnabled ? demoSocialProof : liveSocialProof;
	const serverNowMs = demoEnabled ? demoNowMs : liveServerNowMs;

	const { data: myTicketsData, refetch: refetchTickets } = useQuery({
		queryKey: ['sureballs', 'myTickets', isAuthenticated],
		queryFn: () => fetchUserTickets({ pageSize: 25, pageIndex: 0 }),
		enabled: isAuthenticated && !demoEnabled,
		refetchInterval: 10_000,
	});

	const [replayRound, setReplayRound] = useState<SureballRoundSummaryDto | null>(null);
	const [rulesOpen, setRulesOpen] = useState(false);
	const [bottomTab, setBottomTab] = useState<'history' | 'tickets'>('history');

	// Choose which round plays on stage: user-selected replay, else live drawing, else last revealed or betting closed
	const liveStageRound = useMemo(() => {
		if (!state) return null;
		if (state.lastRevealedRound?.phase === 'DRAWING') return state.lastRevealedRound;
		if (state.activeRound?.phase === 'BETTING_CLOSED') return state.activeRound;
		return state.lastRevealedRound ?? state.activeRound ?? null;
	}, [state]);

	const displayRound = replayRound ?? liveStageRound;

	// The slip targets whichever round is open by the server's clock (not by the cached phase), and
	// stops a few seconds before the server does, so a bet is never sent to a round that has closed.
	const playRound = useMemo(() => {
		if (!state || state.isEnabled === false) return null;
		const candidates = [state.activeRound, state.nextRound].filter(Boolean) as SureballRoundSummaryDto[];
		return (
			candidates.find((r) => {
				const startMs = r.startUnixMs ?? lagosTimeToMs(r.startDatetime);
				return serverNowMs >= startMs && serverNowMs < roundEndMs(r) - SUREBALLS_CLIENT_CLOSE_MARGIN_MS;
			}) ?? null
		);
	}, [state, serverNowMs]);

	const isNextRoundQueued = Boolean(playRound && state?.nextRound && playRound.dailyGameId === state.nextRound.dailyGameId);

	const countdownText = useMemo(() => {
		if (!playRound) return '--:--';
		const sec = Math.max(0, Math.ceil((roundEndMs(playRound) - SUREBALLS_CLIENT_CLOSE_MARGIN_MS - serverNowMs) / 1000));
		const m = String(Math.floor(sec / 60)).padStart(2, '0');
		const s = String(sec % 60).padStart(2, '0');
		return `${m}:${s}`;
	}, [playRound, serverNowMs]);

	const sureballTickets = useMemo(() => {
		const list = myTicketsData?.data || [];
		return list.filter((t) => {
			const name = t.game?.name?.toUpperCase() || '';
			return name.includes('SURE BALL') || name.includes('SUREBALL') || Boolean(t.sureballJackpotCode);
		});
	}, [myTicketsData]);

	const highlightedBalls = useMemo(() => {
		const nums = new Set<number>(demoEnabled ? previewBalls : []);
		if (demoEnabled) {
			for (const dt of demoPlacedTickets) {
				for (const n of dt.balls) nums.add(n);
			}
		}
		if (displayRound) {
			for (const t of sureballTickets) {
				const matchesShown =
					t.game?.id === displayRound.dailyGameId ||
					(!replayRound && t.game?.id === state?.activeRound?.dailyGameId);
				if (matchesShown) {
					for (const b of t.betslips || []) {
						for (const n of b.bet1 || []) {
							if (n >= 1 && n <= 48) nums.add(n);
						}
					}
				}
			}
		}
		return Array.from(nums);
	}, [demoEnabled, previewBalls, demoPlacedTickets, displayRound, replayRound, sureballTickets, state?.activeRound?.dailyGameId]);

	return (
		<div className="min-h-screen bg-gradient-to-b from-[#091229] via-[#0F1B3D] to-[#f4f7fb] pt-20 pb-24 sm:pb-12">
			<div className="max-w-7xl mx-auto px-3 sm:px-6 space-y-5">
				{/* Top Hero Strip */}
				<div className="rounded-2xl bg-gradient-to-r from-[#190B36] via-[#27114E] to-[#0E295C] border border-purple-400/25 p-3.5 sm:p-4 text-white shadow-xl flex flex-wrap items-center justify-between gap-3">
					<div className="flex items-center gap-3">
						<div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center font-black text-slate-950 shadow-lg text-lg">
							6/48
						</div>
						<div>
							<div className="flex items-center gap-2 flex-wrap">
								<h1 className="text-lg sm:text-xl font-black tracking-tight text-white">SURE BALLS LIVE</h1>
								<Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-400/40 text-[10px]">
									EVERY 10 MIN • 05:00–24:00
								</Badge>
							</div>
							<p className="text-xs text-purple-200/85">
								{playRound ? `Draw #${String(playRound.roundNumber).padStart(3, '0')} • ${playRound.roundCode}` : 'Fetching live schedule...'}
								{rules ? ` • Max Win ₦${rules.maxPayout.toLocaleString()}` : ''}
							</p>
						</div>
					</div>

					<div className="flex flex-wrap items-center gap-2 sm:gap-3">
						{playRound && (
							<div className="rounded-xl bg-black/35 border border-purple-300/40 px-3 py-1.5 text-center">
								<div className="text-[10px] uppercase tracking-wider text-purple-200 font-bold">Draw Number</div>
								<div className="font-mono text-sm sm:text-base font-black text-white">
									#{String(playRound.roundNumber).padStart(3, '0')}
								</div>
							</div>
						)}

						<div className="rounded-xl bg-black/35 border border-amber-400/35 px-3 py-1.5 text-right">
							<div className="text-[10px] uppercase tracking-wider text-amber-300 font-bold flex items-center gap-1">
								<Trophy className="w-3 h-3" /> Progressive Jackpot
							</div>
							<div className="text-sm sm:text-base font-black text-white">
								₦{(state?.jackpotPoolAmount ?? rules?.jackpotPoolAmount ?? 10000).toLocaleString('en-NG', { minimumFractionDigits: 2 })}
							</div>
						</div>

						<div className="rounded-xl bg-black/35 border border-cyan-400/35 px-3 py-1.5 text-center">
							<div className="text-[10px] uppercase tracking-wider text-cyan-300 font-bold flex items-center gap-1">
								<Clock className="w-3 h-3" /> {isNextRoundQueued ? 'Next Round' : 'Betting Closes'}
							</div>
							<div className="font-mono text-sm sm:text-base font-black text-white">{countdownText}</div>
						</div>

						<Button
							type="button"
							variant="outline"
							size="sm"
							onClick={() => setRulesOpen(true)}
							className="bg-white/10 hover:bg-white/20 text-white border-white/20 gap-1"
						>
							<HelpCircle className="w-4 h-4" />
							<span className="hidden sm:inline">Rules & Odds</span>
						</Button>

						</div>
				</div>

				{demoEnabled && (
					<div className="rounded-xl bg-amber-500/15 border border-amber-400/40 px-3.5 py-2.5 text-white flex flex-wrap items-center justify-between gap-2 text-xs">
						<div className="flex items-center gap-2 flex-wrap">
							<Badge className="bg-amber-400 text-slate-950 font-extrabold">INTERACTIVE DEMO PREVIEW</Badge>
							<span className="text-amber-100">
								60fps Studio Canvas + Full Play Slip (picks highlight live on the draw board!)
							</span>
						</div>
						<div className="flex flex-wrap items-center gap-1.5">
							<Button
								type="button"
								size="sm"
								onClick={() => {
									setDemoSeed((s) => s + 1);
									setDemoRevealAtMs(Date.now() - 1500);
									setReplayRound(null);
								}}
								className="h-7 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold gap-1 text-[11px]"
							>
								<RotateCcw className="w-3 h-3" /> Restart Draw Video
							</Button>
							<Button
								type="button"
								size="sm"
								variant="outline"
								onClick={() => setDemoYellow((y) => !y)}
								className={`h-7 text-[11px] font-bold border-amber-300/50 ${
									demoYellow ? 'bg-amber-400 text-slate-950' : 'bg-black/30 text-amber-200 hover:bg-black/50'
								}`}
							>
								Yellow 2x: {demoYellow ? 'ON' : 'OFF'}
							</Button>
							<Button
								type="button"
								size="sm"
								variant="outline"
								onClick={() => setDemoExtra5((e) => !e)}
								className={`h-7 text-[11px] font-bold border-cyan-300/50 ${
									demoExtra5 ? 'bg-cyan-400 text-slate-950' : 'bg-black/30 text-cyan-200 hover:bg-black/50'
								}`}
							>
								+5 Bonus: {demoExtra5 ? 'ON' : 'OFF'}
							</Button>
						</div>
					</div>
				)}

				{/* Live Social Proof (Recent Wins Ticker + Hot/Cold/Most Picked) */}
				<SureballSocialProofBar
					data={socialProof}
					selectedBalls={previewBalls}
					onToggleBall={(ball) => setPresetCommand({ seq: Date.now(), balls: [ball], toggle: true })}
					onLoadPresetBalls={(balls) => setPresetCommand({ seq: Date.now(), balls })}
				/>

				{/* Daily Free 6/48 Shot Hook */}
				<SureballDailyFreeShotCard
					status={freeShotStatus}
					playRound={playRound}
					selectedBalls={previewBalls}
					demoMode={demoEnabled}
					onClaimed={() => {
						markSureballsPlayedNow();
						void refetchTickets();
					}}
				/>

				{/* Imported from 5/90 Play-While-You-Wait Notice */}
				{arrivalSrc === 'wait' && importedBallsParam && !importBannerDismissed && (
					<div className="rounded-xl bg-emerald-500/20 border border-emerald-300/45 px-3.5 py-2 text-xs text-white flex items-center justify-between gap-2">
						<span>
							Numbers imported from your 5/90 slip and loaded into the 6/48 board below — pick stake &amp; tap <strong>Add to Ticket Slip</strong>!
						</span>
						<button
							type="button"
							onClick={() => setImportBannerDismissed(true)}
							className="text-white/80 hover:text-white shrink-0"
							aria-label="Dismiss import notice"
						>
							<X className="w-4 h-4" />
						</button>
					</div>
				)}

				{/* Main Two-Column Arena */}
				<div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
					{/* Left: 60fps HD Studio Stage */}
					<div className="lg:col-span-7 xl:col-span-7 space-y-3">
						{replayRound && (
							<div className="flex items-center justify-between bg-amber-500/20 border border-amber-400/40 text-amber-100 px-3.5 py-2 rounded-xl text-xs font-semibold">
								<span>Replaying past round: <strong>{replayRound.roundCode}</strong></span>
								<button
									type="button"
									onClick={() => {
										setReplayRound(null);
										setReplayRequestKey(0);
									}}
									className="inline-flex items-center gap-1 text-white hover:text-amber-200 underline"
								>
									<X className="w-3.5 h-3.5" /> Return to Live
								</button>
							</div>
						)}

						<SureballBroadcastCanvas
							round={displayRound}
							nextRound={state?.nextRound ?? state?.activeRound}
							jackpotPoolAmount={state?.jackpotPoolAmount ?? rules?.jackpotPoolAmount ?? 10000}
							serverNowMs={serverNowMs}
							ballIntervalMs={state?.ballIntervalMs ?? rules?.ballIntervalMs}
							revealDelaySeconds={state?.revealDelaySeconds ?? rules?.revealDelaySeconds}
							highlightedBalls={highlightedBalls}
							replayRequestKey={replayRequestKey}
							onToggleFullscreen={() =>
								navigate({ to: '/sure-balls-tv', search: demoEnabled ? { demo: '1' } : {} })
							}
						/>

						{/* Feature Highlights */}
						<div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
							<div className="rounded-xl bg-white/10 backdrop-blur-md border border-white/15 p-2.5 text-white">
								<div className="font-bold text-emerald-300 flex items-center gap-1">♣ Bonus Clovers</div>
								<div className="text-[11px] text-white/75 mt-0.5">Hit 1 Clover = 2x, 2 Clovers = 3x win!</div>
							</div>
							<div className="rounded-xl bg-white/10 backdrop-blur-md border border-white/15 p-2.5 text-white">
								<div className="font-bold text-amber-300 flex items-center gap-1"><Sparkles className="w-3.5 h-3.5" /> Yellow Screen</div>
								<div className="text-[11px] text-white/75 mt-0.5">Golden bonus round doubles all 6-ball wins!</div>
							</div>
							<div className="rounded-xl bg-white/10 backdrop-blur-md border border-white/15 p-2.5 text-white">
								<div className="font-bold text-cyan-300">+5 Ball Saver</div>
								<div className="text-[11px] text-white/75 mt-0.5">Finish 6th number in balls 36–40 = 1x refund!</div>
							</div>
							<div className="rounded-xl bg-white/10 backdrop-blur-md border border-white/15 p-2.5 text-white">
								<div className="font-bold text-purple-200 flex items-center gap-1"><ShieldCheck className="w-3.5 h-3.5" /> Verified Fair</div>
								<div className="text-[11px] text-white/75 mt-0.5">Every draw sequence is independently auditable!</div>
							</div>
						</div>
					</div>

					{/* Right: Interactive Play Slip */}
					<div className="lg:col-span-5 xl:col-span-5">
						{!demoEnabled && state?.isEnabled === false && (
							<div className="mb-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900">
								Sure Balls is closed at the moment. Past draws are still shown here.
							</div>
						)}
						<SureballPlaySlip
							rules={rules}
							playRound={playRound}
							isNextRoundQueued={isNextRoundQueued}
							demoMode={demoEnabled}
							presetCommand={presetCommand}
							onSelectedBallsChange={setPreviewBalls}
							onDemoPlace={(items: SureballSlipItem[], jpCode, totalStake) => {
								const balls = Array.from(new Set(items.flatMap((i) => i.balls))).filter((n) => n >= 1 && n <= 48);
								setDemoPlacedTickets((prev) => [
									{
										id: 8800 + prev.length + 1,
										roundCode: playRound?.roundCode || 'DEMO',
										amount: totalStake,
										jackpotCode: jpCode,
										balls,
									},
									...prev,
								]);
								setBottomTab('tickets');
							}}
							onPlacedSuccess={() => {
								markSureballsPlayedNow();
								void refetchTickets();
							}}
						/>
					</div>
				</div>

				{/* Bottom Section: Recent Rounds & My Tickets */}
				<div className="bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden">
					<div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5 bg-slate-50">
						<div className="flex items-center gap-2">
							<button
								type="button"
								onClick={() => setBottomTab('history')}
								className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
									bottomTab === 'history' ? 'bg-[#0A4B7F] text-white' : 'text-slate-600 hover:bg-slate-200'
								}`}
							>
								<History className="w-3.5 h-3.5" /> Recent Draws & Replay
							</button>
							<button
								type="button"
								onClick={() => setBottomTab('tickets')}
								className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
									bottomTab === 'tickets' ? 'bg-[#0A4B7F] text-white' : 'text-slate-600 hover:bg-slate-200'
								}`}
							>
								<TicketIcon className="w-3.5 h-3.5" /> My Sure Balls Tickets ({demoEnabled ? demoPlacedTickets.length : sureballTickets.length})
							</button>
						</div>
					</div>

					<div className="p-4">
						{bottomTab === 'history' && (
							<div className="space-y-2.5">
								{!history?.items?.length ? (
									<div className="text-center py-8 text-sm text-slate-500">No settled Sure Balls rounds yet today.</div>
								) : (
									history.items.map((item) => (
										<div
											key={item.dailyGameId}
											className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 hover:bg-slate-50 transition"
										>
											<div className="space-y-1">
												<div className="flex flex-wrap items-center gap-2">
													<span className="rounded-md bg-[#0A4B7F]/10 px-2 py-0.5 font-mono text-xs font-extrabold text-[#0A4B7F]">
														Draw #{String(item.roundNumber).padStart(3, '0')}
													</span>
													<span className="font-mono font-bold text-xs text-slate-700">{item.roundCode}</span>
													{item.isYellowScreen && (
														<Badge className="bg-amber-100 text-amber-800 border-amber-300 text-[10px]">2x Yellow</Badge>
													)}
													{item.isExtra5Triggered && (
														<Badge className="bg-orange-100 text-orange-800 border-orange-300 text-[10px]">+5 Balls</Badge>
													)}
													{item.jackpotCodeDrawn && (
														<Badge className="bg-purple-100 text-purple-800 border-purple-300 text-[10px] font-mono">
															JP: {item.jackpotCodeDrawn}
														</Badge>
													)}
												</div>
												{item.winningOrder?.length > 0 && (
													<div className="flex flex-wrap gap-1 pt-0.5">
														{item.winningOrder.slice(0, 10).map((b, i) => {
															const col = getSureballColour(b);
															return (
																<span
																	key={`${item.dailyGameId}-${i}`}
																	className="inline-flex items-center justify-center w-6 h-6 rounded-full text-[11px] font-bold text-white"
																	style={{ backgroundColor: col.hex, color: col.id === 6 ? '#1f2937' : '#ffffff' }}
																	title={`Pos ${i + 1}`}
																>
																	{b}
																</span>
															);
														})}
														<span className="text-xs text-slate-400 self-center pl-1">… (35 balls)</span>
													</div>
												)}
											</div>

											<div className="flex items-center gap-2 shrink-0">
												{item.hasResult && (
													<Button
														type="button"
														size="sm"
														variant="outline"
														onClick={() => {
															setReplayRound(item);
															setReplayRequestKey((k) => k + 1);
															window.scrollTo({ top: 0, behavior: 'smooth' });
														}}
														className="gap-1 text-xs font-bold"
													>
														<Play className="w-3.5 h-3.5 text-[#0A4B7F]" /> Replay
													</Button>
												)}
											</div>
										</div>
									))
								)}
							</div>
						)}

						{bottomTab === 'tickets' && (
							<div>
								{demoEnabled ? (
									demoPlacedTickets.length === 0 ? (
										<div className="text-center py-8 text-sm text-slate-500">
											Add numbers on the right and click <strong>Place Bet Now</strong> to test a demo ticket!
										</div>
									) : (
										<div className="space-y-2.5">
											{demoPlacedTickets.map((t) => (
												<div key={t.id} className="rounded-xl border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
													<div className="space-y-1">
														<div className="flex items-center gap-2 flex-wrap">
															<span className="font-bold text-slate-900">Demo Ticket #{t.id}</span>
															<span className="text-slate-500">{t.roundCode}</span>
															<Badge variant="outline">Open (Demo)</Badge>
															{t.jackpotCode && (
																<Badge className="bg-amber-100 text-amber-900 border-amber-300 font-mono">
																	JP Code: {t.jackpotCode}
																</Badge>
															)}
														</div>
														<div className="text-slate-600">
															Stake: <strong>₦{t.amount.toLocaleString()}</strong>
															{t.balls.length > 0 && ` • Picked: ${t.balls.join(', ')}`}
														</div>
													</div>
												</div>
											))}
										</div>
									)
								) : !isAuthenticated ? (
									<div className="text-center py-8 text-sm text-slate-500">Login to view your Sure Balls tickets and Jackpot codes.</div>
								) : sureballTickets.length === 0 ? (
									<div className="text-center py-8 text-sm text-slate-500">You have not placed any Sure Balls tickets yet.</div>
								) : (
									<div className="space-y-2.5">
										{sureballTickets.map((t) => (
											<a
												key={t.id}
												href={`/tickets/${t.id}`}
												className="block rounded-xl border border-slate-200 hover:border-[#0A4B7F]/40 hover:bg-slate-50/70 p-3 transition text-xs"
											>
												<div className="flex flex-wrap items-center justify-between gap-2">
													<div className="space-y-1">
														<div className="flex items-center gap-2 flex-wrap">
															<span className="font-bold text-slate-900">Ticket #{t.id}</span>
															<span className="text-slate-500 font-mono">{t.sureballRoundCode || t.game?.name}</span>
															<Badge variant="outline">{t.status?.name || 'Pending'}</Badge>
															{t.amount === 0 && (
																<Badge className="bg-purple-100 text-purple-900 border-purple-300 text-[10px]">
																	FREE 6/48 SHOT
																</Badge>
															)}
															{t.sureballJackpotCode && (
																<Badge className="bg-amber-100 text-amber-900 border-amber-300 font-mono">
																	JP Code: {t.sureballJackpotCode}
																</Badge>
															)}
															{(t.sureballJackpotWonAmount ?? 0) > 0 && (
																<Badge className="bg-emerald-500 text-white">
																	JACKPOT WON: ₦{t.sureballJackpotWonAmount!.toLocaleString()}
																</Badge>
															)}
														</div>
														<div className="text-slate-600">
															Stake: <strong>₦{t.amount.toLocaleString()}</strong> • Won: <strong className="text-emerald-700">₦{(t.wonAmount || 0).toLocaleString()}</strong>
														</div>
													</div>
													<span className="text-[11px] font-semibold text-[#0A4B7F]">View Slip →</span>
												</div>
											</a>
										))}
									</div>
								)}
							</div>
						)}
					</div>
				</div>

				{/* Crawlable & Player Guide Section */}
				<section aria-labelledby="sure-balls-guide-heading" className="pt-4 space-y-6">
					<div className="rounded-3xl bg-white border border-slate-100 shadow-sm p-6 sm:p-8 space-y-4">
						<h2 id="sure-balls-guide-heading" className="text-xl sm:text-2xl font-bold text-[#0A4B7F]">
							{SURE_BALLS_GUIDE.title} — {SURE_BALLS_GUIDE.subtitle}
						</h2>
						<p className="text-sm sm:text-base text-slate-600 leading-relaxed">
							<RichText text={SURE_BALLS_GUIDE.intro} />
						</p>
						{SURE_BALLS_GUIDE.toc && (
							<nav aria-label="Sure Balls guide contents" className="pt-2 border-t border-slate-100">
								<div className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">On this page</div>
								<ol className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3 text-sm">
									{SURE_BALLS_GUIDE.sections.map((section, i) => (
										<li key={section.id}>
											<a href={`#${section.id}`} className="flex gap-2 text-[#0185B6] hover:text-[#0A4B7F] hover:underline">
												<span className="text-slate-400">{i + 1}.</span>
												{section.heading}
											</a>
										</li>
									))}
								</ol>
							</nav>
						)}
					</div>

					<ContentSections sections={SURE_BALLS_GUIDE.sections} />

					{SURE_BALLS_GUIDE.faq && (
						<div className="space-y-4">
							<h2 id="sure-balls-faq" className="text-xl sm:text-2xl font-bold text-[#0A4B7F]">
								Sure Balls 6/48 — Frequently Asked Questions
							</h2>
							<FaqList items={SURE_BALLS_GUIDE.faq} name="sure-balls-faq" />
						</div>
					)}

					{SURE_BALLS_GUIDE.disclaimer && (
						<p className="text-xs text-slate-500 leading-relaxed">{SURE_BALLS_GUIDE.disclaimer}</p>
					)}
				</section>
			</div>

			{/* Rules & Paytable Modal */}
			<Dialog open={rulesOpen} onOpenChange={setRulesOpen}>
				<DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
					<DialogHeader>
						<DialogTitle>Sure Balls 6/48 — Rules & Paytable</DialogTitle>
					</DialogHeader>
					<div className="space-y-3 text-xs text-slate-700">
						<p>
							In every round, <strong>35 balls</strong> are drawn from <strong>48 numbered balls (1–48)</strong>.
							Hit all 6 numbers of any ticket line or colour within the 35 drawn balls — the earlier your 6th ball lands (position 6 to 35), the higher the multiplier!
						</p>
						<ul className="list-disc pl-4 space-y-1">
							<li><strong>System Bets:</strong> Pick 7 (7 lines), 8 (28 lines), 9 (84 lines), or 10 (210 lines) numbers at ₦50–₦500 per line.</li>
							<li><strong>Bonus Clovers:</strong> 2 random clovers sit between positions 6–35. Land 1 clover = 2x; land 2 clovers = 3x!</li>
							<li><strong>+5 Ball Bonus:</strong> Triggers randomly (10%); if your 6th ball arrives in positions 36–40, you get a 1x stake refund.</li>
							<li><strong>Yellow Screen:</strong> Golden round (4% chance) doubles all 6-ball & Colour payouts.</li>
							<li><strong>Progressive Jackpot:</strong> Tickets ≥ ₦{rules?.jackpotMinTicketStake ?? 200} receive a free {rules?.jackpotCodeDigits ?? 4}-digit Jackpot code.</li>
						</ul>
						{rules?.paytable && (
							<div className="grid grid-cols-5 gap-1.5 pt-2">
								{rules.paytable.map((p) => (
									<div key={p.position} className="rounded-lg bg-slate-100 px-2 py-1 text-center">
										<div className="text-[10px] text-slate-500">Pos {p.position}</div>
										<div className="font-bold text-slate-900">{p.multiplier.toLocaleString()}x</div>
									</div>
								))}
							</div>
						)}
					</div>
				</DialogContent>
			</Dialog>

		</div>
	);
}
