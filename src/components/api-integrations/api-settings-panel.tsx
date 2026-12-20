import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  AlertTriangle, BellRing, Copy, History, KeyRound, ListChecks, Loader2, Lock, Mail, RefreshCw, RotateCcw, Send, Trash2, Webhook,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import {
  API_ACCESS_KEY, createApiKey, getApiAudit, getWebhookDeliveries, getWebhookDelivery, resendFailedWebhookDeliveries,
  resendWebhookDelivery, revokeApiKey, rotateWebhookSecret, sendWebhookTest, setNotificationEmail, setWebhook,
  type ApiAccessView, type ApiAuditKind, type ApiDeliveryFilter, type ApiKeyView, type ApiWebhookDelivery,
} from '@/services/ApiAccessService'
import { ALWAYS_SENT_EVENTS, WEBHOOK_EVENTS, eventLabel } from './api-events'
import { Card, CopyField, Empty, FilterField, Pager, Pill, control, when } from './api-shared'

const ACCESS_KEY = API_ACCESS_KEY
const AUDIT_KEY = ['api-access', 'audit']
const DELIVERIES_KEY = ['api-access', 'deliveries']

const primary = 'rounded-xl bg-gradient-to-r from-blue-500 to-cyan-500 text-white shadow-md shadow-blue-500/20 hover:shadow-blue-500/40'

/** One secret to show once: a new key, or a webhook signing secret */
type Reveal = { title: string; note: string; fields: { label: string; value: string }[] }

/** After a change: the new view if the API sent one (else fetch it), and the history */
function useRefresh() {
  const queryClient = useQueryClient()
  return (view?: ApiAccessView) => {
    if (view) queryClient.setQueryData(ACCESS_KEY, view)
    else queryClient.invalidateQueries({ queryKey: ACCESS_KEY })
    queryClient.invalidateQueries({ queryKey: AUDIT_KEY })
  }
}

/** Settings tab: API keys and the notification email */
export function ApiSettingsPanel({ access }: { access: ApiAccessView }) {
  const refresh = useRefresh()
  const [reveal, setReveal] = useState<Reveal | null>(null)
  return (
    <div className="space-y-6">
      <KeysCard access={access} onChanged={refresh} onReveal={setReveal} />
      <NotificationEmailCard access={access} onChanged={refresh} />
      <SecretDialog reveal={reveal} onClose={() => setReveal(null)} />
    </div>
  )
}

/** Webhooks tab: the address and secret, the events MaxiLotto chose, and every delivery */
export function ApiWebhooksPanel({ access }: { access: ApiAccessView }) {
  const refresh = useRefresh()
  const [reveal, setReveal] = useState<Reveal | null>(null)
  return (
    <div className="space-y-6">
      <WebhookCard access={access} onChanged={refresh} onReveal={setReveal} />
      <EventTypesCard access={access} />
      <Card
        title="Deliveries"
        icon={<Send className="size-5" />}
        description="Every event sent to your webhook in the last 30 days, with the answer your server gave. A resend posts the same event again, with the same id, signed with your current secret."
      >
        <Deliveries hasWebhook={!!access.webhookUrl} />
      </Card>
      <SecretDialog reveal={reveal} onClose={() => setReveal(null)} />
    </div>
  )
}

/** History tab */
export function ApiHistoryPanel() {
  return <AuditCard />
}

// ---------------------------------------------------------------- keys

function KeysCard({ access, onChanged, onReveal }: {
  access: ApiAccessView
  onChanged: (v?: ApiAccessView) => void
  onReveal: (r: Reveal) => void
}) {
  const [creating, setCreating] = useState(false)
  const [revoking, setRevoking] = useState<ApiKeyView | null>(null)
  const working = access.keys.filter((k) => k.active).length
  const full = working >= access.maxKeys

  const revoke = useMutation({
    mutationFn: (keyId: string) => revokeApiKey(keyId),
    onSuccess: (view) => {
      toast.success('Key revoked. Tokens made with it stop working at once.')
      setRevoking(null)
      onChanged(view)
    },
    onError: (e: Error) => toast.error(e.message),
  })

  return (
    <Card
      title="API keys"
      icon={<KeyRound className="size-5" />}
      description={`Your software logs in with a key and its secret. Up to ${access.maxKeys} keys can work at once, so you can replace one without a gap.`}
      actions={
        <Button onClick={() => setCreating(true)} disabled={full} className={cn(primary, 'h-10 px-4')} title={full ? 'Revoke a key first' : undefined}>
          <KeyRound className="size-4" /> New key
        </Button>
      }
    >
      {access.keys.length === 0 ? (
        <p className="rounded-xl bg-gray-50 p-4 text-sm text-gray-500">No keys yet. Make one to start using the API.</p>
      ) : (
        <ul className="divide-y divide-gray-100 rounded-xl border border-gray-100">
          {access.keys.map((k) => (
            <li key={k.keyId} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-gray-900">{k.label}</span>
                  <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-semibold', k.active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500')}>
                    {k.active ? 'Working' : 'Revoked'}
                  </span>
                </div>
                <p className="break-all font-mono text-xs text-gray-600">{k.keyId} · secret …{k.secretHint}</p>
                <p className="text-xs text-gray-500">
                  Made {when(k.createdAt)} · {k.lastUsedAt ? `last used ${when(k.lastUsedAt)}${k.lastUsedIp ? ` from ${k.lastUsedIp}` : ''}` : 'never used'}
                  {k.revokedAt && ` · revoked ${when(k.revokedAt)}`}
                </p>
              </div>
              {k.active && (
                <Button variant="outline" onClick={() => setRevoking(k)} className="h-9 rounded-xl border-red-200 px-3 text-red-600 hover:bg-red-50">
                  <Trash2 className="size-4" /> Revoke
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      <CreateKeyDialog
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={(created) => {
          setCreating(false)
          onChanged()
          onReveal({
            title: 'Your new API key',
            note: 'Copy the secret now and keep it somewhere safe, such as your server’s secret store. It is shown only once: MaxiLotto keeps only a fingerprint of it.',
            fields: [{ label: 'API key', value: created.keyId }, { label: 'API secret', value: created.secret }],
          })
        }}
      />

      <Dialog open={!!revoking} onOpenChange={(open) => !open && setRevoking(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Revoke {revoking?.label}?</DialogTitle>
            <DialogDescription>
              {revoking?.keyId} stops working at once, and so does every access token made with it. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRevoking(null)} className="rounded-xl">Keep it</Button>
            <Button onClick={() => revoking && revoke.mutate(revoking.keyId)} disabled={revoke.isPending} className="rounded-xl bg-red-600 text-white hover:bg-red-700">
              {revoke.isPending && <Loader2 className="size-4 animate-spin" />} Revoke key
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}

function CreateKeyDialog({ open, onClose, onCreated }: {
  open: boolean
  onClose: () => void
  onCreated: (k: { keyId: string; secret: string }) => void
}) {
  const [label, setLabel] = useState('')
  const [password, setPassword] = useState('')
  const create = useMutation({
    mutationFn: () => createApiKey(label.trim(), password),
    onSuccess: (k) => onCreated(k),
    onError: (e: Error) => toast.error(e.message),
  })
  useEffect(() => {
    if (!open) {
      setLabel('')
      setPassword('')
    }
  }, [open])

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            create.mutate()
          }}
          className="space-y-4"
        >
          <DialogHeader>
            <DialogTitle>New API key</DialogTitle>
            <DialogDescription>Enter your account password to confirm it is you.</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <label htmlFor="api-key-label" className="text-sm font-medium text-gray-700">Name <span className="font-normal text-gray-400">(optional)</span></label>
            <Input id="api-key-label" value={label} maxLength={60} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Production server" />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="api-key-password" className="text-sm font-medium text-gray-700">Your password</label>
            <Input id="api-key-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} className="rounded-xl">Cancel</Button>
            <Button type="submit" disabled={create.isPending || !password} className={primary}>
              {create.isPending && <Loader2 className="size-4 animate-spin" />} Make key
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function SecretDialog({ reveal, onClose }: { reveal: Reveal | null; onClose: () => void }) {
  return (
    <Dialog open={!!reveal} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>{reveal?.title}</DialogTitle>
          <DialogDescription className="flex gap-2 rounded-xl bg-amber-50 p-3 text-amber-800">
            <AlertTriangle className="mt-0.5 size-4 flex-shrink-0" />
            <span>{reveal?.note}</span>
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          {reveal?.fields.map((f) => <CopyField key={f.label} label={f.label} value={f.value} />)}
        </div>
        <DialogFooter>
          <Button onClick={onClose} className={primary}>I have stored it</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ---------------------------------------------------------------- webhook

function WebhookCard({ access, onChanged, onReveal }: {
  access: ApiAccessView
  onChanged: (v?: ApiAccessView) => void
  onReveal: (r: Reveal) => void
}) {
  const queryClient = useQueryClient()
  const [url, setUrl] = useState(access.webhookUrl ?? '')
  const [rotating, setRotating] = useState(false)
  useEffect(() => setUrl(access.webhookUrl ?? ''), [access.webhookUrl])

  const save = useMutation({
    mutationFn: (value: string) => setWebhook(value),
    onSuccess: ({ view, webhookSecret }) => {
      onChanged(view)
      if (webhookSecret)
        onReveal({
          title: 'Your webhook signing secret',
          note: 'Every webhook is signed with this secret, so your server can check it came from MaxiLotto. It is shown only once; you can replace it later.',
          fields: [{ label: 'Signing secret', value: webhookSecret.secret }],
        })
      else toast.success(view.webhookUrl ? 'Webhook address saved.' : 'Webhook removed. No more events will be sent.')
    },
    onError: (e: Error) => toast.error(e.message),
  })
  const rotate = useMutation({
    mutationFn: rotateWebhookSecret,
    onSuccess: (created) => {
      setRotating(false)
      onChanged()
      onReveal({
        title: 'Your new webhook signing secret',
        note: 'Webhooks are signed with this secret from now on, and the old one stops being used. Update your server, then close this.',
        fields: [{ label: 'Signing secret', value: created.secret }],
      })
    },
    onError: (e: Error) => toast.error(e.message),
  })
  const test = useMutation({
    mutationFn: sendWebhookTest,
    onSuccess: () => {
      toast.success('Test event queued. It is posted within about 15 seconds.')
      setTimeout(() => queryClient.invalidateQueries({ queryKey: DELIVERIES_KEY }), 16000)
      queryClient.invalidateQueries({ queryKey: DELIVERIES_KEY })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const changed = url.trim() !== (access.webhookUrl ?? '')
  return (
    <Card
      title="Webhook"
      icon={<Webhook className="size-5" />}
      description="MaxiLotto posts an event to this address when something happens on your account: a ticket wins, is cancelled or its result changes, a payout or deposit goes through, or MaxiLotto changes your settings. MaxiLotto chooses which events your account gets. It must be an https address on the public internet."
    >
      <form
        className="flex flex-col gap-2 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault()
          save.mutate(url.trim())
        }}
      >
        <Input
          type="url"
          inputMode="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://your-server.example.com/maxilotto/webhook"
          aria-label="Webhook address"
          className="flex-1"
        />
        <Button type="submit" disabled={!changed || save.isPending || !url.trim()} className={cn(primary, 'h-10 px-4')}>
          {save.isPending && <Loader2 className="size-4 animate-spin" />} Save
        </Button>
        {access.webhookUrl && (
          <Button type="button" variant="outline" onClick={() => save.mutate('')} disabled={save.isPending} className="h-10 rounded-xl">
            Remove
          </Button>
        )}
      </form>

      {access.webhookUrl && (
        <div className="mt-4 space-y-4">
          {access.webhookFailuresInARow > 0 && (
            <p className="flex gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
              <AlertTriangle className="mt-0.5 size-4 flex-shrink-0" />
              The last {access.webhookFailuresInARow} {access.webhookFailuresInARow === 1 ? 'post' : 'posts'} to your webhook failed. Each event is tried again for about a day; see Deliveries below.
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-gray-50 p-3 text-sm">
            <span className="text-gray-600">
              Signing secret <span className="font-mono">{access.webhookSecretHint}</span>
            </span>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => test.mutate()} disabled={test.isPending} className="h-9 rounded-xl px-3">
                {test.isPending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Send test event
              </Button>
              <Button variant="outline" onClick={() => setRotating(true)} className="h-9 rounded-xl px-3">
                <RefreshCw className="size-4" /> Replace secret
              </Button>
            </div>
          </div>
        </div>
      )}

      <Dialog open={rotating} onOpenChange={setRotating}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Replace the signing secret?</DialogTitle>
            <DialogDescription>
              Webhooks are signed with the new secret straight away, so your server will reject them until you give it the new one.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRotating(false)} className="rounded-xl">Cancel</Button>
            <Button onClick={() => rotate.mutate()} disabled={rotate.isPending} className={primary}>
              {rotate.isPending && <Loader2 className="size-4 animate-spin" />} Replace secret
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}

// ---------------------------------------------------------------- event types (read-only)

function EventTypesCard({ access }: { access: ApiAccessView }) {
  const chosen = new Set(access.permissions?.webhookEvents ?? [])
  return (
    <Card
      title="Events you receive"
      icon={<ListChecks className="size-5" />}
      description="MaxiLotto chooses which events your account gets. To change them, ask your MaxiLotto contact."
      actions={<Pill tone="blue"><Lock className="mr-1 inline size-3" />Set by MaxiLotto</Pill>}
    >
      <ul className="grid gap-2 sm:grid-cols-2">
        {[...WEBHOOK_EVENTS, ...ALWAYS_SENT_EVENTS].map((e) => {
          const always = ALWAYS_SENT_EVENTS.includes(e)
          const on = always || chosen.has(e.type)
          return (
            <li key={e.type} className={cn('rounded-xl border p-3', on ? 'border-green-100 bg-green-50/50' : 'border-gray-100 bg-gray-50')}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium text-gray-900">{e.label}</span>
                <Pill tone={on ? 'green' : 'gray'}>{always ? 'Always sent' : on ? 'On' : 'Off'}</Pill>
              </div>
              <p className="mt-0.5 font-mono text-[11px] text-gray-500">{e.type}</p>
              <p className="mt-1 text-xs text-gray-600">{e.when}</p>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

// ---------------------------------------------------------------- deliveries

const deliveryTone: Record<ApiWebhookDelivery['status'], 'green' | 'red' | 'amber' | 'gray'> = {
  delivered: 'green',
  failed: 'red',
  retrying: 'amber',
  pending: 'gray',
}

const deliveryLabel: Record<ApiWebhookDelivery['status'], string> = {
  delivered: 'Delivered',
  failed: 'Failed',
  retrying: 'Retrying',
  pending: 'Not sent yet',
}

const resentText = (d: ApiWebhookDelivery) => {
  const times = d.resendCount === 1 ? 'once' : d.resendCount === 2 ? 'twice' : `${d.resendCount} times`
  return `Resent ${times}` + (d.lastResentBy ? ` by ${d.lastResentBy}` : '') + (d.lastResentAt ? ` on ${when(d.lastResentAt)}` : '')
}

/** The body as sent is one line; lay it out for reading */
const pretty = (body: string) => {
  try {
    return JSON.stringify(JSON.parse(body), null, 2)
  } catch {
    return body
  }
}

function Deliveries({ hasWebhook }: { hasWebhook: boolean }) {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [filter, setFilter] = useState<ApiDeliveryFilter>({})
  const [customer, setCustomer] = useState('')
  const [viewing, setViewing] = useState<string | null>(null)
  const { data, isFetching, error, refetch } = useQuery({
    queryKey: [...DELIVERIES_KEY, page, filter],
    queryFn: () => getWebhookDeliveries(page, 10, filter),
  })
  const change = (next: Partial<ApiDeliveryFilter>) => {
    setFilter((f) => ({ ...f, ...next }))
    setPage(1)
  }
  const reload = () => {
    queryClient.invalidateQueries({ queryKey: DELIVERIES_KEY })
    queryClient.invalidateQueries({ queryKey: AUDIT_KEY })
  }
  const resend = useMutation({
    mutationFn: (eventId: string) => resendWebhookDelivery(eventId),
    onSuccess: () => {
      toast.success('Queued. We post it again within a few seconds, with the same event id.')
      reload()
    },
    onError: (e: Error) => toast.error(e.message),
  })
  const resendFailed = useMutation({
    mutationFn: () => resendFailedWebhookDeliveries(),
    onSuccess: (r) => {
      if (r.queued === 0) toast.info('There are no failed events to resend.')
      else if (r.remaining > 0) toast.success(`${r.queued} failed events queued again. ${r.remaining} more are waiting: press the button again once these are sent.`)
      else toast.success(r.queued === 1 ? '1 failed event queued again.' : `${r.queued} failed events queued again.`)
      reload()
    },
    onError: (e: Error) => toast.error(e.message),
  })
  const filtered = !!(filter.status || filter.type || filter.apiCustomerId || filter.from || filter.to)

  const actions = (d: ApiWebhookDelivery) => (
    <>
      <button type="button" onClick={() => setViewing(d.id)} className="text-xs font-medium text-blue-600 hover:underline">View</button>
      {hasWebhook && (
        <button
          type="button"
          onClick={() => resend.mutate(d.id)}
          disabled={resend.isPending}
          className="ml-3 text-xs font-medium text-blue-600 hover:underline disabled:opacity-50"
        >
          {resend.isPending && resend.variables === d.id ? 'Resending…' : 'Resend'}
        </button>
      )}
    </>
  )
  const about = (d: ApiWebhookDelivery) =>
    (d.ticketId || d.customerId) ? (
      <div className="text-[11px] text-gray-500">
        {[d.ticketId && `Ticket #${d.ticketId}`, d.customerId && `customer ${d.customerId}`].filter(Boolean).join(' · ')}
      </div>
    ) : null
  const state = (d: ApiWebhookDelivery) => (
    <>
      <Pill tone={deliveryTone[d.status] ?? 'gray'}>{deliveryLabel[d.status] ?? d.status}</Pill>
      <div className="mt-1 text-[11px] text-gray-500">
        {d.attempts} {d.attempts === 1 ? 'try' : 'tries'}
        {d.nextAttemptAt && d.status !== 'pending' && <> · next {when(d.nextAttemptAt)}</>}
      </div>
      {d.resendCount > 0 && <div className="text-[11px] text-gray-500">{resentText(d)}</div>}
    </>
  )
  const answer = (d: ApiWebhookDelivery) => (
    <>
      {d.lastStatusCode ? `HTTP ${d.lastStatusCode}` : d.attempts ? '—' : 'not tried yet'}
      {d.lastError && <div className="max-w-[240px] break-words text-[11px] text-red-600">{d.lastError}</div>}
    </>
  )

  return (
    <div>
      <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        <FilterField label="Status" htmlFor="deliveries-status">
          <select id="deliveries-status" aria-label="Show deliveries" value={filter.status ?? ''} onChange={(e) => change({ status: e.target.value as ApiDeliveryFilter['status'] })} className={control}>
            <option value="">Any status</option>
            <option value="failed">Failed</option>
            <option value="retrying">Retrying</option>
            <option value="pending">Not sent yet</option>
            <option value="delivered">Delivered</option>
          </select>
        </FilterField>
        <FilterField label="Event" htmlFor="deliveries-type" className="sm:col-span-2 lg:col-span-1">
          <select id="deliveries-type" value={filter.type ?? ''} onChange={(e) => change({ type: e.target.value })} className={control}>
            <option value="">Any event</option>
            {[...WEBHOOK_EVENTS, ...ALWAYS_SENT_EVENTS].map((e) => <option key={e.type} value={e.type}>{e.label}</option>)}
          </select>
        </FilterField>
        <FilterField label="Customer id" htmlFor="deliveries-customer">
          <input
            id="deliveries-customer"
            inputMode="numeric"
            value={customer}
            onChange={(e) => {
              const v = e.target.value.replace(/\D/g, '')
              setCustomer(v)
              change({ apiCustomerId: v ? Number(v) : null })
            }}
            placeholder="Any"
            className={control}
          />
        </FilterField>
        <FilterField label="From" htmlFor="deliveries-from">
          <input id="deliveries-from" type="date" value={filter.from ?? ''} onChange={(e) => change({ from: e.target.value })} className={control} />
        </FilterField>
        <FilterField label="To" htmlFor="deliveries-to">
          <input id="deliveries-to" type="date" value={filter.to ?? ''} onChange={(e) => change({ to: e.target.value })} className={control} />
        </FilterField>
        <div className="col-span-2 flex items-end gap-2 sm:col-span-3 lg:col-span-1 lg:justify-end">
          {hasWebhook && (
            <Button variant="outline" onClick={() => resendFailed.mutate()} disabled={resendFailed.isPending} className="h-9 rounded-lg px-2.5 text-xs">
              {resendFailed.isPending ? <Loader2 className="size-3.5 animate-spin" /> : <RotateCcw className="size-3.5" />} Resend all failed
            </Button>
          )}
          <button type="button" onClick={() => refetch()} className="inline-flex h-9 items-center gap-1 text-xs font-medium text-blue-600 hover:underline">
            <RefreshCw className={cn('size-3.5', isFetching && 'animate-spin')} /> Refresh
          </button>
        </div>
      </div>
      {!hasWebhook && (
        <p className="mb-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">Set a webhook address above to receive events and to resend them.</p>
      )}

      {error ? (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{(error as Error).message}</p>
      ) : !data || data.data.length === 0 ? (
        <Empty>{filtered ? 'No events match these filters.' : 'No events yet. Send a test event to try your webhook.'}</Empty>
      ) : (
        <>
          {/* Phones: one card per event */}
          <ul className="space-y-2 md:hidden" aria-label="Deliveries">
            {data.data.map((d) => (
              <li key={d.id} className="rounded-xl border border-gray-100 p-3 text-sm" data-delivery={d.id}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-medium text-gray-900">{eventLabel(d.type)}</div>
                    <div className="break-all font-mono text-[11px] text-gray-400">{d.type} · {d.id}</div>
                    {about(d)}
                  </div>
                  <div className="flex-shrink-0 text-right">{state(d)}</div>
                </div>
                <div className="mt-2 flex items-end justify-between gap-2 text-xs text-gray-600">
                  <div className="min-w-0">{when(d.createdAt)} · {answer(d)}</div>
                  <div className="flex-shrink-0 whitespace-nowrap">{actions(d)}</div>
                </div>
              </li>
            ))}
          </ul>
          {/* Wider screens: a table */}
          <div className="relative hidden overflow-x-auto rounded-xl border border-gray-100 md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-3 py-2 font-semibold">Event</th>
                  <th className="px-3 py-2 font-semibold">Made</th>
                  <th className="px-3 py-2 font-semibold">Status</th>
                  <th className="px-3 py-2 font-semibold">Last answer</th>
                  <th className="px-3 py-2"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.data.map((d) => (
                  <tr key={d.id} className="align-top" data-delivery={d.id}>
                    <td className="px-3 py-2">
                      <div className="font-medium text-gray-900">{eventLabel(d.type)}</div>
                      <div className="font-mono text-[11px] text-gray-400">{d.type} · {d.id}</div>
                      {about(d)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-gray-600">{when(d.createdAt)}</td>
                    <td className="px-3 py-2">{state(d)}</td>
                    <td className="px-3 py-2 text-gray-600">{answer(d)}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-right">{actions(d)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={page} hasMore={data.hasMore} onPage={setPage} total={data.total} />
        </>
      )}
      <DeliveryBody eventId={viewing} onClose={() => setViewing(null)} />
    </div>
  )
}

function DeliveryBody({ eventId, onClose }: { eventId: string | null; onClose: () => void }) {
  const { data, isLoading, error } = useQuery({
    queryKey: [...DELIVERIES_KEY, 'event', eventId],
    queryFn: () => getWebhookDelivery(eventId!),
    enabled: !!eventId,
  })
  const copy = async () => {
    if (!data) return
    try {
      await navigator.clipboard.writeText(data.body)
      toast.success('Copied, exactly as sent.')
    } catch {
      toast.error('Could not copy. Select the text instead.')
    }
  }
  return (
    <Dialog open={!!eventId} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="break-all">{data?.type ?? 'Webhook event'}</DialogTitle>
          <DialogDescription>
            The body your server receives, laid out for reading (it is sent on one line; Copy gives it exactly as sent).
            The X-MaxiLotto-Delivery header is <span className="font-mono text-xs">{eventId}</span> on every try and resend.
          </DialogDescription>
        </DialogHeader>
        {isLoading ? (
          <div className="flex justify-center py-8"><Loader2 className="size-5 animate-spin text-gray-400" /></div>
        ) : error ? (
          <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{(error as Error).message}</p>
        ) : data ? (
          <pre className="max-h-[50vh] overflow-auto rounded-xl bg-gray-900 p-4 font-mono text-xs leading-relaxed text-gray-100">{pretty(data.body)}</pre>
        ) : null}
        <DialogFooter>
          <Button variant="outline" onClick={copy} disabled={!data} className="rounded-xl">
            <Copy className="size-4" /> Copy
          </Button>
          <Button onClick={onClose} className={primary}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ---------------------------------------------------------------- notification email

function NotificationEmailCard({ access, onChanged }: { access: ApiAccessView; onChanged: (v?: ApiAccessView) => void }) {
  const [email, setEmail] = useState(access.notificationEmail ?? '')
  useEffect(() => setEmail(access.notificationEmail ?? ''), [access.notificationEmail])
  const save = useMutation({
    mutationFn: (value: string) => setNotificationEmail(value),
    onSuccess: (view) => {
      toast.success(view.notificationEmail ? `API notices now go to ${view.notificationEmail}.` : 'API notices now go to your account email.')
      onChanged(view)
    },
    onError: (e: Error) => toast.error(e.message),
  })
  const changed = email.trim().toLowerCase() !== (access.notificationEmail ?? '').toLowerCase()

  return (
    <Card
      title="Notification email"
      icon={<Mail className="size-5" />}
      description={
        <>
          Where we email API notices: keys made or revoked, webhook changes and failures, access switched on or off.
          Leave it empty to use your account email ({access.accountEmail || 'not set'}).
        </>
      }
    >
      <form
        className="flex flex-col gap-2 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault()
          save.mutate(email.trim())
        }}
      >
        <Input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={access.accountEmail || 'developer@your-company.com'}
          aria-label="Notification email"
          className="flex-1"
        />
        <Button type="submit" disabled={!changed || save.isPending} className={cn(primary, 'h-10 px-4')}>
          {save.isPending && <Loader2 className="size-4 animate-spin" />} Save
        </Button>
      </form>
      <p className="mt-2 flex items-center gap-1.5 text-xs text-gray-500">
        <BellRing className="size-3.5" /> Notices go to <span className="font-medium text-gray-700">{access.noticesGoTo}</span>
      </p>
    </Card>
  )
}

// ---------------------------------------------------------------- audit trail

const AUDIT_KINDS: { value: ApiAuditKind; label: string }[] = [
  { value: 'settings', label: 'Settings and access' },
  { value: 'customers', label: 'Customers recorded or changed' },
  { value: 'all', label: 'Everything' },
]

function AuditCard() {
  const [page, setPage] = useState(1)
  const [kind, setKind] = useState<ApiAuditKind>('settings')
  const { data, error } = useQuery({ queryKey: [...AUDIT_KEY, kind, page], queryFn: () => getApiAudit(page, 10, kind) })
  return (
    <Card
      title="History"
      icon={<History className="size-5" />}
      description="Every change to your API settings and access: who made it, when, and what changed. Customers you record through the API are listed separately."
      actions={
        <select aria-label="Show history" value={kind} onChange={(e) => { setKind(e.target.value as ApiAuditKind); setPage(1) }} className={cn(control, 'w-auto')}>
          {AUDIT_KINDS.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
        </select>
      }
    >
      {error ? (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{(error as Error).message}</p>
      ) : !data ? null : data.data.length === 0 ? (
        <Empty>{kind === 'customers' ? 'No customers recorded or changed yet.' : 'Nothing here yet.'}</Empty>
      ) : (
        <>
          <ol className="space-y-3">
            {data.data.map((a, i) => (
              <li key={`${a.at}-${i}`} className="rounded-xl border border-gray-100 p-3 text-sm">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-medium text-gray-900">{a.description}</span>
                  <span className="text-xs text-gray-500">{when(a.at)}</span>
                </div>
                <p className="mt-0.5 text-xs text-gray-500">
                  By {a.actor}
                  {a.ipAddress && <> · from {a.ipAddress}</>}
                </p>
                {a.changes.length > 0 && (
                  <ul className="mt-2 space-y-0.5 text-xs text-gray-600">
                    {a.changes.map((c, j) => (
                      <li key={j} className="break-all">
                        <span className="font-medium">{c.field}:</span> {c.from ?? '—'} → {c.to ?? '—'}
                      </li>
                    ))}
                  </ul>
                )}
                {a.note && <p className="mt-2 rounded-lg bg-gray-50 p-2 text-xs text-gray-600">“{a.note}”</p>}
              </li>
            ))}
          </ol>
          <Pager page={page} hasMore={data.hasMore} onPage={setPage} total={data.total} />
        </>
      )}
    </Card>
  )
}
