import { createFileRoute, Navigate, useNavigate } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { BookOpen, History, LayoutDashboard, Settings2, Ticket, Users, Webhook } from 'lucide-react'
import PageHeader from '@/components/layouts/page-header.tsx'
import DataLoader from '@/components/data-loader.tsx'
import { ApiHistoryPanel, ApiSettingsPanel, ApiWebhooksPanel } from '@/components/api-integrations/api-settings-panel'
import { ApiOverviewPanel } from '@/components/api-integrations/api-overview-panel'
import { ApiCustomersPanel } from '@/components/api-integrations/api-customers-panel'
import { ApiTicketsPanel } from '@/components/api-integrations/api-tickets-panel'
import { ApiDocsPanel } from '@/components/api-integrations/api-docs-panel'
import { API_ACCESS_KEY, getApiAccess } from '@/services/ApiAccessService'
import { cn } from '@/lib/utils'

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'tickets', label: 'Tickets', icon: Ticket },
  { id: 'webhooks', label: 'Webhooks', icon: Webhook },
  { id: 'settings', label: 'Settings', icon: Settings2 },
  { id: 'docs', label: 'Documentation', icon: BookOpen },
  { id: 'history', label: 'History', icon: History },
] as const

type Tab = (typeof TABS)[number]['id']
const isTab = (v: unknown): v is Tab => TABS.some((t) => t.id === v)

/** Narrow tabs read better in a column; lists and the docs use the full width */
const NARROW: Tab[] = ['settings', 'history']

export const Route = createFileRoute('/_authenticated/api-integrations')({
  // Overview is the default and has no ?tab=. The key is always returned: the router lays the validated search over
  // the raw one, so leaving it out would let an unknown ?tab= through.
  validateSearch: (search: Record<string, unknown>): { tab?: Exclude<Tab, 'overview'> } => ({
    tab: isTab(search.tab) && search.tab !== 'overview' ? search.tab : undefined,
  }),
  component: ApiIntegrationsPage,
})

function ApiIntegrationsPage() {
  const { tab: requested } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const tab: Tab = isTab(requested) ? requested : 'overview'
  const { data: access, isLoading, isFetching, error, refetch } = useQuery({ queryKey: API_ACCESS_KEY, queryFn: getApiAccess, retry: false })

  // The page exists only for accounts MaxiLotto has switched API access on for
  if (!isLoading && !error && access?.status !== 'active') return <Navigate to="/profile" replace />

  return (
    <>
      <PageHeader title="API Integrations" subtitle="Connect your own software to your MaxiLotto account" />
      <section className="py-8 sm:py-12">
        <div className="container mx-auto max-w-6xl px-4">
          {isLoading ? (
            <DataLoader />
          ) : error || !access ? (
            <div className="mx-auto max-w-xl rounded-2xl border border-red-100 bg-red-50 p-5 text-sm text-red-700">
              {(error as Error)?.message ?? 'Could not load your API settings.'}{' '}
              <button type="button" onClick={() => refetch()} className="font-semibold underline">Try again</button>
            </div>
          ) : (
            <>
              <div className="mb-6 flex justify-center">
                <div
                  role="tablist"
                  aria-label="API Integrations"
                  className="flex max-w-full gap-1 overflow-x-auto rounded-2xl border border-gray-200 bg-white p-1 shadow-sm [scrollbar-width:none]"
                >
                  {TABS.map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      role="tab"
                      type="button"
                      aria-selected={tab === id}
                      aria-controls={`api-tab-${id}`}
                      onClick={() => navigate({ search: id === 'overview' ? {} : { tab: id }, replace: true })}
                      className={cn(
                        'inline-flex flex-shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-semibold transition-colors sm:px-4',
                        tab === id ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white shadow' : 'text-gray-600 hover:bg-gray-50',
                      )}
                    >
                      <Icon className="size-4" /> {label}
                    </button>
                  ))}
                </div>
              </div>

              <div id={`api-tab-${tab}`} role="tabpanel" className={NARROW.includes(tab) ? 'mx-auto max-w-3xl' : undefined}>
                {tab === 'overview' && <ApiOverviewPanel access={access} onRefresh={() => refetch()} refreshing={isFetching} />}
                {tab === 'customers' && <ApiCustomersPanel />}
                {tab === 'tickets' && <ApiTicketsPanel />}
                {tab === 'webhooks' && <ApiWebhooksPanel access={access} />}
                {tab === 'settings' && <ApiSettingsPanel access={access} />}
                {tab === 'docs' && <ApiDocsPanel access={access} />}
                {tab === 'history' && <ApiHistoryPanel />}
              </div>
            </>
          )}
        </div>
      </section>
    </>
  )
}
