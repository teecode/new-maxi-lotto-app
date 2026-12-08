import { useState } from 'react'
import { PlusCircle, Wallet } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { MiniDepositWidget } from '@/components/deposit/mini-deposit-widget'
import { formatCurrency } from '@/lib/utils'
import type { MinimalUser } from '@/types/user'

/** The wallet balance with a Top Up button that deposits without leaving the page. */
export default function WalletChip({ user }: { user: MinimalUser }) {
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {/* Phones already show the balance in the top bar, so there it is just the Top Up button */}
      <div className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white/15 p-1 text-xs font-bold text-white ring-1 ring-white/25 sm:pl-3">
        <Wallet className="hidden size-3.5 text-[#FFF100] sm:block" aria-hidden />
        <span className="sr-only">Wallet balance</span>
        <span className="hidden tabular-nums sm:inline">{formatCurrency(user.walletBalance ?? 0)}</span>
        <DialogTrigger asChild>
          <button
            type="button"
            className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#FFF100] px-2.5 py-1 text-[11px] font-black text-[#0A4B7F] transition-colors hover:bg-[#ffe84a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <PlusCircle className="size-3" aria-hidden /> Top Up
          </button>
        </DialogTrigger>
      </div>
      <DialogContent className="sm:max-w-md p-0 border-0 bg-transparent shadow-none">
        <DialogHeader className="sr-only">
          <DialogTitle>Quick Wallet Deposit</DialogTitle>
        </DialogHeader>
        <MiniDepositWidget user={user} onSuccess={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}
