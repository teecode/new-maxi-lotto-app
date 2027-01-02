import { GameResultHistory } from '@/components/results/game-results-history'
import { SureballResultsExplorer } from '@/components/sureballs/SureballResultsExplorer'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import PageHeader from "@/components/layouts/page-header.tsx";
import { ContentSections } from '@/components/content/content-sections'
import { RESULTS_SECTIONS } from '@/content/results'
import { Sparkles, Trophy, Play } from 'lucide-react'
import { Button } from '@/components/ui/button'

export const Route = createFileRoute('/_layout/results')({
  component: RouteComponent,
  validateSearch: (search: Record<string, unknown>): { tab?: string } =>
    search.tab ? { tab: String(search.tab) } : {},
})

function RouteComponent() {
  const { tab: tabParam } = Route.useSearch()
  const navigate = useNavigate()
  const [tab, setTab] = useState<'590' | 'sureballs'>(() =>
    tabParam === 'sure-balls' || tabParam === 'sureballs' ? 'sureballs' : '590',
  )

  const selectTab = (next: '590' | 'sureballs') => {
    setTab(next)
    void navigate({
      to: '/results',
      search: next === 'sureballs' ? ({ tab: 'sure-balls' } as any) : ({} as any),
      replace: true,
    })
  }

  return (
    <>
      <PageHeader
        title="Lotto & Sure Balls Results"
        subtitle="Official MaxiLotto 5/90 winning/machine numbers and Sure Balls 6/48 35+5 live draw archives"
      />

      <section className="py-6 sm:py-10">
        <div className="container mx-auto px-4 space-y-6">
          {/* Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-2xl bg-slate-100 p-1 border border-slate-200">
              <button
                type="button"
                onClick={() => selectTab('590')}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition cursor-pointer ${
                  tab === '590'
                    ? 'bg-[#0A4B7F] text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Trophy className="w-4 h-4" /> 5/90 Lotto Results
              </button>
              <button
                type="button"
                onClick={() => selectTab('sureballs')}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition cursor-pointer ${
                  tab === 'sureballs'
                    ? 'bg-gradient-to-r from-[#190B36] to-[#0A4B7F] text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Sparkles className="w-4 h-4 text-amber-400" /> Sure Balls 6/48 Results
              </button>
            </div>

            {tab === 'sureballs' && (
              <Button asChild size="sm" className="rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold">
                <Link to="/sure-balls">
                  <Play className="w-3.5 h-3.5 mr-1 fill-current" /> Play Sure Balls Live
                </Link>
              </Button>
            )}
          </div>

          {tab === '590' ? <GameResultHistory /> : <SureballResultsExplorer />}
        </div>
      </section>

      <section className="pb-12 sm:pb-16">
        <div className="container mx-auto px-4 max-w-4xl">
          <ContentSections sections={RESULTS_SECTIONS} />
        </div>
      </section>
    </>
  )
}
