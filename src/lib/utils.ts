import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { gradients } from '@/constants';
/**
 * Merges Tailwind class names, resolving any conflicts.
 *
 * @param inputs - An array of class names to merge.
 * @returns A string of merged and optimized class names.
 */

export function cn(...inputs: ClassValue[]): string {
	return twMerge(clsx(inputs));
}

export const formatCurrency = (amount: number) => {
	return new Intl.NumberFormat('en-NG', {
		style: 'currency',
		currency: 'ngn',
		minimumFractionDigits: 2,
	}).format(amount);
};

export const toUpperCase = (str?: string) => {
	if (!str) return '';
	return str.charAt(0).toUpperCase() + str.slice(1);
};

export const makeFirstLetterUppercase = (str?: string) => {
	if (!str) return '';
	return str.charAt(0).toUpperCase();
};

// format date
export const formattedDate = (dateString: string) => {
	const date = new Date(dateString);
	return date.toLocaleDateString('en-US', {
		year: 'numeric',
		month: 'long',
		day: 'numeric',
	});
};

// Parse the date (month/day format)
// const date = parse('2/20', 'M/d', new Date());
export const formatDateToMonthDay = (dateString: string) => {
	const date = new Date(dateString);
	return date.toLocaleDateString('en-US', {
		day: 'numeric',
		month: 'numeric',
	});
};

// Helper function for combinations (nCr)

export const factorial = (n: number): number => {
	if (n <= 1) return 1;
	return n * factorial(n - 1);
};

export const combination = (n: number, r: number): number => {
	if (r > n) return 0;
	return Math.floor(factorial(n) / (factorial(r) * factorial(n - r)));
};

export const permutation = (n: number, r: number): number => {
	if (r > n) return 0;
	return Math.floor(factorial(n) / factorial(n - r));
};

export const generateUUID = () => {
	// Public Domain/MIT
	let d = new Date().getTime(); //Timestamp
	let d2 =
		(typeof performance !== 'undefined' &&
			performance.now &&
			performance.now() * 1000) ||
		0; //Time in microseconds since page-load or 0 if unsupported
	return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
		let r = Math.random() * 16; //random number between 0 and 16
		if (d > 0) {
			//Use timestamp until depleted
			r = (d + r) % 16 | 0;
			d = Math.floor(d / 16);
		} else {
			//Use microseconds since page-load if supported
			r = (d2 + r) % 16 | 0;
			d2 = Math.floor(d2 / 16);
		}
		return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
	});
};
export const getRandomGradient = () => {
	const randomIndex = Math.floor(Math.random() * gradients.length);
	return gradients[randomIndex];
};

export const maskEmail = (email: string): string => {
	if (!email || !email.includes('@')) return email;

	const [name, domain] = email.split('@');
	const visible = name.slice(0, 2); // show first 2 chars
	const hidden = '*'.repeat(Math.max(3, name.length - 2));
	return `${visible}${hidden}@${domain}`;
};

export const maskAccountNumber = (accountNumber: string): string => {
	if (!accountNumber) return accountNumber;
	const clean = accountNumber.replace(/\s+/g, '');
	if (clean.length <= 4) return '*'.repeat(clean.length);
	return '*'.repeat(clean.length - 4) + clean.slice(-4);
};

export const getImageUrl = (name: string) => {
	if (!name) return '/placeholder.png';
	if (name.startsWith('data:image') && !name.includes('SlideImages/')) return name;
	
	let cleanName = name;
	if (cleanName.includes('SlideImages/')) {
		cleanName = cleanName.substring(cleanName.indexOf('SlideImages/'));
	}
	
	if (cleanName.startsWith('http')) return cleanName;
	
	const path = cleanName.startsWith('/') ? cleanName : `/${cleanName}`;
	return `https://maxilotto.ng${path}`;
};

// const finalImagePath = image ? `/${image}` : '/placeholder.png';
export const finalImagePath = (image: string) =>
	image ? `/${image}` : '/placeholder.png';

export const maskUsername = (username?: string): string => {
	if (!username) return 'Anonymous';
	const clean = username.trim();
	const digitsOnly = clean.replace(/\D/g, '');
	
	// Check if string represents a phone number (10 to 14 digits, optional leading +)
	const isPhone = digitsOnly.length >= 10 && digitsOnly.length <= 14 && (clean.startsWith('+') || /^\d+$/.test(clean) || clean.startsWith('0') || clean.startsWith('234'));
	
	if (isPhone) {
		const prefix = clean.slice(0, 3);
		const suffix = clean.slice(-4);
		return `${prefix}****${suffix}`;
	}

	// For standard text / alphanumeric usernames
	if (clean.length <= 3) {
		return `${clean.charAt(0)}*${clean.slice(-1)}`;
	} else if (clean.length <= 5) {
		return `${clean.slice(0, 2)}**${clean.slice(-1)}`;
	} else if (clean.length <= 8) {
		return `${clean.slice(0, 2)}***${clean.slice(-2)}`;
	} else {
		return `${clean.slice(0, 3)}***${clean.slice(-3)}`;
	}
};

export const maskUsernameIfPhoneNumber = maskUsername;

/**
 * Partially masks any customer display name, full name, username or phone number
 * for public winner boards while keeping initials (e.g. "C. O.") readable.
 */
export const maskPublicName = (raw?: string): string => {
	if (!raw) return 'Pl***er';
	const trimmed = raw.trim();
	if (!trimmed) return 'Pl***er';

	// Preserve already-masked strings or 1-letter initials like "C. O."
	if (/^([A-Za-z]\.\s*){1,3}$/.test(trimmed)) {
		return trimmed.replace(/\s+/g, ' ');
	}

	const digitsOnly = trimmed.replace(/\D/g, '');
	const isPhone =
		digitsOnly.length >= 10 &&
		digitsOnly.length <= 14 &&
		(trimmed.startsWith('+') || /^\d+$/.test(trimmed) || trimmed.startsWith('0') || trimmed.startsWith('234'));
	if (isPhone) {
		return `${trimmed.slice(0, 3)}****${trimmed.slice(-4)}`;
	}

	const parts = trimmed.split(/\s+/).filter(Boolean);
	return parts
		.map((part) => {
			if (part.includes('*')) return part;
			if (/^[A-Za-z]\.?$/.test(part)) return part;
			if (part.length <= 2) return `${part[0]}*`;
			if (part.length <= 4) return `${part.slice(0, 2)}**`;
			return `${part.slice(0, 2)}***${part.slice(-1)}`;
		})
		.join(' ');
};

/** Returns YYYY-MM-DD in Nigeria time (Africa/Lagos, UTC+1) to avoid UTC midnight drift. */
export const getLagosDateKey = (input: Date | string = new Date()): string => {
	const date = typeof input === 'string' ? new Date(input) : input;
	if (Number.isNaN(date.getTime())) return '';
	return new Intl.DateTimeFormat('en-CA', {
		timeZone: 'Africa/Lagos',
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
	}).format(date);
};
