import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

export type PickBallState = 'idle' | 'main' | 'against'

interface PickBallProps {
  value: number
  state?: PickBallState
  /** The bet already has as many numbers as it can take: unpicked balls are shown quieter */
  muted?: boolean
  size?: 'grid' | 'mini'
  onClick?: (value: number) => void
  /** Accessible name and tooltip when the number alone does not say what a click does ("Remove 7") */
  label?: string
  className?: string
}

const picked: Record<Exclude<PickBallState, 'idle'>, string> = {
  main: 'bg-[radial-gradient(circle_at_32%_28%,#7fdcff_0%,#0d9fd4_34%,#0A4B7F_100%)] text-white shadow-[0_6px_14px_-4px_rgba(10,75,127,0.65)] ring-2 ring-white',
  against: 'bg-[radial-gradient(circle_at_32%_28%,#ffb4b4_0%,#e5484d_36%,#8e1b20_100%)] text-white shadow-[0_6px_14px_-4px_rgba(142,27,32,0.6)] ring-2 ring-white',
}

/**
 * A lotto number to pick. Picked numbers become a glossy ball (blue for main numbers, red for "against"
 * numbers) with a small tick, and the number stays readable.
 */
export default function PickBall({ value, state = 'idle', muted = false, size = 'grid', onClick, label, className }: PickBallProps) {
  const isPicked = state !== 'idle'
  const mini = size === 'mini'

  return (
    <button
      type="button"
      onClick={() => onClick?.(value)}
      aria-pressed={onClick && !label ? isPicked : undefined}
      aria-label={label}
      title={label}
      tabIndex={onClick ? undefined : -1}
      className={cn(
        'relative flex aspect-square select-none items-center justify-center rounded-full font-montserrat font-bold tabular-nums',
        'transition-[transform,box-shadow,background-color,opacity] duration-150 ease-out',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0185B6] focus-visible:ring-offset-2',
        mini ? 'size-8 text-xs' : 'w-full max-w-12 text-[13px] sm:text-base',
        isPicked
          ? cn(picked[state], 'motion-safe:animate-[ball-pop_220ms_ease-out]')
          : cn(
              'bg-white text-slate-700 ring-1 ring-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.08),inset_0_-2px_0_rgba(15,23,42,0.05)]',
              onClick && 'cursor-pointer hover:-translate-y-0.5 hover:text-[#0A4B7F] hover:ring-2 hover:ring-[#0185B6]/60 hover:shadow-md active:translate-y-0',
              muted && 'opacity-45'
            ),
        !onClick && 'cursor-default',
        className
      )}
    >
      {/* Shine */}
      {isPicked && (
        <span aria-hidden className="pointer-events-none absolute left-[22%] top-[14%] h-[26%] w-[34%] rounded-full bg-white/45 blur-[1.5px]" />
      )}
      <span className="relative">{value}</span>
      {/* The tick would cover too much of the small phone balls; the colour says enough there */}
      {isPicked && !mini && (
        <span
          aria-hidden
          className="absolute -right-0.5 -top-0.5 hidden size-4 items-center justify-center rounded-full bg-[#FFF100] text-[#0A4B7F] shadow ring-2 ring-white sm:flex"
        >
          <Check className="size-2.5" strokeWidth={4} />
        </span>
      )}
    </button>
  )
}
