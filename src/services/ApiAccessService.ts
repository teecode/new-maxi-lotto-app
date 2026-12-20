import apiClient from '@/utils/apiClient';

// The signed-in customer's API access (api/api-access). The answers mirror ApiAccessView and friends in the
// online backend (LOTTO.PL/DTO/Integration/ApiAccessDtos.cs).

// Only MaxiLotto switches access on; the API Integrations page and its menu entry show only when it is 'active'.
export type ApiAccessStatus = 'none' | 'active' | 'inactive';

export interface ApiKeyView {
	keyId: string;
	label: string;
	secretHint: string;
	createdAt: string;
	lastUsedAt: string | null;
	lastUsedIp: string | null;
	revokedAt: string | null;
	active: boolean;
}

export interface ApiAccessView {
	status: ApiAccessStatus;
	activatedAt: string | null;
	deactivatedAt: string | null;
	deactivatedReason: string | null;
	accountEmail: string;
	notificationEmail: string | null;
	noticesGoTo: string;
	webhookUrl: string | null;
	webhookSecretHint: string | null;
	webhookFailuresInARow: number;
	keys: ApiKeyView[];
	maxKeys: number;
	tokenMinutes: number;
	requestsPerMinute: number;
	/** What MaxiLotto allows this account (read-only for the partner) */
	permissions: ApiPermissionsView | null;
	/** Balance, credit and play figures */
	money: ApiMoney | null;
	/** wallet.low_balance is sent when available to play drops below this; null = no alert */
	lowBalanceAlert: number | null;
	apiCustomers: number;
}

export interface ApiPermissionsView {
	createCustomers: boolean;
	play: boolean;
	cancel: boolean;
	cancelWindowMinutes: number;
	requestPayouts: boolean;
	commissionPercent: number;
	maxStakePerTicket: number | null;
	dailyStakeLimit: number | null;
	noDepositBonus: boolean;
	noPromotions: boolean;
	webhookEvents: string[];
	allowedIps: string[];
	creditLimit: number;
}

export interface ApiMoney {
	currency: string;
	balance: number;
	creditLimit: number;
	creditUsed: number;
	availableToPlay: number;
	withdrawable: number;
	stakedToday: number;
	wonToday: number;
	commissionToday: number;
	stakedThisMonth: number;
	wonThisMonth: number;
	commissionThisMonth: number;
	asOf: string;
}

/** One of the partner's own customers, with all-time figures */
export interface ApiCustomerRow {
	id: number;
	firstName: string;
	lastName: string;
	email: string;
	phone: string | null;
	externalReference: string | null;
	status: 'active' | 'blocked';
	createdAt: string;
	updatedAt: string;
	tickets: number;
	staked: number;
	won: number;
	commission: number;
	lastPlayedAt: string | null;
}

export interface ApiCustomerDetail extends Omit<ApiCustomerRow, 'tickets' | 'staked' | 'won' | 'commission' | 'lastPlayedAt'> {
	totals: {
		from: string | null;
		to: string | null;
		tickets: number;
		staked: number;
		won: number;
		commission: number;
		/** Won + commission − staked */
		net: number;
		lastPlayedAt: string | null;
	};
}

export type ApiTicketStatus = 'pending' | 'won' | 'lost' | 'cancelled' | 'paid';

export interface ApiTicketSummary {
	ticketId: number;
	reference: string | null;
	dailyGameId: number;
	game: string;
	drawDate: string | null;
	type: 'single' | 'accumulator';
	status: ApiTicketStatus;
	stake: number;
	possibleWin: number;
	wonAmount: number;
	placedAt: string;
	settledAt: string | null;
	customer: { id: number; externalReference: string | null } | null;
	commission: number;
	commissionReversed: number;
}

export interface ApiTicket extends ApiTicketSummary {
	bets: {
		betTypeId: number;
		betType: string;
		numbers: number[];
		againstNumbers: number[] | null;
		/** winning, machine or double */
		drawSet: string;
		lines: number;
		stakePerLine: number;
		stake: number;
		possibleWin: number;
		wonAmount: number;
		status: string;
	}[];
	result: { winning: number[]; machine: number[] | null } | null;
}

export interface ApiDrawOption {
	dailyGameId: number;
	game: string;
	drawDate: string | null;
	tickets: number;
}

/** History filter: settings and access, customers recorded or changed through the API, or everything */
export type ApiAuditKind = 'settings' | 'customers' | 'all';

export interface ApiKeyCreated {
	keyId: string;
	secret: string;
	label: string;
	createdAt: string;
}

export interface ApiWebhookSecretCreated {
	secret: string;
	hint: string;
}

export interface ApiAuditChange {
	field: string;
	from: string | null;
	to: string | null;
}

export interface ApiAuditEntry {
	at: string;
	actorType: string;
	actor: string;
	action: string;
	description: string;
	changes: ApiAuditChange[];
	note: string | null;
	ipAddress: string | null;
}

export interface ApiWebhookDelivery {
	id: string;
	type: string;
	createdAt: string;
	status: 'delivered' | 'failed' | 'retrying' | 'pending';
	attempts: number;
	lastAttemptAt: string | null;
	lastStatusCode: number | null;
	lastError: string | null;
	deliveredAt: string | null;
	nextAttemptAt: string | null;
	/** Your customer the event is about (ticket and customer events) */
	customerId: number | null;
	ticketId: number | null;
	resendCount: number;
	lastResentAt: string | null;
	/** "you" or "MaxiLotto" */
	lastResentBy: string | null;
}

/** One event with the exact body that is posted and signed */
export interface ApiWebhookDeliveryDetail extends ApiWebhookDelivery {
	body: string;
}

export interface ApiWebhookResendFailedResult {
	queued: number;
	/** Failed events in the range before this call */
	failed: number;
	/** Failed events still waiting: at most 500 are queued per call */
	remaining: number;
}

export interface Page<T> {
	data: T[];
	page: number;
	pageSize: number;
	total: number;
	hasMore: boolean;
}

/** The message the API gave ({ error: { code, message } }), or a plain one */
export const apiAccessError = (error: any, fallback: string): Error => {
	const message = error?.response?.data?.error?.message;
	if (typeof message === 'string' && message) return new Error(message);
	if (!error?.response) return new Error('Network error, please try again.');
	return new Error(fallback);
};

const call = async <T>(run: () => Promise<{ data: T }>, fallback: string): Promise<T> => {
	try {
		return (await run()).data;
	} catch (error) {
		throw apiAccessError(error, fallback);
	}
};

export const API_ACCESS_KEY = ['api-access'];

export const getApiAccess = () =>
	call(() => apiClient.get<ApiAccessView>('api-access'), 'Could not load your API settings.');

export const setWebhook = (url: string) =>
	call(
		() => apiClient.post<{ view: ApiAccessView; webhookSecret: ApiWebhookSecretCreated | null }>('api-access/webhook', { url }),
		'Could not save the webhook address.'
	);

export const rotateWebhookSecret = () =>
	call(() => apiClient.post<ApiWebhookSecretCreated>('api-access/webhook-secret'), 'Could not replace the signing secret.');

export const sendWebhookTest = () =>
	call(() => apiClient.post<{ eventId: string }>('api-access/webhook-test'), 'Could not send a test event.');

export const setNotificationEmail = (email: string) =>
	call(() => apiClient.post<ApiAccessView>('api-access/notification-email', { email }), 'Could not save the email address.');

export const createApiKey = (label: string, password: string) =>
	call(() => apiClient.post<ApiKeyCreated>('api-access/keys', { label, password }), 'Could not make the key.');

export const revokeApiKey = (keyId: string) =>
	call(() => apiClient.post<ApiAccessView>(`api-access/keys/${encodeURIComponent(keyId)}/revoke`), 'Could not revoke the key.');

export const getApiAudit = (page = 1, pageSize = 20, kind: ApiAuditKind = 'all') =>
	call(() => apiClient.get<Page<ApiAuditEntry>>('api-access/audit', { params: { page, pageSize, kind } }), 'Could not load the history.');

export const setLowBalanceAlert = (amount: number | null) =>
	call(() => apiClient.post<ApiAccessView>('api-access/low-balance-alert', { amount }), 'Could not save the alert amount.');

export interface ApiCustomerFilter {
	search?: string;
	status?: '' | 'active' | 'blocked';
}

export const getApiCustomers = (filter: ApiCustomerFilter, page = 1, pageSize = 25) =>
	call(
		() => apiClient.get<Page<ApiCustomerRow>>('api-access/customers', {
			params: { search: filter.search?.trim() || undefined, status: filter.status || undefined, page, pageSize },
		}),
		'Could not load your customers.'
	);

/** One customer with totals for the dates given (yyyy-mm-dd, both included; empty = all time) */
export const getApiCustomer = (id: number, from?: string, to?: string) =>
	call(
		() => apiClient.get<ApiCustomerDetail>(`api-access/customers/${id}`, { params: { from: from || undefined, to: to || undefined } }),
		'Could not load that customer.'
	);

/** The whole list as CSV, through the signed-in session (a plain link would not carry the sign-in) */
export const downloadApiCustomers = async (filter: ApiCustomerFilter): Promise<{ blob: Blob; fileName: string }> => {
	try {
		const res = await apiClient.get<Blob>('api-access/customers/export', {
			params: { search: filter.search?.trim() || undefined, status: filter.status || undefined },
			responseType: 'blob',
			timeout: 10 * 60 * 1000,
		});
		// The API names the file, but a browser hides that header from another origin unless CORS exposes it,
		// so the same name (maxilotto-customers-yyyy-MM-dd.csv, ApiCustomerCsv.FileName) is made here as well
		const disposition = String(res.headers['content-disposition'] ?? '');
		const today = new Date();
		const local = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
		const fileName = /filename="?([^";]+)"?/.exec(disposition)?.[1] ?? `maxilotto-customers-${local}.csv`;
		return { blob: res.data, fileName };
	} catch (error: any) {
		// The error body is JSON inside a blob
		const body = error?.response?.data;
		if (body instanceof Blob) {
			try {
				const parsed = JSON.parse(await body.text());
				if (parsed?.error?.message) throw new Error(parsed.error.message);
			} catch (inner) {
				if (inner instanceof Error && inner.message) throw inner;
			}
		}
		throw apiAccessError(error, 'Could not download your customers.');
	}
};

export interface ApiTicketFilter {
	from?: string;
	to?: string;
	status?: '' | ApiTicketStatus;
	customerId?: number | null;
	dailyGameId?: number | null;
}

export const getApiTickets = (filter: ApiTicketFilter, page = 1, pageSize = 25) =>
	call(
		() => apiClient.get<Page<ApiTicketSummary>>('api-access/tickets', {
			params: {
				from: filter.from || undefined, to: filter.to || undefined, status: filter.status || undefined,
				customerId: filter.customerId || undefined, dailyGameId: filter.dailyGameId || undefined, page, pageSize,
			},
		}),
		'Could not load your tickets.'
	);

export const getApiTicketDraws = (from?: string, to?: string) =>
	call(
		() => apiClient.get<ApiDrawOption[]>('api-access/tickets/draws', { params: { from: from || undefined, to: to || undefined } }),
		'Could not load the draws.'
	);

export const getApiTicket = (ticketId: number) =>
	call(() => apiClient.get<ApiTicket>(`api-access/tickets/${ticketId}`), 'Could not load that ticket.');

export interface ApiDeliveryFilter {
	status?: '' | ApiWebhookDelivery['status'];
	type?: string;
	apiCustomerId?: number | null;
	from?: string;
	to?: string;
}

export const getWebhookDeliveries = (page = 1, pageSize = 20, filter: ApiDeliveryFilter = {}) =>
	call(
		() => apiClient.get<Page<ApiWebhookDelivery>>('api-access/deliveries', {
			params: {
				page, pageSize, status: filter.status || undefined, type: filter.type || undefined,
				apiCustomerId: filter.apiCustomerId || undefined, from: filter.from || undefined, to: filter.to || undefined,
			},
		}),
		'Could not load the webhook deliveries.'
	);

export const getWebhookDelivery = (eventId: string) =>
	call(
		() => apiClient.get<ApiWebhookDeliveryDetail>(`api-access/deliveries/${encodeURIComponent(eventId)}`),
		'Could not load that event.'
	);

/** Posts the same event again (same id and body, signed with today's secret) */
export const resendWebhookDelivery = (eventId: string) =>
	call(
		() => apiClient.post<ApiWebhookDelivery>(`api-access/deliveries/${encodeURIComponent(eventId)}/resend`),
		'Could not resend that event.'
	);

/** Queues every event that gave up (last 30 days), at most 500 per call */
export const resendFailedWebhookDeliveries = () =>
	call(
		() => apiClient.post<ApiWebhookResendFailedResult>('api-access/deliveries/resend-failed', {}),
		'Could not resend the failed events.'
	);

/** Where integrators call: this site's API address + integration/v1 */
export const integrationBaseUrl = (): string => {
	const base = String(apiClient.defaults.baseURL ?? '');
	return `${base.endsWith('/') ? base : `${base}/`}integration/v1`;
};
