import {createFileRoute, Link, useNavigate} from '@tanstack/react-router'
import {LoadBookingCode} from '@/components/bookings/load-booking-code'
import {bookedCodeToAccumulator} from '@/lib/booking-spotlight'
import type {BookedCode} from '@/types/booking'
import {Button} from "@/components/ui/button"
import {useFetchDailyGames, useGetBetTypes, useGetBlockingRules} from "@/hooks/useGames"
import {usePlaceBet} from "@/hooks/usePlaceBet"
import useAuthStore from "@/store/authStore"
import {useBetStore} from "@/store/bet-store"
import type {BetList, BetType, Game} from "@/types/game"
import {Check, CircleAlert, CheckCircle2, Gift, Info, Layers, Lock, X} from "lucide-react"
import {useCallback, useEffect, useMemo, useState, type CSSProperties} from "react"
import {toast} from "sonner"
import {BookedTicketDialog} from '@/components/play/booked-ticket-dialog'
import DrawPicker from '@/components/play/draw-picker'
import StepLabel from '@/components/play/step-label'
import WalletChip from '@/components/play/wallet-chip'
import SlipSheet, {useWideScreen} from '@/components/play/slip-sheet'
import {cn, formatCurrency} from "@/lib/utils"
import {sortGamesForPlay} from "@/lib/sort-games"
import {isDrawAvailable, resolveSelectedDraw} from "@/lib/draw-availability"
import {buildMarketGroups, type MarketRow} from "@/lib/accumulator-markets"
import { ContentSections } from '@/components/content/content-sections'
import { ACCUMULATOR_SECTIONS } from '@/content/accumulator'
import VoucherPicker from '@/components/play/voucher-picker'
import {useRuleNames} from '@/components/bonus/voucher-card'
import {useMyVouchers, useRefreshBonuses} from '@/hooks/useBonusPromotions'
import {ACCUMULATOR, checkVoucher, naira, ticketTypeFits} from '@/lib/bonus-words'

export const Route = createFileRoute('/_layout/accumulator')({
  component: AccumulatorPage,
  // ?voucher=<id>: arrive ready to pay with that free ticket ("Play an accumulator" on a voucher)
  // ?code=<booking code>: arrive with that accumulator booking on the slip ("Play it" on a booking)
  validateSearch: (search: Record<string, unknown>): { voucher?: string; code?: number } => ({
    ...(search.voucher ? {voucher: String(search.voucher)} : {}),
    // A number, so the address reads ?code=10004116 (text that looks like a number is written in quotes)
    ...(Number(String(search.code ?? '').replace(/\D/g, '')) > 0 ? {code: Number(String(search.code).replace(/\D/g, ''))} : {}),
  }),
})

// What each market is about, shown under its name
const MARKET_DESCRIPTIONS: Record<string, string> = {
  "HI_LO": "Will the ball be higher or lower than the number you pick? 'Higher than 50' wins if it is 51 or more.",
  "COMP": "Compare drawn balls with each other, for example whether the first ball is bigger than the last.",
  "SUM": "The total of all 5 drawn balls: above, below or inside the range you pick.",
  "OE": "Whether the ball is an odd or an even number.",
  "DEC": "Which group of ten the first ball falls in.",
  "PRIME_F": "Whether the first ball is a prime number (2, 3, 5, 7, 11…).",
  "PRIME_L": "Whether the last ball is a prime number (2, 3, 5, 7, 11…).",
  "SQR_F": "Whether the first ball is a perfect square (1, 4, 9, 16, 25…).",
  "SQR_L": "Whether the last ball is a perfect square (1, 4, 9, 16, 25…).",
  "SEQ": "Whether the 5 balls come out in rising order, falling order, or mixed.",
  "SUM_OE": "Whether the total of all 5 balls is odd or even.",
  "MOD3_F": "The remainder when the first ball is divided by 3.",
}

const QUICK_STAKES = [50, 100, 200, 500, 1000]

function AccumulatorPage() {
  const [stakeAmount, setStakeAmount] = useState<number>(100)
  const [winningType, setWinningType] = useState<number>(1) // 1: Normal, 2: Machine
  const [activeCategory, setActiveCategory] = useState<string>("ALL")
  // Phones: market descriptions open one at a time, and the slip is a sheet opened from the bar
  const [infoOpen, setInfoOpen] = useState<string | null>(null)
  const [slipOpen, setSlipOpen] = useState(false)
  const wide = useWideScreen()

  // Use bet store for selected game to ensure the draw picker highlights it
  const {selectedGame: savedGame, setSelectedGame} = useBetStore()

  const MIN_STAKE = 50
  const MAX_POTENTIAL_WIN = 500000

  const [accumulatorLegs, setAccumulatorLegs] = useState<{
    betType: BetType,
    selectionName: string
  }[]>([])

  const {data: betTypes, isLoading: betTypesLoading} = useGetBetTypes(2) // Fetch Accumulator BetTypes (GameType 2)
  const {data: blockingRules} = useGetBlockingRules()
  const {isAuthenticated, minimalUser: user, syncUser} = useAuthStore(state => state)
  const {data: games, isLoading: gamesLoading} = useFetchDailyGames()
  const selectedGame = useMemo(() => resolveSelectedDraw(savedGame, games), [savedGame, games])

  const sortedGames = useMemo(() => (games ? sortGamesForPlay(games) : []), [games])

  useEffect(() => {
    if (!selectedGame && sortedGames.length > 0) {
      const firstOpen = sortedGames.find(isDrawAvailable)
      if (firstOpen) setSelectedGame(firstOpen)
    }
  }, [selectedGame, sortedGames, setSelectedGame])

  // Machine bets only exist on games that draw machine numbers
  useEffect(() => {
    if (!selectedGame?.allowMachineNumberBet) setWinningType(1)
  }, [selectedGame?.gameID, selectedGame?.allowMachineNumberBet])

  const groupedMarkets = useMemo(() => buildMarketGroups(betTypes, blockingRules), [betTypes, blockingRules])

  // The selections do not depend on the draw, so they stay when another draw is chosen
  const handleSelectedGame = (game: Game) => {
    if (game) setSelectedGame(game)
  }

  /** The limit a choice would break, when its market already has as many picks as it allows. */
  const limitFor = useCallback((betType: BetType) => {
    if (!blockingRules || !blockingRules.groups) return null
    if (accumulatorLegs.some(l => l.betType.betTypeID === betType.betTypeID)) return null
    for (const group of blockingRules.groups) {
      if (!group.codes.includes(betType.quickPlayCode)) continue
      const picked = accumulatorLegs.filter(leg => group.codes.includes(leg.betType.quickPlayCode)).length
      if (group.maxSelections !== -1 && picked >= group.maxSelections) return group
    }
    return null
  }, [blockingRules, accumulatorLegs])

  const toggleLeg = (betType: BetType, row?: MarketRow) => {
    if (!selectedGame) {
      toast.error("Please select a game first")
      return
    }

    const exists = accumulatorLegs.find(l => l.betType.betTypeID === betType.betTypeID)
    if (exists) {
      setAccumulatorLegs(prev => prev.filter(l => l.betType.betTypeID !== betType.betTypeID))
      return
    }
    const limit = limitFor(betType)
    if (limit) {
      const where = row?.heading ? `“${betType.napDescription}: ${row.heading}”` : `“${betType.napDescription}”`
      toast.error(`You can pick ${limit.maxSelections === 1 ? 'only 1' : `up to ${limit.maxSelections}`} from ${where}.`, {
        description: 'Take one of those off your slip to choose this instead.',
      })
      return
    }
    setAccumulatorLegs(prev => [...prev, {betType, selectionName: betType.description || betType.code}])
  }

  const totalOdds = useMemo(() => {
    if (accumulatorLegs.length === 0) return 0
    return accumulatorLegs.reduce((acc, leg) => acc * leg.betType.winFactor, 1)
  }, [accumulatorLegs])

  const potentialWin = useMemo(() => {
    return totalOdds * stakeAmount
  }, [totalOdds, stakeAmount])

  // Map Accumulator Legs to BetList format for usePlaceBet
  const formattedBetsList: BetList[] = useMemo(() => {
    if (accumulatorLegs.length === 0) return []

    // Backend expects the FULL stake on the first bet slip for Accumulators (TicketType 2).
    // We assign the full stakeAmount to every leg for consistency/safety, backend uses the first one.

    return accumulatorLegs.map((leg) => ({
      betType: leg.betType,
      selectedBalls: [0], // Dummy ball to pass "NotEmpty" validation
      stake: stakeAmount,
      maxWinning: 0,
      numberOfLines: 1,
      againstBalls: [],
      bankerBalls: [],
      amount: stakeAmount,
      winningType: winningType
    }))
  }, [accumulatorLegs, stakeAmount, winningType])

  // Free tickets that pay for an accumulator (not the 5/90-only ones). An accumulator stakes once, whatever its
  // legs, so the stake must fit the free ticket; choosing one lowers a bigger stake to its value.
  const search = Route.useSearch()
  const navigate = useNavigate()

  // An accumulator booking code: its draw, legs, stake and draw set replace the slip, which opens to be placed
  const loadBookedCode = (booked: BookedCode) => {
    const game = sortedGames.find((g) => g.gameID === booked.dailyGameId)
    if (!game || !isDrawAvailable(game)) {
      toast.error(`Code ${booked.bookingCode} was for ${booked.gameName}, which is unavailable`, {
        description: 'Build a fresh accumulator for an available draw.',
      })
      return false
    }
    const {legs, stake, winningType: drawSet, skipped} = bookedCodeToAccumulator(booked, betTypes ?? [])
    if (legs.length < 2) {
      toast.error(`The selections on code ${booked.bookingCode} are no longer offered`, {description: 'Build your accumulator for this draw instead.'})
      return false
    }
    setSelectedGame(game)
    setAccumulatorLegs(legs)
    if (stake > 0) setStakeAmount(stake)
    setWinningType(game.allowMachineNumberBet ? drawSet : 1)
    toast.success(`Code ${booked.bookingCode} is on your slip`, {
      description: `${legs.length} selections on ${game.gameName}${skipped ? `; ${skipped} no longer offered, left out` : ''}. Check it, then place your bet.`,
    })
    window.setTimeout(() => setSlipOpen(true), 350)
    return true
  }
  const {data: myVouchers = []} = useMyVouchers()
  const vouchers = useMemo(() => myVouchers.filter(v => ticketTypeFits(v.ticketType, ACCUMULATOR)), [myVouchers])
  const refreshBonuses = useRefreshBonuses()
  const {gameName, betTypeName} = useRuleNames()
  const [voucherId, setVoucherId] = useState<string | null>(null)
  const [voucherFromLink, setVoucherFromLink] = useState(false)
  const chooseVoucher = useCallback((id: string | null) => {
    setVoucherId(id)
    const chosen = vouchers.find(v => String(v.id) === id)
    if (chosen) setStakeAmount(stake => Math.min(stake, chosen.amount))
  }, [vouchers])
  useEffect(() => {
    if (search.voucher && !voucherFromLink && vouchers.some(v => String(v.id) === search.voucher)) {
      chooseVoucher(search.voucher)
      setVoucherFromLink(true)
    }
  }, [search.voucher, vouchers, voucherFromLink, chooseVoucher])
  // A voucher that has just been used (or expired) drops out of the choice
  useEffect(() => {
    if (voucherId && vouchers.length && !vouchers.some(v => String(v.id) === voucherId)) setVoucherId(null)
  }, [vouchers, voucherId])
  const voucher = vouchers.find(v => String(v.id) === voucherId) ?? null
  const voucherCheck = voucher && formattedBetsList.length
    ? checkVoucher(voucher, formattedBetsList, selectedGame, gameName, betTypeName, ACCUMULATOR)
    : null
  const linkedVoucher = search.voucher ? vouchers.find(v => String(v.id) === search.voucher) : undefined

  const {
    handlePlaceBet,
    loading,
    handleBookBet,
    bookingLoading,
    bookedTicketId,
    setBookedTicketId
  } = usePlaceBet({
    user,
    betsList: formattedBetsList,
    selectedGame: selectedGame,
    resetAllGames: () => {
      setAccumulatorLegs([])
      setStakeAmount(100)
    },
    syncUser,
    ticketType: 2, // Accumulator
    voucherId: voucher && voucherCheck?.ok ? voucherId : null,
    onVoucherUsed: () => {
      setVoucherId(null)
      refreshBonuses()
    }
  })

  const legsShort = Math.max(0, 2 - accumulatorLegs.length)
  const overMax = potentialWin > MAX_POTENTIAL_WIN
  const cannotBook = accumulatorLegs.length < 2 || !selectedGame || !isDrawAvailable(selectedGame) || loading || bookingLoading || stakeAmount < MIN_STAKE || overMax
  // What still stops the ticket, in the order a player meets it
  const blocker = !selectedGame
    ? 'Choose a draw'
    : !isDrawAvailable(selectedGame)
      ? 'This draw is unavailable. Choose another draw.'
    : legsShort > 0
      ? `Add ${legsShort} more selection${legsShort > 1 ? 's' : ''}: an accumulator needs at least 2`
      : stakeAmount < MIN_STAKE
        ? `The stake must be at least ₦${MIN_STAKE}`
        : overMax
          ? `Potential winning cannot be more than ${formatCurrency(MAX_POTENTIAL_WIN)}: lower the stake or drop a selection`
          : null
  const canPlace = !blocker && !(!!voucher && !voucherCheck?.ok)
  // The same, in a few words for the phone bar
  const barNote = legsShort > 0
    ? `Add ${legsShort} more to play`
    : stakeAmount < MIN_STAKE
      ? `Stake at least ₦${MIN_STAKE}`
      : overMax
        ? `Over the ${formatCurrency(MAX_POTENTIAL_WIN)} limit`
        : `Win ${formatCurrency(potentialWin)}`

  // An empty slip has nothing to show in the sheet (last selection removed, ticket placed or cleared)
  useEffect(() => {
    if (accumulatorLegs.length === 0) setSlipOpen(false)
  }, [accumulatorLegs.length])

  const picksIn = (title: string) => accumulatorLegs.filter(l => (l.betType.napDescription || l.betType.nap || 'Other') === title).length
  const visibleGroups = groupedMarkets.filter((group) => activeCategory === "ALL" || group.title === activeCategory)

  const clearSlip = () => {
    setAccumulatorLegs([])
    setStakeAmount(100)
    toast.success("All selections cleared!")
  }

  return (
    <>
      <section className="relative overflow-x-clip bg-gradient-to-b from-[#0A4B7F] via-[#0185B6] to-[#01B1A8] pt-20 pb-40 sm:pt-28 lg:pb-16">
        <div aria-hidden className="pointer-events-none absolute -left-32 top-10 hidden size-96 rounded-full bg-[#01B1A8]/30 blur-3xl sm:block"/>
        <div aria-hidden className="pointer-events-none absolute -right-24 top-64 hidden size-[28rem] rounded-full bg-[#FFF100]/10 blur-3xl sm:block"/>

        <div className="container relative mx-auto px-4">
          {/* Title and wallet */}
          <div className="mb-3 flex items-center justify-between gap-3 sm:mb-5 sm:flex-wrap sm:items-end">
            <div className="min-w-0">
              <p className="hidden text-[11px] font-black uppercase tracking-[0.22em] text-[#FFF100] sm:block">Maxi Special Combo</p>
              <h1 className="font-montserrat text-2xl font-black tracking-tight text-white sm:text-4xl">Lotto Accumulator</h1>
              <p className="mt-1 hidden text-sm text-white/80 sm:block">Combine predictions for one game and multiply the odds.</p>
            </div>
            {isAuthenticated && user && <WalletChip user={user}/>}
          </div>

          {/* A booking code, booked here or for a shop: its selections go on the slip */}
          <LoadBookingCode
            page="accumulator"
            className="mb-4 sm:mb-5"
            initialCode={search.code ? String(search.code) : undefined}
            ready={!gamesLoading && !betTypesLoading && !!betTypes}
            onLoad={loadBookedCode}
            onInitialHandled={() => navigate({to: '/accumulator', search: (prev) => ({...prev, code: undefined}), replace: true})}
          />

          {linkedVoucher && accumulatorLegs.length === 0 && (
            <div className="mb-4 flex items-start gap-3 rounded-2xl bg-white/95 p-3 shadow-lg ring-1 ring-white/50 sm:mb-5 sm:p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF100] text-[#0A4B7F]">
                <Gift className="h-5 w-5" aria-hidden/>
              </span>
              <div className="text-sm">
                <p className="font-bold text-[#0A4B7F]">Your {naira(linkedVoucher.amount)} free accumulator ticket is ready</p>
                <p className="text-slate-600">
                  Pick a game, add at least 2 selections and keep the stake at {naira(linkedVoucher.amount)} or less.
                  It is paid with your free ticket, not from your wallet.
                </p>
              </div>
            </div>
          )}

          {/* 1. The draw */}
          <div className="mb-4 sm:mb-6">
            <DrawPicker
              heading={<StepLabel step={1} hint="Every selection is settled on this draw's result.">Choose a draw</StepLabel>}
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
            {/* Left: markets */}
            <div className="space-y-3 sm:space-y-4 lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StepLabel step={2} hint="Every selection must win; their odds multiply.">Add your selections</StepLabel>
              </div>

              {/* Market tabs */}
              {selectedGame && groupedMarkets.length > 1 && (
                <div className="sticky top-[4.75rem] z-20 -mx-4 px-4 sm:mx-0 sm:px-0">
                  <div
                    role="tablist"
                    aria-label="Markets"
                    className="no-scrollbar flex gap-1.5 overflow-x-auto rounded-2xl bg-[#0A4B7F]/95 p-1.5 shadow-lg ring-1 ring-white/15 sm:bg-[#0A4B7F]/85 sm:backdrop-blur-md"
                  >
                    {[{title: 'ALL', label: 'All markets', picks: accumulatorLegs.length}, ...groupedMarkets.map(g => ({title: g.title, label: g.title, picks: picksIn(g.title)}))].map((tab) => {
                      const active = activeCategory === tab.title
                      return (
                        <button
                          key={tab.title}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setActiveCategory(tab.title)}
                          className={cn(
                            "inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-bold transition-all",
                            active ? "bg-white text-[#0A4B7F] shadow" : "text-white/80 hover:bg-white/10 hover:text-white"
                          )}
                        >
                          {tab.label}
                          {tab.picks > 0 && (
                            <span className={cn("flex min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-black tabular-nums", active ? "bg-[#0A4B7F] text-white" : "bg-[#FFF100] text-[#0A4B7F]")}>
                              {tab.picks}
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {!selectedGame && !gamesLoading && (
                <div className="rounded-3xl bg-white p-8 text-center text-sm text-slate-500 shadow-xl">
                  Choose a draw above to see the markets.
                </div>
              )}

              {selectedGame && betTypesLoading && (
                <div className="space-y-4">
                  {Array.from({length: 3}).map((_, i) => (
                    <div key={i} className="h-40 w-full animate-pulse rounded-3xl bg-white/25"/>
                  ))}
                </div>
              )}

              {/* Wide markets take the full width; small ones sit two to a row on wide screens */}
              {selectedGame && visibleGroups.length > 0 && (
              <div className="grid grid-cols-1 gap-3 sm:gap-4 xl:grid-flow-row-dense xl:grid-cols-2">
              {visibleGroups.map((group, groupIndex) => {
                const picks = picksIn(group.title)
                const fullWidth = visibleGroups.length === 1 || group.rows.some(row => row.choices.length > 5)
                const showInfo = infoOpen === group.title
                const infoId = `market-info-${groupIndex}`
                return (
                  <section
                    key={group.title}
                    aria-label={group.title}
                    className={cn("rounded-3xl bg-white p-3 shadow-xl shadow-[#0A4B7F]/15 ring-1 ring-white/70 sm:p-5", fullWidth && "xl:col-span-2")}
                  >
                    <div className="mb-2.5 flex items-start justify-between gap-3 sm:mb-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1">
                          <h3 className="font-montserrat text-[15px] font-extrabold text-[#0A4B7F] sm:text-base">{group.title}</h3>
                          {/* Phones keep the explanation behind this button; wider screens always show it */}
                          <button
                            type="button"
                            onClick={() => setInfoOpen(showInfo ? null : group.title)}
                            aria-expanded={showInfo}
                            aria-controls={infoId}
                            aria-label={`How ${group.title} works`}
                            className={cn("flex size-6 cursor-pointer items-center justify-center rounded-full transition sm:hidden", showInfo ? "bg-[#0185B6] text-white" : "text-[#0185B6] hover:bg-[#0185B6]/10")}
                          >
                            <Info className="size-3.5" aria-hidden/>
                          </button>
                        </div>
                        <p id={infoId} className={cn("mt-0.5 text-xs leading-relaxed text-slate-500", showInfo ? "block" : "hidden sm:block")}>
                          {MARKET_DESCRIPTIONS[group.groupCode] || "Pick from this market to add it to your accumulator."}
                        </p>
                      </div>
                      {picks > 0 && (
                        <span className="shrink-0 rounded-full bg-[#FFF100] px-2.5 py-1 text-[11px] font-black text-[#0A4B7F]">
                          {picks} on slip
                        </span>
                      )}
                    </div>

                    <div className="space-y-2.5 sm:space-y-3">
                      {group.rows.map(row => (
                        <div key={row.key}>
                          {row.heading && (
                            <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 sm:mb-1.5 sm:text-[11px]">{row.heading}</p>
                          )}
                          {/* On phones a row of up to 8 short choices (10 … 80) sits on one line */}
                          <div
                            style={row.compact && row.choices.length <= 8 ? {'--n': row.choices.length} as CSSProperties : undefined}
                            className={cn("grid gap-1.5 sm:gap-2", row.compact
                              ? row.choices.length <= 8
                                ? "grid-cols-[repeat(var(--n),minmax(0,1fr))] sm:grid-cols-[repeat(auto-fill,minmax(4.25rem,1fr))]"
                                : "grid-cols-[repeat(auto-fill,minmax(3.25rem,1fr))] sm:grid-cols-[repeat(auto-fill,minmax(4.25rem,1fr))]"
                              : "grid-cols-[repeat(auto-fit,minmax(8rem,1fr))]")}>
                            {row.choices.map(({betType: bt, label, fullLabel}) => {
                              const isSelected = accumulatorLegs.some(l => l.betType.betTypeID === bt.betTypeID)
                              const limit = limitFor(bt)
                              const odds = bt.winFactor.toFixed(2)
                              return (
                                <button
                                  key={bt.betTypeID}
                                  type="button"
                                  aria-pressed={isSelected}
                                  aria-disabled={!!limit || undefined}
                                  aria-label={`${fullLabel}, odds ${odds}${limit ? ', limit reached' : ''}`}
                                  title={limit ? `${fullLabel}: limit reached for this market` : fullLabel}
                                  onClick={() => toggleLeg(bt, row)}
                                  className={cn(
                                    "relative flex min-h-[3rem] min-w-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl border px-0.5 py-1.5 text-center transition-all sm:min-h-[3.5rem] sm:gap-1 sm:rounded-2xl sm:px-2 sm:py-2",
                                    !row.compact && "px-2",
                                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0185B6] focus-visible:ring-offset-2",
                                    isSelected
                                      ? "border-[#0A4B7F] bg-[#0A4B7F] text-white shadow-md shadow-[#0A4B7F]/30"
                                      : limit
                                        ? "cursor-not-allowed border-dashed border-slate-200 bg-slate-50 text-slate-400"
                                        : "border-slate-200 bg-white text-slate-700 hover:-translate-y-0.5 hover:border-[#0185B6]/60 hover:bg-[#0185B6]/5 hover:shadow-sm"
                                  )}
                                >
                                  {isSelected && (
                                    <span aria-hidden className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-[#FFF100] text-[#0A4B7F] ring-2 ring-white">
                                      <Check className="size-2.5" strokeWidth={4}/>
                                    </span>
                                  )}
                                  <span className={cn("font-semibold leading-tight", row.compact ? "font-montserrat text-[13px] font-extrabold sm:text-sm" : "text-xs sm:text-[13px]")}>
                                    {label}
                                  </span>
                                  <span className={cn(
                                    "inline-flex items-center gap-0.5 rounded-full text-[10px] font-black tabular-nums sm:px-2 sm:text-[11px]",
                                    row.compact ? "px-1" : "px-2",
                                    isSelected ? "bg-[#FFF100] text-[#0A4B7F]" : limit ? "bg-transparent" : "bg-[#0185B6]/10 text-[#0185B6]"
                                  )}>
                                    {/* No room for the lock on the narrow phone tiles; the dashed tile says it there */}
                                    {limit && <Lock className={cn("size-2.5", row.compact && "max-sm:hidden")} aria-hidden/>}
                                    {odds}
                                  </span>
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )
              })}
              </div>
              )}
            </div>

            {/* Right: the slip. On phones it is a sheet opened from the bar at the bottom. */}
            <SlipSheet
              id="accumulatorSlipSection"
              title="Accumulator slip"
              open={slipOpen}
              onClose={() => setSlipOpen(false)}
              className="lg:sticky lg:top-24 lg:col-span-4 lg:-mx-2 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto lg:px-2 lg:pb-4 lg:[scrollbar-width:thin]"
            >
              <div className="overflow-hidden rounded-3xl bg-white shadow-[0_24px_50px_-24px_rgba(10,75,127,0.7)] ring-1 ring-slate-200/70">
                <div className="relative flex items-center justify-between gap-3 overflow-hidden bg-gradient-to-br from-[#0A4B7F] to-[#0185B6] px-4 py-3.5 text-white">
                  <span aria-hidden className="pointer-events-none absolute -right-6 -top-10 size-28 rounded-full bg-white/10"/>
                  <div className="relative min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-cyan-200">Accumulator slip</p>
                    <h3 className="truncate font-montserrat text-base font-extrabold">{selectedGame?.gameName || 'Choose a draw'}</h3>
                  </div>
                  <span className="relative shrink-0 rounded-full bg-[#FFF100] px-3 py-1 text-xs font-black text-[#0A4B7F] tabular-nums">
                    {accumulatorLegs.length} {accumulatorLegs.length === 1 ? 'Leg' : 'Legs'}
                  </span>
                </div>

                <div className="space-y-3 p-4">
                  {/* Normal / Machine */}
                  {selectedGame?.allowMachineNumberBet && (
                    <div className="space-y-1.5">
                      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1">
                        <button
                          type="button"
                          aria-pressed={winningType === 1}
                          className={cn('cursor-pointer rounded-xl py-2 text-xs font-bold transition-all sm:text-[13px]', winningType === 1 ? 'bg-white text-[#0A4B7F] shadow' : 'text-slate-500 hover:text-slate-700')}
                          onClick={(e) => { e.preventDefault(); setWinningType(1) }}
                        >
                          Normal Bet
                        </button>
                        <button
                          type="button"
                          aria-pressed={winningType === 2}
                          className={cn('cursor-pointer rounded-xl py-2 text-xs font-bold transition-all sm:text-[13px]', winningType === 2 ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow' : 'text-slate-500 hover:text-slate-700')}
                          onClick={(e) => { e.preventDefault(); setWinningType(2) }}
                        >
                          Machine Bet
                        </button>
                      </div>
                      <p className="px-1 text-[11px] text-slate-500">
                        {winningType === 2 ? 'Settled on the 5 machine numbers.' : 'Settled on the 5 winning numbers.'}
                      </p>
                    </div>
                  )}

                  {accumulatorLegs.length === 0 ? (
                    <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
                      <span className="flex size-12 items-center justify-center rounded-2xl bg-[#0185B6]/10 text-[#0185B6]">
                        <Layers className="size-6" aria-hidden/>
                      </span>
                      <p className="font-montserrat text-sm font-extrabold text-[#0A4B7F]">Your slip is empty</p>
                      <p className="max-w-[16rem] text-xs text-slate-500">Tap at least 2 selections from the markets. Every one must win, and their odds multiply.</p>
                    </div>
                  ) : (
                    <ul className="space-y-2">
                      {accumulatorLegs.map((leg) => (
                        <li key={leg.betType.betTypeID} className="flex items-center gap-3 rounded-2xl bg-slate-50 px-3 py-2.5 ring-1 ring-slate-100">
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[11px] font-semibold text-slate-400">{leg.betType.napDescription}</p>
                            <p className="truncate text-sm font-bold text-[#0A4B7F]">{leg.selectionName}</p>
                          </div>
                          <span className="rounded-full bg-white px-2 py-0.5 text-xs font-black text-[#0185B6] ring-1 ring-slate-200 tabular-nums">
                            {leg.betType.winFactor.toFixed(2)}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleLeg(leg.betType)}
                            aria-label={`Remove ${leg.selectionName}`}
                            className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                          >
                            <X className="size-4"/>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  {accumulatorLegs.length > 0 && (
                    <button type="button" onClick={clearSlip} className="w-full cursor-pointer text-center text-xs font-bold text-slate-400 transition hover:text-red-600">
                      Clear All
                    </button>
                  )}
                </div>

                <div className="space-y-4 border-t-2 border-dashed border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex items-end justify-between">
                    <span className="text-sm font-bold text-slate-600">Total odds</span>
                    <span className="font-montserrat text-2xl font-black text-[#0A4B7F] tabular-nums">{totalOdds.toFixed(2)}×</span>
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="acc-stake" className="text-xs font-bold text-slate-600">Stake</label>
                    <div className="grid grid-cols-5 gap-1.5">
                      {QUICK_STAKES.map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setStakeAmount(voucher ? Math.min(val, voucher.amount) : val)}
                          className={cn(
                            "cursor-pointer rounded-xl py-2 text-[11px] font-bold tabular-nums ring-1 transition-all sm:text-xs",
                            stakeAmount === val
                              ? "bg-[#0A4B7F] text-white ring-[#0A4B7F] shadow-sm"
                              : "bg-white text-slate-700 ring-slate-200 hover:bg-slate-50 hover:ring-slate-300"
                          )}
                        >
                          ₦{val.toLocaleString()}
                        </button>
                      ))}
                    </div>
                    <div className="relative">
                      <span aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-slate-400">₦</span>
                      <input
                        id="acc-stake"
                        type="number"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        placeholder="Enter amount"
                        value={stakeAmount === 0 ? '' : stakeAmount}
                        onChange={(e) => {
                          const value = Number(e.target.value)
                          // Prevent negative values
                          setStakeAmount(value < 0 || Number.isNaN(value) ? 0 : value)
                        }}
                        className={cn(
                          "h-12 w-full rounded-xl border-2 bg-white pl-9 pr-4 text-center font-montserrat text-lg font-extrabold tabular-nums outline-none transition focus:ring-4 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
                          stakeAmount < MIN_STAKE
                            ? "border-red-400 text-red-600 focus:ring-red-100"
                            : "border-slate-200 text-[#0A4B7F] focus:border-[#0185B6] focus:ring-[#0185B6]/15"
                        )}
                        min={0}
                      />
                    </div>
                    <p className={cn("text-center text-[11px] tabular-nums", stakeAmount < MIN_STAKE ? "font-semibold text-red-600" : "text-slate-400")}>
                      Minimum stake ₦{MIN_STAKE}
                    </p>
                  </div>

                  <div className={cn("flex items-end justify-between rounded-2xl p-3 ring-1", overMax ? "bg-red-50 ring-red-100" : "bg-emerald-50 ring-emerald-100")}>
                    <span className={cn("text-xs font-bold", overMax ? "text-red-700" : "text-emerald-700")}>Potential winning</span>
                    <span className={cn("font-montserrat text-xl font-black tabular-nums", overMax ? "text-red-600" : "text-emerald-600")}>
                      {formatCurrency(potentialWin)}
                    </span>
                  </div>

                  {/* Pay with a free ticket */}
                  <VoucherPicker vouchers={vouchers} selectedId={voucherId} onSelect={chooseVoucher} check={voucherCheck}/>
                  {voucher && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-slate-600">From your wallet</span>
                      <span className={cn("text-lg font-black", voucherCheck?.ok ? "text-emerald-600" : "text-red-600")}>
                        {voucherCheck?.ok ? '₦0' : accumulatorLegs.length < 2 ? 'Add at least 2 selections' : 'Fix the ticket above'}
                      </span>
                    </div>
                  )}

                  <div className="space-y-2">
                    <Button
                      type="button"
                      className="h-12 w-full cursor-pointer rounded-xl bg-[#FFF100] text-base font-black text-[#0A4B7F] shadow-lg shadow-[#FFF100]/30 transition-all hover:bg-[#ffe84a] disabled:opacity-50"
                      disabled={cannotBook || (!!voucher && !voucherCheck?.ok)}
                      onClick={handlePlaceBet}
                    >
                      {loading ? "Processing..." : voucher ? "Place Bet with Free Ticket" : "Place Bet"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="h-11 w-full cursor-pointer rounded-xl border-2 border-[#0A4B7F]/15 bg-white text-sm font-bold text-[#0A4B7F] hover:bg-[#0185B6]/5 disabled:opacity-50"
                      disabled={cannotBook}
                      onClick={handleBookBet}
                    >
                      {bookingLoading ? "Booking..." : "Book A Bet"}
                    </Button>
                    <p className={cn("flex items-start justify-center gap-1.5 text-center text-xs font-semibold", blocker ? "text-amber-700" : "text-emerald-700")}>
                      {blocker ? <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden/> : <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" aria-hidden/>}
                      {blocker ?? `Ready: ${accumulatorLegs.length} selections at ${totalOdds.toFixed(2)}×`}
                    </p>
                    {!isAuthenticated && (
                      <p className="text-center text-[11px] text-slate-500">
                        <Link to="/auth/login" search={{redirect: '/accumulator'}} className="font-bold text-[#0185B6] hover:underline">Sign in</Link> to place your ticket, or book it and pay at any MaxiLotto shop.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </SlipSheet>
          </div>
          <BookedTicketDialog ticketId={bookedTicketId} onClose={() => setBookedTicketId(null)} />

          {/* Phone bar: the slip at a glance, and the ticket can be placed from here once it is ready */}
          {accumulatorLegs.length > 0 && !(slipOpen && !wide) && (
            <div className="fixed bottom-[4.5rem] left-3 right-3 z-30 md:bottom-4 md:left-1/2 md:right-auto md:w-full md:max-w-xl md:-translate-x-1/2 lg:hidden">
              <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#0A4B7F] py-2.5 pl-4 pr-2.5 text-white shadow-2xl ring-1 ring-white/20">
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-semibold text-cyan-200 tabular-nums">
                    {accumulatorLegs.length} {accumulatorLegs.length === 1 ? 'leg' : 'legs'} · {totalOdds.toFixed(2)}× · {voucher ? 'free ticket' : `₦${stakeAmount.toLocaleString()}`}
                  </p>
                  <p className={cn("truncate text-sm font-black tabular-nums", canPlace ? "text-[#FFF100]" : "text-white")}>
                    {barNote}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setSlipOpen(true)}
                    className={cn(
                      "rounded-full px-3.5 text-xs font-black",
                      canPlace
                        ? "bg-white/10 text-white ring-1 ring-white/30 hover:bg-white/20"
                        : "bg-[#FFF100] text-[#0A4B7F] hover:bg-[#ffe84a]"
                    )}
                  >
                    {canPlace ? 'Slip' : 'Review Slip'}
                  </Button>
                  {canPlace && (
                    <Button
                      type="button"
                      size="sm"
                      onClick={handlePlaceBet}
                      disabled={loading || bookingLoading}
                      className="rounded-full bg-[#FFF100] px-4 text-xs font-black text-[#0A4B7F] hover:bg-[#ffe84a] disabled:opacity-60"
                    >
                      {loading ? 'Placing...' : 'Place Bet'}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
      <section className="bg-slate-50 py-12 sm:py-16">
        <div className="container mx-auto px-4 max-w-4xl">
          <ContentSections sections={ACCUMULATOR_SECTIONS} />
        </div>
      </section>
    </>
  )
}
