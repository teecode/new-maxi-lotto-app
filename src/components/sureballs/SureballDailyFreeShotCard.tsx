import { useState } from 'react';
import { Gift, Shuffle, Sparkles, CheckCircle2, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
	getSureballColour,
	playSureballFreeShot,
	type SureballFreeShotStatusDto,
	type SureballRoundSummaryDto,
} from '@/services/SureballService';
import useAuthStore from '@/store/authStore';

interface SureballDailyFreeShotCardProps {
	status?: SureballFreeShotStatusDto;
	playRound: SureballRoundSummaryDto | null;
	selectedBalls: number[];
	demoMode?: boolean;
	onClaimed?: () => void;
}

function randomSixBalls(): number[] {
	const pool = Array.from({ length: 48 }, (_, i) => i + 1);
	const out: number[] = [];
	for (let i = 0; i < 6; i++) {
		const idx = Math.floor(Math.random() * pool.length);
		out.push(pool.splice(idx, 1)[0]);
	}
	return out.sort((a, b) => a - b);
}

export function SureballDailyFreeShotCard({
	status,
	playRound,
	selectedBalls,
	demoMode = false,
	onClaimed,
}: SureballDailyFreeShotCardProps) {
	const { isAuthenticated, syncUser } = useAuthStore();
	const queryClient = useQueryClient();
	const [submitting, setSubmitting] = useState(false);

	if (demoMode) return null;

	// If loaded and disabled by ops, hide cleanly
	if (status && !status.enabled) return null;

	const maxWinCap = status?.maxWinCap ?? 1000;
	const rollover = status?.rolloverMultiplier ?? 2;

	const handlePlayFreeShot = async (useSlipBalls: boolean) => {
		if (!playRound) return toast.error('Wait for the next open Sure Balls round.');
		const balls = useSlipBalls && selectedBalls.length === 6 ? selectedBalls : randomSixBalls();

		try {
			setSubmitting(true);
			const res = await playSureballFreeShot({
				dailyGameId: playRound.dailyGameId,
				balls,
				channel: 'Web',
			});
			if (!res.success) {
				toast.error(res.message || 'Could not claim Free 6/48 Shot.');
				return;
			}
			toast.success(res.message);
			await queryClient.invalidateQueries({ queryKey: ['sureballs'] });
			await syncUser();
			onClaimed?.();
		} catch (err: unknown) {
			toast.error(err instanceof Error ? err.message : 'Failed to claim Free 6/48 Shot.');
		} finally {
			setSubmitting(false);
		}
	};

	if (!isAuthenticated) {
		return (
			<div className="rounded-2xl bg-gradient-to-r from-amber-500/20 via-orange-500/15 to-emerald-500/20 border border-amber-300/40 px-4 py-3 text-white flex flex-wrap items-center justify-between gap-2">
				<div className="flex items-center gap-2.5">
					<span className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
						<Gift className="w-5 h-5" />
					</span>
					<div>
						<div className="text-xs sm:text-sm font-extrabold text-amber-200 flex items-center gap-1.5">
							Daily Free 6/48 Shot <Badge className="bg-amber-400 text-slate-950 text-[10px]">₦0 STAKE</Badge>
						</div>
						<p className="text-[11px] text-white/80">
							Sign in to claim your 1 free daily shot &amp; win up to ₦{maxWinCap.toLocaleString()} bonus play credit!
						</p>
					</div>
				</div>
				<a
					href="/login"
					className="rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs px-3.5 py-2 transition shrink-0"
				>
					Sign in to Claim
				</a>
			</div>
		);
	}

	if (!status) return null;

	// One free shot per funded account: the first deposit unlocks it
	if (status.requiresDeposit && !status.alreadyClaimedToday) {
		return (
			<div className="rounded-2xl bg-gradient-to-r from-amber-500/20 via-orange-500/15 to-emerald-500/20 border border-amber-300/40 px-4 py-3 text-white flex flex-wrap items-center justify-between gap-2">
				<div className="flex items-center gap-2.5">
					<span className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
						<Gift className="w-5 h-5" />
					</span>
					<div>
						<div className="text-xs sm:text-sm font-extrabold text-amber-200">Daily Free 6/48 Shot</div>
						<p className="text-[11px] text-white/80">
							{status.reason || 'Make your first deposit to unlock the Daily Free 6/48 Shot.'}
						</p>
					</div>
				</div>
				<a
					href="/deposit"
					className="rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs px-3.5 py-2 transition shrink-0"
				>
					Deposit
				</a>
			</div>
		);
	}

	if (status.alreadyClaimedToday && status.todayClaim) {
		const claim = status.todayClaim;
		return (
			<div className="rounded-2xl bg-white/10 backdrop-blur-md border border-emerald-400/35 px-4 py-3 text-white flex flex-wrap items-center justify-between gap-3">
				<div className="flex items-center gap-2.5 min-w-0">
					<span className="w-9 h-9 rounded-xl bg-emerald-500/25 text-emerald-300 border border-emerald-400/40 flex items-center justify-center shrink-0">
						{claim.status === 'Pending' ? <Clock className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
					</span>
					<div className="min-w-0">
						<div className="text-xs font-extrabold flex items-center gap-2 flex-wrap">
							<span>Today&apos;s Free 6/48 Shot Played</span>
							<Badge className="bg-white/15 text-cyan-200 border-white/20 text-[10px] font-mono">
								{claim.roundCode}
							</Badge>
							{claim.status === 'Won' && (
								<>
									<Badge className="bg-emerald-500 text-white text-[10px]">
										WON ₦{claim.wonAmount.toLocaleString()} BONUS CREDIT!
									</Badge>
									{claim.rolloverRequired > 0 && (
										<Badge className="bg-amber-400/25 text-amber-200 border-amber-300/40 text-[10px]">
											₦{claim.rolloverRequired.toLocaleString()} Playthrough Left
										</Badge>
									)}
								</>
							)}
							{claim.status === 'Pending' && (
								<Badge className="bg-amber-400/25 text-amber-200 border-amber-300/40 text-[10px]">
									Awaiting Draw
								</Badge>
							)}
							{claim.status === 'Lost' && (
								<Badge className="bg-slate-500/40 text-slate-200 text-[10px]">
									Settled — Come Back Tomorrow
								</Badge>
							)}
						</div>
						<div className="flex items-center gap-1 mt-1.5 flex-wrap">
							{claim.pickedBalls.map((b) => {
								const col = getSureballColour(b);
								return (
									<span
										key={`fs-${b}`}
										className="w-5 h-5 rounded-full inline-flex items-center justify-center text-[10px] font-black"
										style={{ backgroundColor: col.hex, color: col.id === 6 ? '#1f2937' : '#ffffff' }}
									>
										{b}
									</span>
								);
							})}
						</div>
					</div>
				</div>
			</div>
		);
	}

	return (
		<div className="rounded-2xl bg-gradient-to-r from-amber-500/20 via-purple-600/25 to-emerald-500/20 border border-amber-300/45 px-4 py-3 text-white flex flex-wrap items-center justify-between gap-3 shadow-lg">
			<div className="flex items-center gap-2.5">
				<span className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-300 to-orange-400 text-slate-950 flex items-center justify-center shrink-0 shadow">
					<Gift className="w-5 h-5" />
				</span>
				<div>
					<div className="text-xs sm:text-sm font-extrabold text-amber-200 flex items-center gap-2 flex-wrap">
						<span>Daily Free 6/48 Shot Ready!</span>
						<Badge className="bg-emerald-400 text-slate-950 font-black text-[10px]">FREE • UP TO ₦{maxWinCap.toLocaleString()}</Badge>
					</div>
					<p className="text-[11px] text-white/80">
						Win bonus play credit (valid across games • {rollover}× play-through). Costs ₦0 from your wallet.
					</p>
				</div>
			</div>

			<div className="flex flex-wrap items-center gap-2">
				{selectedBalls.length === 6 && (
					<Button
						type="button"
						size="sm"
						disabled={submitting || !playRound}
						onClick={() => void handlePlayFreeShot(true)}
						className="bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-xs gap-1"
					>
						<Sparkles className="w-3.5 h-3.5" />
						{submitting ? 'Submitting...' : 'Play Free w/ My 6'}
					</Button>
				)}
				<Button
					type="button"
					size="sm"
					disabled={submitting || !playRound}
					onClick={() => void handlePlayFreeShot(false)}
					className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs gap-1"
				>
					<Shuffle className="w-3.5 h-3.5" />
					{submitting ? 'Submitting...' : 'Quick Pick Free Shot'}
				</Button>
			</div>
		</div>
	);
}
