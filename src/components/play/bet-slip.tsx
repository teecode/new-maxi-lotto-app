import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { CheckCircle2, CircleAlert, MousePointerClick, Plus } from 'lucide-react'
import PickBall from '@/components/play/pick-ball'
import type { BetList, BetType, Game } from '@/types/game'
import { useEffect, useState } from 'react'
import { fetchDailyStakeSum } from '@/services/GameService'
import { toast } from 'sonner'

interface BetSlipProps {
  selectedBalls: number[]
  bankerBalls: number[]
  againstBalls: number[]
  selectedBetType: BetType
  collisionCount: number
  betLists: BetList[]
  setSelectedBalls: React.Dispatch<React.SetStateAction<number[]>>
  setBankerBalls: React.Dispatch<React.SetStateAction<number[]>>
  setAgainstBalls: React.Dispatch<React.SetStateAction<number[]>>
  setSelectedBetType: React.Dispatch<React.SetStateAction<BetType | null>>
  selectedGame: Game | null
  handleResetBetSlips?: () => void // Make optional since we're not using it in reset
  selectionMode: "normal" | "banker" | "against"
  isMainBall: boolean,
  addBet: (betList: BetList) => void,
}

// Factorial calculation
const factorial = (r: number): number => {
  if (r <= 1) return 1
  return r * factorial(r - 1)
}

// Combination calculation
const combination = (n: number, r: number): number => {
  if (n < r) return 0
  return Math.round(factorial(n) / (factorial(n - r) * factorial(r)))
}

const BetSlip = ({
                   selectedBalls,
                   selectedBetType,
                   againstBalls,
                   addBet,
                   selectedGame,
                   setAgainstBalls,
                   setSelectedBalls,
                   betLists
                 }: BetSlipProps) => {

  const [stake, setStake] = useState<number>(0)
  const [maxWinning, setMaxWinning] = useState<number>(0)
  const [numberOfLines, setNumberOfLines] = useState<number>(0)
  const [winningType, setWinningType] = useState<number>(1) // 1: Normal, 2: Machine, 3: Double Chance
  // Double Chance is one bet played on both sets of numbers: half the stake on the winning
  // numbers, half on the machine numbers, each settled on its own.
  const isDoubleChance = winningType === 3

  // Machine and Double Chance bets only exist on games that allow machine numbers
  useEffect(() => {
    if (!selectedGame?.allowMachineNumberBet) setWinningType(1)
  }, [selectedGame?.gameID, selectedGame?.allowMachineNumberBet])

  // Calculate collision count (following Vue logic)
  const collisionCount = () => {
    if (selectedBalls.length === 0 || againstBalls.length === 0) return 0
    return selectedBalls.filter((ball) => againstBalls.includes(ball)).length
  }

  // Calculate max winning (following Vue logic exactly)
  const calculateMaxWinning = () => {
    if (!selectedBetType) return 0
    if (selectedBalls.length < selectedBetType.minimumNumberOfBalls) return 0

    const code = selectedBetType.code
    const nap = selectedBetType.nap

    // BANKER logic
    if (code === 'BANKER') {
      if (selectedBalls.length > 1) {
        return 5 * (stake || 5) * selectedBetType.winFactor
      }
      return 0
    }

    // AGAINST (AG) logic
    if (nap === 'AG') {
      // @ts-ignore
      const maxBall = (selectedBalls.length + againstBalls.length) > 5
        ? 5
        : (selectedBalls.length + againstBalls.length)
      const noOfLines = selectedBalls.length * againstBalls.length - collisionCount()
      return noOfLines * stake * selectedBetType.winFactor
    }

    // AGAINST SINGLES (AGS) logic
    if (nap === 'AGS') {
      const noOfLines = selectedBalls.length * againstBalls.length - collisionCount()
      return noOfLines * stake * selectedBetType.winFactor
    }

    // DIRECT/PERM logic
    const maxBall = selectedBalls.length > 5 ? 5 : selectedBalls.length
    const noOfLines = combination(maxBall, selectedBetType.minimumNumberOfBalls)
    return noOfLines * stake * selectedBetType.winFactor
  }

  const handleStakeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = Number(e.target.value)
    
    // Prevent negative values
    if (value < 0) {
      toast.error('Stake cannot be negative')
      setStake(0)
      return
    }
    
    if (value > selectedBetType.maximumStake) {
      toast.error(`Maximum stake is ₦${selectedBetType.maximumStake}`)
      setStake(selectedBetType.maximumStake)
      return
    }
    setStake(value)
  }

  // Calculate lines and max winning (following Vue logic)
  useEffect(() => {
    if (!selectedBetType) {
      setNumberOfLines(0)
      setMaxWinning(0)
      return
    }

    let lines = 0
    const code = selectedBetType.code
    const nap = selectedBetType.nap

    // BANKER: Always 89 lines when 1 ball selected
    if (code === 'BANKER') {
      lines = selectedBalls.length === 1 ? 89 : 0
    }
    // AGAINST SINGLES (AGS)
    else if (nap === 'AGS') {
      if (selectedBalls.length >= 1 && againstBalls.length >= 1) {
        lines = selectedBalls.length * againstBalls.length - collisionCount()
      }
    }
    // DIRECT/PERM
    else {
      if (selectedBalls.length >= selectedBetType.minimumNumberOfBalls) {
        lines = combination(selectedBalls.length, selectedBetType.minimumNumberOfBalls)
      }
    }

    setNumberOfLines(lines)
    setMaxWinning(isDoubleChance ? calculateMaxWinning() / 2 : calculateMaxWinning())
  }, [selectedBalls, againstBalls, stake, selectedBetType, winningType])

  const handleAddToBets = async () => {
    if (!selectedGame) return toast.error("Please select a game first")
    if (!selectedBetType) return toast.error("Select a bet type first")

    const code = selectedBetType.code
    const nap = selectedBetType.nap

    // Validation (following Vue logic)
    if (code === 'BANKER') {
      if (selectedBalls.length !== 1)
        return toast.error("Select exactly 1 Banker ball.")
    } else if (nap === 'AGS') {
      if (selectedBalls.length < selectedBetType.minimumNumberOfBalls)
        return toast.error(`Select at least ${selectedBetType.minimumNumberOfBalls} Main ball(s).`)
      if (againstBalls.length < 1)
        return toast.error("Select at least 1 Against ball.")
    } else {
      if (selectedBalls.length < selectedBetType.minimumNumberOfBalls)
        return toast.error(`Select at least ${selectedBetType.minimumNumberOfBalls} ball(s).`)
    }

    if (stake <= 0) return toast.error("Enter a stake per line.")

    // Calculate total stake (lines * stake per line)
    const totalAmount = numberOfLines * stake

    // The stake limits apply to the whole bet, which is what the server checks, not to each line.
    if (totalAmount < selectedBetType.minimumStake || totalAmount > selectedBetType.maximumStake)
      return toast.error(`Total stake must be between ₦${selectedBetType.minimumStake.toLocaleString()} and ₦${selectedBetType.maximumStake.toLocaleString()}. Yours is ₦${totalAmount.toLocaleString()}.`)

    const newBet: BetList = {
      betType: selectedBetType,
      selectedBalls: [...selectedBalls],
      bankerBalls: code === 'BANKER' ? [...selectedBalls] : [],
      againstBalls: nap === 'AGS' ? [...againstBalls] : [],
      stake: totalAmount,
      amount: stake,
      maxWinning,
      numberOfLines,
      winningType,
    }

    addBet(newBet)
    resetBetSlip()
    toast.success("Bet added successfully!")

    if (betLists.length === 0) {
      try {
        const dateKey = `dailyStake_${new Date().toISOString().split('T')[0]}`
        const localStake = Number(localStorage.getItem(dateKey)) || 0

        const result = await fetchDailyStakeSum();
        
        let currentStake = localStake
        if (result && result.sum > localStake) {
          localStorage.setItem(dateKey, String(result.sum))
          currentStake = result.sum
        }

        if (currentStake >= 100000) {
          toast.info(`Friendly Reminder: You have staked a total of ₦${currentStake.toLocaleString()} today. Please gamble safely.`, { duration: 5000 });
        }
      } catch (e) {
        // ignore
      }
    }


    // Scroll to games list after adding (wide screens; on phones the sheet closes instead)
    setTimeout(() => {
      document.getElementById("gamesListSection")?.scrollIntoView({ behavior: "smooth", block: "nearest" })
    }, 300)
  }

  // The stake per line stays for the next bet (it is shown with its total before that bet is added);
  // the bet mode goes back to Normal so a Machine or Double Chance bet is never repeated by accident.
  const resetBetSlip = () => {
    setMaxWinning(0)
    setAgainstBalls([])
    setSelectedBalls([])
    setWinningType(1)
    // Don't call handleResetBetSlips here to avoid scrolling to top
  }


  const money = (value: number) =>
    `₦${value.toLocaleString(undefined, { minimumFractionDigits: Number.isInteger(value) ? 0 : 2, maximumFractionDigits: 2 })}`
  const totalStake = numberOfLines * stake
  const halfStake = money(totalStake / 2)
  const isBanker = selectedBetType?.code === 'BANKER'
  const isAgainst = selectedBetType?.nap === 'AGS'

  // What is still missing before the bet can be added, in the same order the Add button checks it
  const missing = (() => {
    if (!selectedBetType) return 'Choose a bet type'
    if (isBanker) return selectedBalls.length === 1 ? null : 'Pick 1 banker number'
    const short = selectedBetType.minimumNumberOfBalls - selectedBalls.length
    if (short > 0) return `Pick ${short} more ${isAgainst ? 'main ' : ''}number${short > 1 ? 's' : ''}`
    if (isAgainst && againstBalls.length < 1) return 'Switch to Against and pick at least 1 number'
    if (stake <= 0) return 'Enter a stake per line'
    if (totalStake < selectedBetType.minimumStake || totalStake > selectedBetType.maximumStake)
      return `Total stake must be ${money(selectedBetType.minimumStake)} – ${money(selectedBetType.maximumStake)}`
    return null
  })()

  const modeNote =
    winningType === 2
      ? 'Wins on the 5 machine numbers.'
      : winningType === 3
        ? null
        : 'Wins on the 5 winning numbers.'

  const removeMain = (ball: number) => setSelectedBalls((balls) => balls.filter((b) => b !== ball))
  const removeAgainst = (ball: number) => setAgainstBalls((balls) => balls.filter((b) => b !== ball))
  const placeholders = selectedBetType ? Math.max(0, Math.min(5, selectedBetType.minimumNumberOfBalls - selectedBalls.length)) : 0

  return (
    <div className="w-full overflow-hidden rounded-3xl bg-white shadow-[0_24px_50px_-24px_rgba(10,75,127,0.7)] ring-1 ring-slate-200/70">
      {/* Header: the draw and the bet type */}
      <div className="relative flex items-center justify-between gap-3 overflow-hidden bg-gradient-to-br from-[#0A4B7F] to-[#0185B6] px-4 py-3.5 text-white">
        <span aria-hidden className="pointer-events-none absolute -right-6 -top-10 size-28 rounded-full bg-white/10" />
        <div className="relative min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-cyan-200">Bet slip</p>
          <h3 className="truncate font-montserrat text-base font-extrabold">{selectedGame?.gameName || 'Choose a draw'}</h3>
        </div>
        {selectedBetType ? (
          <span className="relative shrink-0 rounded-full bg-[#FFF100] px-3 py-1 text-xs font-black text-[#0A4B7F] tabular-nums">
            {selectedBetType.code} · {selectedBetType.winFactor}×
          </span>
        ) : (
          <span className="relative shrink-0 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white/80">No bet type yet</span>
        )}
      </div>

      {!selectedBetType ? (
        <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-[#0185B6]/10 text-[#0185B6]">
            <MousePointerClick className="size-6" aria-hidden />
          </span>
          <p className="font-montserrat text-sm font-extrabold text-[#0A4B7F]">Choose a bet type to start</p>
          <p className="max-w-[16rem] text-xs text-slate-500">Then tap your numbers on the board. Your lines, stake and possible winning show here.</p>
        </div>
      ) : (
        <div className="space-y-4 p-4">
          {/* Numbers */}
          <div className="space-y-2.5">
            <div>
              <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {isAgainst ? 'Main numbers' : isBanker ? 'Banker' : 'Your numbers'}
              </p>
              <div className="flex min-h-8 flex-wrap items-center gap-1.5">
                {selectedBalls.map((ball) => (
                  <PickBall key={ball} value={ball} state="main" size="mini" label={`Remove ${ball}`} onClick={removeMain} />
                ))}
                {Array.from({ length: placeholders }).map((_, i) => (
                  <span key={i} aria-hidden className="size-8 rounded-full border-2 border-dashed border-slate-200" />
                ))}
                {isBanker && selectedBalls.length > 0 && (
                  <span className="rounded-full bg-[#FFF100] px-2.5 py-1 text-xs font-black text-[#0A4B7F]">vs all 89 others</span>
                )}
              </div>
            </div>

            {isAgainst && (
              <div>
                <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">Against</p>
                <div className="flex min-h-8 flex-wrap items-center gap-1.5">
                  {againstBalls.length > 0 ? (
                    againstBalls.map((ball) => (
                      <PickBall key={ball} value={ball} state="against" size="mini" label={`Remove ${ball}`} onClick={removeAgainst} />
                    ))
                  ) : (
                    <span className="text-xs italic text-slate-400">None yet</span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Normal / Double Chance / Machine */}
          {selectedGame?.allowMachineNumberBet && (
            <div className="space-y-1.5">
              <div className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-100 p-1">
                <button
                  type="button"
                  aria-pressed={winningType === 1}
                  className={cn(
                    'cursor-pointer rounded-xl px-1 py-2 text-xs font-bold transition-all sm:text-[13px]',
                    winningType === 1 ? 'bg-white text-[#0A4B7F] shadow' : 'text-slate-500 hover:text-slate-700'
                  )}
                  onClick={(e) => { e.preventDefault(); setWinningType(1) }}
                >
                  Normal Bet
                </button>
                <button
                  type="button"
                  title="Double Chance"
                  aria-label="Double Chance"
                  aria-pressed={isDoubleChance}
                  className={cn(
                    'cursor-pointer rounded-xl px-1 py-2 text-xs font-bold transition-all sm:text-[13px]',
                    isDoubleChance ? 'bg-gradient-to-r from-[#0185B6] to-[#01B1A8] text-white shadow' : 'text-slate-500 hover:text-slate-700'
                  )}
                  onClick={(e) => { e.preventDefault(); setWinningType(3) }}
                >
                  Double Chance
                </button>
                <button
                  type="button"
                  aria-pressed={winningType === 2}
                  className={cn(
                    'cursor-pointer rounded-xl px-1 py-2 text-xs font-bold transition-all sm:text-[13px]',
                    winningType === 2 ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow' : 'text-slate-500 hover:text-slate-700'
                  )}
                  onClick={(e) => { e.preventDefault(); setWinningType(2) }}
                >
                  Machine Bet
                </button>
              </div>
              {modeNote && <p className="px-1 text-[11px] text-slate-500">{modeNote}</p>}
              {isDoubleChance && (totalStake > 0 ? (
                <p className="px-1 text-[11px] leading-relaxed text-slate-500">
                  Double Chance splits your stake in two: {halfStake} on the winning numbers and {halfStake} on the machine numbers. Each is settled on its own; possible winning is for a win on one of them.
                </p>
              ) : (
                <p className="px-1 text-[11px] text-slate-500">Half your stake plays the winning numbers, half the machine numbers.</p>
              ))}
            </div>
          )}

          {/* Stake per line */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="stake" className="text-xs font-bold text-slate-600">Stake per line</label>
              {stake > 0 && (
                <button type="button" onClick={() => setStake(0)} className="cursor-pointer text-[11px] font-semibold text-slate-400 hover:text-slate-600">
                  Clear
                </button>
              )}
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {[50, 100, 200, 500, 1000].map((quickAmount) => (
                <button
                  key={quickAmount}
                  type="button"
                  onClick={() => setStake(Math.min(quickAmount, selectedBetType.maximumStake))}
                  className={cn(
                    'cursor-pointer rounded-xl py-2 text-[11px] font-bold tabular-nums ring-1 transition-all sm:text-xs',
                    stake === quickAmount
                      ? 'bg-[#0A4B7F] text-white ring-[#0A4B7F] shadow-sm'
                      : 'bg-white text-slate-700 ring-slate-200 hover:bg-slate-50 hover:ring-slate-300'
                  )}
                >
                  ₦{quickAmount.toLocaleString()}
                </button>
              ))}
            </div>
            <div className="relative">
              <span aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-slate-400">₦</span>
              <Input
                id="stake"
                placeholder="Enter amount"
                type="number"
                inputMode="numeric"
                pattern="[0-9]*"
                min={0}
                value={stake === 0 ? '' : stake}
                onChange={handleStakeChange}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void handleAddToBets() } }}
                className="h-12 rounded-xl border-2 border-slate-200 pl-9 pr-4 text-center font-montserrat text-lg font-extrabold tabular-nums text-[#0A4B7F] focus-visible:border-[#0185B6] focus-visible:ring-[#0185B6]/20 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              />
            </div>
            <p className="text-center text-[11px] text-slate-400 tabular-nums">
              Total stake {money(selectedBetType.minimumStake)} – {money(selectedBetType.maximumStake)}
            </p>
          </div>

          {/* Lines, total and possible winning */}
          <div className="rounded-2xl bg-gradient-to-br from-slate-50 to-[#0185B6]/5 p-3 ring-1 ring-slate-100">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 tabular-nums">
              <span>{numberOfLines} {numberOfLines === 1 ? 'line' : 'lines'} × {money(stake || 0)}</span>
              <span className="text-sm font-extrabold text-[#0A4B7F]">{money(totalStake)}</span>
            </div>
            <div className="mt-2 flex items-end justify-between border-t border-dashed border-slate-200 pt-2">
              <span className="text-xs font-bold text-emerald-700">Possible winning</span>
              <span className="font-montserrat text-xl font-black text-emerald-600 tabular-nums">{money(maxWinning)}</span>
            </div>
          </div>

          <div className="space-y-2">
            <Button
              onClick={handleAddToBets}
              size="lg"
              className="h-12 w-full cursor-pointer rounded-xl bg-gradient-to-r from-[#0A4B7F] to-[#0185B6] text-base font-extrabold text-white shadow-lg shadow-[#0185B6]/25 transition-all hover:brightness-110"
            >
              <Plus className="size-5" aria-hidden />
              Add to My Games
            </Button>
            <p className={cn('flex items-center justify-center gap-1.5 text-xs font-semibold', missing ? 'text-amber-700' : 'text-emerald-700')}>
              {missing ? <CircleAlert className="size-3.5 shrink-0" aria-hidden /> : <CheckCircle2 className="size-3.5 shrink-0" aria-hidden />}
              {missing ?? `Ready: ${numberOfLines} ${numberOfLines === 1 ? 'line' : 'lines'} for ${money(totalStake)}`}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

export default BetSlip
