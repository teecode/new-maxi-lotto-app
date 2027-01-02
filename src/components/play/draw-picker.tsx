import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { Image } from '@unpic/react'
import { Check, ChevronLeft, ChevronRight, Clock3, Lock } from 'lucide-react'
import { cn, finalImagePath } from '@/lib/utils'
import { closesInLabel, drawClockLabel, drawDayLabel, gameTimeMs } from '@/lib/game-time'
import type { Game } from '@/types/game'

/** The current time, refreshed every `everyMs`. */
function useNow(everyMs: number) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), everyMs)
    return () => window.clearInterval(id)
  }, [everyMs])
  return now
}

interface DrawPickerProps {
  games: Game[]
  selectedGameId?: number | null
  onSelect: (game: Game) => void
  loading?: boolean
  /** Shown above the row, with the scroll buttons beside it */
  heading?: ReactNode
}

/**
 * The draws to play, as a row of compact cards that scrolls sideways. Each card shows when the draw closes and
 * counts down to it, so the choice is about time rather than a carousel that moves on its own.
 */
export default function DrawPicker({ games, selectedGameId, onSelect, loading, heading }: DrawPickerProps) {
  const now = useNow(15_000)
  const rail = useRef<HTMLDivElement>(null)

  // Keep the chosen draw in view inside the rail, without scrolling the page
  useEffect(() => {
    const box = rail.current
    const card = box?.querySelector<HTMLElement>('[aria-checked="true"]')
    if (!box || !card) return
    const left = card.offsetLeft - box.offsetLeft
    if (left < box.scrollLeft || left + card.offsetWidth > box.scrollLeft + box.clientWidth) {
      box.scrollTo({ left: Math.max(0, left - 8), behavior: 'smooth' })
    }
  }, [selectedGameId, games.length])

  const scrollBy = (direction: 1 | -1) => {
    const box = rail.current
    if (box) box.scrollBy({ left: direction * Math.max(240, box.clientWidth * 0.8), behavior: 'smooth' })
  }

  if (loading) {
    return (
      <div>
        {heading}
        <div className="flex gap-3 overflow-hidden py-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-[84px] w-44 shrink-0 animate-pulse rounded-2xl bg-white/20 sm:h-[104px] sm:w-56" />
        ))}
        </div>
      </div>
    )
  }

  if (!games.length) {
    return (
      <div>
        {heading}
        <div className="mt-2 rounded-2xl bg-white/10 p-4 text-sm text-white ring-1 ring-white/20">
          No draws are open right now.{' '}
          <Link to="/games" className="font-bold text-[#FFF100] underline underline-offset-2">
            See the draw schedule
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        {heading}
        {games.length > 3 && (
          <div className="hidden shrink-0 gap-1.5 sm:flex">
            <button
              type="button"
              aria-label="Earlier draws"
              onClick={() => scrollBy(-1)}
              className="flex size-8 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white ring-1 ring-white/30 transition hover:bg-white/30"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              aria-label="Later draws"
              onClick={() => scrollBy(1)}
              className="flex size-8 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white ring-1 ring-white/30 transition hover:bg-white/30"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        )}
      </div>
      <div
        ref={rail}
        role="radiogroup"
        aria-label="Choose a draw"
        className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 py-2 sm:mx-0 sm:scroll-px-1 sm:px-1"
      >
        {games.map((game) => {
          const closesIn = closesInLabel(game.endDateTime, now)
          const closed = closesIn === null
          const unavailable = !game.isActive || closed
          const active = !unavailable && selectedGameId === game.gameID
          const minutesLeft = (gameTimeMs(game.endDateTime) - now) / 60_000
          const urgent = !unavailable && minutesLeft < 15
          const soon = !unavailable && minutesLeft < 60

          return (
            <button
              key={game.gameID}
              type="button"
              role="radio"
              aria-checked={active}
              aria-disabled={unavailable || undefined}
              onClick={() => !unavailable && onSelect(game)}
              className={cn(
                'group relative w-[11.5rem] shrink-0 snap-start rounded-2xl p-2.5 text-left transition-all duration-200 sm:w-56 sm:p-3',
                'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/60',
                active
                  ? 'bg-white shadow-[0_10px_30px_-10px_rgba(10,75,127,0.6)] ring-[3px] ring-[#FFF100]'
                  : unavailable
                    ? 'cursor-not-allowed bg-white/45 ring-1 ring-white/30'
                    : 'cursor-pointer bg-white/90 ring-1 ring-white/60 hover:-translate-y-0.5 hover:bg-white hover:shadow-lg'
              )}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className={cn(
                    'flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-gradient-to-br from-[#0185B6] to-[#01B1A8] p-0.5 sm:size-10 sm:rounded-xl',
                    unavailable && 'grayscale'
                  )}
                >
                  <Image
                    src={finalImagePath(game.gameBackgroundImageUrl)}
                    alt=""
                    width={36}
                    height={36}
                    className="size-7 rounded-lg bg-white object-cover sm:size-9 sm:rounded-[10px]"
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className={cn('block truncate font-montserrat text-sm font-extrabold', unavailable ? 'text-slate-500' : 'text-[#0A4B7F]')}>
                    {game.gameName}
                  </span>
                  <span className="block truncate text-xs font-medium text-slate-500">
                    {drawDayLabel(game.endDateTime, now)} · {drawClockLabel(game.endDateTime)}
                  </span>
                </span>
                {/* A corner badge, so it takes no room from the draw time */}
                {active && (
                  <span
                    className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-[#FFF100] text-[#0A4B7F] shadow ring-2 ring-white sm:size-6"
                    aria-hidden
                  >
                    <Check className="size-3 sm:size-3.5" strokeWidth={3.5} />
                  </span>
                )}
              </div>

              <div className="mt-2 flex items-center justify-between gap-2 sm:mt-3">
                {unavailable ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-bold text-slate-500">
                    <Lock className="size-3" aria-hidden /> {closed ? 'Closed' : 'Unavailable'}
                  </span>
                ) : (
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums',
                      urgent ? 'bg-red-100 text-red-700' : soon ? 'bg-amber-100 text-amber-800' : 'bg-emerald-50 text-emerald-700'
                    )}
                  >
                    <Clock3 className="size-3" aria-hidden /> Closes in {closesIn}
                  </span>
                )}
                {!unavailable && (
                  <span className={cn('hidden text-[11px] font-black uppercase tracking-wide sm:inline', active ? 'text-[#0185B6]' : 'text-slate-400 group-hover:text-[#0185B6]')}>
                    {active ? 'Playing' : 'Play'}
                  </span>
                )}
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
