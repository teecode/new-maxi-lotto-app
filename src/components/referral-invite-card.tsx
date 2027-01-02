import { useEffect, useMemo, useState } from 'react'
import { Mail, MessageSquareText, Send, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import {
  fetchReferralInviteAllowance,
  sendReferralInvites,
  type ReferralInviteAllowance,
  type ReferralInviteDelivery,
} from '@/services/ReferralService'

function splitRecipients(value: string) {
  return value
    .split(/[\n,;]+/)
    .map((recipient) => recipient.trim())
    .filter(Boolean)
}

export default function ReferralInviteCard() {
  const [input, setInput] = useState('')
  const [allowance, setAllowance] = useState<ReferralInviteAllowance | null>(null)
  const [loadingAllowance, setLoadingAllowance] = useState(true)
  const [sending, setSending] = useState(false)
  const [deliveries, setDeliveries] = useState<ReferralInviteDelivery[]>([])
  const recipients = useMemo(() => splitRecipients(input), [input])

  useEffect(() => {
    fetchReferralInviteAllowance()
      .then(setAllowance)
      .catch((error: Error) => toast.error(error.message))
      .finally(() => setLoadingAllowance(false))
  }, [])

  const send = async () => {
    if (!recipients.length) {
      toast.error('Add at least one email address or phone number.')
      return
    }

    setSending(true)
    setDeliveries([])
    try {
      const result = await sendReferralInvites(recipients)
      setAllowance(result)
      setDeliveries(result.deliveries)
      if (result.sent > 0) {
        toast.success(`${result.sent} invitation${result.sent === 1 ? '' : 's'} sent.`)
        setInput(result.deliveries.filter((delivery) => !delivery.sent).map((delivery) => delivery.recipient).join('\n'))
      }
      if (result.failed > 0) {
        toast.error(`${result.failed} invitation${result.failed === 1 ? '' : 's'} could not be sent.`)
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to send referral invites.')
    } finally {
      setSending(false)
    }
  }

  const remaining = allowance?.remainingToday ?? 35

  return (
    <div className="rounded-[2rem] border border-cyan-100 bg-gradient-to-br from-cyan-50 via-white to-emerald-50 p-5 shadow-lg shadow-cyan-900/5 sm:p-7">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0185B6] to-[#01B1A8] text-white shadow">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-lg font-black text-[#0A4B7F] sm:text-xl">Invite friends with your referral code</h3>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-slate-600">
              Add their email addresses or phone numbers. We will send your personalised MaxiLotto invitation and referral link for you.
            </p>
          </div>
        </div>
        <span className="inline-flex self-start rounded-full bg-white px-3 py-1.5 text-xs font-bold text-[#0185B6] ring-1 ring-cyan-100">
          {loadingAllowance ? 'Checking today’s limit…' : `${remaining} of ${allowance?.dailyLimit ?? 35} invites left today`}
        </span>
      </div>

      <div className="mt-5">
        <Textarea
          value={input}
          onChange={(event) => setInput(event.target.value)}
          rows={4}
          maxLength={12000}
          placeholder={'friend@example.com\n08031234567\nanother@example.com, +2348012345678'}
          aria-label="Friends' email addresses or phone numbers"
          className="resize-y rounded-2xl border-cyan-200 bg-white p-4 text-slate-800 focus-visible:border-[#0185B6]"
        />
        <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            Separate entries with a comma or a new line. Maximum 35 sends per day.
          </p>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <span className="inline-flex items-center gap-1"><Mail className="h-3.5 w-3.5" /> Email</span>
            <span className="text-slate-300">+</span>
            <span className="inline-flex items-center gap-1"><MessageSquareText className="h-3.5 w-3.5" /> SMS</span>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm font-semibold text-slate-600">
          {recipients.length ? `${recipients.length} recipient${recipients.length === 1 ? '' : 's'} ready` : 'Your message includes your username and full referral link.'}
        </p>
        <Button
          type="button"
          onClick={send}
          disabled={sending || loadingAllowance || remaining === 0 || recipients.length === 0 || recipients.length > remaining}
          className="gap-2 rounded-full bg-gradient-to-r from-[#0A4B7F] to-[#01B1A8] px-7 font-bold text-white hover:opacity-90"
        >
          <Send className="h-4 w-4" />
          {sending ? 'Sending invites…' : `Send invite${recipients.length === 1 ? '' : 's'}`}
        </Button>
      </div>

      {deliveries.some((delivery) => !delivery.sent) && (
        <div className="mt-4 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
          {deliveries.filter((delivery) => !delivery.sent).map((delivery) => (
            <p key={`${delivery.channel}-${delivery.recipient}`}>
              {delivery.recipient}: {delivery.error || 'Not sent'}
            </p>
          ))}
        </div>
      )}
    </div>
  )
}
