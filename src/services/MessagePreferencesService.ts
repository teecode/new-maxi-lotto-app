import apiClient from '@/utils/apiClient';

/** The topics a customer can switch off one by one (wins, payouts and deposits always come) */
export type MessageTopic = 'bonuses' | 'reminders' | 'games' | 'rank';

export interface MessagePreferences {
	sms: boolean;
	/** False: the customer never chose, so the admin's rule applies */
	smsChosen: boolean;
	email: boolean;
	emailChosen: boolean;
	push: boolean;
	topics: Record<MessageTopic, boolean>;
	/** Set while the customer is taking a break from promotional messages */
	breakUntil: string | null;
	/** Show the "Want SMS bonus alerts?" card */
	askPending: boolean;
	hasPhone: boolean;
	hasEmail: boolean;
	maskedPhone: string | null;
}

export interface UpdateMessagePreferences {
	sms?: boolean;
	email?: boolean;
	push?: boolean;
	topics?: Partial<Record<MessageTopic, boolean>>;
	/** 7, 30 or 90 days; 0 ends a break */
	breakDays?: number;
}

export interface StopLinkView {
	found: boolean;
	maskedPhone: string | null;
	smsOn: boolean;
	done: boolean;
	message: string | null;
}

export interface BirthdayCountdown {
	hasBirthday: boolean;
	daysLeft: number;
	nextBirthday: string | null;
	bonusOn: boolean;
	reward: string | null;
	minimumDeposited: number | null;
	deposited: number;
	moreToDeposit: number;
	givenThisYear: boolean;
}

function message(error: unknown, fallback: string): Error {
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const data = (error as any)?.response?.data;
	if (typeof data === 'string' && data.trim()) return new Error(data);
	if (Array.isArray(data) && typeof data[0] === 'string') return new Error(data[0]);
	return new Error(fallback);
}

export async function fetchMessagePreferences(): Promise<MessagePreferences> {
	try {
		const { data } = await apiClient.get<MessagePreferences>('MessagePreferences');
		return data;
	} catch (error) {
		throw message(error, 'Your message choices could not be loaded.');
	}
}

export async function updateMessagePreferences(request: UpdateMessagePreferences): Promise<MessagePreferences> {
	try {
		const { data } = await apiClient.post<MessagePreferences>('MessagePreferences', request);
		return data;
	} catch (error) {
		throw message(error, 'Your message choices could not be saved.');
	}
}

export async function answerMessageAsk(yes: boolean): Promise<MessagePreferences> {
	try {
		const { data } = await apiClient.post<MessagePreferences>('MessagePreferences/ask', { yes });
		return data;
	} catch (error) {
		throw message(error, 'Your answer could not be saved.');
	}
}

export async function fetchStopLink(token: string): Promise<StopLinkView> {
	try {
		const { data } = await apiClient.get<StopLinkView>(`MessagePreferences/stop/${encodeURIComponent(token)}`);
		return data;
	} catch (error) {
		throw message(error, 'This link could not be checked just now. Please try again.');
	}
}

export async function applyStopLink(token: string, everything: boolean): Promise<StopLinkView> {
	try {
		const { data } = await apiClient.post<StopLinkView>(`MessagePreferences/stop/${encodeURIComponent(token)}`, { everything });
		return data;
	} catch (error) {
		throw message(error, 'Your choice could not be saved just now. Please try again.');
	}
}

export async function fetchBirthdayCountdown(): Promise<BirthdayCountdown> {
	const { data } = await apiClient.get<BirthdayCountdown>('MessagePreferences/birthday');
	return data;
}
