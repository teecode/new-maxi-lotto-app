import {createFileRoute, Link, useNavigate} from '@tanstack/react-router'
import {LoadBookingCode} from '@/components/bookings/load-booking-code'
import {bookedCodeToSlip} from '@/lib/booking-spotlight'
import type {BookedCode} from '@/types/booking'
import {Button} from "@/components/ui/button"
import {useFetchDailyGames, useGetBetTypes} from "@/hooks/useGames"
import {usePlaceBet} from "@/hooks/usePlaceBet"
import useAuthStore from "@/store/authStore"
import {useBetStore} from "@/store/bet-store.ts"
import type {BetList, BetType, Game} from "@/types/game"
import {Eraser, Gift, Info, Shuffle, Star, Ticket, X} from "lucide-react"
import {useEffect, useMemo, useRef, useState} from "react"
import {toast} from "sonner"
import {useFetchFavouriteBalls} from "@/hooks/useUserProfile"
import BetSlip from '@/components/play/bet-slip'
import {BookedTicketDialog} from '@/components/play/booked-ticket-dialog'
import {FavouriteBallDialog} from '@/components/play/favourite-ball-dialog'
import DrawPicker from '@/components/play/draw-picker'
import PickBall from '@/components/play/pick-ball'
import StepLabel from '@/components/play/step-label'
import WalletChip from '@/components/play/wallet-chip'
import SlipSheet, {useWideScreen} from '@/components/play/slip-sheet'
import VoucherPicker from '@/components/play/voucher-picker'
import {useRuleNames} from '@/components/bonus/voucher-card'
import {useMyVouchers, useRefreshBonuses} from '@/hooks/useBonusPromotions'
import {checkVoucher, naira, ticketTypeFits} from '@/lib/bonus-words'
import {sortGamesForPlay} from '@/lib/sort-games'
import {isDrawAvailable, resolveSelectedDraw} from '@/lib/draw-availability'
import {useSureballRules} from '@/hooks/useSureballs'
import {cn} from '@/lib/utils'
import { PlayWhileYouWaitDialog, type WaitPromptPayload } from '@/components/play/PlayWhileYouWaitDialog'
import { PLAY_WHILE_YOU_WAIT_STORAGE, shouldShowPlayWhileYouWait } from '@/lib/play-while-you-wait'

export const Route = createFileRoute('/_layout/play')({
  component: RouteComponent,
  // ?voucher=<id>: arrive ready to pay with that free ticket ("Play it now" on a voucher)
  // ?code=<booking code>: arrive with that booking's bets on the slip ("Play it" on a booking)
  validateSearch: (search: Record<string, unknown>): { voucher?: string; code?: number } => ({
    ...(search.voucher ? {voucher: String(search.voucher)} : {}),
    // A number, so the address reads ?code=10004116 (text that looks like a number is written in quotes)
    ...(Number(String(search.code ?? '').replace(/\D/g, '')) > 0 ? {code: Number(String(search.code).replace(/\D/g, ''))} : {}),
  }),
})

const ALL_NUMBERS = Array.from({length: 90}, (_, i) => i + 1)

/** How many numbers a quick pick chooses: the bet's exact count, or the smallest perm that is more than one line. */
const quickPickCount = (betType: BetType) =>
  betType.minimumNumberOfBalls === betType.maximumNumberOfBalls
    ? betType.minimumNumberOfBalls
    : Math.min(betType.maximumNumberOfBalls, betType.minimumNumberOfBalls + 1)

const shuffle = <T,>(items: T[]) => {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

/** One sentence on how the chosen bet type works. */
const betTypeRule = (betType: BetType) => {
  const pays = `pays ${betType.winFactor.toLocaleString()}× your stake`
  if (betType.code === 'BANKER') return `Pick 1 banker number. It plays against all 89 other numbers (89 lines) and ${pays} on each winning line.`
  if (betType.nap === 'AGS') return `Pick your main numbers, then switch to Against and pick the numbers they play against. Every main number plays every against number and ${pays} on each winning line.`
  const n = betType.minimumNumberOfBalls
  if (n === betType.maximumNumberOfBalls) return `Pick exactly ${n} number${n > 1 ? 's' : ''}. A win ${pays}.`
  return `Pick ${n} to ${betType.maximumNumberOfBalls} numbers. Every group of ${n} is a line, and each winning line ${pays}.`
}

const money = (value: number) => `₦${value.toLocaleString(undefined, {maximumFractionDigits: 2})}`

function RouteComponent() {
  const [selectedBalls, setSelectedBalls] = useState<number[]>([])
  const [againstBalls, setAgainstBalls] = useState<number[]>([])
  const [isMainBall, setIsMainBall] = useState<boolean>(true)
  const [selectedBetType, setSelectedBetType] = useState<BetType | null>(null)
  const [openDialog, setOpenDialog] = useState<boolean>(false)
  // Phones and tablets: the slip is a sheet over the board, opened from the bar at the bottom
  const [slipOpen, setSlipOpen] = useState(false)
  const wide = useWideScreen()

  const {betsList, selectedGame: savedGame, addBet, removeBet, clearBets, setSelectedGame, setBetsList} = useBetStore()
  const {isAuthenticated, minimalUser: user, syncUser} = useAuthStore(state => state)

  const {data: betTypes} = useGetBetTypes()
  const {data: games, isLoading: gamesLoading} = useFetchDailyGames()
  const selectedGame = useMemo(() => resolveSelectedDraw(savedGame, games), [savedGame, games])
  const {data: favoriteBalls} = useFetchFavouriteBalls(user)
  const {data: sureballRules} = useSureballRules()

  const sortedGames = useMemo(() => (games ? sortGamesForPlay(games) : []), [games])

  // Auto-select the soonest open draw if none is chosen yet
  useEffect(() => {
    if (!selectedGame && sortedGames.length > 0) {
      const firstOpen = sortedGames.find(isDrawAvailable)
      if (firstOpen) setSelectedGame(firstOpen)
    }
  }, [selectedGame, sortedGames, setSelectedGame])

  // Free tickets: the one asked for in the address is chosen once the list arrives
  const search = Route.useSearch()
  // Only free tickets that pay for a 5/90 ticket: accumulator-only ones are played on the Accumulator page
  const {data: myVouchers = []} = useMyVouchers()
  const vouchers = useMemo(() => myVouchers.filter(v => ticketTypeFits(v.ticketType, 1)), [myVouchers])
  const refreshBonuses = useRefreshBonuses()
  const {gameName, betTypeName} = useRuleNames()
  const [voucherId, setVoucherId] = useState<string | null>(null)
  const [voucherFromLink, setVoucherFromLink] = useState(false)
  useEffect(() => {
    if (search.voucher && !voucherFromLink && vouchers.some(v => String(v.id) === search.voucher)) {
      setVoucherId(search.voucher)
      setVoucherFromLink(true)
    }
  }, [search.voucher, vouchers, voucherFromLink])
  // A voucher that has just been used (or expired) drops out of the choice
  useEffect(() => {
    if (voucherId && vouchers.length && !vouchers.some(v => String(v.id) === voucherId)) setVoucherId(null)
  }, [vouchers, voucherId])
  const voucher = vouchers.find(v => String(v.id) === voucherId) ?? null
  const voucherCheck = voucher ? checkVoucher(voucher, betsList, selectedGame, gameName, betTypeName) : null
  const linkedVoucher = search.voucher ? vouchers.find(v => String(v.id) === search.voucher) : undefined

  const isAgainstType = selectedBetType?.nap === 'AGS'
  const activeBalls = isMainBall ? selectedBalls : againstBalls
  const boardFull = !!selectedBetType && activeBalls.length >= selectedBetType.maximumNumberOfBalls

  // A bet type starts a fresh set of numbers on the main side
  const chooseBetType = (betType: BetType) => {
    if (!selectedGame) {
      toast.error("Please select a game first")
      return
    }
    if (selectedBetType?.betTypeID === betType.betTypeID) return
    setSelectedBetType(betType)
    setSelectedBalls([])
    setAgainstBalls([])
    setIsMainBall(true)
  }

  // Activate against ball selection (Vue logic)
  const activateAgainstBall = () => {
    if (!selectedBetType) {
      toast.error('Please select bet type first')
      return
    }
    if (selectedBetType.nap !== 'AGS') {
      toast.error('Please select against bet type first')
      return
    }
    setIsMainBall(false)
  }

  // Select ball function (following Vue logic)
  const selectBall = (ball: number) => {
    if (!selectedBetType) {
      toast.error("Please select bet type first")
      return
    }

    const current = isMainBall ? selectedBalls : againstBalls
    const setCurrent = isMainBall ? setSelectedBalls : setAgainstBalls

    if (current.includes(ball)) {
      setCurrent(current.filter(b => b !== ball))
      return
    }

    const ballLength = current.length + 1
    if (ballLength > selectedBetType.maximumNumberOfBalls) {
      toast.error(
        `Can only pick ${selectedBetType.maximumNumberOfBalls} ball${
          selectedBetType.maximumNumberOfBalls > 1 ? 's' : ''
        } on selected bet type`
      )
      return
    }

    const next = [...current, ball]
    setCurrent(next)

    // On a phone, bring up the stake once the bet has every number it can take and nothing else is missing
    if (ballLength === selectedBetType.maximumNumberOfBalls && !wide) {
      const main = isMainBall ? next : selectedBalls
      const against = isMainBall ? againstBalls : next
      const complete = main.length >= selectedBetType.minimumNumberOfBalls && (selectedBetType.nap !== 'AGS' || against.length > 0)
      if (complete) window.setTimeout(() => setSlipOpen(true), 350)
    }
  }

  // Quick pick: a random set of the right size, from all numbers or only the even or odd ones
  const quickPick = (pattern: 'any' | 'even' | 'odd') => {
    if (!selectedGame) {
      toast.error("Please select a game first")
      return
    }
    if (!selectedBetType) {
      toast.error("Please select bet type first")
      return
    }
    const otherSide = isMainBall ? againstBalls : selectedBalls
    const pool = ALL_NUMBERS.filter((n) =>
      (pattern === 'any' || (pattern === 'even' ? n % 2 === 0 : n % 2 === 1)) && !otherSide.includes(n))
    const picks = shuffle(pool).slice(0, quickPickCount(selectedBetType)).sort((a, b) => a - b)
    if (isMainBall) setSelectedBalls(picks)
    else setAgainstBalls(picks)
  }

  // Clear selection
  const clearSelection = () => {
    setSelectedBalls([])
    setAgainstBalls([])
  }

  // Handle place bet
  const [waitPrompt, setWaitPrompt] = useState<WaitPromptPayload | null>(null)

  const {
    handlePlaceBet,
    loading,
    handleBookBet,
    bookingLoading,
    bookedTicketId,
    setBookedTicketId
  } = usePlaceBet({
    user,
    betsList,
    selectedGame: selectedGame,
    resetAllGames: () => {
      clearBets()
    },
    syncUser,
    voucherId: voucher && voucherCheck?.ok ? voucherId : null,
    onVoucherUsed: () => {
      setVoucherId(null)
      refreshBonuses()
    },
    onBetSuccess: (info) => {
      if (sureballRules?.isEnabled === false) return
      if (info.balls.length === 0) return
      const nowMs = Date.now()
      const rawEnd = info.endDateTime?.trim()
      const drawEndMs = rawEnd ? Date.parse(/(Z|[+-]\d{2}:?\d{2})$/i.test(rawEnd) ? rawEnd : `${rawEnd}+01:00`) : NaN
      const lastShown = Number(localStorage.getItem(PLAY_WHILE_YOU_WAIT_STORAGE.lastShownAt) || 0)
      const lastPlayedSb = Number(localStorage.getItem(PLAY_WHILE_YOU_WAIT_STORAGE.lastPlayedSbAt) || 0)
      const dismissCount = Number(localStorage.getItem(PLAY_WHILE_YOU_WAIT_STORAGE.dismissCount) || 0)
      if (shouldShowPlayWhileYouWait({
        nowMs,
        drawEndTimeMs: Number.isNaN(drawEndMs) ? null : drawEndMs,
        lastShownAtMs: lastShown,
        lastPlayedSureballsAtMs: lastPlayedSb,
        dismissCount,
      })) {
        localStorage.setItem(PLAY_WHILE_YOU_WAIT_STORAGE.lastShownAt, String(nowMs))
        setWaitPrompt(info)
      }
    }
  })

  const handleRemoveItem = (index: number) => {
    removeBet(index)
    toast.success("Bet removed successfully!")
  }

  const handleClearCart = () => {
    clearBets()
    toast.success("Cart cleared successfully!")
  }

  // A ticket is for one draw: switching draws empties My Games, with a way back
  // A booking code: its draw and bets replace the slip (with Undo), and the slip opens to be checked and placed
  const navigate = useNavigate()
  const loadBookedCode = (booked: BookedCode) => {
    const game = sortedGames.find((g) => g.gameID === booked.dailyGameId)
    if (!game || !isDrawAvailable(game)) {
      toast.error(`Code ${booked.bookingCode} was for ${booked.gameName}, which is unavailable`, {
        description: 'Pick fresh numbers for an available draw.',
      })
      return false
    }
    const {bets, skipped} = bookedCodeToSlip(booked, betTypes ?? [])
    if (bets.length === 0) {
      toast.error(`The bets on code ${booked.bookingCode} are no longer offered`, {description: 'Pick your numbers for this draw instead.'})
      return false
    }
    const previousGame = selectedGame
    const previousBets: BetList[] = betsList
    clearSelection()
    setSelectedGame(game)
    setBetsList(bets)
    const betsWord = `${bets.length} ${bets.length === 1 ? 'bet' : 'bets'}`
    toast.success(`Code ${booked.bookingCode} is on your ticket`, {
      description: `${betsWord} on ${game.gameName}${skipped ? `; ${skipped} no longer offered, left out` : ''}. Check it, then place your bet.`,
      ...(previousBets.length > 0 && previousGame
        ? {action: {label: 'Undo', onClick: () => { setSelectedGame(previousGame); setBetsList(previousBets) }}}
        : {}),
    })
    window.setTimeout(() => setSlipOpen(true), 350)
    return true
  }

  const handleSelectedGame = (game: Game) => {
    if (!game || game.gameID === selectedGame?.gameID) return
    const previousGame = selectedGame
    const previousBets: BetList[] = betsList
    setSelectedGame(game)
    if (previousBets.length > 0 && previousGame) {
      clearBets()
      toast(`Now playing ${game.gameName}`, {
        description: `Your ${previousBets.length} ${previousBets.length === 1 ? 'bet' : 'bets'} for ${previousGame.gameName} ${previousBets.length === 1 ? 'was' : 'were'} removed.`,
        action: {
          label: 'Undo',
          onClick: () => {
            setSelectedGame(previousGame)
            setBetsList(previousBets)
          },
        },
      })
    }
  }

  const totalStake = betsList.reduce((sum, bet) => sum + bet.stake, 0)
  const pickedCount = selectedBalls.length + againstBalls.length
  const building = !!selectedBetType && pickedCount > 0

  // What the bet still needs before it can take a stake (shown in the phone bar)
  const numbersShort = !selectedBetType ? 0 : Math.max(0, selectedBetType.minimumNumberOfBalls - selectedBalls.length)
  const needsAgainst = isAgainstType && againstBalls.length === 0
  const readyForStake = building && numbersShort === 0 && !needsAgainst

  // Adding a bet closes the sheet: the board is where the next bet starts, and the bar now shows the ticket
  const betCount = useRef(betsList.length)
  useEffect(() => {
    if (betsList.length > betCount.current) setSlipOpen(false)
    betCount.current = betsList.length
  }, [betsList.length])
  // Nothing left to show (last number removed, ticket placed or cleared)
  useEffect(() => {
    if (!building && betsList.length === 0) setSlipOpen(false)
  }, [building, betsList.length])

  return (
    <>
      <section className="relative overflow-x-clip bg-gradient-to-b from-[#0A4B7F] via-[#0185B6] to-[#01B1A8] pt-20 pb-40 sm:pt-28 lg:pb-16 min-h-screen">
        {/* Soft light behind the board (not on phones: big blurred layers cost scrolling smoothness there) */}
        <div aria-hidden className="pointer-events-none absolute -left-32 top-10 hidden size-96 rounded-full bg-[#01B1A8]/30 blur-3xl sm:block"/>
        <div aria-hidden className="pointer-events-none absolute -right-24 top-64 hidden size-[28rem] rounded-full bg-[#FFF100]/10 blur-3xl sm:block"/>

        <div className="container relative mx-auto px-4">
          {/* Title and wallet */}
          <div className="mb-3 flex items-center justify-between gap-3 sm:mb-5 sm:flex-wrap sm:items-end">
            <div className="min-w-0">
              <p className="hidden text-[11px] font-black uppercase tracking-[0.22em] text-[#FFF100] sm:block">5/90 Lotto</p>
              <h1 className="font-montserrat text-2xl font-black tracking-tight text-white sm:text-4xl">Play 5/90</h1>
              <p className="mt-1 hidden text-sm text-white/80 sm:block">Pick a draw, choose your numbers and add them to your ticket.</p>
            </div>
            {isAuthenticated && user && <WalletChip user={user}/>}
          </div>

          {/* A booking code, booked here or for a shop: its bets go on the slip */}
          <LoadBookingCode
            page="play"
            className="mb-4 sm:mb-5"
            initialCode={search.code ? String(search.code) : undefined}
            ready={!gamesLoading && !!betTypes}
            onLoad={loadBookedCode}
            onInitialHandled={() => navigate({to: '/play', search: (prev) => ({...prev, code: undefined}), replace: true})}
          />

          {/* Arrived from "Play it now" on a free ticket */}
          {linkedVoucher && betsList.length === 0 && (
            <div className="mb-4 flex items-start gap-3 rounded-2xl bg-white/95 p-3 shadow-lg ring-1 ring-white/50 sm:mb-5 sm:p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF100] text-[#0A4B7F]">
                <Gift className="h-5 w-5" aria-hidden/>
              </span>
              <div className="text-sm">
                <p className="font-bold text-[#0A4B7F]">Your {naira(linkedVoucher.amount)} free ticket is ready</p>
                <p className="text-slate-600">
                  Pick a game, choose your numbers and add the bet with a stake of up to {naira(linkedVoucher.amount)}.
                  It is paid with your free ticket in My Games, not from your wallet.
                </p>
              </div>
            </div>
          )}

          {/* 1. The draw */}
          <div className="mb-4 sm:mb-6">
            <DrawPicker
              heading={<StepLabel step={1} hint="Every draw closes at its time; bets go on the chosen draw.">Choose a draw</StepLabel>}
              games={sortedGames}
              selectedGameId={selectedGame?.gameID}
              onSelect={handleSelectedGame}
              loading={gamesLoading}
            />
            {selectedGame && !gamesLoading && !isDrawAvailable(selectedGame) && (
              <p role="status" className="mt-2 text-sm font-semibold text-white">
                {selectedGame.gameName} is unavailable. Choose another draw to play.
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 items-start gap-4 sm:gap-6 lg:grid-cols-12">
            {/* Left: bet type and the number board */}
            <div className="space-y-3 sm:space-y-5 lg:col-span-8">
              {/* 2. Bet type */}
              <div id="betTypeSelect" className="rounded-3xl bg-white p-3 shadow-xl shadow-[#0A4B7F]/20 ring-1 ring-white/70 sm:p-5">
                <StepLabel step={2} tone="light" className="mb-2.5 sm:mb-3">Choose a bet type</StepLabel>
                {betTypes && betTypes.length > 0 ? (
                  <div
                    role="radiogroup"
                    aria-label="Bet type"
                    className="no-scrollbar -mx-3 flex gap-2 overflow-x-auto px-3 pb-1 pr-10 [mask-image:linear-gradient(to_right,#000_86%,transparent)] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:[mask-image:none]"
                  >
                    {betTypes.map((bt) => {
                      const active = selectedBetType?.betTypeID === bt.betTypeID
                      return (
                        <button
                          key={bt.betTypeID}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          disabled={!selectedGame || !isDrawAvailable(selectedGame)}
                          onClick={() => chooseBetType(bt)}
                          className={cn(
                            "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-extrabold whitespace-nowrap transition-all sm:text-[13px]",
                            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0185B6] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
                            active
                              ? "bg-[#0A4B7F] text-white shadow-md shadow-[#0A4B7F]/30"
                              : "bg-slate-100 text-[#0A4B7F] hover:bg-[#0185B6]/10"
                          )}
                        >
                          {bt.code}
                          <span className={cn("rounded-full px-1.5 py-0.5 text-[10px] font-black tabular-nums", active ? "bg-[#FFF100] text-[#0A4B7F]" : "bg-white text-[#0185B6]")}>
                            {bt.winFactor.toLocaleString()}×
                          </span>
                        </button>
                      )
                    })}
                  </div>
                ) : (
                  <div className="flex gap-2">
                    {Array.from({length: 5}).map((_, i) => <div key={i} className="h-9 w-24 animate-pulse rounded-full bg-slate-100"/>)}
                  </div>
                )}
                {selectedBetType && (
                  <p className="mt-2.5 flex items-start gap-2 rounded-2xl bg-[#0185B6]/[0.07] px-3 py-2 text-[11px] leading-relaxed text-slate-600 sm:mt-3 sm:py-2.5 sm:text-xs">
                    <Info className="mt-0.5 size-3.5 shrink-0 text-[#0185B6]" aria-hidden/>
                    <span><strong className="text-[#0A4B7F]">{selectedBetType.napDescription || selectedBetType.code}:</strong> {betTypeRule(selectedBetType)}</span>
                  </p>
                )}
              </div>

              {/* 3. Numbers */}
              <div className="rounded-3xl bg-white p-3 shadow-xl shadow-[#0A4B7F]/20 ring-1 ring-white/70 sm:p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 sm:mb-4">
                  <StepLabel step={3} tone="light">Pick your numbers</StepLabel>
                  <div className="ml-auto flex items-center gap-2">
                    {selectedBetType ? (
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600 tabular-nums sm:px-3 sm:text-xs">
                        {isAgainstType
                          ? `Main ${selectedBalls.length} · Against ${againstBalls.length}`
                          : <>
                            {selectedBalls.length} of {selectedBetType.minimumNumberOfBalls === selectedBetType.maximumNumberOfBalls
                              ? selectedBetType.maximumNumberOfBalls
                              : `${selectedBetType.minimumNumberOfBalls}–${selectedBetType.maximumNumberOfBalls}`}
                            <span className="hidden sm:inline"> picked</span>
                          </>}
                      </span>
                    ) : (
                      <span className="text-xs font-semibold text-amber-700">Choose a bet type first</span>
                    )}
                    <button
                      type="button"
                      onClick={clearSelection}
                      disabled={pickedCount === 0}
                      aria-label="Clear numbers"
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2 py-1 text-xs font-bold text-slate-500 ring-1 ring-slate-200 transition hover:bg-red-50 hover:text-red-600 hover:ring-red-200 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-slate-500 disabled:hover:ring-slate-200 sm:px-3"
                    >
                      <Eraser className="size-3.5" aria-hidden/> <span className="hidden sm:inline">Clear</span>
                    </button>
                  </div>
                </div>

                {/* Main / Against: only for against bets */}
                {isAgainstType && (
                  <div className="mb-3 grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1 sm:mb-4">
                    <button
                      type="button"
                      aria-pressed={isMainBall}
                      onClick={() => setIsMainBall(true)}
                      className={cn("flex cursor-pointer items-center justify-center gap-2 rounded-xl py-2 text-xs font-bold transition-all sm:text-sm",
                        isMainBall ? "bg-white text-[#0A4B7F] shadow" : "text-slate-500 hover:text-slate-700")}
                    >
                      <span className="size-2.5 rounded-full bg-[#0185B6]" aria-hidden/> Main numbers ({selectedBalls.length})
                    </button>
                    <button
                      type="button"
                      aria-pressed={!isMainBall}
                      onClick={activateAgainstBall}
                      className={cn("flex cursor-pointer items-center justify-center gap-2 rounded-xl py-2 text-xs font-bold transition-all sm:text-sm",
                        !isMainBall ? "bg-white text-red-700 shadow" : "text-slate-500 hover:text-slate-700")}
                    >
                      <span className="size-2.5 rounded-full bg-red-500" aria-hidden/> Against ({againstBalls.length})
                    </button>
                  </div>
                )}

                {/* Shortcuts */}
                <div className="mb-3 flex flex-wrap items-center gap-2 sm:mb-4">
                  <div className="inline-flex overflow-hidden rounded-xl ring-1 ring-[#0185B6]/25">
                    <button
                      type="button"
                      onClick={() => quickPick('any')}
                      className="inline-flex cursor-pointer items-center gap-1.5 bg-[#0185B6] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#0A4B7F]"
                    >
                      <Shuffle className="size-3.5" aria-hidden/> Quick Pick
                    </button>
                    <button type="button" onClick={() => quickPick('even')} title="Quick pick from even numbers"
                      className="cursor-pointer border-l border-[#0185B6]/20 bg-white px-3 py-2 text-xs font-bold text-[#0A4B7F] transition hover:bg-[#0185B6]/10">
                      Even
                    </button>
                    <button type="button" onClick={() => quickPick('odd')} title="Quick pick from odd numbers"
                      className="cursor-pointer border-l border-[#0185B6]/20 bg-white px-3 py-2 text-xs font-bold text-[#0A4B7F] transition hover:bg-[#0185B6]/10">
                      Odd
                    </button>
                  </div>
                  {favoriteBalls && favoriteBalls.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setOpenDialog(true)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 ring-1 ring-amber-200 transition hover:bg-amber-100"
                    >
                      {/* The narrowest phones get just the star, so the shortcuts stay on one line */}
                      <Star className="size-3.5 fill-amber-400 text-amber-500" aria-hidden/> <span className="max-[379px]:sr-only">Favourites</span>
                    </button>
                  )}
                </div>

                {/* The board: ten to a row everywhere, so on a phone all 90 fit on one screen */}
                <div className="grid grid-cols-10 justify-items-center gap-x-1 gap-y-1.5 sm:gap-x-2.5 sm:gap-y-3">
                  {ALL_NUMBERS.map((num) => {
                    // Both sides of an against bet stay visible; a number on both shows the side being picked
                    const inMain = selectedBalls.includes(num)
                    const inAgainst = againstBalls.includes(num)
                    const state = inMain && inAgainst
                      ? (isMainBall ? 'main' : 'against')
                      : inMain ? 'main' : inAgainst ? 'against' : 'idle'
                    const onActiveSide = isMainBall ? inMain : inAgainst
                    return (
                      <PickBall
                        key={num}
                        value={num}
                        state={state}
                        muted={!selectedBetType || (boardFull && !onActiveSide)}
                        onClick={selectBall}
                      />
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Right: the bet being built, then the ticket. On wide screens it stays beside the board; on phones it is
                a sheet opened from the bar at the bottom. */}
            <SlipSheet
              id="betSlipSection"
              title={building ? 'Bet slip' : 'My Games'}
              open={slipOpen}
              onClose={() => setSlipOpen(false)}
              className="space-y-3 sm:space-y-5 lg:sticky lg:top-24 lg:col-span-4 lg:-mx-2 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto lg:px-2 lg:pb-4 lg:[scrollbar-width:thin]"
            >
              {/* In the sheet the bet being built only shows while there is one; reviewing the ticket shows just the ticket */}
              <div className={cn(!building && 'max-lg:hidden')}>
              <BetSlip
                selectedBetType={selectedBetType!}
                setSelectedBetType={setSelectedBetType}
                selectedBalls={selectedBalls}
                bankerBalls={selectedBetType?.code === 'BANKER' ? selectedBalls : []}
                againstBalls={againstBalls}
                selectionMode={isMainBall ? "normal" : "against"}
                collisionCount={0}
                addBet={addBet}
                setSelectedBalls={setSelectedBalls}
                betLists={betsList}
                selectedGame={selectedGame}
                setAgainstBalls={setAgainstBalls}
                setBankerBalls={() => {}}
                isMainBall={isMainBall}
              />
              </div>

              {/* My Games: the ticket */}
              {betsList.length > 0 && (
                <div id="gamesListSection" className="scroll-mt-24 overflow-hidden rounded-3xl bg-white shadow-xl shadow-[#0A4B7F]/25 ring-1 ring-slate-200/70">
                  <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <span className="flex size-9 items-center justify-center rounded-xl bg-[#FFF100] text-[#0A4B7F]">
                        <Ticket className="size-4.5" aria-hidden/>
                      </span>
                      <div>
                        <h3 className="font-montserrat text-base font-extrabold leading-tight text-[#0A4B7F]">My Games ({betsList.length})</h3>
                        <p className="text-[11px] font-semibold text-slate-500">{selectedGame?.gameName}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleClearCart}
                      className="cursor-pointer rounded-lg px-2 py-1 text-xs font-bold text-slate-500 transition hover:bg-red-50 hover:text-red-600"
                    >
                      Clear All
                    </button>
                  </div>

                  <ul className="divide-y divide-dashed divide-slate-200">
                    {betsList.map((bet, index) => (
                      <li key={index} className="px-4 py-3">
                        <div className="mb-2 flex items-center gap-1.5">
                          <span className="rounded-full bg-[#0A4B7F] px-2.5 py-0.5 text-[11px] font-black text-white">{bet.betType.code}</span>
                          {bet.winningType === 2 && (
                            <span className="rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 px-2.5 py-0.5 text-[11px] font-bold text-white">Machine Bet</span>
                          )}
                          {bet.winningType === 3 && (
                            <span className="rounded-full bg-gradient-to-r from-[#0185B6] to-[#01B1A8] px-2.5 py-0.5 text-[11px] font-bold text-white">Double Chance</span>
                          )}
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => handleRemoveItem(index)}
                            aria-label={`Remove bet ${index + 1}`}
                            className="ml-auto h-7 w-7 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          >
                            <X size={16}/>
                          </Button>
                        </div>

                        <div className="flex flex-wrap items-center gap-1">
                          {bet.selectedBalls.map((ball) => <PickBall key={ball} value={ball} state="main" size="mini"/>)}
                          {bet.betType.code === 'BANKER' && (
                            <span className="rounded-full bg-[#FFF100] px-2 py-0.5 text-[11px] font-black text-[#0A4B7F]">vs all</span>
                          )}
                          {bet.betType.nap === 'AGS' && bet.againstBalls.length > 0 && (
                            <>
                              <span className="px-1 text-[11px] font-black text-slate-400">vs</span>
                              {bet.againstBalls.map((ball) => <PickBall key={ball} value={ball} state="against" size="mini"/>)}
                            </>
                          )}
                        </div>

                        <div className="mt-2 flex items-center justify-between text-xs tabular-nums">
                          <span className="font-semibold text-slate-500">{bet.numberOfLines} × {money(bet.amount)} = <strong className="text-[#0A4B7F]">{money(bet.stake)}</strong></span>
                          <span className="font-bold text-emerald-600">Win {money(bet.maxWinning)}</span>
                        </div>
                      </li>
                    ))}
                  </ul>

                  <div className="border-t-2 border-dashed border-slate-200 bg-slate-50/70 p-4">
                    {/* Pay with a free ticket */}
                    <VoucherPicker vouchers={vouchers} selectedId={voucherId} onSelect={setVoucherId} check={voucherCheck}/>

                    <div className={cn("flex items-end justify-between", vouchers.length > 0 && "mt-4")}>
                      <span className="text-sm font-bold text-slate-600">Total stake</span>
                      <span className={cn("font-montserrat text-2xl font-black tabular-nums", voucher ? 'text-slate-400 line-through decoration-2' : 'text-[#0A4B7F]')}>
                        {money(totalStake)}
                      </span>
                    </div>
                    {voucher && (
                      <div className="mt-1 flex items-center justify-between text-sm">
                        <span className="font-semibold text-slate-600">From your wallet</span>
                        <span className={cn("text-xl font-black", voucherCheck?.ok ? 'text-emerald-600' : 'text-red-600')}>
                          {voucherCheck?.ok ? '₦0' : 'Fix the ticket above'}
                        </span>
                      </div>
                    )}

                    <div className="mt-4 flex flex-col gap-2">
                      <Button
                        type="button"
                        onClick={handlePlaceBet}
                        disabled={!selectedGame || !isDrawAvailable(selectedGame) || loading || bookingLoading || (!!voucher && !voucherCheck?.ok)}
                        className="h-12 w-full cursor-pointer rounded-xl bg-[#FFF100] text-base font-black text-[#0A4B7F] shadow-lg shadow-[#FFF100]/30 transition-all hover:bg-[#ffe84a] disabled:opacity-50"
                      >
                        {loading ? 'Placing Bet...' : voucher ? 'Place Bet with Free Ticket' : 'Place Bet'}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleBookBet}
                        disabled={!selectedGame || !isDrawAvailable(selectedGame) || loading || bookingLoading}
                        className="h-11 w-full cursor-pointer rounded-xl border-2 border-[#0A4B7F]/15 bg-white text-sm font-bold text-[#0A4B7F] hover:bg-[#0185B6]/5 disabled:opacity-50"
                      >
                        {bookingLoading ? 'Booking...' : 'Book A Bet'}
                      </Button>
                    </div>
                    <p className="mt-2 text-center text-[11px] text-slate-500">
                      {isAuthenticated
                        ? 'Booking gives you an ID to pay at any MaxiLotto shop.'
                        : <><Link to="/auth/login" className="font-bold text-[#0185B6] hover:underline">Sign in</Link> to place your ticket, or book it and pay at any MaxiLotto shop.</>}
                    </p>
                  </div>
                </div>
              )}
            </SlipSheet>
          </div>

          {favoriteBalls && (
            <FavouriteBallDialog
              open={openDialog}
              setOpen={setOpenDialog}
              favoriteBalls={favoriteBalls}
              selectBall={selectBall}
              bankerBalls={selectedBetType?.code === 'BANKER' ? selectedBalls : []}
              againstBalls={againstBalls}
              normalBalls={selectedBalls}
            />
          )}

          <BookedTicketDialog ticketId={bookedTicketId} onClose={() => setBookedTicketId(null)} />

          <PlayWhileYouWaitDialog
            open={!!waitPrompt}
            payload={waitPrompt}
            onClose={(dismissed) => {
              if (dismissed) {
                const count = Number(localStorage.getItem(PLAY_WHILE_YOU_WAIT_STORAGE.dismissCount) || 0)
                localStorage.setItem(PLAY_WHILE_YOU_WAIT_STORAGE.dismissCount, String(count + 1))
              } else {
                localStorage.setItem(PLAY_WHILE_YOU_WAIT_STORAGE.dismissCount, '0')
              }
              setWaitPrompt(null)
            }}
          />

          {/* Phone bar: the numbers being picked, or the ticket ready to place. Above the site's bottom menu, which
              phones have and tablets do not. */}
          {(building || betsList.length > 0) && !(slipOpen && !wide) && (
            <div className="fixed bottom-[4.5rem] left-3 right-3 z-30 md:bottom-4 md:left-1/2 md:right-auto md:w-full md:max-w-xl md:-translate-x-1/2 lg:hidden">
              <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#0A4B7F] px-4 py-2.5 text-white shadow-2xl ring-1 ring-white/20">
                {building ? (
                  <>
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-semibold text-cyan-200">
                        {selectedBetType?.code} · {pickedCount} {pickedCount === 1 ? 'number' : 'numbers'}
                        {!readyForStake && (
                          <span className="font-bold text-[#FFF100]">
                            {' · '}{numbersShort > 0 ? `pick ${numbersShort} more` : 'now pick Against'}
                          </span>
                        )}
                        {readyForStake && betsList.length > 0 && <span className="text-white/70"> · {betsList.length} on ticket</span>}
                      </p>
                      <div className="mt-1 flex items-center gap-1 overflow-hidden">
                        {selectedBalls.slice(0, 6).map((ball) => (
                          <span key={ball} className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#0185B6] text-[10px] font-black ring-1 ring-white/40">{ball}</span>
                        ))}
                        {againstBalls.slice(0, Math.max(0, 6 - selectedBalls.length)).map((ball) => (
                          <span key={`a${ball}`} className="flex size-6 shrink-0 items-center justify-center rounded-full bg-red-500 text-[10px] font-black ring-1 ring-white/40">{ball}</span>
                        ))}
                        {pickedCount > 6 && <span className="text-[11px] font-bold text-white/80">+{pickedCount - 6}</span>}
                      </div>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setSlipOpen(true)}
                      className={cn(
                        "shrink-0 rounded-full px-4 text-xs font-black",
                        readyForStake
                          ? "bg-[#FFF100] text-[#0A4B7F] hover:bg-[#ffe84a]"
                          : "bg-white/15 text-white ring-1 ring-white/30 hover:bg-white/25"
                      )}
                    >
                      Set stake
                    </Button>
                  </>
                ) : (
                  <>
                    <div>
                      <p className="text-[11px] font-semibold text-cyan-200">
                        {betsList.length} {betsList.length === 1 ? 'Bet' : 'Bets'} in Slip
                      </p>
                      <p className="text-base font-black text-[#FFF100] tabular-nums">{money(totalStake)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setSlipOpen(true)}
                        className="rounded-full border-white/30 bg-white/10 text-xs font-bold text-white hover:bg-white/20 hover:text-white"
                      >
                        Review
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={handlePlaceBet}
                        disabled={!selectedGame || !isDrawAvailable(selectedGame) || loading || bookingLoading || (!!voucher && !voucherCheck?.ok)}
                        className="rounded-full bg-[#FFF100] px-4 text-xs font-black text-[#0A4B7F] hover:bg-[#ffe84a]"
                      >
                        {loading ? 'Placing...' : 'Place Bet'}
                      </Button>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  )
}
