import { useQuery } from '@tanstack/react-query';
import { fetchForecastKings, fetchLiveBookings, fetchMyBookings } from '@/services/BookingService';
import useAuthStore from '@/store/authStore';
import type { ForecastKing, LiveBooking, MyBooking } from '@/types/booking';

export const LIVE_BOOKINGS_KEY = ['liveBookings'] as const;
export const FORECAST_KINGS_KEY = ['forecastKings'] as const;
export const MY_BOOKINGS_KEY = ['myBookings'] as const;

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
