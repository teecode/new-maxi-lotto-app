import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

const WIDE_QUERY = '(min-width: 1024px)'

/** True where the slip sits beside the board (lg and up). Phones and tablets get the slip as a sheet. */
export function useWideScreen() {
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && window.matchMedia(WIDE_QUERY).matches)
  useEffect(() => {
    const query = window.matchMedia(WIDE_QUERY)
    const update = () => setWide(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  return wide
}

const FOCUSABLE = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

interface SlipSheetProps {
  id: string
  /** The sheet's accessible name */
  title: string
  open: boolean
  onClose: () => void
  /** The column's classes on wide screens, where it sits beside the board */
  className?: string
  children: ReactNode
}

/**
 * The slip column. On wide screens it is an ordinary column beside the board. On phones and tablets it stays out of
 * the page until opened, then slides up from the bottom over the board. It is the same element either way, so a
 * stake or bet mode typed into it survives closing and opening it again.
 */
export default function SlipSheet({ id, title, open, onClose, className, children }: SlipSheetProps) {
  const wide = useWideScreen()
  const sheet = open && !wide
  const box = useRef<HTMLDivElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const close = useRef(onClose)
  useEffect(() => {
    close.current = onClose
  }, [onClose])

  // Dragging the top bar down closes the sheet
  const dragStart = useRef<number | null>(null)
  const [dragY, setDragY] = useState(0)

  useEffect(() => {
    if (!sheet) return
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const root = document.documentElement
    const overflow = root.style.overflow
    root.style.overflow = 'hidden'
    closeButton.current?.focus({ preventScroll: true })

    const onKeyDown = (e: KeyboardEvent) => {
      const active = document.activeElement
      // A dialog opened over the sheet handles its own keys
      if (active && active !== document.body && !box.current?.contains(active)) return
      if (e.key === 'Escape') {
        e.preventDefault()
        close.current()
        return
      }
      if (e.key !== 'Tab' || !box.current) return
      const items = Array.from(box.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.getClientRects().length > 0)
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && (active === first || !box.current.contains(active))) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && (active === last || !box.current.contains(active))) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      root.style.overflow = overflow
      if (opener?.isConnected) opener.focus({ preventScroll: true })
    }
  }, [sheet])

  const endDrag = () => {
    if (dragStart.current === null) return
    dragStart.current = null
    if (dragY > 80) close.current()
    setDragY(0)
  }

  return (
    <>
      {sheet && (
        <div
          aria-hidden
          onClick={onClose}
          className="fixed inset-0 z-[60] bg-[#04223a]/55 motion-safe:animate-[sheet-fade_180ms_ease-out] lg:hidden"
        />
      )}
      <div
        id={id}
        ref={box}
        role={sheet ? 'dialog' : undefined}
        aria-modal={sheet || undefined}
        aria-label={sheet ? title : undefined}
        style={sheet && dragY > 0 ? { transform: `translateY(${dragY}px)` } : undefined}
        className={cn(
          className,
          open
            ? 'max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-[61] max-lg:mx-auto max-lg:max-h-[88dvh] max-lg:w-full max-lg:max-w-xl max-lg:overflow-y-auto max-lg:overscroll-contain max-lg:rounded-t-[1.75rem] max-lg:bg-[#e9f1f7] max-lg:px-3 max-lg:pb-[calc(env(safe-area-inset-bottom)+1rem)] max-lg:shadow-[0_-20px_50px_-10px_rgba(4,34,58,0.5)] max-lg:motion-safe:animate-[sheet-up_260ms_cubic-bezier(0.2,0.8,0.2,1)]'
            : 'max-lg:hidden'
        )}
      >
        {sheet && (
          <div
            className="sticky top-0 z-10 -mx-3 flex touch-none items-center justify-end bg-[#e9f1f7] px-3 pb-2 pt-3"
            onPointerDown={(e) => {
              if ((e.target as Element).closest('button')) return
              dragStart.current = e.clientY
              e.currentTarget.setPointerCapture(e.pointerId)
            }}
            onPointerMove={(e) => {
              if (dragStart.current !== null) setDragY(Math.max(0, e.clientY - dragStart.current))
            }}
            onPointerUp={endDrag}
            onPointerCancel={() => {
              dragStart.current = null
              setDragY(0)
            }}
          >
            <span aria-hidden className="absolute left-1/2 top-2 h-1.5 w-11 -translate-x-1/2 rounded-full bg-slate-300" />
            <button
              ref={closeButton}
              type="button"
              onClick={onClose}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-slate-600 shadow-sm ring-1 ring-slate-200 transition hover:text-[#0A4B7F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0185B6]"
            >
              <ChevronDown className="size-4" aria-hidden /> Close
            </button>
          </div>
        )}
        {children}
      </div>
    </>
  )
}
