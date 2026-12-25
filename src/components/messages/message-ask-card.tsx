import { BellRing, X } from 'lucide-react'
import { toast } from 'sonner'
import { useAnswerMessageAsk, useMessagePreferences } from '@/hooks/useMessagePreferences'

/**
 * Asks once, inside the site, whether the customer wants SMS bonus alerts. Shown only to customers with a phone who
 * never chose (or left the sign-up box unticked); "No thanks" is kept, and the card does not come back.
 */
export function MessageAskCard() {
  const { data } = useMessagePreferences()
  const answer = useAnswerMessageAsk()

  if (!data?.askPending) return null

  const reply = async (yes: boolean) => {
    try {
      await answer.mutateAsync(yes)
      toast.success(yes ? "Done! We'll text you when a bonus is close or a free ticket is about to run out." : 'No problem. You can change this any time in Settings › Notifications.')
    } catch (error) {
      toast.error((error as Error).message)
    }
  }

  return (
    <div className="relative overflow-hidden rounded-3xl border border-blue-100 bg-gradient-to-r from-[#0A4B7F] to-[#0185b6] p-5 text-white shadow-sm sm:p-6">
      <button type="button" aria-label="No thanks" disabled={answer.isPending} onClick={() => reply(false)}
        className="absolute right-3 top-3 rounded-full p-1.5 text-white/70 hover:bg-white/10 hover:text-white">
        <X className="size-4" />
      </button>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white/15">
          <BellRing className="size-6" />
        </div>
        <div className="flex-1">
          <div className="text-lg font-black">Never miss a free ticket</div>
          <p className="text-sm text-white/80">
            Get an SMS when you're close to a bonus or a free ticket is about to expire. At most 2 a week, and every SMS has a one-tap stop link.
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" disabled={answer.isPending} onClick={() => reply(true)}
            className="rounded-full bg-[#ffee00] px-5 py-2.5 text-sm font-black text-[#0A4B7F] hover:bg-yellow-300 disabled:opacity-60">
            Yes, text me
          </button>
          <button type="button" disabled={answer.isPending} onClick={() => reply(false)}
            className="rounded-full border border-white/40 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10 disabled:opacity-60">
            No thanks
          </button>
        </div>
      </div>
    </div>
  )
}
