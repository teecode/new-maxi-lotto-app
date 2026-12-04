import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
	fetchSureballFreeShotStatus,
	fetchSureballHistory,
	fetchSureballRules,
	fetchSureballSocialProof,
	fetchSureballState,
	fetchSureballTime,
	roundEndMs,
} from '@/services/SureballService';

export const useSureballRules = () =>
	useQuery({
		queryKey: ['sureballs', 'rules'],
		queryFn: fetchSureballRules,
		staleTime: 60_000,
	});

/**
 * Offset between this device's clock and the server's, from the uncached /time endpoint (the
 * design's clock rule). /state is cached by Cloudflare for up to ~4 s, so its timestamp must never
 * be used for the clock: it would put the draw and the betting cut-off seconds behind.
 */
const useServerClockOffset = () => {
	const offsetRef = useRef(0);
	useEffect(() => {
		let cancelled = false;
		const sync = async () => {
			try {
				const t0 = Date.now();
				const t = await fetchSureballTime();
				const t1 = Date.now();
				const roundTrip = t1 - t0;
				if (!cancelled && roundTrip < 5_000) offsetRef.current = t.unixTimeMs + roundTrip / 2 - t1;
			} catch {
				// keep the last offset; the next sync tries again
			}
		};
		void sync();
		const id = window.setInterval(sync, 60_000);
		const onResume = () => {
			if (document.visibilityState === 'visible') void sync();
		};
		window.addEventListener('focus', onResume);
		document.addEventListener('visibilitychange', onResume);
		return () => {
			cancelled = true;
			window.clearInterval(id);
			window.removeEventListener('focus', onResume);
			document.removeEventListener('visibilitychange', onResume);
		};
	}, []);
	return offsetRef;
};

export const useSureballState = () => {
	const offsetRef = useServerClockOffset();
	const [serverNowMs, setServerNowMs] = useState(() => Date.now());

	const query = useQuery({
		queryKey: ['sureballs', 'state'],
		queryFn: fetchSureballState,
		refetchInterval: (q) => {
			const s = q.state.data;
			if (!s) return 3000;
			const hasDrawing =
				s.lastRevealedRound?.phase === 'DRAWING' ||
				s.recentRounds?.some((r) => r.phase === 'DRAWING' || r.phase === 'BETTING_CLOSED');
			if (hasDrawing) return 2000;
			const closeMs = roundEndMs(s.activeRound);
			const remaining = closeMs - (Date.now() + offsetRef.current);
			if (closeMs && remaining <= 15_000) return 2000;
			return 5000;
		},
	});

	useEffect(() => {
		const id = window.setInterval(() => {
			setServerNowMs(Date.now() + offsetRef.current);
		}, 250);
		return () => window.clearInterval(id);
	}, [offsetRef]);

	return {
		...query,
		serverNowMs,
	};
};

export const useSureballHistory = (page = 1, pageSize = 15, date?: string) =>
	useQuery({
		queryKey: ['sureballs', 'history', page, pageSize, date ?? 'all'],
		queryFn: () => fetchSureballHistory(page, pageSize, date),
		refetchInterval: 10_000,
	});

export const useSureballSocialProof = () =>
	useQuery({
		queryKey: ['sureballs', 'social-proof'],
		queryFn: fetchSureballSocialProof,
		staleTime: 15_000,
		refetchInterval: 20_000,
	});

export const useSureballFreeShotStatus = (enabled: boolean) =>
	useQuery({
		queryKey: ['sureballs', 'free-shot-status', enabled],
		queryFn: fetchSureballFreeShotStatus,
		enabled,
		refetchInterval: 15_000,
	});
