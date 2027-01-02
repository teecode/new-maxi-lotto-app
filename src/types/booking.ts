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

/** A booker's standing, from how many of their bookings the draws would have paid (see BOOKER_RANKS). */
export type BookerRank = 'guest' | 'rookie' | 'hotHand' | 'sharpshooter' | 'oracle' | 'legend' | 'king'

/** A code in the closing-soon feed (GET Bookings/closing): draws soonest first, newest codes first within a draw. */
export interface ClosingBooking {
	bookingCode: string
	player: string | null
	rank: BookerRank
	/** The booker's would-have-won bookings in the last 30 days */
	crowns: number
	dailyGameId: number
	gameName: string
	type: 'single' | 'accumulator'
	selections: number
	stake: number
	possibleWin: number
	bookedAt: string
	closesAt: string
}

/** One bet of a loaded booking code, as the bet slip sends it. winningType: 1 winning, 2 machine, 3 double chance. */
export interface BookedCodeBet {
	betTypeId: number
	bet1: number[]
	bet2: number[]
	stakePerLine: number
	lines: number
	winningType: number
	possibleWin: number
}

/** A booking code loaded to be played on the website (GET Bookings/code/{code}). */
export interface BookedCode {
	bookingCode: string
	dailyGameId: number
	gameName: string
	isSureBalls: boolean
	/** The draw still takes bets (checked again when the ticket is placed) */
	isOpen: boolean
	closesAt: string | null
	ticketType: number
	type: 'single' | 'accumulator'
	stake: number
	bets: BookedCodeBet[]
}
