import apiClient from '@/utils/apiClient';
import type { BookedCode, ClosingBooking, ForecastKing, LiveBooking, MyBooking } from '@/types/booking';

/** Bets booked on draws that are still open, newest first. The API never fails this list: it sends [] instead. */
export const fetchLiveBookings = async (take = 24): Promise<LiveBooking[]> => {
	const response = await apiClient.get<LiveBooking[]>('Bookings/live', { params: { take } });
	return Array.isArray(response.data) ? response.data : [];
};

/** Bookings of the last `days` days that the draw's numbers would have paid, biggest first. */
export const fetchForecastKings = async (days = 7, take = 10): Promise<ForecastKing[]> => {
	const response = await apiClient.get<ForecastKing[]>('Bookings/kings', { params: { days, take } });
	return Array.isArray(response.data) ? response.data : [];
};

/** The signed-in customer's bookings of the last 30 days, with their bets and results. */
export const fetchMyBookings = async (): Promise<MyBooking[]> => {
	try {
		const response = await apiClient.get<MyBooking[]>('Bookings/mine');
		return Array.isArray(response.data) ? response.data : [];
	} catch (error: any) {
		const message = Array.isArray(error?.response?.data) ? error.response.data[0] : null;
		throw new Error(message || 'Your bookings could not be loaded right now. Please try again.');
	}
};

/** Codes on the next draws to close, soonest first, each with the booker's rank. [] when the API cannot say. */
export const fetchClosingBookings = async (draws = 6, perDraw = 6): Promise<ClosingBooking[]> => {
	const response = await apiClient.get<ClosingBooking[]>('Bookings/closing', { params: { draws, perDraw } });
	return Array.isArray(response.data) ? response.data : [];
};

/** A booking code with its draw and bets, to put on the bet slip. Throws with the API's message (e.g. not found). */
export const fetchBookedCode = async (code: string): Promise<BookedCode> => {
	const clean = code.replace(/\D/g, '');
	if (!clean) throw new Error('Enter the booking code: the number on the booking, like 10004116.');
	try {
		const response = await apiClient.get<BookedCode>(`Bookings/code/${clean}`);
		return response.data;
	} catch (error: any) {
		const message = Array.isArray(error?.response?.data) ? error.response.data[0] : null;
		throw new Error(message || 'That booking code could not be loaded right now. Please try again.');
	}
};
