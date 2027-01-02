import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowRight, BookOpen, CheckCircle2, Play, Sparkles, Ticket } from 'lucide-react'
import { LearningShell } from '@/components/content/learning-shell'
import { Button } from '@/components/ui/button'
import { LEARNING_CATEGORIES } from '@/content/learning-tree'
import { cn } from '@/lib/utils'

export const Route = createFileRoute('/_layout/learn/')({
  component: RouteComponent,
})

function RouteComponent() {
  return (
    <LearningShell
      title="MaxiLotto Learning Hub"
      subtitle="Follow our clean step-by-step guides — from playing Sure Balls 6/48 and Classic 5/90 to claiming bonuses & payouts"
      playProduct="sureballs"
    >
      {/* Quick Path Selector Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-[#14072E] via-[#24124D] to-[#0A4B7F] p-6 sm:p-7 text-white shadow-lg border border-purple-400/25 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 border border-amber-400/40 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-amber-300">
            <Sparkles className="w-3.5 h-3.5" /> Structured Learning Path
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight">
            New to MaxiLotto? Pick a Path &amp; Learn in Order
          </h2>
          <p className="text-xs sm:text-sm text-white/80 max-w-2xl leading-relaxed">
            Every topic below is organized sequentially with zero fluff — start at Step 1.1 for live 10-minute Sure Balls 6/48 draws, or Step 2.1 for Classic 5/90.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Button
            asChild
            className="rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-5"
          >
            <Link to="/learn/sure-balls" className="flex items-center gap-1.5">
              <Play className="w-3.5 h-3.5 fill-current" /> Start Step 1.1 (6/48)
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="rounded-full bg-white/10 border-white/30 text-white hover:bg-white/20 px-5"
          >
            <Link to="/lotto-in-nigeria" className="flex items-center gap-1.5">
              <Ticket className="w-3.5 h-3.5" /> Start Step 2.1 (5/90)
            </Link>
          </Button>
        </div>
      </div>

      {/* Step-by-Step Sequential Curriculum */}
      <div className="space-y-6">
        {LEARNING_CATEGORIES.map((cat, catIdx) => {
          const isSureBalls = cat.id === 'sure-balls'
          return (
            <section
              key={cat.id}
              className="rounded-3xl bg-white border border-slate-200/80 shadow-sm overflow-hidden"
            >
              {/* Path Header */}
              <div
                className={cn(
                  'px-6 py-4 border-b flex flex-wrap items-center justify-between gap-3',
                  isSureBalls ? 'bg-amber-50/70 border-amber-100' : 'bg-slate-50/80 border-slate-100',
                )}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      'inline-flex h-8 w-8 items-center justify-center rounded-xl text-sm font-black shrink-0',
                      isSureBalls
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-[#0A4B7F] text-white',
                    )}
                  >
                    {catIdx + 1}
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg sm:text-xl font-black text-[#0A4B7F]">
                        {cat.title}
                      </h2>
                      {cat.badge && (
                        <span className="rounded-full bg-amber-400/25 border border-amber-400/50 text-amber-950 px-2.5 py-0.5 text-[10px] font-black uppercase">
                          {cat.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 mt-0.5">{cat.description}</p>
                  </div>
                </div>
                <span className="text-xs font-bold text-slate-500">
                  {cat.topics.length} {cat.topics.length === 1 ? 'lesson' : 'lessons'}
                </span>
              </div>

              {/* Clean Ordered Lessons List */}
              <ol className="divide-y divide-slate-100">
                {cat.topics.map((topic) => (
                  <li key={topic.path}>
                    <Link
                      to={topic.path as any}
                      className="group flex items-start sm:items-center justify-between gap-4 px-6 py-4 hover:bg-slate-50/90 transition"
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        <span
                          className={cn(
                            'mt-0.5 inline-flex items-center justify-center rounded-lg px-2 py-1 text-xs font-black font-mono shrink-0',
                            isSureBalls
                              ? 'bg-[#14072E] text-amber-300'
                              : 'bg-blue-50 text-[#0A4B7F] border border-blue-100',
                          )}
                        >
                          {topic.stepNumber}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-sm sm:text-base font-bold text-[#0A4B7F] group-hover:text-[#0185B6] transition">
                              {topic.title}
                            </h3>
                            {topic.badge && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold">
                                <CheckCircle2 className="w-3 h-3" /> {topic.badge}
                              </span>
                            )}
                          </div>
                          <p className="text-xs sm:text-sm text-slate-600 mt-0.5 leading-relaxed">
                            {topic.summary}
                          </p>
                        </div>
                      </div>

                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0185B6] group-hover:translate-x-0.5 transition shrink-0 pt-1 sm:pt-0">
                        <BookOpen className="w-3.5 h-3.5 hidden sm:inline" />
                        Read <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          )
        })}
      </div>
    </LearningShell>
  )
}
