import { Wallet } from 'lucide-react';
export type User = {
	customerId: number;
	username: string;
	displayName: string;
	lastname: string | null;
	firstname: string | null;
	middlename: string | null;
	token: string;
	isVerified: boolean;
	isActive: boolean;
	email: string;
	phoneNumber: string;
	customerType: number;
	dateRegistered: string; // keep as string or change to Date
	wallet: Wallet;
	printingOptionsNumber: number | null;
	androidAPKVersionCode: number | null;
	isDeviceLocationTrackingEnabled: boolean;
	terminalId: string | null;
	shopId: string | null;
	shopName: string | null;
	walletBalance: number;
	walletPayoutBalance: number;
	sex: string | null;
	address: string | null;
	city: string | null;
	state: string | null;
	country: string | null;
	postalCode: string | null;
	dateOfBirth: Date | null; // keep as string or change to Date
	mobile: string | null;
	skype: string | null;
	bbmPin: string | null;
	subscribedSMS: boolean;
	subscribedMail: boolean;
	accountName: string | null;
	accountNumber: string | null;
	accountType: string | null;
	bank: number | null;
	rank: string;
	referralCode: string | null;
	referralUrl: string | null;
	/** Sign-up only: free tickets given for the referral or promo code */
	welcomeVouchers?: { amount: number; freeTicketsNumber: number }[] | null;
	/** Sign-up only: the code entered is no referrer's (the account was still created) */
	referralCodeNotFound?: boolean;
};

export type MinimalUser = {
	customerId: number;
	username: string;
	displayName: string;
	email: string;
	phoneNumber: string;
	token: string;
	isVerified: boolean;
	isActive: boolean;
	walletBalance: number;
};

export type Wallet = {
	walletBalance: number;
	winningBalance: number;
};

export type Bank = {
	code: string;
	id: string;
	name: string;
};
export interface DebitCard {
	id: number;
	paymentGateway: string;
	cardType?: string;
	bankName?: string;
	maskedCardNumber?: string;
	last4Digits?: string;
	bin?: string;
	expiryMonth?: number;
	expiryYear?: number;
	cardHolderName?: string;
	isDefault?: boolean;
	createdAt?: string;
	lastUsedAt?: string | null;
	// Compatibility fields
	accountNumber?: string;
	accountName?: string;
	type?: string;
}

export interface ChargeCardResponse {
	success: boolean;
	status: string;
	message: string;
	reference: string;
	amount: number;
	balanceAfter?: number | null;
	requiresAction?: boolean;
	authorizationUrl?: string | null;
}

export interface FavouriteBalls {
	balls: number[];
}
