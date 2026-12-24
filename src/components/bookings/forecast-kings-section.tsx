import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Copy, Crown, Info, Medal, Ticket, UserRound } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { ClosingBookingsFeed } from '@/components/bookings/closing-bookings-feed'
import { useForecastKings } from '@/hooks/useBookings'
import { avatarLetter, copyBookingCode, lagosDayTime, payoutMultiple, playerName, wholeNaira } from '@/lib/booking-spotlight'
import { cn } from '@/lib/utils'
import type { ForecastKing } from '@/types/booking'

type Window = 7 | 30

const PLACES = {
  1: {
    label: '1st',
    ring: 'from-amber-200 via-yellow-300 to-amber-500',
    medal: 'bg-gradient-to-br from-amber-200 to-amber-500 text-slate-950',
    amount: 'bg-gradient-to-r from-amber-200 via-yellow-200 to-amber-400 bg-clip-text text-transparent',
    plinth: 'h-16 from-amber-400/35 to-amber-400/5',
  },
  2: {
    label: '2nd',
    ring: 'from-slate-100 via-slate-300 to-slate-500',
    medal: 'bg-gradient-to-br from-slate-100 to-slate-400 text-slate-900',
    amount: 'text-slate-100',
    plinth: 'h-10 from-slate-300/25 to-slate-300/5',
  },
  3: {
    label: '3rd',
    ring: 'from-orange-200 via-amber-600 to-orange-800',
    medal: 'bg-gradient-to-br from-orange-300 to-amber-700 text-slate-950',
    amount: 'text-orange-100',
    plinth: 'h-6 from-orange-400/25 to-orange-400/5',
  },
} as const

function Avatar({ player, size = 'md' }: { player: string | null; size?: 'md' | 'lg' }) {
  const box = size === 'lg' ? 'h-14 w-14 text-lg' : 'h-10 w-10 text-sm'
  if (!player)
    return (
      <span aria-hidden className={cn('flex shrink-0 items-center justify-center rounded-full bg-white/10 text-white/55', box)}>
        <UserRound className={size === 'lg' ? 'h-6 w-6' : 'h-4 w-4'} />
      </span>
    )
  return (
    <span
      aria-hidden
      className={cn('flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0185B6] to-[#43f7c8] font-black text-slate-950', box)}
    >
      {avatarLetter(player) || <UserRound className={size === 'lg' ? 'h-6 w-6' : 'h-4 w-4'} />}
    </span>
  )
}

function CodeChip({ code, className }: { code: string; className?: string }) {
  return (
    <button
      type="button"
      onClick={() => copyBookingCode(code)}
      aria-label={`Copy booking code ${code}`}
      className={cn(
        'group/code inline-flex items-center gap-1.5 rounded-lg border border-dashed border-amber-300/45 bg-amber-300/[0.07] px-2.5 py-1 font-mono text-xs font-black tracking-[0.14em] text-amber-200 transition-colors hover:bg-amber-300/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/70',
        className,
      )}
    >
      {code}
      <Copy aria-hidden className="h-3 w-3 text-amber-200/50 group-hover/code:text-amber-200" />
    </button>
  )
}

function PodiumCard({ king, place }: { king: ForecastKing; place: 1 | 2 | 3 }) {
  const style = PLACES[place]
  const multiple = payoutMultiple(king.stake, king.wonAmount)
  const champion = place === 1

  return (
    <li className={cn('flex flex-col', champion ? 'lg:order-2' : place === 2 ? 'lg:order-1' : 'lg:order-3')}>
      <div className={cn('rounded-[1.6rem] bg-gradient-to-br p-[1.5px] shadow-xl', style.ring, champion && 'shadow-amber-500/25 lg:-translate-y-4')}>
        <article
          className={cn(
            'relative flex h-full flex-col items-center gap-3 overflow-hidden rounded-[1.5rem] bg-[#0c1533] px-5 pb-5 text-center',
            champion ? 'pt-8' : 'pt-6',
          )}
        >
          {champion && <div aria-hidden className="pointer-events-none absolute -top-16 left-1/2 h-40 w-40 -translate-x-1/2 rounded-full bg-amber-400/25 blur-3xl" />}

          <div className="relative">
            <Avatar player={king.player} size={champion ? 'lg' : 'md'} />
            <span
              className={cn(
                'absolute -right-2 -top-3 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#0c1533] shadow',
                style.medal,
              )}
            >
              {champion ? <Crown className="h-3.5 w-3.5" aria-hidden /> : <Medal className="h-3.5 w-3.5" aria-hidden />}
            </span>
          </div>

          <div className="relative min-w-0">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/45">{style.label} · Forecast King</p>
            <h3 className={cn('mt-0.5 truncate font-extrabold', champion ? 'text-lg' : 'text-base', king.player ? 'text-white' : 'italic text-white/65')}>
              {playerName(king.player)}
            </h3>
          </div>

          <div className="relative">
            <div className={cn('font-black tabular-nums tracking-tight', champion ? 'text-4xl' : 'text-2xl', style.amount)}>{wholeNaira(king.wonAmount)}</div>
            {multiple && (
              <p className="mt-1 text-xs font-semibold text-white/60">
                {wholeNaira(king.stake)} stake → <span className="font-black text-emerald-300">{multiple}</span>
              </p>
            )}
          </div>

          <CodeChip code={king.bookingCode} className="relative" />
          <p className="relative text-xs text-white/55">
            <span className="font-semibold text-cyan-200">{king.gameName}</span> · {lagosDayTime(king.drawClosedAt)}
          </p>
        </article>
      </div>
      <div aria-hidden className={cn('mx-6 hidden rounded-b-2xl bg-gradient-to-b lg:block', style.plinth)} />
    </li>
  )
}

function KingRow({ king, rank }: { king: ForecastKing; rank: number }) {
  const multiple = payoutMultiple(king.stake, king.wonAmount)
  return (
    <li className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3 transition-colors hover:border-amber-300/30 hover:bg-white/[0.07] sm:gap-4 sm:p-4">
      <span className="w-7 shrink-0 text-center text-sm font-black text-white/40 tabular-nums">#{rank}</span>
      <Avatar player={king.player} />
      <div className="min-w-0 flex-1">
        <div className={cn('truncate text-sm font-extrabold', king.player ? 'text-white' : 'italic text-white/65')}>{playerName(king.player)}</div>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-white/50">
          <span className="font-semibold text-cyan-200">{king.gameName}</span>
          <span aria-hidden>·</span>
          <span>{lagosDayTime(king.drawClosedAt)}</span>
          <CodeChip code={king.bookingCode} className="px-2 py-0.5 text-[11px] sm:hidden" />
        </div>
      </div>
      <CodeChip code={king.bookingCode} className="hidden sm:inline-flex" />
      <div className="shrink-0 text-right">
        <div className="text-base font-black text-amber-200 tabular-nums sm:text-lg">{wholeNaira(king.wonAmount)}</div>
        {multiple && <div className="text-[11px] font-bold text-emerald-300">{multiple}</div>}
      </div>
    </li>
  )
}

/**
 * Forecast Kings: booking codes the draw's official numbers would have paid, biggest first. Bragging rights only:
 * a booking pays nothing unless it was played at a shop before the draw closed.
 */
export default function ForecastKingsSection() {
  const [days, setDays] = useState<Window>(7)
  const { data, isLoading } = useForecastKings(days, 10)
  const kings = data ?? []
  const podium = kings.slice(0, 3)
  const rest = kings.slice(3)

  return (
    <section
      aria-labelledby="forecast-kings-title"
      className="relative overflow-hidden bg-gradient-to-b from-[#0a1230] via-[#101a40] to-[#160c34] py-14 text-white sm:py-20"
    >
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-0 h-72 w-[42rem] -translate-x-1/2 rounded-full bg-amber-400/10 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-fuchsia-500/10 blur-3xl" />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:22px_22px]"
      />

      <div className="container relative z-10 space-y-10">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-amber-300/35 bg-amber-300/10 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-amber-200">
              <Crown className="h-3.5 w-3.5" aria-hidden /> Bragging rights
            </div>
            <h2 id="forecast-kings-title" className="text-3xl font-black tracking-tight sm:text-5xl">
              Forecast{' '}
              <span className="bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-500 bg-clip-text text-transparent">Kings</span>
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-white/70 sm:text-base">
              Booking codes our draws would have paid. Book a bet, share your code, and if the numbers land, the crown is yours.
            </p>
          </div>

          <div role="group" aria-label="Period" className="inline-flex self-start rounded-full border border-white/15 bg-white/5 p-1 sm:self-auto">
            {([7, 30] as Window[]).map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={days === d}
                onClick={() => setDays(d)}
                className={cn(
                  'rounded-full px-4 py-1.5 text-xs font-bold transition-colors',
                  days === d ? 'bg-amber-300 text-slate-950 shadow' : 'text-white/70 hover:text-white',
                )}
              >
                {d === 7 ? 'This week' : 'Last 30 days'}
              </button>
            ))}
          </div>
        </div>

        {/* The kings, and beside them on wide screens (below on smaller ones) the codes on the next draws to close */}
        <div className="grid grid-cols-1 gap-10 xl:grid-cols-[minmax(0,1fr)_23rem] xl:gap-8">
        <div className="min-w-0 space-y-10">
        {isLoading ? (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-72 rounded-[1.6rem] bg-white/10" />
            ))}
          </div>
        ) : kings.length === 0 ? (
          <div className="mx-auto max-w-xl rounded-3xl border border-white/10 bg-white/[0.04] p-8 text-center">
            <span className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-300/10 text-amber-300">
              <Crown className="h-8 w-8" aria-hidden />
            </span>
            <h3 className="text-xl font-extrabold">The throne is empty</h3>
            <p className="mt-2 text-sm text-white/65">
              No booking has called a draw {days === 7 ? 'this week' : 'in the last 30 days'} yet. Book your numbers on any open draw and you could be the first king.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                to="/play"
                className="inline-flex items-center gap-2 rounded-full bg-amber-300 px-5 py-2.5 text-sm font-black text-slate-950 transition hover:bg-amber-200"
              >
                <Ticket className="h-4 w-4" aria-hidden /> Book a 5/90 bet
              </Link>
              <Link
                to="/accumulator"
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-white/10"
              >
                Book a Special Combo
              </Link>
            </div>
          </div>
        ) : (
          <>
            <ol aria-label="Top Forecast Kings" className="grid grid-cols-1 items-end gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5 lg:pt-4">
              {podium.map((king, i) => (
                <PodiumCard key={king.bookingCode} king={king} place={(i + 1) as 1 | 2 | 3} />
              ))}
            </ol>

            {rest.length > 0 && (
              <ol aria-label="More Forecast Kings" start={4} className="mx-auto grid max-w-4xl grid-cols-1 gap-2.5">
                {rest.map((king, i) => (
                  <KingRow key={king.bookingCode} king={king} rank={i + 4} />
                ))}
              </ol>
            )}
          </>
        )}

        <div className="mx-auto flex max-w-4xl flex-col items-center justify-between gap-4 rounded-2xl border border-white/10 bg-black/20 px-5 py-4 text-center sm:flex-row sm:text-left">
          <p className="flex items-start gap-2 text-xs leading-relaxed text-white/60">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-200/80" aria-hidden />
            <span>
              Each booking code is checked against the draw&apos;s official result. Forecast Kings are for bragging rights only: a booking pays
              nothing unless it was played, here or at a MaxiLotto shop, before the draw closed. Book while signed in to wear the crown under
              your name.
            </span>
          </p>
          <Link
            to="/play"
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-gradient-to-r from-amber-300 to-yellow-300 px-5 py-2.5 text-sm font-black text-slate-950 shadow-lg shadow-amber-500/20 transition hover:scale-[1.02]"
          >
            <Crown className="h-4 w-4" aria-hidden /> Book &amp; claim the crown
          </Link>
        </div>
        </div>

        <ClosingBookingsFeed className="mx-auto w-full max-w-xl xl:max-w-none" />
        </div>
      </div>
    </section>
  )
}
