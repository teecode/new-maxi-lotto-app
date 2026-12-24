import { useQuery } from '@tanstack/react-query';
import { fetchClosingBookings, fetchForecastKings, fetchLiveBookings, fetchMyBookings } from '@/services/BookingService';
import useAuthStore from '@/store/authStore';
import type { ClosingBooking, ForecastKing, LiveBooking, MyBooking } from '@/types/booking';

export const LIVE_BOOKINGS_KEY = ['liveBookings'] as const;
export const FORECAST_KINGS_KEY = ['forecastKings'] as const;
export const MY_BOOKINGS_KEY = ['myBookings'] as const;
export const CLOSING_BOOKINGS_KEY = ['closingBookings'] as const;

/** The live ticker: the API caches it for 15 s, so refreshing every 20 s is as fresh as it gets. */
export const useLiveBookings = (take = 24) =>
	useQuery<LiveBooking[], Error>({
		queryKey: [...LIVE_BOOKINGS_KEY, take],
		queryFn: () => fetchLiveBookings(take),
		refetchInterval: 20_000,
		refetchIntervalInBackground: false,
		staleTime: 15_000,
	});

export const useForecastKings = (days = 7, take = 10) =>
	useQuery<ForecastKing[], Error>({
		queryKey: [...FORECAST_KINGS_KEY, days, take],
		queryFn: () => fetchForecastKings(days, take),
		refetchInterval: 120_000,
		refetchIntervalInBackground: false,
		staleTime: 60_000,
	});

export const useMyBookings = () => {
	const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
	return useQuery<MyBooking[], Error>({
		queryKey: MY_BOOKINGS_KEY,
		queryFn: fetchMyBookings,
		enabled: isAuthenticated,
		refetchInterval: 60_000,
		refetchIntervalInBackground: false,
	});
};

/** The closing-soon feed beside Forecast Kings (cached 15 s by the API). */
export const useClosingBookings = (draws = 6, perDraw = 6) =>
	useQuery<ClosingBooking[], Error>({
		queryKey: [...CLOSING_BOOKINGS_KEY, draws, perDraw],
		queryFn: () => fetchClosingBookings(draws, perDraw),
		refetchInterval: 20_000,
		refetchIntervalInBackground: false,
		staleTime: 15_000,
	});
