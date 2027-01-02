import { useEffect, useRef, useState, type CSSProperties } from "react"
import { useRouterState } from "@tanstack/react-router"
import "./page-loader.css"

// What a page change looks like while the next page loads:
// - a thin bar across the top, unless the page arrives almost at once;
// - for a slow page, the draw machine screen (DrawScreen), kept up long enough to be seen rather than flicker.
export const BAR_AFTER_MS = 120
export const SCREEN_AFTER_MS = 400
export const SCREEN_MIN_MS = 700
export const FADE_MS = 350 // pl-fade-out in page-loader.css

export const DRAW_EVERY_MS = 520
export const FIRST_DRAW_MS = 380
export const HOLD_FULL_MS = 1300
export const WORDS_EVERY_MS = 1900

export const MESSAGES = [
  "Mixing the balls…",
  "Shuffling the numbers…",
  "Lining up today's draws…",
  "Polishing the lucky balls…",
  "Almost there…",
]

type BarState = "off" | "loading" | "done"
type ScreenState = "hidden" | "shown" | "leaving"

export function useTopBar(pending: boolean): BarState {
  const [bar, setBar] = useState<BarState>("off")
  useEffect(() => {
    if (pending) {
      if (bar === "loading") return
      const t = window.setTimeout(() => setBar("loading"), bar === "done" ? 0 : BAR_AFTER_MS)
      return () => window.clearTimeout(t)
    }
    if (bar === "loading") {
      setBar("done")
      return
    }
    if (bar === "done") {
      const t = window.setTimeout(() => setBar("off"), FADE_MS + 150)
      return () => window.clearTimeout(t)
    }
  }, [pending, bar])
  return bar
}

export function useWaitScreen(pending: boolean): ScreenState {
  const [screen, setScreen] = useState<ScreenState>("hidden")
  const shownAt = useRef(0)
  useEffect(() => {
    let t: number | undefined
    if (pending) {
      if (screen === "hidden") {
        t = window.setTimeout(() => {
          shownAt.current = Date.now()
          setScreen("shown")
        }, SCREEN_AFTER_MS)
      } else if (screen === "leaving") {
        setScreen("shown") // another slow page change started while it was fading out
      }
    } else if (screen === "shown") {
      t = window.setTimeout(() => setScreen("leaving"), Math.max(0, SCREEN_MIN_MS - (Date.now() - shownAt.current)))
    } else if (screen === "leaving") {
      t = window.setTimeout(() => setScreen("hidden"), FADE_MS)
    }
    return () => window.clearTimeout(t)
  }, [pending, screen])
  return screen
}

const PageLoader = () => {
  const pending = useRouterState({ select: (s) => s.status !== "idle" })
  const bar = useTopBar(pending)
  const screen = useWaitScreen(pending)
  return (
    <>
      {bar !== "off" && <div className="pl-bar" data-state={bar} aria-hidden="true" />}
      {screen !== "hidden" && <DrawScreen leaving={screen === "leaving"} />}
    </>
  )
}

export default PageLoader

// ---------- the draw machine ----------

/** count different numbers from 1 to 90 */
function pickNumbers(count: number): number[] {
  const picked = new Set<number>()
  while (picked.size < count) picked.add(1 + Math.floor(Math.random() * 90))
  return [...picked]
}

const between = (low: number, high: number) => low + Math.random() * (high - low)

/** Balls tumbling in the globe: each goes round at its own distance, speed and direction, bobbing as it goes. */
function makeTumblers() {
  return pickNumbers(10).map((n, i) => {
    const turn = between(1.5, 3.4)
    return {
      n,
      style: {
        "--d": `${turn.toFixed(2)}s`,
        "--delay": `${(-between(0, turn)).toFixed(2)}s`,
        "--dir": i % 3 === 0 ? "reverse" : "normal",
        "--b": `${between(0.55, 1.25).toFixed(2)}s`,
        "--s": "calc(var(--g) * 0.15)",
      } as CSSProperties,
      // distance from the centre, as a share of the globe: at most 0.33, so with the bob (0.085) and the
      // ball's own radius (0.075) it stays inside the glass
      arm: { "--r": `calc(var(--g) * ${(0.12 + (i / 9) * 0.21).toFixed(3)})` } as CSSProperties,
    }
  })
}

function makeSpecks() {
  return Array.from({ length: 12 }, () => ({
    left: `${between(4, 96).toFixed(1)}%`,
    top: `${between(4, 96).toFixed(1)}%`,
    animationDelay: `${(-between(0, 3.2)).toFixed(2)}s`,
    animationDuration: `${between(2.4, 4.2).toFixed(2)}s`,
  }))
}

/** Five numbers drawn into the tray one at a time; when all five are in, a short pause and a new round. */
function useDraw() {
  const [draw, setDraw] = useState(() => ({ round: 0, numbers: pickNumbers(5), drawn: 0 }))
  useEffect(() => {
    const delay = draw.drawn >= 5 ? HOLD_FULL_MS : draw.drawn === 0 ? FIRST_DRAW_MS : DRAW_EVERY_MS
    const t = window.setTimeout(
      () =>
        setDraw((d) =>
          d.drawn >= 5 ? { round: d.round + 1, numbers: pickNumbers(5), drawn: 0 } : { ...d, drawn: d.drawn + 1 },
        ),
      delay,
    )
    return () => window.clearTimeout(t)
  }, [draw])
  return draw
}

function useCycle(length: number, everyMs: number) {
  const [index, setIndex] = useState(0)
  useEffect(() => {
    const t = window.setInterval(() => setIndex((i) => (i + 1) % length), everyMs)
    return () => window.clearInterval(t)
  }, [length, everyMs])
  return index
}

/** A lotto ball, coloured by number like real ones (1-18, 19-36, 37-54, 55-72, 73-90) */
function Ball({ n }: { n: number }) {
  return (
    <div className={`pl-ball pl-c${Math.min(4, Math.floor((n - 1) / 18))}`} data-ball={n}>
      <span>{n}</span>
    </div>
  )
}

export function DrawScreen({ leaving = false }: { leaving?: boolean }) {
  const [tumblers] = useState(makeTumblers)
  const [specks] = useState(makeSpecks)
  const { round, numbers, drawn } = useDraw()
  const word = useCycle(MESSAGES.length, WORDS_EVERY_MS)

  return (
    <div className="pl-screen" data-leaving={leaving || undefined} role="status" aria-live="polite">
      <span className="pl-sr">Loading, please wait</span>
      {specks.map((style, i) => (
        <i key={i} className="pl-speck" style={style} aria-hidden="true" />
      ))}

      <div className="pl-stage" aria-hidden="true">
        <div className="pl-globe">
          <div className="pl-swirl" />
          <img className="pl-mark" src="/maxilotto-icon.png" alt="" draggable={false} />
          {tumblers.map((t) => (
            <div key={t.n} className="pl-orbit" style={t.style}>
              <div className="pl-arm" style={t.arm}>
                <div className="pl-bob">
                  <Ball n={t.n} />
                </div>
              </div>
            </div>
          ))}
          <div className="pl-glass" />
        </div>
        <div className="pl-neck" />
        <div className="pl-tray" data-complete={drawn >= 5 || undefined}>
          {numbers.map((n, i) => (
            <div key={i} className="pl-slot">
              {i < drawn && <Ball key={`${round}-${n}`} n={n} />}
            </div>
          ))}
        </div>

        <div className="pl-words">
          <span key={word}>{MESSAGES[word]}</span>
        </div>
        <div className="pl-shimmer" />
        <div className="pl-brand">
          Maxi<b>Lotto</b>
        </div>
      </div>
    </div>
  )
}
