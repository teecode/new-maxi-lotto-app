import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ScrollArea } from "@/components/ui/scroll-area"
import PickBall from "@/components/play/pick-ball"

interface FavouriteBallDialogProps {
  open: boolean
  setOpen: (open: boolean) => void
  favoriteBalls: number[],
  selectBall: (ball: number) => void
  bankerBalls: number[],
  againstBalls: number[],
  normalBalls: number[],
}

export function FavouriteBallDialog({ open, setOpen, favoriteBalls, selectBall, bankerBalls, againstBalls, normalBalls }: FavouriteBallDialogProps) {


  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:mx-auto max-w-[95%] sm:max-w-md mx-auto rounded-3xl bg-white p-5">
        <DialogHeader className="text-left">
          <DialogTitle className="font-montserrat font-extrabold text-[#0A4B7F]">Your favourite numbers</DialogTitle>
          <DialogDescription className="text-xs text-slate-500">Tap a number to add it to your bet, or tap it again to take it off.</DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-[45vh] w-full">
          <div className="grid grid-cols-5 justify-items-center gap-2.5 p-1 sm:grid-cols-6">
            {favoriteBalls.map((ball: number) => {
              const isAgainst = againstBalls.includes(ball)
              const isMain = normalBalls.includes(ball) || bankerBalls.includes(ball)

              return (
                <PickBall
                  key={ball}
                  value={ball}
                  state={isMain ? 'main' : isAgainst ? 'against' : 'idle'}
                  onClick={() => selectBall(ball)}
                />
              )
            })}
          </div>
        </ScrollArea>

        <button
          type="button"
          onClick={() => setOpen(false)}
          className="mt-1 w-full cursor-pointer rounded-xl bg-[#0A4B7F] py-2.5 text-sm font-bold text-white transition hover:bg-[#0185B6]"
        >
          Done
        </button>
      </DialogContent>
    </Dialog>
  )
}
