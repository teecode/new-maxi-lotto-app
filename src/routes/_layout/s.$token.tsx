import { useEffect, useState } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { BellOff, CheckCircle2, LoaderCircle, MessageSquareOff } from 'lucide-react'
import { applyStopLink, fetchStopLink, type StopLinkView } from '@/services/MessagePreferencesService'

/**
 * maxilotto.ng/s/{token}: the stop link at the end of every promotional SMS. No sign-in: the token is the key, and
 * one tap stops promotional SMS (or every promotional message) at once. Not in seo/site.ts, so never indexed.
 */
export const Route = createFileRoute('/_layout/s/$token')({
  component: StopPage,
})

function StopPage() {
  const { token } = Route.useParams()
  const [view, setView] = useState<StopLinkView | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<'sms' | 'all' | null>(null)

  useEffect(() => {
    let live = true
    fetchStopLink(token)
      .then((v) => live && setView(v))
      .catch((e: Error) => live && setError(e.message))
    return () => {
      live = false
    }
  }, [token])

  const stop = async (everything: boolean) => {
    setBusy(everything ? 'all' : 'sms')
    setError(null)
    try {
      setView(await applyStopLink(token, everything))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(null)
    }
  }

  return (
    <section className="bg-slate-50/60 py-14 sm:py-20">
      <div className="container mx-auto max-w-lg px-4">
        <div className="rounded-3xl border border-slate-200 bg-white p-7 text-center shadow-sm sm:p-9">
          {!view && !error && (
            <div className="flex flex-col items-center gap-3 py-8 text-slate-500">
              <LoaderCircle className="size-8 animate-spin" />
              Checking your link…
            </div>
          )}

          {error && !view && <p className="py-6 text-slate-600">{error}</p>}

          {view && !view.found && (
            <>
              <MessageSquareOff className="mx-auto size-12 text-slate-400" />
              <h1 className="mt-4 text-2xl font-black text-[#0A4B7F]">Link not recognised</h1>
              <p className="mt-2 text-slate-600">{view.message ?? 'This link is not valid.'}</p>
              <Link to="/auth/login" className="mt-6 inline-block font-semibold text-blue-600 hover:underline">Sign in to change your messages</Link>
            </>
          )}

          {view?.found && view.done && (
            <>
              <CheckCircle2 className="mx-auto size-12 text-emerald-500" />
              <h1 className="mt-4 text-2xl font-black text-[#0A4B7F]">Done</h1>
              <p className="mt-2 text-slate-600">{view.message}</p>
              <p className="mt-6 text-sm text-slate-500">
                Changed your mind? Switch them back on any time in{' '}
                <Link to="/settings/notifications" className="font-semibold text-blue-600 hover:underline">Settings › Notifications</Link>.
              </p>
            </>
          )}

          {view?.found && !view.done && (
            <>
              <BellOff className="mx-auto size-12 text-[#0A4B7F]" />
              <h1 className="mt-4 text-2xl font-black text-[#0A4B7F]">Stop MaxiLotto messages</h1>
              <p className="mt-2 text-slate-600">
                {view.smsOn
                  ? <>Promotional SMS to <b>{view.maskedPhone ?? 'your phone'}</b> stop the moment you tap below.</>
                  : <>Promotional SMS to <b>{view.maskedPhone ?? 'your phone'}</b> are already off.</>}
              </p>
              <div className="mt-6 space-y-3">
                {view.smsOn && (
                  <button type="button" disabled={busy !== null} onClick={() => stop(false)}
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#0A4B7F] font-bold text-white hover:bg-[#083b64] disabled:opacity-60">
                    {busy === 'sms' && <LoaderCircle className="size-4 animate-spin" />}
                    Stop promotional SMS
                  </button>
                )}
                <button type="button" disabled={busy !== null} onClick={() => stop(true)}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-full border border-slate-300 font-semibold text-slate-700 hover:border-[#0A4B7F] disabled:opacity-60">
                  {busy === 'all' && <LoaderCircle className="size-4 animate-spin" />}
                  Stop all promotions (SMS, email and push)
                </button>
              </div>
              {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
              <p className="mt-6 text-xs text-slate-400">Wins, payouts, deposits and security codes still reach you.</p>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
