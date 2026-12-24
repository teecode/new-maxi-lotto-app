import type { CSSProperties, ReactNode } from 'react'
import { Gift, Snowflake, Star, TreePine, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { FestiveTheme } from '@/lib/festive-season'
import { useFestiveSeason } from '@/hooks/useFestiveSeason'

// Decoration only: every piece is aria-hidden and pointer-events-none, animated with transform and
// opacity (see "Festive season" in styles.css), and still under prefers-reduced-motion.
// Positions come from fixed formulas, not Math.random, so nothing jumps between renders.

type Vars = CSSProperties & Record<`--${string}`, string | number>

const BALL = {
  red: 'bg-[radial-gradient(circle_at_32%_28%,#ffb4b4_0%,#e5484d_36%,#8e1b20_100%)]',
  green: 'bg-[radial-gradient(circle_at_32%_28%,#c4ffdf_0%,#22c36b_38%,#0b5a32_100%)]',
  gold: 'bg-[radial-gradient(circle_at_32%_28%,#fff6c4_0%,#f5c342_38%,#8a5a00_100%)]',
  blue: 'bg-[radial-gradient(circle_at_32%_28%,#7fdcff_0%,#0d9fd4_34%,#0A4B7F_100%)]',
  pink: 'bg-[radial-gradient(circle_at_32%_28%,#ffc2e3_0%,#ff3d9a_38%,#7a0a46_100%)]',
} as const
type BallColour = keyof typeof BALL

const CHRISTMAS_BAUBLES: { colour: BallColour; icon: LucideIcon; size: number; drop: number }[] = [
  { colour: 'red', icon: Star, size: 58, drop: 30 },
  { colour: 'green', icon: TreePine, size: 46, drop: 78 },
  { colour: 'gold', icon: Gift, size: 66, drop: 14 },
  { colour: 'blue', icon: Snowflake, size: 50, drop: 58 },
]
const NEW_YEAR_COLOURS: BallColour[] = ['gold', 'blue', 'pink', 'green']
const NEW_YEAR_DROPS = [22, 56, 30, 66]

/** Lotto-ball bauble face: a coloured ball with the white number disc, like the slip's pick balls. */
function BallFace({ colour, size, children }: { colour: BallColour; size: number; children: ReactNode }) {
  return (
    <span
      className={cn(
        'relative flex items-center justify-center rounded-full ring-2 ring-white/80 shadow-[0_10px_24px_-8px_rgba(0,0,0,0.6)]',
        BALL[colour],
      )}
      style={{ width: size, height: size }}
    >
      <span
        className="flex items-center justify-center rounded-full bg-white text-[#0A2540] font-black leading-none shadow-inner"
        style={{ width: size * 0.58, height: size * 0.58, fontSize: size * 0.32 }}
      >
        {children}
      </span>
      <span className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(ellipse_at_30%_20%,rgba(255,255,255,0.45)_0%,transparent_45%)]" />
    </span>
  )
}

/** Baubles hanging from the top edge of their container, swaying gently. */
export function FestiveOrnaments({ theme, year, className }: { theme: FestiveTheme; year: number; className?: string }) {
  const items =
    theme === 'christmas'
      ? CHRISTMAS_BAUBLES.map((b) => ({ ...b, face: <b.icon className="h-[1em] w-[1em]" strokeWidth={2.6} /> }))
      : String(year)
          .split('')
          .map((digit, i) => ({
            colour: NEW_YEAR_COLOURS[i % NEW_YEAR_COLOURS.length],
            size: 56,
            drop: NEW_YEAR_DROPS[i % NEW_YEAR_DROPS.length],
            face: digit,
          }))

  return (
    <div aria-hidden className={cn('festive-motion pointer-events-none flex items-start gap-5', className)}>
      {items.map((item, i) => (
        <span
          key={i}
          className="festive-ornament flex flex-col items-center"
          style={{ '--festive-duration': `${3.4 + (i % 3) * 0.7}s`, '--festive-delay': `${-i * 0.9}s` } as Vars}
        >
          <span className="w-px bg-gradient-to-b from-white/10 via-white/60 to-amber-200/90" style={{ height: item.drop }} />
          <span className="h-2 w-3 rounded-t-[3px] bg-gradient-to-b from-amber-200 to-amber-500 shadow-sm" />
          <BallFace colour={item.colour} size={item.size}>
            {item.face}
          </BallFace>
        </span>
      ))}
    </div>
  )
}

/** The same baubles as a small row, for phones where there is no room for them to hang. */
export function FestiveBallRow({ theme, year, className }: { theme: FestiveTheme; year: number; className?: string }) {
  const faces =
    theme === 'christmas'
      ? CHRISTMAS_BAUBLES.map((b) => ({ colour: b.colour, face: <b.icon className="h-[1em] w-[1em]" strokeWidth={2.8} /> }))
      : String(year)
          .split('')
          .map((digit, i) => ({ colour: NEW_YEAR_COLOURS[i % NEW_YEAR_COLOURS.length], face: digit }))
  return (
    <div aria-hidden className={cn('flex items-center gap-1.5', className)}>
      {faces.map((f, i) => (
        <BallFace key={i} colour={f.colour} size={30}>
          {f.face}
        </BallFace>
      ))}
    </div>
  )
}

const BULB_COLOURS = ['#ff3b4e', '#2ee87a', '#ffd54a', '#43f7c8', '#ff8ad8']
const BULB_GAP = 44

/** A string of fairy lights along the top edge, twinkling out of step. */
export function FestiveLights({ count = 46 }: { count?: number }) {
  return (
    <div aria-hidden className="festive-motion pointer-events-none absolute inset-x-0 top-0 z-20 h-7 overflow-hidden">
      <span
        className="absolute inset-x-0 top-0 h-4 opacity-80"
        style={{
          backgroundImage: 'radial-gradient(circle at 50% -13.9px, transparent 25px, rgba(20,24,32,0.85) 25.5px, rgba(20,24,32,0.85) 27px, transparent 27.5px)',
          backgroundSize: `${BULB_GAP}px 16px`,
          backgroundRepeat: 'repeat-x',
        }}
      />
      {Array.from({ length: count }).map((_, i) => {
        const colour = BULB_COLOURS[i % BULB_COLOURS.length]
        return (
          <span
            key={i}
            className="festive-bulb absolute top-[12px] h-3 w-2 rounded-b-full rounded-t-[3px]"
            style={
              {
                left: i * BULB_GAP + BULB_GAP / 2 - 4,
                background: colour,
                boxShadow: `0 0 8px 2px ${colour}99, 0 0 18px 4px ${colour}44`,
                '--festive-duration': `${1.4 + (i % 4) * 0.35}s`,
                '--festive-delay': `${-((i * 0.37) % 2)}s`,
              } as Vars
            }
          />
        )
      })}
    </div>
  )
}

/** Flakes (Christmas) or confetti (New Year) drifting down through a container with a definite size. */
export function FestiveFall({ theme, count = 16, className }: { theme: FestiveTheme; count?: number; className?: string }) {
  const confetti = ['#FFF100', '#43f7c8', '#ff5fa8', '#7fdcff', '#ffd54a']
  return (
    <div aria-hidden className={cn('festive-layer festive-motion pointer-events-none absolute inset-0 overflow-hidden', className)}>
      {Array.from({ length: count }).map((_, i) => {
        const size = theme === 'christmas' ? 3 + (i % 4) * 1.5 : 5 + (i % 3) * 2
        const style: Vars = {
          left: `${(i * 37 + 11) % 100}%`,
          width: size,
          height: theme === 'christmas' ? size : size * 0.45,
          '--festive-duration': `${9 + ((i * 3) % 7)}s`,
          '--festive-delay': `${-((i * 1.7) % 12)}s`,
          '--festive-drift': `${(i % 2 ? 1 : -1) * (14 + ((i * 7) % 26))}px`,
          '--festive-spin': theme === 'christmas' ? '90deg' : `${(i % 2 ? 1 : -1) * (240 + ((i * 41) % 300))}deg`,
          '--festive-opacity': theme === 'christmas' ? 0.45 + (i % 3) * 0.18 : 0.9,
        }
        if (theme === 'new-year') style.background = confetti[i % confetti.length]
        return (
          <span
            key={i}
            className={cn(
              'festive-fall-piece absolute top-0',
              theme === 'christmas' ? 'rounded-full bg-white shadow-[0_0_6px_rgba(255,255,255,0.8)]' : 'rounded-[1px]',
            )}
            style={style}
          />
        )
      })}
    </div>
  )
}

const BURST_COLOURS = ['#FFF100', '#43f7c8', '#ff5fa8', '#ffd54a', '#7fdcff']

/** Firework bursts, each a ring of sparks flying out and fading, on a staggered loop. */
export function FestiveFireworks({ bursts, className }: { bursts: { x: string; y: string; r: number; delay: number }[]; className?: string }) {
  return (
    <div aria-hidden className={cn('festive-motion pointer-events-none absolute inset-0 overflow-hidden', className)}>
      {bursts.map((b, bi) => {
        const colour = BURST_COLOURS[bi % BURST_COLOURS.length]
        const second = BURST_COLOURS[(bi + 2) % BURST_COLOURS.length]
        return (
          <span key={bi} className="festive-burst absolute" style={{ left: b.x, top: b.y }}>
            <span
              className="festive-flash absolute -left-6 -top-6 h-12 w-12 rounded-full"
              style={{ background: `radial-gradient(circle, ${colour}cc 0%, transparent 70%)`, '--festive-delay': `${b.delay}s` } as Vars}
            />
            {Array.from({ length: 14 }).map((_, i) => (
              <span
                key={i}
                className="festive-spark absolute -left-[1.5px] -top-[5px] h-[10px] w-[3px] rounded-full"
                style={
                  {
                    background: i % 2 ? colour : second,
                    boxShadow: `0 0 6px ${i % 2 ? colour : second}`,
                    '--a': `${(360 / 14) * i}deg`,
                    '--r': `${b.r}px`,
                    '--festive-delay': `${b.delay}s`,
                  } as Vars
                }
              />
            ))}
          </span>
        )
      })}
    </div>
  )
}

const HERO_BURSTS = [
  { x: '10%', y: '22%', r: 70, delay: 0 },
  { x: '52%', y: '14%', r: 90, delay: 1.3 },
  { x: '88%', y: '28%', r: 76, delay: 2.4 },
]

/** The hero's layer: drifting flakes and a warm glow at Christmas, fireworks and confetti at New Year. */
export function FestiveHeroDecor() {
  const { season } = useFestiveSeason()
  if (!season) return null
  return season.theme === 'christmas' ? (
    <>
      <div aria-hidden className="pointer-events-none absolute -bottom-40 -right-24 h-[28rem] w-[28rem] rounded-full bg-rose-600/25 blur-3xl" />
      <FestiveFall theme="christmas" count={18} />
    </>
  ) : (
    <>
      <div aria-hidden className="pointer-events-none absolute -bottom-40 -right-24 h-[28rem] w-[28rem] rounded-full bg-amber-400/15 blur-3xl" />
      <FestiveFireworks bursts={HERO_BURSTS} />
      <FestiveFall theme="new-year" count={16} />
    </>
  )
}
