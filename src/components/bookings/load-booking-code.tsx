import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Loader2, TicketCheck } from 'lucide-react'
import { toast } from 'sonner'
import { fetchBookedCode } from '@/services/BookingService'
import { cn } from '@/lib/utils'
import type { BookedCode } from '@/types/booking'

interface LoadBookingCodeProps {
  /** The page this box is on: a code for the other kind of ticket opens on its own page */
  page: 'play' | 'accumulator'
  /** A code from the address (?code=), loaded once the page is ready */
  initialCode?: string
  /** Draws and bet types have arrived, so a loaded code can go on the slip */
  ready: boolean
  /** Puts an open code of this page's kind on the slip; false when it could not */
  onLoad: (booked: BookedCode) => boolean
  /** The address code has been dealt with (the page drops it from the address) */
  onInitialHandled?: () => void
  className?: string
}

/**
 * "Have a booking code?": loads a code booked on the website or for a shop and puts its bets on the slip, to be paid
 * from the wallet like any ticket. Accumulator codes open on the Accumulator page and 5/90 codes on the Play page.
 */
export function LoadBookingCode({ page, initialCode, ready, onLoad, onInitialHandled, className }: LoadBookingCodeProps) {
  const navigate = useNavigate()
  const [code, setCode] = useState(initialCode ?? '')
  const [loading, setLoading] = useState(false)
  const handledInitial = useRef(false)

  /** Loads a code; false when it opened on the other page instead (then this page is left alone). */
  const load = async (raw: string): Promise<boolean> => {
    const clean = raw.replace(/\D/g, '')
    if (!clean) {
      toast.error('Enter the booking code: the number on the booking, like 10004116.')
      return true
    }
    setLoading(true)
    try {
      const booked = await fetchBookedCode(clean)
      if (booked.isSureBalls) {
        toast.info(`Code ${clean} is a Sure Balls booking`, {
          description: 'Sure Balls codes are played at any MaxiLotto shop for now: the cashier puts them on the round that is open.',
        })
        return true
      }
      if (booked.type === 'accumulator' && page === 'play') {
        await navigate({ to: '/accumulator', search: { code: Number(clean) } })
        return false
      }
      if (booked.type === 'single' && page === 'accumulator') {
        await navigate({ to: '/play', search: { code: Number(clean) } })
        return false
      }
      if (!booked.isOpen) {
        toast.error(`Code ${clean} was for ${booked.gameName}, which has closed`, {
          description: 'A booking only plays before its draw closes. Pick fresh numbers for the next draw.',
        })
        return true
      }
      if (onLoad(booked)) setCode('')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'That booking code could not be loaded right now. Please try again.')
    } finally {
      setLoading(false)
    }
    return true
  }

  useEffect(() => {
    if (!ready || !initialCode || handledInitial.current) return
    handledInitial.current = true
    // Drops the code from the address, unless it opened on the other page (which has the address now)
    void load(initialCode).then((stayed) => {
      if (stayed) onInitialHandled?.()
    })
    // Only the address code, once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, initialCode])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!loading) void load(code)
  }

  return (
    <form
      onSubmit={submit}
      className={cn(
        'flex w-full items-center gap-2 rounded-2xl bg-white/12 p-1.5 pl-3 ring-1 ring-white/25 backdrop-blur-sm transition focus-within:bg-white/18 focus-within:ring-[#FFF100]/60 sm:max-w-md',
        className,
      )}
    >
      <TicketCheck className="h-4 w-4 shrink-0 text-[#FFF100]" aria-hidden />
      <label htmlFor={`booking-code-${page}`} className="sr-only">
        Booking code
      </label>
      <input
        id={`booking-code-${page}`}
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/[^\d\s]/g, '').slice(0, 12))}
        inputMode="numeric"
        autoComplete="off"
        placeholder="Have a booking code?"
        className="min-w-0 flex-1 bg-transparent py-1.5 font-mono text-sm font-bold tracking-wider text-white placeholder:font-sans placeholder:font-semibold placeholder:tracking-normal placeholder:text-white/65 focus:outline-none"
      />
      <button
        type="submit"
        disabled={loading}
        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-[#FFF100] px-3.5 text-xs font-black text-[#0A4B7F] shadow-sm transition hover:bg-yellow-300 active:scale-[0.97] disabled:opacity-70 cursor-pointer"
      >
        {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />}
        {loading ? 'Loading' : 'Play code'}
      </button>
    </form>
  )
}
