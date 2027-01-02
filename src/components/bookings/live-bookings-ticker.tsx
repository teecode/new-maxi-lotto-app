import { useEffect, useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Copy, Sparkles, Ticket, UserRound } from 'lucide-react'
import { Marquee } from '@/components/ui/marquee'
import { useLiveBookings } from '@/hooks/useBookings'
import { avatarLetter, compactNaira, copyBookingCode, isJustBooked, playerName } from '@/lib/booking-spotlight'
import { cn } from '@/lib/utils'
import type { LiveBooking } from '@/types/booking'

/** Re-reads the clock every so often, so closed draws drop off and "Just in" fades without a refetch. */
function useNow(everyMs: number) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), everyMs)
    return () => window.clearInterval(id)
  }, [everyMs])
  return now
}

function BookingChip({ booking, now }: { booking: LiveBooking; now: number }) {
  const anonymous = !booking.player
  const fresh = isJustBooked(booking.bookedAt, now)

  return (
    <button
      type="button"
      onClick={() => copyBookingCode(booking.bookingCode)}
      aria-label={`Copy booking code ${booking.bookingCode}, booked by ${playerName(booking.player)} for ${booking.gameName}`}
      className={cn(
        'group/chip relative inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-full border py-1.5 pl-1.5 pr-3.5 text-[13px] transition-all duration-200',
        'border-white/10 bg-white/[0.06] hover:-translate-y-px hover:border-amber-300/50 hover:bg-white/[0.11] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/70',
        fresh && 'border-amber-300/40 bg-amber-300/[0.08] shadow-[0_0_18px_-4px_rgba(252,211,77,0.45)]',
      )}
    >
      <span
        aria-hidden
        className={cn(
          'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-black',
          anonymous
            ? 'bg-white/10 text-white/60'
            : 'bg-gradient-to-br from-amber-300 to-orange-500 text-slate-950 shadow-inner',
        )}
      >
        {(!anonymous && avatarLetter(booking.player)) || <UserRound className="h-3.5 w-3.5" />}
      </span>

      <span className={cn('font-bold', anonymous ? 'italic text-white/60' : 'text-white')}>{playerName(booking.player)}</span>
      <span aria-hidden className="text-white/35">:</span>
      <span className="font-mono text-[13.5px] font-black tracking-[0.12em] text-amber-300 tabular-nums">{booking.bookingCode}</span>
      <span aria-hidden className="text-white/35">–</span>
      <span className={cn('font-semibold', booking.isSureBalls ? 'text-fuchsia-200' : 'text-cyan-200')}>{booking.gameName}</span>

      {booking.possibleWin > 0 && (
        <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-[11px] font-bold text-emerald-300">
          to win {compactNaira(booking.possibleWin)}
        </span>
      )}
      {fresh && (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-300 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-slate-950">
          <Sparkles className="h-3 w-3" aria-hidden /> Just in
        </span>
      )}
      <Copy aria-hidden className="h-3.5 w-3.5 text-white/30 transition-colors group-hover/chip:text-amber-300" />
    </button>
  )
}

/**
 * Bets booked on draws that are still open, scrolling across the page: "Username : Booking code – Game".
 * Tapping one copies its code, so anyone can play it at a shop. Shows nothing while there are none.
 */
export default function LiveBookingsTicker({ className }: { className?: string }) {
  const { data } = useLiveBookings(24)
  const now = useNow(15_000)

  const open = useMemo(() => (data ?? []).filter((b) => Date.parse(b.closesAt) > now), [data, now])
  if (open.length === 0) return null

  // Enough copies to fill a wide screen, and a speed that stays readable however many there are
  const repeat = open.length >= 8 ? 2 : open.length >= 4 ? 4 : 8
  const seconds = Math.max(24, open.length * 7)

  return (
    <section
      aria-label="Live booking codes"
      className={cn(
        'booking-ticker relative z-20 overflow-hidden border-y border-amber-300/20 bg-[#060d1c] text-white shadow-[0_8px_30px_-12px_rgba(0,0,0,0.6)]',
        className,
      )}
    >
      <div className="flex items-stretch">
        <div className="relative z-10 flex shrink-0 items-center gap-2 bg-gradient-to-r from-amber-400 to-amber-300 py-2.5 pl-3 pr-5 text-slate-950 [clip-path:polygon(0_0,calc(100%-12px)_0,100%_50%,calc(100%-12px)_100%,0_100%)] sm:pl-5 sm:pr-7">
          <span className="relative flex h-2.5 w-2.5" aria-hidden>
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-600 opacity-70" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-rose-600" />
          </span>
          <span className="text-[10px] font-black uppercase leading-tight tracking-[0.14em] sm:text-[11px]">
            Live
            <span className="hidden sm:inline"> bookings</span>
          </span>
        </div>

        <div className="relative min-w-0 flex-1 [mask-image:linear-gradient(to_right,transparent,black_28px,black_calc(100%-48px),transparent)]">
          <Marquee
            pauseOnHover
            repeat={repeat}
            ariaLabel="Booking codes on draws that are still open"
            style={{ ['--duration' as string]: `${seconds}s`, ['--gap' as string]: '0.75rem' }}
            className="py-2"
          >
            {open.map((booking) => (
              <BookingChip key={booking.bookingCode} booking={booking} now={now} />
            ))}
            <Link
              to="/play"
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-dashed border-amber-300/50 px-3.5 py-1.5 text-[13px] font-bold text-amber-200 transition-colors hover:bg-amber-300/10"
            >
              <Ticket className="h-3.5 w-3.5" aria-hidden /> Book yours &amp; headline the ticker
            </Link>
          </Marquee>
        </div>
      </div>
    </section>
  )
}
