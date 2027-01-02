import { useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowRight, Gift, PartyPopper, Sparkles, TreePine } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatCountdown } from '@/lib/festive-season'
import { useFestiveSeason } from '@/hooks/useFestiveSeason'
import { FestiveBallRow, FestiveFall, FestiveFireworks, FestiveLights, FestiveOrnaments } from './festive-decor'

const BAND_BURSTS = [
  { x: '6%', y: '30%', r: 46, delay: 0.4 },
  { x: '62%', y: '22%', r: 58, delay: 1.8 },
]

/** Live clock to Lagos midnight on New Year's Eve. role="timer" keeps screen readers from reading every second. */
function NewYearCountdown({ target, offset, year }: { target: number; offset: number; year: number }) {
  const [now, setNow] = useState(() => Date.now() + offset)
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now() + offset), 1000)
    return () => clearInterval(id)
  }, [offset])

  const left = target - now
  if (left <= 0)
    return (
      <span className="inline-flex items-center gap-2 rounded-full bg-[#FFF100] px-4 py-1.5 text-sm font-black text-[#3a0a12]">
        <PartyPopper className="h-4 w-4" /> Happy New Year {year}!
      </span>
    )
  return (
    <span
      role="timer"
      aria-label={`Time left until ${year}`}
      className="inline-flex items-center gap-2 rounded-full border border-[#FFF100]/40 bg-black/25 px-4 py-1.5 text-sm font-bold"
    >
      <Sparkles className="h-4 w-4 text-[#FFF100]" />
      <span className="tabular-nums text-base font-black tracking-wider text-[#FFF100]">{formatCountdown(left)}</span>
      <span className="text-white/80">to {year}</span>
    </span>
  )
}

/** The season's greeting under the hero: Christmas 15–31 Dec, Happy New Year 1–10 Jan (Lagos), every year. */
export default function FestiveGreeting() {
  const { season, offset } = useFestiveSeason()
  if (!season) return null

  const christmas = season.theme === 'christmas'
  const EyebrowIcon = christmas ? TreePine : PartyPopper

  return (
    <section
      aria-label={christmas ? "Season's greetings" : 'Happy New Year'}
      data-festive={season.phase}
      className={cn(
        'relative z-20 overflow-hidden text-white',
        christmas
          ? 'bg-[radial-gradient(120%_160%_at_12%_0%,#c8173a_0%,#8e0f26_45%,#4f0714_100%)]'
          : 'bg-[radial-gradient(120%_160%_at_85%_0%,#3a1f8f_0%,#1a0f4a_45%,#070b24_100%)]',
      )}
    >
      {christmas ? <FestiveLights /> : <FestiveFireworks bursts={BAND_BURSTS} className="opacity-80" />}
      <FestiveFall theme={season.theme} count={christmas ? 14 : 12} />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#FFF100]/60 to-transparent"
      />

      {/* Hanging baubles on wide screens: lotto balls with festive faces, or the new year's digits */}
      <div aria-hidden className="container pointer-events-none absolute inset-x-0 top-0 hidden h-full lg:block">
        <FestiveOrnaments theme={season.theme} year={season.year} className="absolute right-6 top-0" />
      </div>

      <div className="container relative z-10 py-10 sm:py-12">
        <div className="max-w-2xl">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#FFF100] backdrop-blur-sm">
              <EyebrowIcon className="h-3.5 w-3.5" />
              {season.eyebrow}
            </span>
            <FestiveBallRow theme={season.theme} year={season.year} className="lg:hidden" />
          </div>

          <h2 className="mt-3 text-2xl font-black leading-tight tracking-tight sm:text-4xl">
            <span
              className={cn(
                'bg-clip-text text-transparent',
                christmas
                  ? 'bg-gradient-to-r from-[#FFF100] via-amber-200 to-white'
                  : 'bg-gradient-to-r from-[#FFF100] via-[#43f7c8] to-pink-300',
              )}
            >
              {season.title}
            </span>
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base">{season.message}</p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            {season.countdownTo ? (
              <NewYearCountdown target={season.countdownTo} offset={offset} year={season.year} />
            ) : season.chip ? (
              <span className="inline-flex items-center gap-2 rounded-full bg-black/20 px-4 py-1.5 text-sm font-bold text-white/95">
                <Gift className="h-4 w-4 text-[#FFF100]" />
                {season.chip}
              </span>
            ) : null}
            <Link
              to="/games"
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-extrabold transition-colors',
                christmas
                  ? 'bg-white text-[#8e0f26] hover:bg-[#FFF100]'
                  : 'bg-[#FFF100] text-[#1a0f4a] hover:bg-white',
              )}
            >
              See today&apos;s draws <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
