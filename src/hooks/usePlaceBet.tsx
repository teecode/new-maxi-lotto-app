import { toast } from "sonner"
import { placeBet, bookBet } from "@/services/GameService"
import { useState } from "react"
import type { MinimalUser } from "@/types/user"
import type { BetList, Game } from "@/types/game"
import { isDrawAvailable } from "@/lib/draw-availability"
import { useQueryClient } from "@tanstack/react-query"
import { CLOSING_BOOKINGS_KEY, LIVE_BOOKINGS_KEY, MY_BOOKINGS_KEY } from "@/hooks/useBookings"

interface PlaceBetProps {
  user?: MinimalUser | null
  betsList: BetList[]
  selectedGame: Game | null
  resetAllGames: () => void
  syncUser: () => Promise<void>
  ticketType?: number // Added
  /** Pay with this free-ticket voucher instead of the wallet */
  voucherId?: string | null
  /** After a ticket was paid with the voucher */
  onVoucherUsed?: () => void
  /** Called right after a ticket is successfully placed (with picked balls prior to reset) */
  onBetSuccess?: (info: { balls: number[]; gameName?: string; endDateTime?: string }) => void
}

export const usePlaceBet = ({
  user,
  betsList,
  selectedGame,
  resetAllGames,
  syncUser,
  ticketType, // Added
  voucherId,
  onVoucherUsed,
  onBetSuccess
}: PlaceBetProps) => {

  const [loading, setLoading] = useState(false)
  const [bookingLoading, setBookingLoading] = useState(false)
  const [bookedTicketId, setBookedTicketId] = useState<number | null>(null)

  const queryClient = useQueryClient();

  const handlePlaceBet = async () => {
    // ... (Checks 1 & 2 remain the same) ...

    if (!selectedGame || !isDrawAvailable(selectedGame)) {
      toast.error("This draw is unavailable. Please choose another draw.")
      return
    }

    if (!betsList.length) {
      toast.error("No game played")
      return
    }

    if (!user) {
      toast.error("You need to login before placing a bet")
      return
    }

    try {
      setLoading(true)

      // ✅ 3. Prepare payload (remains the same)
      const payload = {
        customerID: user.customerId || 0,
        dailyGameId: selectedGame?.gameID || 0,
        ticketType: ticketType // Passed here
      }

      // ✅ 4. Map bets - THIS IS WHERE WE APPLY THE LOGIC
      const betSlips = betsList.map((value) => {
        const code = value.betType.code.toUpperCase()

        let bet1: number[] = [] // Core Numbers
        let bet2: number[] = [] // Opponent / System Numbers
        let numOfLines: number = value.numberOfLines

        // --- MAPPING LOGIC START ---

        if (code.includes("BANKER")) {
          // 1. BANKER AGAINST ALL (1 vs. 89)
          // bet1: The single banker ball.
          // bet2: The 89 opponent balls (this was calculated and stored in againstBalls).
          bet1 = value.bankerBalls // Should contain 1 number
          bet2 = [1, 90] // Should contain 89 numbers

          // We must use the calculated 89 lines here
          numOfLines = 89

        } else if (code.includes("AGAINST")) {
          // 2. AGAINST SINGLES (Main vs. Against)
          // bet1: The Main group (selectedBalls).
          // bet2: The Against group (againstBalls).
          bet1 = value.selectedBalls
          bet2 = value.againstBalls

        } else {
          // 3. DIRECT / PERM (Standard Bet)
          // bet1: The selected balls (core).
          // bet2: Should be an empty array or [0] as a placeholder for standard bets.
          bet1 = value.selectedBalls
          bet2 = [0] // Placeholder for standard bets

          // Lines are already correctly calculated in BetSlip
        }

        // --- MAPPING LOGIC END ---

        return {
          bet1: bet1,
          bet2: bet2,
          betTypeId: value.betType.betTypeID,
          stakeperline: value.amount,
          lines: numOfLines,
          winningType: value.winningType,
        }
      })

      // ✅ 5. Send to backend
      const response = await placeBet(payload, betSlips, voucherId)

      // ... (Error handling and state management remain the same) ...
      if (response) {
        await queryClient.invalidateQueries({ queryKey: ['userProfile'] });
        toast.success(voucherId ? "Bet placed with your free ticket! Good luck." : "Bet placed successfully!")
        if (voucherId) onVoucherUsed?.()

        const dateKey = `dailyStake_${new Date().toISOString().split('T')[0]}`
        const localStake = Number(localStorage.getItem(dateKey)) || 0
        
        // For accumulators (ticketType === 2), the total stake is just the stake of the first leg
        // since it represents one single combined bet. For regular bets, it's the sum of all bets.
        const ticketTotal = ticketType === 2 
          ? (betsList[0]?.stake || 0) 
          : betsList.reduce((sum, bet) => sum + bet.stake, 0)
          
        // A free ticket is not the customer's own money, so it does not count towards the daily reminder
        const newTotal = localStake + (voucherId ? 0 : ticketTotal)
        localStorage.setItem(dateKey, String(newTotal))

        if (ticketType === 2 && newTotal >= 100000) {
          toast.info(`Friendly Reminder: You have staked a total of ₦${newTotal.toLocaleString()} today. Please gamble safely.`, { duration: 5000 });
        }

        const submittedBalls = Array.from(
          new Set(
            betsList.flatMap((b) => [...(b.selectedBalls || []), ...(b.bankerBalls || []), ...(b.againstBalls || [])])
          )
        ).filter((n) => Number.isInteger(n) && n >= 1 && n <= 90)

        resetAllGames()
        await syncUser()
        onBetSuccess?.({
          balls: submittedBalls,
          gameName: selectedGame?.gameName,
          endDateTime: selectedGame?.endDateTime,
        })
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (error: any) {
      toast.error(error.message || "An error occurred while placing your bet")
    } finally {
      setLoading(false)
    }
  }

  const handleBookBet = async () => {
    if (!selectedGame || !isDrawAvailable(selectedGame)) {
      toast.error("This draw is unavailable. Please choose another draw.")
      return
    }

    if (!betsList.length) {
      toast.error("No game played")
      return
    }

    try {
      setBookingLoading(true)

      const payload = {
        customerID: user?.customerId || 0,
        dailyGameId: selectedGame?.gameID || 0,
        ticketType: ticketType
      }

      const betSlips = betsList.map((value) => {
        const code = value.betType.code.toUpperCase()

        let bet1: number[] = []
        let bet2: number[] = []
        let numOfLines: number = value.numberOfLines

        if (code.includes("BANKER")) {
          bet1 = value.bankerBalls
          bet2 = [1, 90]
          numOfLines = 89
        } else if (code.includes("AGAINST")) {
          bet1 = value.selectedBalls
          bet2 = value.againstBalls
        } else {
          bet1 = value.selectedBalls
          bet2 = [0]
        }

        return {
          bet1: bet1,
          bet2: bet2,
          betTypeId: value.betType.betTypeID,
          stakeperline: value.amount,
          lines: numOfLines,
          winningType: value.winningType,
        }
      })

      const response = await bookBet(payload, betSlips)

      if (response && response.ticketId) {
        setBookedTicketId(response.ticketId)
        toast.success(`Ticket Booked Successfully! ID: ${response.ticketId}`)
        // The new code shows in the live ticker, the closing-soon feed and My Bets > Booked codes
        queryClient.invalidateQueries({ queryKey: LIVE_BOOKINGS_KEY })
        queryClient.invalidateQueries({ queryKey: CLOSING_BOOKINGS_KEY })
        queryClient.invalidateQueries({ queryKey: MY_BOOKINGS_KEY })
        resetAllGames()
        if (user) {
          await syncUser()
        }
      }
    } catch (error: any) {
      toast.error(error.message || "An error occurred while booking your bet")
    } finally {
      setBookingLoading(false)
    }
  }

  return { handlePlaceBet, loading, handleBookBet, bookingLoading, bookedTicketId, setBookedTicketId }
}