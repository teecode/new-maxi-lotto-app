import { useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { CircleAlert, Clock, Copy, Crown, Hourglass, Play, RefreshCw, Share2, Store, Ticket, XCircle } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { useMyBookings } from '@/hooks/useBookings'
import { closesInText, copyBookingCode, lagosDayTime, minutesLeft, payoutMultiple, shareBookingCode, wholeNaira } from '@/lib/booking-spotlight'
import { cn } from '@/lib/utils'
import type { MyBooking, MyBookingBet, MyBookingState } from '@/types/booking'

function useNow(everyMs: number) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), everyMs)
    return () => window.clearInterval(id)
  }, [everyMs])
  return now
}

const DRAW_SET: Record<MyBookingBet['drawSet'], string | null> = {
  winning: null,
  machine: 'Machine numbers',
  double: 'Double chance',
}

function NumberPill({ value, against = false }: { value: number; against?: boolean }) {
  return (
    <span
      className={cn(
        'flex size-8 items-center justify-center rounded-full text-xs font-bold tabular-nums shadow-sm ring-1',
        against ? 'bg-rose-50 text-rose-700 ring-rose-200' : 'bg-gradient-to-b from-white to-slate-100 text-[#0A4B7F] ring-slate-200',
      )}
    >
      {value}
    </span>
  )
}

function BetLine({ bet }: { bet: MyBookingBet }) {
  const set = DRAW_SET[bet.drawSet]
  return (
    <li className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-[#0A4B7F]">{bet.betType}</span>
        <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
          {bet.lines} {bet.lines === 1 ? 'line' : 'lines'} × {wholeNaira(bet.stakePerLine)}
        </span>
      </div>
      {(bet.numbers.length > 0 || (bet.againstNumbers?.length ?? 0) > 0) && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {bet.numbers.map((n, i) => (
            <NumberPill key={`n${i}`} value={n} />
          ))}
          {bet.againstNumbers && bet.againstNumbers.length > 0 && (
            <>
              <span className="px-1 text-[10px] font-black uppercase tracking-wider text-rose-500">against</span>
              {bet.againstNumbers.map((n, i) => (
                <NumberPill key={`a${i}`} value={n} against />
              ))}
            </>
          )}
        </div>
      )}
      {set && <span className="mt-2 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">{set}</span>}
    </li>
  )
}

function ActiveBookingCard({ booking, now }: { booking: MyBooking; now: number }) {
  const left = minutesLeft(booking.closesAt, now)
  const urgent = left < 15

  return (
    <article className="flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md">
      <header className="flex items-start justify-between gap-3 bg-gradient-to-r from-[#0A4B7F] to-[#0185B6] px-5 py-4 text-white">
        <div className="min-w-0">
          <h3 className="truncate text-base font-extrabold">{booking.gameName}</h3>
          <p className="mt-0.5 text-xs text-white/75">
            {booking.type === 'accumulator' ? `Special Combo · ${booking.selections} selections` : `${booking.selections} ${booking.selections === 1 ? 'bet' : 'bets'}`}
            {' · '}Booked {lagosDayTime(booking.bookedAt, now)}
          </p>
        </div>
        <span
          className={cn(
            'inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-black',
            urgent ? 'bg-rose-500 text-white' : 'bg-white/15 text-white',
          )}
        >
          <Clock className="h-3 w-3" aria-hidden /> {closesInText(booking.closesAt, now)}
        </span>
      </header>

      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="flex items-center gap-2 rounded-2xl border-2 border-dashed border-[#0185B6]/40 bg-gradient-to-r from-[#0185B6]/5 to-[#01B1A8]/10 p-3">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-500">Booking code</p>
            <p className="font-mono text-2xl font-black tracking-[0.14em] text-[#0A4B7F] tabular-nums select-all">{booking.bookingCode}</p>
          </div>
          <button
            type="button"
            onClick={() => copyBookingCode(booking.bookingCode)}
            aria-label={`Copy booking code ${booking.bookingCode}`}
            className="flex size-10 items-center justify-center rounded-xl border border-[#0185B6]/25 bg-white text-[#0A4B7F] transition hover:bg-[#0185B6]/10"
          >
            <Copy className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => shareBookingCode(booking.bookingCode, booking.gameName)}
            aria-label={`Share booking code ${booking.bookingCode}`}
            className="flex size-10 items-center justify-center rounded-xl bg-[#0185B6] text-white transition hover:bg-[#0A4B7F]"
          >
            <Share2 className="h-4 w-4" />
          </button>
        </div>

        {booking.bets.length > 0 && (
          <ul className="space-y-2" aria-label="Bets on this booking">
            {booking.bets.map((bet, i) => (
              <BetLine key={i} bet={bet} />
            ))}
          </ul>
        )}

        <dl className="mt-auto grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-sm">
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Stake</dt>
            <dd className="font-black text-[#0A4B7F] tabular-nums">{wholeNaira(booking.stake)}</dd>
          </div>
          <div className="text-right">
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Possible win</dt>
            <dd className="font-black text-emerald-600 tabular-nums">{wholeNaira(booking.possibleWin)}</dd>
          </div>
        </dl>
        {booking.isSureBalls ? (
          <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <Store className="h-3.5 w-3.5 shrink-0 text-[#0185B6]" aria-hidden />
            Pay at any MaxiLotto shop: the cashier puts it on the round that is open.
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <Link
              to={booking.type === 'accumulator' ? '/accumulator' : '/play'}
              search={{ code: Number(booking.bookingCode) }}
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#ff005c] to-rose-500 px-4 py-2 text-xs font-black text-white shadow-md shadow-rose-500/20 transition hover:brightness-110"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden /> Play it now
            </Link>
            <span className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <Store className="h-3.5 w-3.5 shrink-0 text-[#0185B6]" aria-hidden />
              or pay at any MaxiLotto shop before the draw closes.
            </span>
          </div>
        )}
      </div>
    </article>
  )
}

const PAST_BADGE: Record<Exclude<MyBookingState, 'active'>, { label: string; className: string; icon: typeof Crown }> = {
  won: { label: 'Called it', className: 'bg-amber-100 text-amber-800 ring-amber-300', icon: Crown },
  lost: { label: 'Missed', className: 'bg-slate-100 text-slate-600 ring-slate-200', icon: XCircle },
  awaitingResult: { label: 'Awaiting result', className: 'bg-sky-50 text-sky-700 ring-sky-200', icon: Hourglass },
  nextRound: { label: 'Plays next round', className: 'bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-200', icon: RefreshCw },
  noResult: { label: 'No result', className: 'bg-slate-100 text-slate-500 ring-slate-200', icon: CircleAlert },
}

function PastBookingRow({ booking, now }: { booking: MyBooking; now: number }) {
  const state = booking.state === 'active' ? 'awaitingResult' : booking.state
  const badge = PAST_BADGE[state]
  const Icon = badge.icon
  const won = state === 'won' && (booking.wonAmount ?? 0) > 0

  return (
    <li
      className={cn(
        'flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border bg-white p-4 sm:flex-nowrap',
        won ? 'border-amber-200 bg-gradient-to-r from-amber-50 to-white' : 'border-slate-200',
      )}
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-sm font-black tracking-[0.12em] text-[#0A4B7F]">{booking.bookingCode}</span>
          <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ring-1', badge.className)}>
            <Icon className="h-3 w-3" aria-hidden /> {badge.label}
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          <span className="font-semibold text-slate-700">{booking.gameName}</span> · Draw closed {lagosDayTime(booking.closesAt, now)}
          {state === 'nextRound' && ' · A shop puts it on the Sure Balls round open when the code is loaded'}
        </p>
      </div>
      <div className="flex items-center gap-3">
        {won ? (
          <div className="text-right">
            <div className="text-base font-black text-amber-700 tabular-nums">{wholeNaira(booking.wonAmount ?? 0)}</div>
            <div className="text-[11px] font-semibold text-slate-500">
              would have paid · {payoutMultiple(booking.stake, booking.wonAmount ?? 0)}
            </div>
          </div>
        ) : (
          <div className="text-right text-xs text-slate-500">
            Stake <span className="font-bold text-slate-700 tabular-nums">{wholeNaira(booking.stake)}</span>
          </div>
        )}
        <button
          type="button"
          onClick={() => copyBookingCode(booking.bookingCode)}
          aria-label={`Copy booking code ${booking.bookingCode}`}
          className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-[#0A4B7F]"
        >
          <Copy className="h-4 w-4" />
        </button>
      </div>
    </li>
  )
}

/** The signed-in customer's bookings: codes still playable first, then how the closed ones would have done. */
export function MyBookings() {
  const { data, isLoading, isError, error, refetch, isFetching } = useMyBookings()
  const now = useNow(30_000)

  if (isLoading)
    return (
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {Array.from({ length: 2 }).map((_, i) => (
          <Skeleton key={i} className="h-80 rounded-3xl bg-slate-100" />
        ))}
      </div>
    )

  if (isError)
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-red-100 bg-red-50 p-5 text-sm text-red-700">
        {error?.message}{' '}
        <button type="button" onClick={() => refetch()} className="font-semibold underline">
          Try again
        </button>
      </div>
    )

  const bookings = data ?? []
  const active = bookings
    .filter((b) => b.state === 'active' && Date.parse(b.closesAt) > now)
    .sort((a, b) => Date.parse(a.closesAt) - Date.parse(b.closesAt))
  const past = bookings.filter((b) => !active.includes(b))
  const crowns = past.filter((b) => b.state === 'won')

  if (bookings.length === 0)
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0185B6]/10 text-[#0185B6]">
          <Ticket className="h-7 w-7" aria-hidden />
        </span>
        <h3 className="text-lg font-extrabold text-[#0A4B7F]">No bookings yet</h3>
        <p className="mt-1 text-sm text-slate-600">
          Pick your numbers, tap <strong>Book</strong> instead of paying, and take the code to any MaxiLotto shop. Codes you book while signed in
          show here, and the ones that call the draw make you a Forecast King.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link to="/play" className="rounded-full bg-[#0185B6] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#0A4B7F]">
            Book a 5/90 bet
          </Link>
          <Link to="/accumulator" className="rounded-full border border-slate-200 px-5 py-2.5 text-sm font-bold text-[#0A4B7F] transition hover:bg-slate-50">
            Book a Special Combo
          </Link>
        </div>
      </div>
    )

  return (
    <div className="space-y-10">
      <section aria-labelledby="active-bookings-title">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="active-bookings-title" className="text-xl font-extrabold text-[#0A4B7F]">
              Active codes <span className="ml-1 rounded-full bg-[#0185B6]/10 px-2 py-0.5 text-sm text-[#0185B6]">{active.length}</span>
            </h2>
            <p className="text-sm text-slate-500">Still playable: the draw has not closed yet.</p>
          </div>
          {crowns.length > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-800">
              <Crown className="h-3.5 w-3.5" aria-hidden /> {crowns.length} {crowns.length === 1 ? 'crown' : 'crowns'} in 30 days
            </span>
          )}
        </div>
        {active.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-600">
            No code is waiting on an open draw.{' '}
            <Link to="/play" className="font-bold text-[#0185B6] hover:underline">
              Book one now
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {active.map((b) => (
              <ActiveBookingCard key={b.bookingCode} booking={b} now={now} />
            ))}
          </div>
        )}
      </section>

      {past.length > 0 && (
        <section aria-labelledby="past-bookings-title">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 id="past-bookings-title" className="text-xl font-extrabold text-[#0A4B7F]">How your codes did</h2>
              <p className="text-sm text-slate-500">Checked against each draw&apos;s official result. Bragging rights only: a booking pays only if it was played at a shop.</p>
            </div>
            {isFetching && <span className="text-xs text-slate-400">Updating…</span>}
          </div>
          <ul className="space-y-2.5">
            {past.map((b) => (
              <PastBookingRow key={b.bookingCode} booking={b} now={now} />
            ))}
          </ul>
        </section>
      )}

      <p className="text-center text-xs text-slate-400">Bookings from the last 30 days, made while signed in.</p>
    </div>
  )
}
