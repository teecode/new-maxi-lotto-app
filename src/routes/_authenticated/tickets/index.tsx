import { TicketsHistory } from '@/components/tickets/TicketsHistory'
import { MyBookings } from '@/components/bookings/my-bookings'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { BookmarkCheck, Receipt } from 'lucide-react'
import PageHeader from "@/components/layouts/page-header.tsx";
import { useMyBookings } from '@/hooks/useBookings'
import { cn } from '@/lib/utils'

type Tab = 'tickets' | 'bookings'

export const Route = createFileRoute('/_authenticated/tickets/')({
  // Tickets is the default and has no ?tab=; the key is always returned so an unknown ?tab= is dropped
  validateSearch: (search: Record<string, unknown>): { tab?: 'bookings' } => ({
    tab: search.tab === 'bookings' ? 'bookings' : undefined,
  }),
  component: RouteComponent,
})

function RouteComponent() {
  const { tab: requested } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const tab: Tab = requested === 'bookings' ? 'bookings' : 'tickets'
  const { data: bookings } = useMyBookings()
  const activeCount = (bookings ?? []).filter((b) => b.state === 'active' && Date.parse(b.closesAt) > Date.now()).length

  const tabs: { id: Tab; label: string; icon: typeof Receipt; badge?: number }[] = [
    { id: 'tickets', label: 'Tickets', icon: Receipt },
    { id: 'bookings', label: 'Booked codes', icon: BookmarkCheck, badge: activeCount },
  ]

  return (
    <>
      <PageHeader title="My Bets" subtitle={tab === 'bookings' ? 'Codes you booked to play at a shop' : 'Tickets you played from your wallet'} />

      <section className="py-8 sm:py-12">
        <div className="container mx-auto px-4">
          <div className="mb-6 flex justify-center">
            <div role="tablist" aria-label="My Bets" className="flex gap-1 rounded-2xl border border-gray-200 bg-white p-1 shadow-sm">
              {tabs.map(({ id, label, icon: Icon, badge }) => (
                <button
                  key={id}
                  role="tab"
                  type="button"
                  id={`my-bets-tab-${id}`}
                  aria-selected={tab === id}
                  aria-controls="my-bets-panel"
                  onClick={() => navigate({ search: id === 'tickets' ? {} : { tab: id }, replace: true })}
                  className={cn(
                    'inline-flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold transition-colors',
                    tab === id ? 'bg-gradient-to-r from-[#0185B6] to-[#01B1A8] text-white shadow' : 'text-gray-600 hover:bg-gray-50',
                  )}
                >
                  <Icon className="size-4" aria-hidden /> {label}
                  {!!badge && (
                    <span
                      className={cn(
                        'rounded-full px-1.5 text-[11px] font-black tabular-nums',
                        tab === id ? 'bg-white/25 text-white' : 'bg-amber-100 text-amber-800',
                      )}
                    >
                      {badge}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div id="my-bets-panel" role="tabpanel" aria-labelledby={`my-bets-tab-${tab}`}>
            {tab === 'tickets' ? <TicketsHistory /> : <MyBookings />}
          </div>
        </div>
      </section>
    </>
  )
}
