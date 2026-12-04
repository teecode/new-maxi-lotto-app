// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, cleanup, render } from "@testing-library/react"
import PageLoader, {
  BAR_AFTER_MS,
  DRAW_EVERY_MS,
  FADE_MS,
  FIRST_DRAW_MS,
  HOLD_FULL_MS,
  SCREEN_AFTER_MS,
  SCREEN_MIN_MS,
} from "./page-loader"

// The router's status is the only input: "pending" while the next page loads, "idle" otherwise.
let status: "pending" | "idle" = "idle"
vi.mock("@tanstack/react-router", () => ({
  useRouterState: ({ select }: { select: (s: { status: string }) => unknown }) => select({ status }),
}))

const bar = () => document.querySelector(".pl-bar")
const screen = () => document.querySelector(".pl-screen")
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms))

function setup() {
  const view = render(<PageLoader />)
  const go = (next: "pending" | "idle") => {
    status = next
    view.rerender(<PageLoader />)
  }
  return go
}

describe("PageLoader", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    status = "idle"
  })
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it("shows nothing when the next page arrives almost at once", () => {
    const go = setup()
    go("pending")
    wait(BAR_AFTER_MS - 20)
    go("idle")
    wait(2000)
    expect(bar()).toBeNull()
    expect(screen()).toBeNull()
  })

  it("shows only the top bar for a page that takes a moment, then fades it out", () => {
    const go = setup()
    go("pending")
    wait(BAR_AFTER_MS + 10)
    expect(bar()?.getAttribute("data-state")).toBe("loading")
    expect(screen()).toBeNull()

    go("idle")
    expect(bar()?.getAttribute("data-state")).toBe("done")
    expect(screen()).toBeNull()
    wait(FADE_MS + 200)
    expect(bar()).toBeNull()
  })

  it("shows the draw machine for a slow page and keeps it up long enough not to flicker", () => {
    const go = setup()
    go("pending")
    wait(SCREEN_AFTER_MS - 10)
    expect(screen()).toBeNull()
    wait(20)
    expect(screen()).not.toBeNull()
    expect(screen()?.getAttribute("role")).toBe("status")

    // the page arrives 100 ms after the screen came up: it stays for the rest of SCREEN_MIN_MS
    wait(100)
    go("idle")
    wait(SCREEN_MIN_MS - 100 - 20)
    expect(screen()?.hasAttribute("data-leaving")).toBe(false)
    wait(40)
    expect(screen()?.hasAttribute("data-leaving")).toBe(true)
    wait(FADE_MS + 10)
    expect(screen()).toBeNull()
  })

  it("comes back without disappearing when another slow page starts while it fades", () => {
    const go = setup()
    go("pending")
    wait(SCREEN_AFTER_MS + SCREEN_MIN_MS)
    go("idle")
    wait(10)
    expect(screen()?.hasAttribute("data-leaving")).toBe(true)

    go("pending")
    expect(screen()).not.toBeNull()
    expect(screen()?.hasAttribute("data-leaving")).toBe(false)
  })

  it("draws five different numbers into the tray one by one, then starts a new round", () => {
    const go = setup()
    go("pending")
    wait(SCREEN_AFTER_MS + 10)
    const drawn = () => [...document.querySelectorAll(".pl-slot .pl-ball")].map((b) => Number(b.getAttribute("data-ball")))

    expect(drawn()).toHaveLength(0)
    wait(FIRST_DRAW_MS)
    expect(drawn()).toHaveLength(1)
    // each draw is scheduled after the last one has rendered, so step through them
    for (let i = 2; i <= 5; i++) {
      wait(DRAW_EVERY_MS)
      expect(drawn()).toHaveLength(i)
    }
    const numbers = drawn()
    expect(numbers).toHaveLength(5)
    expect(new Set(numbers).size).toBe(5)
    expect(numbers.every((n) => n >= 1 && n <= 90)).toBe(true)
    expect(document.querySelector(".pl-tray")?.hasAttribute("data-complete")).toBe(true)

    wait(HOLD_FULL_MS)
    expect(drawn()).toHaveLength(0)
    expect(document.querySelectorAll(".pl-globe .pl-ball")).toHaveLength(10)
  })
})
