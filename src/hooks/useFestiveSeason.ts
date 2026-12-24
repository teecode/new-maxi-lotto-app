import { useEffect, useMemo, useState } from 'react'
import { festivePreview, getFestiveSeason, msToNextLagosMidnight, type FestiveSeason } from '@/lib/festive-season'

export interface FestiveClock {
  season: FestiveSeason | null
  /** Added to Date.now() for a `?festive=MM-DD` preview; 0 normally. Countdowns must use it too. */
  offset: number
}

/**
 * The current festive season, if any. Re-checked every minute and right at Lagos midnight, so a tab
 * left open moves from Christmas Eve to Christmas Day (or back to the normal page) on its own.
 */
export function useFestiveSeason(): FestiveClock {
  const [{ off, offset }] = useState(() => {
    const search = typeof window === 'undefined' ? '' : window.location.search
    const preview = festivePreview(search)
    if (preview === null) return { off: true, offset: 0 }
    return { off: false, offset: preview ? preview.getTime() - Date.now() : 0 }
  })
  const [now, setNow] = useState(() => Date.now() + offset)

  useEffect(() => {
    if (off) return
    let timer: ReturnType<typeof setTimeout>
    const schedule = () => {
      const current = new Date(Date.now() + offset)
      const wait = Math.min(60_000, msToNextLagosMidnight(current) + 50)
      timer = setTimeout(() => {
        setNow(Date.now() + offset)
        schedule()
      }, wait)
    }
    schedule()
    return () => clearTimeout(timer)
  }, [off, offset])

  const season = useMemo(() => (off ? null : getFestiveSeason(new Date(now))), [off, now])
  return { season, offset }
}
