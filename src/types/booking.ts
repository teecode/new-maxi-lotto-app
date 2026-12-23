/** A booking on a draw that is still open (GET Bookings/live). Times are UTC ISO strings. */
export interface LiveBooking {
	bookingCode: string
	/** The booker's username, partly hidden by the API; null when booked without signing in */
	player: string | null
	gameName: string
	isSureBalls: boolean
	type: 'single' | 'accumulator'
	selections: number
	possibleWin: number
	bookedAt: string
	closesAt: string
}

/** A booking the draw's numbers would have paid (GET Bookings/kings). Bragging rights only. */
export interface ForecastKing {
	bookingCode: string
	player: string | null
	gameName: string
	type: 'single' | 'accumulator'
	stake: number
	wonAmount: number
	drawClosedAt: string
	checkedAt: string
}

export interface MyBookingBet {
	betType: string
	numbers: number[]
	againstNumbers: number[] | null
	drawSet: 'winning' | 'machine' | 'double'
	lines: number
	stakePerLine: number
}

export type MyBookingState = 'active' | 'awaitingResult' | 'nextRound' | 'won' | 'lost' | 'noResult'

/** One of the signed-in customer's own bookings (GET Bookings/mine). */
export interface MyBooking {
	bookingCode: string
	gameName: string
	isSureBalls: boolean
	type: 'single' | 'accumulator'
	selections: number
	stake: number
	possibleWin: number
	bookedAt: string
	closesAt: string
	state: MyBookingState
	wonAmount: number | null
	checkedAt: string | null
	bets: MyBookingBet[]
}
