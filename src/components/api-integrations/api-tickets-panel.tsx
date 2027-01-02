import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Loader2, RefreshCw, Ticket as TicketIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import {
  getApiTicket, getApiTicketDraws, getApiTickets,
  type ApiTicketFilter, type ApiTicketStatus, type ApiTicketSummary,
} from '@/services/ApiAccessService'
import { Card, Empty, FilterField, Pager, Pill, control, daysAgo, isoDay, money, when } from './api-shared'

export const TICKETS_KEY = ['api-access', 'tickets']

const STATUS: Record<ApiTicketStatus, { label: string; tone: 'gray' | 'green' | 'red' | 'amber' | 'blue' }> = {
  pending: { label: 'Pending', tone: 'amber' },
  won: { label: 'Won', tone: 'green' },
  lost: { label: 'Lost', tone: 'gray' },
  cancelled: { label: 'Cancelled', tone: 'red' },
  paid: { label: 'Paid', tone: 'blue' },
}

export const ticketStatus = (s: ApiTicketStatus) => STATUS[s] ?? { label: s, tone: 'gray' as const }

/** Tickets tab: every ticket placed through the API, with filters */
export function ApiTicketsPanel() {
  return (
    <Card
      title="Tickets"
      icon={<TicketIcon className="size-5" />}
      description="Tickets you placed through the API, newest first, with the customer each was for and the commission paid on it. Pick up to 92 days at a time."
    >
      <TicketList />
    </Card>
  )
}

/** The ticket list; with customerId it shows one customer's tickets (on their page) and hides the customer filter */
export function TicketList({ customerId, compact }: { customerId?: number; compact?: boolean }) {
  const [page, setPage] = useState(1)
  const [filter, setFilter] = useState<ApiTicketFilter>({ from: daysAgo(6), to: isoDay(new Date()), customerId: customerId ?? null })
  const [customerText, setCustomerText] = useState('')
  const [opened, setOpened] = useState<number | null>(null)
  const { data, isFetching, error, refetch } = useQuery({
    queryKey: [...TICKETS_KEY, filter, page],
    queryFn: () => getApiTickets(filter, page, compact ? 10 : 25),
  })
  const draws = useQuery({
    queryKey: [...TICKETS_KEY, 'draws', filter.from, filter.to],
    queryFn: () => getApiTicketDraws(filter.from, filter.to),
    enabled: !compact,
  })
  const change = (next: Partial<ApiTicketFilter>) => {
    setFilter((f) => ({ ...f, ...next }))
    setPage(1)
  }
  const filtered = !!(filter.status || filter.dailyGameId || (!customerId && filter.customerId))

  const customerOf = (t: ApiTicketSummary) =>
    t.customer ? <>Customer {t.customer.id}{t.customer.externalReference && <span className="text-gray-400"> · {t.customer.externalReference}</span>}</> : '—'
  const commissionOf = (t: ApiTicketSummary) =>
    t.commissionReversed > 0
      ? <span className="text-gray-500 line-through decoration-gray-400" title="Taken back when the ticket was cancelled">{money(t.commission)}</span>
      : money(t.commission)
  const statusOf = (t: ApiTicketSummary) => (
    <>
      <Pill tone={ticketStatus(t.status).tone}>{ticketStatus(t.status).label}</Pill>
      {t.wonAmount > 0 && <div className="mt-0.5 text-[11px] font-medium text-green-700">Won {money(t.wonAmount)}</div>}
    </>
  )

  return (
    <div>
      <div className={cn('mb-3 grid grid-cols-2 gap-2', compact ? 'sm:grid-cols-3' : 'sm:grid-cols-3 lg:grid-cols-6')}>
        <FilterField label="From" htmlFor={`tickets-from-${customerId ?? 'all'}`}>
          <input id={`tickets-from-${customerId ?? 'all'}`} type="date" value={filter.from ?? ''} max={filter.to} onChange={(e) => change({ from: e.target.value, dailyGameId: null })} className={control} />
        </FilterField>
        <FilterField label="To" htmlFor={`tickets-to-${customerId ?? 'all'}`}>
          <input id={`tickets-to-${customerId ?? 'all'}`} type="date" value={filter.to ?? ''} min={filter.from} onChange={(e) => change({ to: e.target.value, dailyGameId: null })} className={control} />
        </FilterField>
        <FilterField label="Status" htmlFor={`tickets-status-${customerId ?? 'all'}`}>
          <select id={`tickets-status-${customerId ?? 'all'}`} value={filter.status ?? ''} onChange={(e) => change({ status: e.target.value as ApiTicketFilter['status'] })} className={control}>
            <option value="">Any status</option>
            {(Object.keys(STATUS) as ApiTicketStatus[]).map((s) => <option key={s} value={s}>{STATUS[s].label}</option>)}
          </select>
        </FilterField>
        {!compact && (
          <FilterField label="Draw" htmlFor="tickets-draw" className="col-span-2 sm:col-span-1 lg:col-span-1">
            <select id="tickets-draw" value={filter.dailyGameId ?? ''} onChange={(e) => change({ dailyGameId: e.target.value ? Number(e.target.value) : null })} className={control}>
              <option value="">Any draw</option>
              {(draws.data ?? []).map((d) => (
                <option key={d.dailyGameId} value={d.dailyGameId}>{d.game}{d.drawDate ? ` · ${d.drawDate}` : ''} ({d.tickets})</option>
              ))}
            </select>
          </FilterField>
        )}
        {!customerId && (
          <FilterField label="Customer id" htmlFor="tickets-customer">
            <input
              id="tickets-customer"
              inputMode="numeric"
              value={customerText}
              onChange={(e) => {
                const v = e.target.value.replace(/\D/g, '')
                setCustomerText(v)
                change({ customerId: v ? Number(v) : null })
              }}
              placeholder="Any"
              className={control}
            />
          </FilterField>
        )}
        <div className="flex items-end">
          <button type="button" onClick={() => refetch()} className="inline-flex h-9 items-center gap-1 text-xs font-medium text-blue-600 hover:underline">
            <RefreshCw className={cn('size-3.5', isFetching && 'animate-spin')} /> Refresh
          </button>
        </div>
      </div>

      {error ? (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{(error as Error).message}</p>
      ) : !data ? (
        <div className="flex justify-center py-6"><Loader2 className="size-5 animate-spin text-gray-400" /></div>
      ) : data.data.length === 0 ? (
        <Empty>{filtered ? 'No tickets match these filters.' : 'No tickets in these dates. Tickets you place with POST /tickets show here.'}</Empty>
      ) : (
        <>
          <ul className="space-y-2 md:hidden" aria-label="Tickets">
            {data.data.map((t) => (
              <li key={t.ticketId}>
                <button type="button" onClick={() => setOpened(t.ticketId)} className="w-full rounded-xl border border-gray-100 p-3 text-left text-sm hover:border-blue-200">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-medium text-gray-900">Ticket #{t.ticketId}</div>
                      {t.reference && <div className="break-all text-[11px] text-gray-500">{t.reference}</div>}
                      {!customerId && <div className="text-[11px] text-gray-500">{customerOf(t)}</div>}
                    </div>
                    <div className="flex-shrink-0 text-right">{statusOf(t)}</div>
                  </div>
                  <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
                    <div><span className="block text-gray-500">Stake</span>{money(t.stake)}</div>
                    <div><span className="block text-gray-500">Commission</span>{commissionOf(t)}</div>
                    <div className="min-w-0"><span className="block text-gray-500">Draw</span><span className="break-words">{t.game}</span></div>
                  </div>
                  <div className="mt-1 text-[11px] text-gray-500">{when(t.placedAt)}</div>
                </button>
              </li>
            ))}
          </ul>
          <div className="relative hidden overflow-x-auto rounded-xl border border-gray-100 md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-3 py-2 font-semibold">Ticket</th>
                  {!customerId && <th className="px-3 py-2 font-semibold">Customer</th>}
                  <th className="px-3 py-2 font-semibold">Draw</th>
                  <th className="px-3 py-2 font-semibold">Placed</th>
                  <th className="px-3 py-2 text-right font-semibold">Stake</th>
                  <th className="px-3 py-2 font-semibold">Status</th>
                  <th className="px-3 py-2 text-right font-semibold">Commission</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.data.map((t) => (
                  <tr key={t.ticketId} className="cursor-pointer align-top hover:bg-blue-50/40" onClick={() => setOpened(t.ticketId)}>
                    <td className="px-3 py-2">
                      <button type="button" className="font-medium text-blue-700 hover:underline" onClick={(e) => { e.stopPropagation(); setOpened(t.ticketId) }}>#{t.ticketId}</button>
                      {t.reference && <div className="max-w-[160px] truncate text-[11px] text-gray-500" title={t.reference}>{t.reference}</div>}
                    </td>
                    {!customerId && <td className="px-3 py-2 text-gray-700">{customerOf(t)}</td>}
                    <td className="px-3 py-2 text-gray-700">{t.game}<div className="text-[11px] text-gray-500">{t.drawDate ?? ''} · {t.type}</div></td>
                    <td className="whitespace-nowrap px-3 py-2 text-gray-600">{when(t.placedAt)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{money(t.stake)}</td>
                    <td className="px-3 py-2">{statusOf(t)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{commissionOf(t)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={page} hasMore={data.hasMore} onPage={setPage} total={data.total} />
        </>
      )}
      <TicketDialog ticketId={opened} onClose={() => setOpened(null)} />
    </div>
  )
}

const DRAW_SET: Record<string, string> = { winning: 'Winning numbers', machine: 'Machine numbers', double: 'Double chance' }

function TicketDialog({ ticketId, onClose }: { ticketId: number | null; onClose: () => void }) {
  const { data, isLoading, error } = useQuery({
    queryKey: [...TICKETS_KEY, 'one', ticketId],
    queryFn: () => getApiTicket(ticketId!),
    enabled: ticketId != null,
  })
  return (
    <Dialog open={ticketId != null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Ticket #{ticketId}</DialogTitle>
          <DialogDescription>{data ? <>{data.game} · draw of {data.drawDate ?? '—'} · placed {when(data.placedAt)}</> : 'Loading…'}</DialogDescription>
        </DialogHeader>
        {isLoading ? (
          <div className="flex justify-center py-8"><Loader2 className="size-5 animate-spin text-gray-400" /></div>
        ) : error ? (
          <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{(error as Error).message}</p>
        ) : data ? (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div><p className="text-xs text-gray-500">Status</p><Pill tone={ticketStatus(data.status).tone}>{ticketStatus(data.status).label}</Pill></div>
              <div><p className="text-xs text-gray-500">Stake</p><p className="font-medium">{money(data.stake)}</p></div>
              <div><p className="text-xs text-gray-500">{data.wonAmount > 0 ? 'Won' : 'Could win'}</p><p className="font-medium">{money(data.wonAmount > 0 ? data.wonAmount : data.possibleWin)}</p></div>
              <div><p className="text-xs text-gray-500">Commission</p><p className="font-medium">{money(data.commission)}{data.commissionReversed > 0 && <span className="block text-[11px] text-red-600">taken back {money(data.commissionReversed)}</span>}</p></div>
            </div>
            <dl className="grid gap-x-4 gap-y-1 text-xs sm:grid-cols-2">
              <div className="flex justify-between gap-2"><dt className="text-gray-500">Customer</dt><dd>{data.customer ? `${data.customer.id}${data.customer.externalReference ? ` · ${data.customer.externalReference}` : ''}` : '—'}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-gray-500">Your reference</dt><dd className="break-all text-right">{data.reference ?? '—'}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-gray-500">Type</dt><dd>{data.type}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-gray-500">Settled</dt><dd>{when(data.settledAt)}</dd></div>
            </dl>
            {data.result && (
              <div className="rounded-xl bg-gray-50 p-3">
                <p className="text-xs font-semibold text-gray-600">Draw result</p>
                <p className="mt-1 font-mono text-sm">Winning: {data.result.winning.join(' ')}</p>
                {data.result.machine && <p className="font-mono text-sm">Machine: {data.result.machine.join(' ')}</p>}
              </div>
            )}
            <div>
              <p className="mb-1 text-xs font-semibold text-gray-600">Bets</p>
              <ul className="space-y-2">
                {data.bets.map((b, i) => (
                  <li key={i} className="rounded-xl border border-gray-100 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium">{b.betType}</span>
                      <span className="text-xs text-gray-500">{DRAW_SET[b.drawSet] ?? b.drawSet}</span>
                    </div>
                    {b.numbers.length > 0 && <p className="mt-1 break-words font-mono text-sm">{b.numbers.join(' ')}{b.againstNumbers?.length ? <> <span className="text-gray-400">against</span> {b.againstNumbers.join(' ')}</> : null}</p>}
                    <p className="mt-1 text-xs text-gray-500">
                      {b.lines} {b.lines === 1 ? 'line' : 'lines'} × {money(b.stakePerLine)} = {money(b.stake)} · {b.status}{b.wonAmount > 0 && <> · won {money(b.wonAmount)}</>}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : null}
        <DialogFooter>
          <Button onClick={onClose} className="rounded-xl">Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
