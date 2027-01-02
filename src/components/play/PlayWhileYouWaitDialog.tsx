import { useMemo } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { ArrowRight, Clock, Sparkles, Zap } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { adaptLottoBallsForSureballs, formatTimeUntilDraw } from '@/lib/play-while-you-wait';

export interface WaitPromptPayload {
	balls: number[];
	gameName?: string;
	endDateTime?: string;
}

interface PlayWhileYouWaitDialogProps {
	open: boolean;
	payload: WaitPromptPayload | null;
	onClose: (dismissed: boolean) => void;
}

export function PlayWhileYouWaitDialog({ open, payload, onClose }: PlayWhileYouWaitDialogProps) {
	const navigate = useNavigate();

	const adapted = useMemo(
		() => adaptLottoBallsForSureballs(payload?.balls ?? []),
		[payload]
	);

	const timeLabel = useMemo(
		() => formatTimeUntilDraw(payload?.endDateTime),
		[payload?.endDateTime]
	);

	if (!payload) return null;

	const handleImport = () => {
		const ballsParam = adapted.finalSix.join(',');
		onClose(false);
		void navigate({
			to: '/sure-balls',
			search: { balls: ballsParam, src: 'wait' },
		});
	};

	return (
		<Dialog open={open} onOpenChange={(next) => !next && onClose(true)}>
			<DialogContent className="sm:max-w-md border-0 p-0 overflow-hidden bg-[#0F1B3D] text-white shadow-2xl">
				<div className="bg-gradient-to-r from-[#190B36] via-[#27114E] to-[#0A4B7F] p-5 border-b border-white/10">
					<DialogHeader>
						<div className="flex items-center gap-2 mb-1">
							<Badge className="bg-amber-400 text-slate-950 font-black text-[10px]">
								<Zap className="w-3 h-3 mr-1" /> PLAY WHILE YOU WAIT
							</Badge>
							<span className="text-[11px] text-cyan-200 flex items-center gap-1 font-semibold">
								<Clock className="w-3 h-3" /> {payload.gameName || 'Main draw'} in {timeLabel}
							</span>
						</div>
						<DialogTitle className="text-lg sm:text-xl font-black text-white">
							Test Your Numbers in 6/48 Right Now!
						</DialogTitle>
					</DialogHeader>
					<p className="text-xs text-purple-100/85 mt-1.5 leading-relaxed">
						Your main 5/90 draw is still {timeLabel} away. Sure Balls 6/48 draws every 10 minutes with up to 10,000× payout!
					</p>
				</div>

				<div className="p-5 space-y-4">
					<div className="rounded-xl bg-white/10 border border-white/15 p-3.5 space-y-2.5">
						<div className="text-[11px] font-bold uppercase tracking-wider text-cyan-200 flex items-center gap-1.5">
							<Sparkles className="w-3.5 h-3.5 text-amber-300" />
							Ready-to-play 6/48 Line
						</div>
						<div className="flex flex-wrap gap-2">
							{adapted.finalSix.map((n) => {
								const isCarried = adapted.carriedOver.includes(n);
								return (
									<span
										key={n}
										className={`w-9 h-9 rounded-full inline-flex items-center justify-center text-sm font-black shadow border ${
											isCarried
												? 'bg-emerald-400 text-slate-950 border-white'
												: 'bg-cyan-400/25 text-white border-cyan-300/50'
										}`}
										title={isCarried ? 'Carried directly from your 5/90 ticket' : 'Auto-completed for 6/48'}
									>
										{n}
									</span>
								);
							})}
						</div>
						<p className="text-[11px] text-white/75 leading-relaxed">
							{adapted.carriedOver.length > 0
								? `${adapted.carriedOver.length} number${adapted.carriedOver.length > 1 ? 's' : ''} imported directly from your ticket (highlighted green)`
								: 'Smart-mapped to 6 lucky numbers between 1 and 48'}
							{adapted.adjustedFromHighBalls.length > 0 || adapted.filledRandom.length > 0
								? ' + topped up to a valid 6-ball slip.'
								: '.'}
						</p>
					</div>

					<div className="flex flex-col sm:flex-row gap-2">
						<Button
							type="button"
							onClick={handleImport}
							className="flex-1 bg-gradient-to-r from-[#FFF100] to-[#FFD700] hover:opacity-95 text-[#0A4B7F] font-black gap-1.5 py-5"
						>
							Import Numbers &amp; Play 6/48
							<ArrowRight className="w-4 h-4" />
						</Button>
						<Button
							type="button"
							variant="ghost"
							onClick={() => onClose(true)}
							className="text-white/75 hover:text-white hover:bg-white/10 font-semibold"
						>
							Maybe later
						</Button>
					</div>
				</div>
			</DialogContent>
		</Dialog>
	);
}
