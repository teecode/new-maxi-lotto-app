import { Link } from '@tanstack/react-router'
import { Cake, PartyPopper } from 'lucide-react'
import { useBirthdayCountdown } from '@/hooks/useMessagePreferences'
import { naira } from '@/lib/bonus-words'

/** Days to the customer's birthday and what the birthday gift needs; nothing when no birthday bonus is on */
export function BirthdayCountdownCard() {
  const { data } = useBirthdayCountdown()
  if (!data) return null

  if (!data.hasBirthday)
    return (
      <div className="flex flex-col gap-3 rounded-3xl border border-pink-100 bg-pink-50/70 p-5 sm:flex-row sm:items-center">
        <Cake className="size-8 shrink-0 text-pink-500" />
        <p className="flex-1 text-sm text-pink-900">Add your date of birth and we'll have a gift waiting for you on your birthday.</p>
        <Link to="/settings/profile" className="rounded-full bg-pink-500 px-4 py-2 text-center text-sm font-bold text-white hover:bg-pink-600">Add my birthday</Link>
      </div>
    )

  if (!data.bonusOn || data.givenThisYear) return null

  const today = data.daysLeft === 0
  const days = data.daysLeft === 1 ? 'tomorrow' : `in ${data.daysLeft} days`
  const progress = data.minimumDeposited ? Math.min(100, Math.round((data.deposited / data.minimumDeposited) * 100)) : 100

  return (
    <div className="rounded-3xl border border-pink-100 bg-gradient-to-r from-pink-50 to-amber-50 p-5 sm:p-6">
      <div className="flex items-start gap-4">
        <div className="flex size-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-white text-pink-600 shadow-sm">
          {today ? <PartyPopper className="size-7" /> : <><span className="text-xl font-black leading-none">{data.daysLeft}</span><span className="text-[10px] font-bold uppercase">days</span></>}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-lg font-black text-[#0A4B7F]">{today ? 'Happy birthday!' : `Your birthday is ${days}`}</div>
          <p className="text-sm text-slate-600">
            {today ? 'Your birthday gift arrives today' : 'A birthday gift is waiting for you on the day'}{data.reward ? `: ${data.reward}.` : '.'}
          </p>
          {data.moreToDeposit > 0 && (
            <div className="mt-3">
              <div className="h-2 overflow-hidden rounded-full bg-white">
                <div className="h-full rounded-full bg-pink-500" style={{ width: `${progress}%` }} />
              </div>
              <p className="mt-1.5 text-xs text-slate-600">
                Deposit <b>{naira(data.moreToDeposit)}</b> more before then to unlock it.{' '}
                <Link to="/deposit" className="font-semibold text-blue-600 hover:underline">Deposit</Link>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
