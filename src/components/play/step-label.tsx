import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** A numbered step heading on the play pages ("1 Choose a draw"). `tone` is the background it sits on. */
export default function StepLabel({
  step,
  children,
  hint,
  tone = 'dark',
  className,
}: {
  step: number
  children: ReactNode
  hint?: ReactNode
  tone?: 'dark' | 'light'
  className?: string
}) {
  return (
    <div className={cn('flex min-w-0 items-center gap-2.5', className)}>
      <span
        aria-hidden
        className={cn(
          'flex size-6 shrink-0 items-center justify-center rounded-full font-montserrat text-xs font-black',
          tone === 'dark' ? 'bg-[#FFF100] text-[#0A4B7F]' : 'bg-[#0A4B7F] text-white'
        )}
      >
        {step}
      </span>
      <h2 className={cn('font-montserrat text-sm font-extrabold sm:text-base', tone === 'dark' ? 'text-white' : 'text-[#0A4B7F]')}>
        {children}
      </h2>
      {hint && <span className={cn('hidden truncate text-xs sm:inline', tone === 'dark' ? 'text-white/70' : 'text-slate-500')}>{hint}</span>}
    </div>
  )
}
