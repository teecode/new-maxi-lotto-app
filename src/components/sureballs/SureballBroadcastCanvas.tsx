import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, RotateCcw, FastForward, Tv2, Play } from 'lucide-react';
import type { SureballRoundSummaryDto } from '@/services/SureballService';
import { sureballAudio } from '@/lib/sureball-audio';
import { startSureballStage, type StageHandle, type StageInput } from '@/lib/sureballStage';

interface SureballBroadcastCanvasProps {
	round: SureballRoundSummaryDto | null | undefined;
	nextRound?: SureballRoundSummaryDto | null;
	jackpotPoolAmount: number;
	serverNowMs: number;
	ballIntervalMs?: number;
	revealDelaySeconds?: number;
	highlightedBalls?: number[];
	replayRequestKey?: number;
	fullscreen?: boolean;
	onToggleFullscreen?: () => void;
}

/**
 * The live draw. All drawing is in lib/sureballStage.ts, which the shop POS uses unchanged, so the
 * website, the POS and the shop TV show exactly the same draw; this component adds only the controls.
 */
export function SureballBroadcastCanvas({
	round,
	nextRound,
	jackpotPoolAmount,
	serverNowMs,
	ballIntervalMs = 2000,
	highlightedBalls = [],
	replayRequestKey = 0,
	fullscreen = false,
	onToggleFullscreen,
}: SureballBroadcastCanvasProps) {
	const containerRef = useRef<HTMLDivElement | null>(null);
	const canvasRef = useRef<HTMLCanvasElement | null>(null);
	const stageRef = useRef<StageHandle | null>(null);
	const [muted, setMuted] = useState(() => sureballAudio.isMuted());
	const [replaySpeed, setReplaySpeed] = useState<1 | 2>(1);
	const [replayStartedAt, setReplayStartedAt] = useState<number | null>(null);
	const lastRoundIdRef = useRef<number | undefined>(round?.dailyGameId);

	useEffect(() => {
		if (replayRequestKey > 0 && round?.hasResult) {
			sureballAudio.unlock();
			stageRef.current?.resetCues();
			setReplayStartedAt(performance.now());
		} else if (replayRequestKey === 0 && lastRoundIdRef.current !== round?.dailyGameId) {
			setReplayStartedAt(null);
		}
		lastRoundIdRef.current = round?.dailyGameId;
	}, [replayRequestKey, round?.dailyGameId, round?.hasResult]);

	// Read by the stage on every frame, so the animation loop never restarts when props change
	const latestRef = useRef<StageInput>({
		round,
		nextRound,
		jackpotPoolAmount,
		serverNowMs,
		ballIntervalMs,
		highlightedBalls,
		replaySpeed,
		replayStartedAt,
	});
	latestRef.current = {
		round,
		nextRound,
		jackpotPoolAmount,
		serverNowMs,
		ballIntervalMs,
		highlightedBalls,
		replaySpeed,
		replayStartedAt,
	};

	const triggerReplay = () => {
		sureballAudio.unlock();
		stageRef.current?.resetCues();
		setReplayStartedAt(performance.now());
	};

	const stopReplay = () => {
		setReplayStartedAt(null);
	};

	const toggleMute = () => {
		const next = !muted;
		sureballAudio.setMuted(next);
		setMuted(next);
	};

	useEffect(() => {
		const container = containerRef.current;
		const canvas = canvasRef.current;
		if (!container || !canvas) return;
		const handle = startSureballStage(canvas, container, () => latestRef.current, sureballAudio);
		stageRef.current = handle;
		return () => {
			handle.stop();
			stageRef.current = null;
		};
	}, []);

	const isReplay = replayStartedAt !== null;

	return (
		<div className={fullscreen ? 'relative flex flex-col w-full h-screen bg-[#13072E] overflow-hidden' : 'relative w-full rounded-2xl overflow-hidden shadow-2xl border border-purple-500/30 bg-[#13072E]'}>
			<div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 bg-[#0B061D]/95 border-b border-purple-500/25">
				<span className="text-[11px] font-bold tracking-wider uppercase text-purple-200/80">
					{round ? `Studio Feed · ${round.roundCode}` : 'Studio Feed'}
				</span>
				<div className="flex items-center gap-1.5">
					<button
						type="button"
						onClick={toggleMute}
						title={muted ? 'Enable Studio Sound' : 'Mute Studio Sound'}
						className="inline-flex items-center gap-1 rounded-full bg-white/10 hover:bg-white/20 text-white px-2.5 py-1 text-[11px] font-semibold border border-white/15 transition"
					>
						{muted ? <VolumeX className="w-3.5 h-3.5 text-rose-300" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-300" />}
						<span className="hidden sm:inline">{muted ? 'Sound Off' : 'Sound On'}</span>
					</button>

					{round?.hasResult && (
						<>
							<button
								type="button"
								onClick={isReplay ? stopReplay : triggerReplay}
								className="inline-flex items-center gap-1 rounded-full bg-white/10 hover:bg-white/20 text-white px-2.5 py-1 text-[11px] font-semibold border border-white/15 transition"
							>
								{isReplay ? <Play className="w-3.5 h-3.5 text-cyan-300" /> : <RotateCcw className="w-3.5 h-3.5 text-amber-300" />}
								<span>{isReplay ? 'Live' : 'Replay'}</span>
							</button>
							<button
								type="button"
								onClick={() => setReplaySpeed((s) => (s === 1 ? 2 : 1))}
								className="inline-flex items-center gap-1 rounded-full bg-white/10 hover:bg-white/20 text-white px-2 py-1 text-[11px] font-semibold border border-white/15 transition"
								title="Playback Speed"
							>
								<FastForward className="w-3 h-3 text-purple-300" />
								{replaySpeed}x
							</button>
						</>
					)}

					{onToggleFullscreen && (
						<button
							type="button"
							onClick={onToggleFullscreen}
							title={fullscreen ? 'Exit TV Mode' : 'Open Broadcast TV View'}
							className="inline-flex items-center gap-1 rounded-full bg-white/10 hover:bg-white/20 text-white px-2.5 py-1 text-[11px] font-semibold border border-white/15 transition"
						>
							<Tv2 className="w-3.5 h-3.5 text-amber-300" />
							<span className="hidden sm:inline">{fullscreen ? 'Exit TV' : 'TV Mode'}</span>
						</button>
					)}
				</div>
			</div>

			<div
				ref={containerRef}
				className={fullscreen ? 'w-full flex-1 min-h-0' : 'w-full aspect-[4/4.35] sm:aspect-[16/10] max-h-[560px]'}
			>
				<canvas ref={canvasRef} className="block w-full h-full" />
			</div>
		</div>
	);
}
