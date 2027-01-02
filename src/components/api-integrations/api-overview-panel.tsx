import { useEffect, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { AlertTriangle, BellRing, CheckCircle2, Loader2, Lock, RefreshCw, ShieldCheck, TrendingUp, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { API_ACCESS_KEY, setLowBalanceAlert, type ApiAccessView } from '@/services/ApiAccessService'
import { Card, Pill, Stat, money, when } from './api-shared'

const primary = 'rounded-xl bg-gradient-to-r from-blue-500 to-cyan-500 text-white shadow-md shadow-blue-500/20 hover:shadow-blue-500/40'

/** Overview tab: is access on, the money position, play today and this month, and what MaxiLotto allows */
export function ApiOverviewPanel({ access, onRefresh, refreshing }: { access: ApiAccessView; onRefresh: () => void; refreshing?: boolean }) {
  return (
    <div className="space-y-6">
      <StatusCard access={access} />
      <MoneyCard access={access} onRefresh={onRefresh} refreshing={refreshing} />
      <PlayCard access={access} />
      <PermissionsCard access={access} />
      <LowBalanceCard access={access} />
    </div>
  )
}

function StatusCard({ access }: { access: ApiAccessView }) {
  const working = access.keys.filter((k) => k.active).length
  return (
    <section className="rounded-2xl border border-green-200 bg-green-50 p-5 shadow-sm sm:p-6">
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 rounded-xl bg-white p-2.5 shadow-sm"><CheckCircle2 className="size-6 text-green-600" /></div>
        <div className="min-w-0 flex-1 space-y-1 text-sm text-gray-700">
          <h2 className="text-base font-semibold text-gray-900">API access is on</h2>
          <p>MaxiLotto switched it on for this account on {when(access.activatedAt)}.</p>
          <p className="text-gray-500">
            {working === 0
              ? 'Next: make an API key on the Settings tab, then follow the Quick start on the Documentation tab.'
              : `${working} working ${working === 1 ? 'key' : 'keys'}. Access tokens last ${access.tokenMinutes} minutes; this account can make ${access.requestsPerMinute} calls a minute.`}
            {' '}{access.apiCustomers.toLocaleString('en-NG')} {access.apiCustomers === 1 ? 'customer' : 'customers'} recorded.
          </p>
        </div>
      </div>
    </section>
  )
}

function MoneyCard({ access, onRefresh, refreshing }: { access: ApiAccessView; onRefresh: () => void; refreshing?: boolean }) {
  const m = access.money
  if (!m) return null
  const owes = m.balance < 0
  const overLimit = owes && -m.balance > m.creditLimit
  return (
    <Card
      title="Money"
      icon={<Wallet className="size-5" />}
      description={<>Every ticket is paid from this wallet. {m.creditLimit > 0 ? <>MaxiLotto lets the balance go down to {money(-m.creditLimit)} for tickets.</> : 'This account has no credit: tickets need money in the wallet.'}</>}
      actions={
        <button type="button" onClick={onRefresh} className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline">
          <RefreshCw className={cn('size-3.5', refreshing && 'animate-spin')} /> Refresh
        </button>
      }
    >
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        <Stat label="Balance" value={money(m.balance)} tone={owes ? 'red' : undefined} hint={owes ? `You owe ${money(-m.balance)}` : undefined} />
        <Stat label="Credit limit" value={money(m.creditLimit)} />
        <Stat label="Credit used" value={money(m.creditUsed)} tone={m.creditUsed > 0 ? 'red' : undefined} />
        <Stat label="Available to play" value={money(m.availableToPlay)} hint="The most a ticket can cost now" />
        <Stat label="Withdrawable" value={money(m.withdrawable)} hint="Your balance above ₦0" />
      </div>
      {overLimit && (
        <p className="mt-3 flex gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700">
          <AlertTriangle className="mt-0.5 size-4 flex-shrink-0" />
          Your balance is below your credit limit (corrections can do this). Tickets are refused until you deposit.
        </p>
      )}
      <p className="mt-2 text-[11px] text-gray-500">As of {when(m.asOf)}.</p>
    </Card>
  )
}

function PlayCard({ access }: { access: ApiAccessView }) {
  const m = access.money
  if (!m) return null
  return (
    <Card
      title="Play through the API"
      icon={<TrendingUp className="size-5" />}
      description="Tickets you placed for your customers, cancelled ones left out (Nigeria time). Commission is paid on each stake and taken back if the ticket is cancelled."
    >
      <div className="grid gap-3 md:grid-cols-2">
        {([
          ['Today', m.stakedToday, m.wonToday, m.commissionToday],
          ['This month', m.stakedThisMonth, m.wonThisMonth, m.commissionThisMonth],
        ] as const).map(([label, staked, won, commission]) => (
          <div key={label} className="rounded-xl bg-gray-50 p-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">{label}</p>
            <div className="grid grid-cols-3 gap-2">
              <Stat label="Staked" value={money(staked)} />
              <Stat label="Won" value={money(won)} />
              <Stat label="Commission" value={money(commission)} tone={commission > 0 ? 'green' : undefined} />
            </div>
          </div>
        ))}
      </div>
    </Card>
  )
}

function PermissionsCard({ access }: { access: ApiAccessView }) {
  const p = access.permissions
  if (!p) return null
  const yes = (on: boolean, text: string, off: string) => ({ on, text: on ? text : off })
  const rows = [
    yes(p.createCustomers, 'Record and update customers', 'Recording customers is switched off'),
    yes(p.play, 'Place tickets for your customers', 'Placing tickets is switched off'),
    yes(p.cancel, `Cancel tickets within ${p.cancelWindowMinutes} ${p.cancelWindowMinutes === 1 ? 'minute' : 'minutes'} of placing, and never after the draw closes`, 'Cancelling tickets is switched off'),
    yes(p.requestPayouts, 'Ask for payouts to your bank account', 'Payouts through the API are switched off'),
  ]
  const facts: [string, string][] = [
    ['Commission', `${p.commissionPercent}% of each stake`],
    ['Credit limit', money(p.creditLimit)],
    ['Most per ticket', p.maxStakePerTicket ? money(p.maxStakePerTicket) : 'The game’s own limits'],
    ['Most staked a day', p.dailyStakeLimit ? money(p.dailyStakeLimit) : 'No daily limit'],
    ['Deposit bonus', p.noDepositBonus ? 'Not given on your deposits' : 'Given as for every customer'],
    ['Promotions', p.noPromotions ? 'This account is left out of promotions' : 'Included'],
    ['Calls from', p.allowedIps.length ? p.allowedIps.join(', ') : 'Any address'],
  ]
  return (
    <Card
      title="What your account may do"
      icon={<ShieldCheck className="size-5" />}
      description="Set by MaxiLotto. To change any of it, ask your MaxiLotto contact; you are emailed whenever it changes."
      actions={<Pill tone="blue"><Lock className="mr-1 inline size-3" />Set by MaxiLotto</Pill>}
    >
      <ul className="space-y-1.5 text-sm">
        {rows.map((r) => (
          <li key={r.text} className="flex items-start gap-2">
            <span className={cn('mt-1 size-2 flex-shrink-0 rounded-full', r.on ? 'bg-green-500' : 'bg-gray-300')} aria-hidden />
            <span className={r.on ? 'text-gray-800' : 'text-gray-500'}>{r.text}</span>
          </li>
        ))}
      </ul>
      <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        {facts.map(([label, value]) => (
          <div key={label} className="flex min-w-0 justify-between gap-3 border-b border-gray-50 pb-1.5">
            <dt className="text-gray-500">{label}</dt>
            <dd className="min-w-0 break-words text-right font-medium text-gray-800">{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}

function LowBalanceCard({ access }: { access: ApiAccessView }) {
  const queryClient = useQueryClient()
  const [amount, setAmount] = useState(access.lowBalanceAlert?.toString() ?? '')
  useEffect(() => setAmount(access.lowBalanceAlert?.toString() ?? ''), [access.lowBalanceAlert])
  const save = useMutation({
    mutationFn: (value: number | null) => setLowBalanceAlert(value),
    onSuccess: (view) => {
      queryClient.setQueryData(API_ACCESS_KEY, view)
      queryClient.invalidateQueries({ queryKey: ['api-access', 'audit'] })
      toast.success(view.lowBalanceAlert != null ? `We will tell you when available to play drops below ${money(view.lowBalanceAlert)}.` : 'Low-balance alert switched off.')
    },
    onError: (e: Error) => toast.error(e.message),
  })
  const typed = amount.trim() === '' ? null : Number(amount)
  const valid = typed === null || (Number.isFinite(typed) && typed > 0)
  const changed = typed !== (access.lowBalanceAlert ?? null)
  const eventOn = access.permissions?.webhookEvents.includes('wallet.low_balance') ?? false
  return (
    <Card
      title="Low-balance alert"
      icon={<BellRing className="size-5" />}
      description="When available to play drops below this amount, we send your webhook a wallet.low_balance event: once per drop, and again only after it has gone back above and dropped again."
    >
      <form
        className="flex flex-col gap-2 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault()
          if (valid) save.mutate(typed)
        }}
      >
        <div className="relative flex-1">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">₦</span>
          <Input
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))}
            placeholder="No alert"
            aria-label="Low-balance alert amount"
            className="pl-7"
          />
        </div>
        <Button type="submit" disabled={!changed || !valid || save.isPending} className={cn(primary, 'h-10 px-4')}>
          {save.isPending && <Loader2 className="size-4 animate-spin" />} Save
        </Button>
        {access.lowBalanceAlert != null && (
          <Button type="button" variant="outline" onClick={() => save.mutate(null)} disabled={save.isPending} className="h-10 rounded-xl">
            Switch off
          </Button>
        )}
      </form>
      {!valid && <p className="mt-2 text-xs text-red-600">Enter an amount above ₦0, or leave it empty for no alert.</p>}
      {!eventOn && (
        <p className="mt-2 text-xs text-amber-700">MaxiLotto has not switched the Low balance event on for your account, so the alert is saved but not sent.</p>
      )}
    </Card>
  )
}
