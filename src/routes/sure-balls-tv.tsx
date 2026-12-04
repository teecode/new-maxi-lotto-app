import { createFileRoute } from '@tanstack/react-router';
import { SureballBroadcastCanvas } from '@/components/sureballs/SureballBroadcastCanvas';
import { useSureballState } from '@/hooks/useSureballs';
import { buildDemoSureballState } from '@/services/sureballDemo';
import { useEffect, useMemo, useState } from 'react';

export const Route = createFileRoute('/sure-balls-tv')({
	component: SureBallsTvRoute,
	validateSearch: (search: Record<string, unknown>): { picked?: string; demo?: string } => ({
		...(search.picked ? { picked: String(search.picked) } : {}),
		...(search.demo !== undefined ? { demo: String(search.demo) } : {}),
	}),
});

function SureBallsTvRoute() {
	const { picked, demo } = Route.useSearch();
	const { data: liveState, serverNowMs: liveServerNowMs } = useSureballState();
	// The demo only runs while Sure Balls is switched on, so it never shows the game before launch or while it is off
	const isDemo = (demo === '1' || demo === 'true') && liveState?.isEnabled === true;
	const [demoNowMs, setDemoNowMs] = useState(() => Date.now());
	const [demoRevealAtMs] = useState(() => Date.now() - 2500);

	useEffect(() => {
		if (!isDemo) return;
		const id = window.setInterval(() => setDemoNowMs(Date.now()), 250);
		return () => window.clearInterval(id);
	}, [isDemo]);

	const demoState = useMemo(
		() => (isDemo ? buildDemoSureballState(demoNowMs, demoRevealAtMs, { yellowScreen: false, extra5: true }) : undefined),
		[isDemo, demoNowMs, demoRevealAtMs]
	);

	const state = isDemo ? demoState : liveState;
	const serverNowMs = isDemo ? demoNowMs : liveServerNowMs;

	const highlightedBalls = useMemo(
		() =>
			(picked || '')
				.split(',')
				.map((s) => Number(s.trim()))
				.filter((n) => Number.isInteger(n) && n >= 1 && n <= 48),
		[picked]
	);

	const activeStageRound =
		state?.lastRevealedRound?.phase === 'DRAWING'
			? state.lastRevealedRound
			: state?.activeRound?.phase === 'BETTING_CLOSED'
				? state.activeRound
				: state?.lastRevealedRound ?? state?.activeRound;

	if (!isDemo && state?.isEnabled === false) {
		return (
			<div className="min-h-screen w-full bg-[#13072E] text-white flex flex-col items-center justify-center p-6 text-center">
				<span className="px-3 py-1 rounded-full bg-amber-400 text-[#091E3A] text-xs font-extrabold tracking-wide mb-3">
					SURE BALLS 6/48
				</span>
				<h1 className="text-2xl sm:text-3xl font-extrabold mb-2">Sure Balls Is Currently Closed</h1>
				<p className="text-sm text-blue-200 max-w-md">
					Draws are paused right now. Live draws will resume automatically once an operator re-opens Sure Balls.
				</p>
			</div>
		);
	}

	return (
		<SureballBroadcastCanvas
			fullscreen
			round={activeStageRound}
			nextRound={state?.nextRound ?? state?.activeRound}
			jackpotPoolAmount={state?.jackpotPoolAmount ?? 10000}
			serverNowMs={serverNowMs}
			ballIntervalMs={state?.ballIntervalMs}
			revealDelaySeconds={state?.revealDelaySeconds}
			highlightedBalls={highlightedBalls}
		/>
	);
}
