import { Link } from '@tanstack/react-router'
import { ArrowRight, Award, ChevronRight, Crown, ShieldCheck, Sparkles, Star, Trophy } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { getRankColor } from '@/lib/ranks'
import { formatCurrency, maskPublicName } from '@/lib/utils'
import type { WinnerTicket } from '@/types/game'

interface RecentWinnersSectionProps {
  winners?: WinnerTicket[]
  isLoading: boolean
}

export default function RecentWinnersSection({ winners, isLoading }: RecentWinnersSectionProps) {
  const list = winners ?? []
  const sorted = [...list].sort((a, b) => (b.wonAmount ?? 0) - (a.wonAmount ?? 0))
  const spotlight = sorted[0]
  const runnerUps = sorted.slice(1)

  return (
    <section className="py-14 sm:py-20 bg-gradient-to-b from-slate-50 to-white relative overflow-hidden">
      <div className="container relative z-10 space-y-8">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-emerald-700 mb-2.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              Verified Wallet Payouts · Daily
            </div>
            <h2 className="text-2xl sm:text-4xl font-black text-[#0A4B7F] tracking-tight">
              Recent Winners
            </h2>
            <p className="text-sm text-slate-600 mt-1 max-w-xl">
              Real Nigerian players winning across 5/90 draws and 10-minute Sure Balls rounds — paid straight into their MaxiLotto wallets.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/leaderboard"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-slate-950 font-black text-xs sm:text-sm shadow-md shadow-amber-500/20 hover:scale-[1.02] transition-all"
            >
              <Trophy className="w-4 h-4" />
              <span>View Leaderboard</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <Skeleton className="lg:col-span-5 h-64 rounded-3xl bg-slate-200" />
            <div className="lg:col-span-7 space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-20 rounded-2xl bg-slate-200" />
              ))}
            </div>
          </div>
        ) : list.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm space-y-4">
            <Trophy className="w-10 h-10 text-amber-500 mx-auto" />
            <div>
              <h3 className="text-lg font-extrabold text-[#0A4B7F]">Today&apos;s Winners Wall is Heating Up</h3>
              <p className="text-sm text-slate-500 mt-1">
                Play Sure Balls every 10 minutes or pick your numbers for today&apos;s 5/90 draws.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <Button asChild className="rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-black">
                <Link to="/sure-balls">Play Sure Balls 6/48</Link>
              </Button>
              <Button asChild variant="outline" className="rounded-full font-bold">
                <Link to="/play">Play 5/90 Lotto</Link>
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Spotlight Biggest Recent Winner Card */}
            {spotlight && (
              <div className="lg:col-span-5 rounded-3xl bg-gradient-to-br from-[#0A1F3D] via-[#0A4B7F] to-[#14072E] text-white p-6 sm:p-7 shadow-xl border border-amber-400/30 relative overflow-hidden flex flex-col justify-between gap-6">
                <div className="absolute -top-12 -right-12 w-44 h-44 rounded-full bg-amber-400/20 blur-3xl pointer-events-none" />
                <div className="absolute -bottom-10 -left-10 w-36 h-36 rounded-full bg-teal-400/15 blur-2xl pointer-events-none" />

                <div className="relative z-10 flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 text-slate-950 px-3 py-1 text-[11px] font-black uppercase tracking-wider shadow">
                    <Crown className="w-3.5 h-3.5" /> Top Recent Payout
                  </span>
                  {spotlight.rank && (
                    <span
                      className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-bold"
                      style={{ color: getRankColor(spotlight.rank) }}
                    >
                      <Star
                        className="w-3 h-3"
                        style={{ fill: getRankColor(spotlight.rank), color: getRankColor(spotlight.rank) }}
                      />
                      {spotlight.rank}
                    </span>
                  )}
                </div>

                <div className="relative z-10 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-widest text-amber-300/90">
                    {spotlight.game?.name || 'MaxiLotto Draw'}
                  </p>
                  <div className="text-3xl sm:text-4xl font-black text-white tracking-tight tabular-nums">
                    {formatCurrency(spotlight.wonAmount)}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 border border-white/15 px-3 py-1.5 text-sm font-extrabold text-white">
                      <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                      {maskPublicName(spotlight.username || spotlight.name)}
                    </span>
                    {spotlight.winPercentage != null && spotlight.winPercentage > 0 && (
                      <span className="rounded-xl bg-emerald-400/20 border border-emerald-300/35 px-2.5 py-1 text-xs font-black text-emerald-200 tabular-nums">
                        +{spotlight.winPercentage.toLocaleString()}% Return
                      </span>
                    )}
                  </div>
                </div>

                <div className="relative z-10 flex items-center justify-between gap-3 pt-4 border-t border-white/15 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-emerald-300 font-semibold">
                    <ShieldCheck className="w-4 h-4" /> Credited to Wallet
                  </span>
                  <Link
                    to="/sure-balls"
                    className="inline-flex items-center gap-1 font-bold text-amber-300 hover:text-amber-200"
                  >
                    Try next draw <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            )}

            {/* Additional Winner Rows */}
            <div className="lg:col-span-7 flex flex-col justify-between gap-3.5">
              {runnerUps.map((winner, idx) => {
                const pos = idx + 2
                const badgeStyle =
                  pos === 2
                    ? 'bg-slate-200 text-slate-800 border-slate-300'
                    : pos === 3
                      ? 'bg-amber-100 text-amber-900 border-amber-300'
                      : 'bg-blue-50 text-[#0A4B7F] border-blue-200'

                return (
                  <div
                    key={winner.ticketId ?? idx}
                    className="group flex items-center justify-between gap-4 rounded-2xl bg-white border border-slate-200/90 hover:border-[#0185B6]/45 p-4 shadow-sm hover:shadow-md transition-all"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border font-black text-sm shadow-xs ${badgeStyle}`}
                      >
                        #{pos}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-extrabold text-sm sm:text-base text-[#0A4B7F] truncate">
                            {maskPublicName(winner.username || winner.name)}
                          </h4>
                          {winner.rank && (
                            <span
                              className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full"
                              style={{
                                color: getRankColor(winner.rank),
                                backgroundColor: `${getRankColor(winner.rank)}18`,
                              }}
                            >
                              <Star
                                className="w-2.5 h-2.5"
                                style={{ fill: getRankColor(winner.rank), color: getRankColor(winner.rank) }}
                              />
                              {winner.rank}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5 flex-wrap">
                          <span className="font-semibold text-slate-700">
                            {winner.game?.name || 'MaxiLotto Game'}
                          </span>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                            <Award className="w-3 h-3" /> Paid
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-base sm:text-xl font-black text-emerald-600 tabular-nums">
                        {formatCurrency(winner.wonAmount)}
                      </div>
                      {winner.date && (
                        <div className="text-[11px] text-slate-400 font-medium">{winner.date}</div>
                      )}
                    </div>
                  </div>
                )
              })}

              {/* Quick Invite Bar below runner-ups */}
              <div className="rounded-2xl bg-slate-900 text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 mt-auto">
                <span className="text-xs sm:text-sm font-semibold text-slate-200">
                  Want to see your handle on tomorrow&apos;s winners board?
                </span>
                <div className="flex items-center gap-2">
                  <Button asChild size="sm" className="h-8 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs px-4">
                    <Link to="/sure-balls">Play Sure Balls</Link>
                  </Button>
                  <Button asChild size="sm" variant="outline" className="h-8 rounded-full border-white/25 bg-white/10 text-white hover:bg-white/20 text-xs font-bold px-4">
                    <Link to="/play">Play 5/90</Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
