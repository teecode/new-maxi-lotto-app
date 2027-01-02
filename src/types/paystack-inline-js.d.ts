// types/paystack-inline-js.d.ts
declare module '@paystack/inline-js' {
	export interface PaystackTransactionResponse {
		id?: number;
		reference: string;
		message?: string;
	}

	export interface PaystackErrorResponse {
		message: string;
	}

	export interface PaystackCallbacks {
		onSuccess?: (response: PaystackTransactionResponse) => void;
		onCancel?: () => void;
		onError?: (error: PaystackErrorResponse) => void;
		onLoad?: (response: { id: number; customer: unknown; accessCode: string }) => void;
	}

	export interface PaystackPopOptions extends PaystackCallbacks {
		key: string; // Public key from Paystack Dashboard
		email: string;
		amount: number; // in kobo (₦100 = 10000)
		reference?: string;
		ref?: string;
		metadata?: Record<string, unknown>;
		channels?: string[];
		onClose?: () => void;
		callback?: (response: { reference: string }) => void;
	}

	export default class PaystackPop {
		newTransaction(options: PaystackPopOptions): void;
		resumeTransaction(accessCode: string, callbacks?: PaystackCallbacks): void;
	}
}
