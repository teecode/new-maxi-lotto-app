import { useEffect, useRef, type RefObject } from 'react'
import { useLocation } from '@tanstack/react-router'

/** How long the page may keep moving under the section: game cards, winners and pictures above it still loading */
const SETTLE_MS = 4000

/** Anything that means the visitor is moving the page themselves */
const TAKE_OVER = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const

/**
 * Brings an element into view when the address ends in #id (maxilotto.ng/#get-app), and keeps it there while
 * the content above it finishes loading and pushes it down. Stops at the first scroll, tap or key from the
 * visitor, or after a few seconds. onArrive runs once each time the element is brought into view.
 */
export function useScrollToHash(id: string, ref: RefObject<HTMLElement | null>, onArrive?: () => void) {
  const hash = useLocation({ select: (location) => location.hash })
  const arrive = useRef(onArrive)
  arrive.current = onArrive

  useEffect(() => {
    if (hash !== id) return
    const element = ref.current
    if (!element) return

    let done = false
    // "instant": the site's smooth scrolling would still be gliding when the next correction comes
    const align = () => {
      if (!done) element.scrollIntoView({ block: 'start', behavior: 'instant' })
    }
    const observer = new ResizeObserver(align)
    const timers: number[] = []
    const stop = () => {
      done = true
      observer.disconnect()
      timers.forEach((t) => window.clearTimeout(t))
      TAKE_OVER.forEach((name) => window.removeEventListener(name, stop))
    }

    observer.observe(document.body)
    TAKE_OVER.forEach((name) => window.addEventListener(name, stop, { passive: true }))
    // Again after the router has restored its own scroll position, and once the first data has drawn
    align()
    for (const delay of [50, 300, 1000]) timers.push(window.setTimeout(align, delay))
    timers.push(window.setTimeout(stop, SETTLE_MS))
    arrive.current?.()
    return stop
  }, [hash, id, ref])
}
