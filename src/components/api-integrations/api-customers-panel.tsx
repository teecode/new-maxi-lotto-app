import { useEffect, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Download, Loader2, Search, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  downloadApiCustomers, getApiCustomer, getApiCustomers,
  type ApiCustomerFilter, type ApiCustomerRow,
} from '@/services/ApiAccessService'
import { Card, Empty, FilterField, Pager, Pill, Stat, control, money, when } from './api-shared'
import { TicketList } from './api-tickets-panel'

const CUSTOMERS_KEY = ['api-access', 'customers']

const name = (c: { firstName: string; lastName: string }) => `${c.firstName} ${c.lastName}`.trim()
const phone = (p: string | null) => (p ? (p.startsWith('234') ? `+${p}` : p) : '—')

/** Customers tab: the partner's own customers. View only: they are recorded and changed through the API. */
export function ApiCustomersPanel() {
  const [page, setPage] = useState(1)
  const [typed, setTyped] = useState('')
  const [filter, setFilter] = useState<ApiCustomerFilter>({ search: '', status: '' })
  const [opened, setOpened] = useState<number | null>(null)

  // Search as the partner types, a moment after they stop
  useEffect(() => {
    const t = setTimeout(() => {
      setFilter((f) => (f.search === typed ? f : { ...f, search: typed }))
      setPage(1)
    }, 350)
    return () => clearTimeout(t)
  }, [typed])

  const { data, error, isFetching } = useQuery({
    queryKey: [...CUSTOMERS_KEY, filter, page],
    queryFn: () => getApiCustomers(filter, page, 25),
  })
  const download = useMutation({
    mutationFn: () => downloadApiCustomers(filter),
    onSuccess: ({ blob, fileName }) => {
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = fileName
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 10000)
      toast.success('Download ready.')
    },
    onError: (e: Error) => toast.error(e.message),
  })
  const filtered = !!(filter.search || filter.status)

  return (
    <Card
      title="Your customers"
      icon={<Users className="size-5" />}
      description="Everyone you recorded with POST /customers, newest first, with what they have played. To add or change a customer, use the API."
      actions={
        <Button variant="outline" onClick={() => download.mutate()} disabled={download.isPending || !data || data.total === 0} className="h-9 rounded-xl px-3">
          {download.isPending ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />} Download CSV
        </Button>
      }
    >
      <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_180px]">
        <FilterField label="Search" htmlFor="customers-search">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
            <input
              id="customers-search"
              type="search"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder="Name, email, phone or your reference"
              className={`${control} pl-8`}
            />
          </div>
        </FilterField>
        <FilterField label="Status" htmlFor="customers-status">
          <select id="customers-status" value={filter.status ?? ''} onChange={(e) => { setFilter((f) => ({ ...f, status: e.target.value as ApiCustomerFilter['status'] })); setPage(1) }} className={control}>
            <option value="">Everyone</option>
            <option value="active">Active</option>
            <option value="blocked">Blocked by MaxiLotto</option>
          </select>
        </FilterField>
      </div>

      {error ? (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{(error as Error).message}</p>
      ) : !data ? (
        <div className="flex justify-center py-6"><Loader2 className="size-5 animate-spin text-gray-400" /></div>
      ) : data.data.length === 0 ? (
        filtered ? (
          <Empty>No customers match {filter.search ? <>“{filter.search}”</> : 'this filter'}.</Empty>
        ) : (
          <Empty>
            <p className="font-medium text-gray-800">No customers yet</p>
            <p className="mt-1">
              Every ticket is placed for one of your customers, so record each one first with <code className="rounded bg-white px-1 font-mono text-xs">POST /customers</code> (first name, last name and email; phone and your own reference are optional).
              They appear here as soon as they are recorded. The Documentation tab shows how.
            </p>
          </Empty>
        )
      ) : (
        <>
          <ul className="space-y-2 md:hidden" aria-label="Customers">
            {data.data.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => setOpened(c.id)} className="w-full rounded-xl border border-gray-100 p-3 text-left text-sm hover:border-blue-200">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-medium text-gray-900">{name(c)}</div>
                      <div className="break-all text-xs text-gray-500">{c.email}</div>
                      <div className="text-[11px] text-gray-500">Id {c.id}{c.externalReference && <> · {c.externalReference}</>}</div>
                    </div>
                    <StatusPill status={c.status} />
                  </div>
                  <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
                    <div><span className="block text-gray-500">Tickets</span>{c.tickets}</div>
                    <div><span className="block text-gray-500">Staked</span>{money(c.staked)}</div>
                    <div><span className="block text-gray-500">Won</span>{money(c.won)}</div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
          <div className="relative hidden overflow-x-auto rounded-xl border border-gray-100 md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-3 py-2 font-semibold">Customer</th>
                  <th className="px-3 py-2 font-semibold">Phone</th>
                  <th className="px-3 py-2 font-semibold">Your ref</th>
                  <th className="px-3 py-2 font-semibold">Status</th>
                  <th className="px-3 py-2 text-right font-semibold">Tickets</th>
                  <th className="px-3 py-2 text-right font-semibold">Staked</th>
                  <th className="px-3 py-2 text-right font-semibold">Won</th>
                  <th className="px-3 py-2 text-right font-semibold">Commission</th>
                  <th className="px-3 py-2 font-semibold">Last played</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.data.map((c) => (
                  <tr key={c.id} className="cursor-pointer align-top hover:bg-blue-50/40" onClick={() => setOpened(c.id)}>
                    <td className="px-3 py-2">
                      <button type="button" className="font-medium text-blue-700 hover:underline" onClick={(e) => { e.stopPropagation(); setOpened(c.id) }}>{name(c)}</button>
                      <div className="max-w-[220px] truncate text-xs text-gray-500" title={c.email}>{c.email}</div>
                      <div className="text-[11px] text-gray-400">Id {c.id}</div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-gray-600">{phone(c.phone)}</td>
                    <td className="px-3 py-2 text-gray-600">{c.externalReference ?? '—'}</td>
                    <td className="px-3 py-2"><StatusPill status={c.status} /></td>
                    <td className="px-3 py-2 text-right tabular-nums">{c.tickets}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{money(c.staked)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{money(c.won)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{money(c.commission)}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-gray-600">{c.lastPlayedAt ? when(c.lastPlayedAt) : 'Never'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={page} hasMore={data.hasMore} onPage={setPage} total={data.total} />
          {isFetching && <p className="mt-1 text-right text-[11px] text-gray-400">Updating…</p>}
        </>
      )}
      <CustomerDialog id={opened} onClose={() => setOpened(null)} />
    </Card>
  )
}

function StatusPill({ status }: { status: ApiCustomerRow['status'] }) {
  return status === 'blocked' ? <Pill tone="red">Blocked by MaxiLotto</Pill> : <Pill tone="green">Active</Pill>
}

function CustomerDialog({ id, onClose }: { id: number | null; onClose: () => void }) {
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  useEffect(() => {
    if (id == null) {
      setFrom('')
      setTo('')
    }
  }, [id])
  const { data, error, isLoading } = useQuery({
    queryKey: [...CUSTOMERS_KEY, 'one', id, from, to],
    queryFn: () => getApiCustomer(id!, from, to),
    enabled: id != null,
    placeholderData: (previous) => (previous && previous.id === id ? previous : undefined),
  })
  const t = data?.totals
  return (
    <Dialog open={id != null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{data ? name(data) : 'Customer'}</DialogTitle>
          <DialogDescription>Customer id {id}. Recorded through the API; change their details with POST /customers/{id}.</DialogDescription>
        </DialogHeader>
        {isLoading && !data ? (
          <div className="flex justify-center py-8"><Loader2 className="size-5 animate-spin text-gray-400" /></div>
        ) : error ? (
          <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{(error as Error).message}</p>
        ) : data && t ? (
          <div className="space-y-5 text-sm">
            <dl className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
              {([
                ['Email', data.email],
                ['Phone', phone(data.phone)],
                ['Your reference', data.externalReference ?? '—'],
                ['Status', data.status === 'blocked' ? 'Blocked by MaxiLotto: tickets for them are refused' : 'Active'],
                ['Recorded', when(data.createdAt)],
                ['Last changed', when(data.updatedAt)],
              ] as const).map(([label, value]) => (
                <div key={label} className="flex min-w-0 justify-between gap-3 border-b border-gray-50 pb-1">
                  <dt className="text-gray-500">{label}</dt>
                  <dd className="min-w-0 break-all text-right text-gray-800">{value}</dd>
                </div>
              ))}
            </dl>

            <div>
              <div className="mb-2 flex flex-wrap items-end gap-2">
                <p className="mr-auto text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Totals {from || to ? `${from || 'the start'} to ${to || 'today'}` : 'for all time'}
                </p>
                <FilterField label="From" htmlFor="customer-from"><input id="customer-from" type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className={control} /></FilterField>
                <FilterField label="To" htmlFor="customer-to"><input id="customer-to" type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className={control} /></FilterField>
                {(from || to) && <Button variant="outline" onClick={() => { setFrom(''); setTo('') }} className="h-9 rounded-lg px-3 text-xs">All time</Button>}
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                <Stat label="Tickets" value={t.tickets} />
                <Stat label="Staked" value={money(t.staked)} />
                <Stat label="Won" value={money(t.won)} />
                <Stat label="Commission" value={money(t.commission)} />
                <Stat label="Net for you" value={money(t.net)} tone={t.net < 0 ? 'red' : t.net > 0 ? 'green' : undefined} hint="Won + commission − staked" />
              </div>
              <p className="mt-1 text-[11px] text-gray-500">Last played {t.lastPlayedAt ? when(t.lastPlayedAt) : 'never'}.</p>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">Their tickets</p>
              <TicketList customerId={data.id} compact />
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
