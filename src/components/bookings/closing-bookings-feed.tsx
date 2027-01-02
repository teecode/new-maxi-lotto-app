import { Fragment, useEffect, useMemo, useState, type ComponentType } from 'react'
import { Link } from '@tanstack/react-router'
import { Copy, Crosshair, Crown, Eye, Flame, Gem, Play, Sprout, Timer, VenetianMask } from 'lucide-react'
import { Marquee } from '@/components/ui/marquee'
import { Skeleton } from '@/components/ui/skeleton'
import { useClosingBookings } from '@/hooks/useBookings'
import { bookingVerb, closesInText, compactNaira, copyBookingCode, handleOf, minutesLeft, rankOf } from '@/lib/booking-spotlight'
import { cn } from '@/lib/utils'
import type { BookerRank, ClosingBooking } from '@/types/booking'

const RANK_LOOK: Record<BookerRank, { icon: ComponentType<{ className?: string }>; chip: string }> = {
  king: { icon: Crown, chip: 'bg-gradient-to-r from-amber-300 to-yellow-400 text-slate-950 shadow shadow-amber-500/30' },
  legend: { icon: Gem, chip: 'bg-gradient-to-r from-fuchsia-500 to-purple-500 text-white' },
  oracle: { icon: Eye, chip: 'bg-violet-500/25 text-violet-200 ring-1 ring-violet-300/40' },
  sharpshooter: { icon: Crosshair, chip: 'bg-cyan-400/15 text-cyan-200 ring-1 ring-cyan-300/40' },
  hotHand: { icon: Flame, chip: 'bg-orange-500/20 text-orange-200 ring-1 ring-orange-300/40' },
  rookie: { icon: Sprout, chip: 'bg-emerald-400/15 text-emerald-200 ring-1 ring-emerald-300/35' },
  guest: { icon: VenetianMask, chip: 'bg-white/10 text-white/60 ring-1 ring-white/15' },
}

function useNow(everyMs: number) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), everyMs)
    return () => window.clearInterval(id)
  }, [everyMs])
  return now
}

export function RankChip({ rank, crowns }: { rank: BookerRank; crowns: number }) {
  const look = RANK_LOOK[rank] ?? RANK_LOOK.guest
  const meta = rankOf(rank)
  const Icon = look.icon
  const title = crowns > 0 ? `${meta.label}: ${crowns} ${crowns === 1 ? 'crown' : 'crowns'} in 30 days` : meta.hint
  return (
    <span
      title={title}
      className={cn('inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wide align-middle', look.chip)}
    >
      <Icon className="h-3 w-3" aria-hidden />
      {meta.label}
    </span>
  )
}

function FeedItem({ booking }: { booking: ClosingBooking }) {
  const accumulator = booking.type === 'accumulator'
  return (
    <li className="group/item rounded-2xl border border-white/10 bg-[#0c1533]/85 p-3 transition-colors hover:border-amber-300/40 hover:bg-[#111c42]">
      <p className="text-[13px] leading-relaxed text-white/70">
        <RankChip rank={booking.rank} crowns={booking.crowns} />{' '}
        <span className={cn('font-extrabold', booking.player ? 'text-white' : 'italic text-white/65')}>{handleOf(booking.player)}</span>{' '}
        {bookingVerb(booking.bookingCode)}{' '}
        <span className="font-mono text-[15px] font-black tracking-wider text-amber-300">{booking.bookingCode}</span> for{' '}
        <span className="font-bold text-cyan-200">{booking.gameName}</span>
      </p>
      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="truncate text-[11px] font-semibold text-white/50">
          {accumulator ? `${booking.selections}-leg combo` : `${booking.selections} ${booking.selections === 1 ? 'bet' : 'bets'}`} · to win{' '}
          <span className="font-black text-emerald-300">{compactNaira(booking.possibleWin)}</span>
        </span>
        <span className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => copyBookingCode(booking.bookingCode)}
            aria-label={`Copy booking code ${booking.bookingCode}`}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 text-white/70 transition hover:border-amber-300/50 hover:text-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/70"
          >
            <Copy className="h-3.5 w-3.5" aria-hidden />
          </button>
          <Link
            to={accumulator ? '/accumulator' : '/play'}
            search={{ code: Number(booking.bookingCode) }}
            aria-label={`Play booking code ${booking.bookingCode} for ${booking.gameName}`}
            className="inline-flex h-7 items-center gap-1 rounded-lg bg-gradient-to-r from-[#ff005c] to-rose-500 px-2.5 text-[11px] font-black text-white shadow shadow-rose-500/25 transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300"
          >
            <Play className="h-3 w-3 fill-current" aria-hidden /> Play it
          </Link>
        </span>
      </div>
    </li>
  )
}

function DrawHeading({ booking, now }: { booking: ClosingBooking; now: number }) {
  const urgent = minutesLeft(booking.closesAt, now) < 15
  return (
    <li aria-hidden className="flex items-center gap-2 px-1 pt-1">
      <span className="h-px flex-1 bg-gradient-to-r from-transparent to-white/20" />
      <span
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider',
          urgent ? 'bg-rose-500/20 text-rose-200 ring-1 ring-rose-400/40' : 'bg-white/5 text-white/60 ring-1 ring-white/10',
        )}
      >
        <Timer className="h-3 w-3" />
        {booking.gameName} · {closesInText(booking.closesAt, now).replace('Closes ', '')}
      </span>
      <span className="h-px flex-1 bg-gradient-to-l from-transparent to-white/20" />
    </li>
  )
}

/**
 * "Codes closing soon": codes booked on the next draws to close, the soonest draw first, each told like
 * "[Rank] @ki***ee locked in 10004116 for MAXI MONDAY", ready to copy or play here. Keeps scrolling; hovering or
 * focusing it pauses, and with reduced motion it is a plain list to scroll.
 */
export function ClosingBookingsFeed({ className }: { className?: string }) {
  const { data, isLoading } = useClosingBookings(6, 6)
  const now = useNow(15_000)
  const open = useMemo(() => (data ?? []).filter((b) => Date.parse(b.closesAt) > now), [data, now])

  // One heading per draw, then its codes
  const rows = open.map((booking, i) => ({ booking, firstOfDraw: i === 0 || open[i - 1].dailyGameId !== booking.dailyGameId }))
  const list = (
    <>
      {rows.map(({ booking, firstOfDraw }) => (
        <Fragment key={booking.bookingCode}>
          {firstOfDraw && <DrawHeading booking={booking} now={now} />}
          <FeedItem booking={booking} />
        </Fragment>
      ))}
    </>
  )
  const scrolls = open.length >= 4

  return (
    <aside
      aria-labelledby="closing-feed-title"
      className={cn(
        'closing-feed relative flex flex-col overflow-hidden rounded-[1.75rem] border border-white/10 bg-gradient-to-b from-white/[0.07] to-white/[0.02] shadow-2xl shadow-black/30',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3 border-b border-white/10 px-5 pb-4 pt-5">
        <div>
          <p className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-rose-300">
            <span className="relative flex h-2 w-2" aria-hidden>
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75 motion-reduce:hidden" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-500" />
            </span>
            On the clock
          </p>
          <h3 id="closing-feed-title" className="mt-1 text-xl font-black tracking-tight">
            Codes closing soon
          </h3>
          <p className="mt-0.5 text-xs text-white/55">Soonest draw first. Copy one, or play it right here.</p>
        </div>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-300">
          <Timer className="h-5 w-5" aria-hidden />
        </span>
      </div>

      <div className="relative min-h-[26rem] flex-1 [mask-image:linear-gradient(to_bottom,transparent,black_24px,black_calc(100%-40px),transparent)]">
        {isLoading ? (
          <div className="space-y-2.5 p-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-[5.5rem] rounded-2xl bg-white/10" />
            ))}
          </div>
        ) : open.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-300/10 text-amber-300">
              <Timer className="h-7 w-7" aria-hidden />
            </span>
            <p className="font-extrabold">No codes on the clock right now</p>
            <p className="text-sm text-white/60">Book the next draw and your code leads this list.</p>
            <Link to="/play" className="rounded-full bg-amber-300 px-4 py-2 text-xs font-black text-slate-950 transition hover:bg-amber-200">
              Book a bet
            </Link>
          </div>
        ) : scrolls ? (
          <Marquee
            vertical
            pauseOnHover
            repeat={open.length < 8 ? 4 : 2}
            ariaLabel="Booking codes on the next draws to close"
            style={{ ['--duration' as string]: `${Math.max(30, open.length * 4.5)}s`, ['--gap' as string]: '0.6rem' }}
            className="absolute inset-0 px-3 [&:focus-within>div]:[animation-play-state:paused]"
          >
            <ul className="contents">{list}</ul>
          </Marquee>
        ) : (
          <ul aria-label="Booking codes on the next draws to close" className="absolute inset-0 space-y-2.5 overflow-y-auto p-3">
            {list}
          </ul>
        )}
      </div>

      <div className="border-t border-white/10 px-5 py-3 text-center text-[11px] text-white/50">
        Ranks come from crowns: codes our draws would have paid in the last 30 days.
      </div>
    </aside>
  )
}
