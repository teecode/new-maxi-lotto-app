import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowRight, BookOpen, FolderOpen, Play, Sparkles } from 'lucide-react'
import { LearningShell } from '@/components/content/learning-shell'
import { Button } from '@/components/ui/button'
import { LEARNING_CATEGORIES } from '@/content/learning-tree'
import { cn } from '@/lib/utils'

export const Route = createFileRoute('/_layout/learn/')({
  component: RouteComponent,
})

function RouteComponent() {
  const sureBallsCat = LEARNING_CATEGORIES.find((c) => c.id === 'sure-balls')
  const otherCategories = LEARNING_CATEGORIES.filter((c) => c.id !== 'sure-balls')

  return (
    <LearningShell
      title="MaxiLotto Learning Hub"
      subtitle="Modular guides, payout tables, rules and FAQs for Sure Balls 6/48 and Classic 5/90 lotto"
      playProduct="sureballs"
    >
      {/* Featured Sure Balls Spotlight Card */}
      {sureBallsCat && (
        <div className="rounded-3xl bg-gradient-to-br from-[#14072E] via-[#281054] to-[#0A4B7F] p-6 sm:p-8 text-white shadow-lg border border-purple-500/30 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 border border-amber-400/40 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-amber-300">
                <Sparkles className="w-3.5 h-3.5" /> Featured Module • Every 10 Minutes
              </div>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
                {sureBallsCat.title} Complete Guide
              </h2>
              <p className="text-sm text-white/80 max-w-2xl">
                {sureBallsCat.description} Master every ball, colour market, Clover multiplier, +5 saver and Progressive Jackpot before placing your slip.
              </p>
            </div>
            <Button
              asChild
              className="rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-6 shrink-0"
            >
              <Link to="/sure-balls" className="flex items-center gap-2">
                <Play className="w-4 h-4 fill-current" /> Open Live Game
              </Link>
            </Button>
          </div>

          <div className="grid sm:grid-cols-2 gap-3.5">
            {sureBallsCat.topics.map((topic, idx) => (
              <div
                key={topic.path}
                className="rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 p-4 transition flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                      Module {idx + 1}
                    </span>
                    {topic.badge && (
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-400/20 text-emerald-200 border border-emerald-400/30">
                        {topic.badge}
                      </span>
                    )}
                  </div>
                  <Link
                    to={topic.path as any}
                    className="block text-base font-bold text-white hover:text-amber-200"
                  >
                    {topic.title}
                  </Link>
                  <p className="text-xs text-white/75 leading-relaxed">{topic.summary}</p>
                </div>

                {topic.subtopics && topic.subtopics.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {topic.subtopics.map((sub) => (
                      <Link
                        key={sub.id}
                        to={topic.path as any}
                        hash={sub.id}
                        className="text-[11px] rounded-lg bg-slate-950/35 hover:bg-slate-950/60 border border-white/10 px-2.5 py-1 text-white/85 hover:text-amber-200 transition"
                      >
                        {sub.title}
                      </Link>
                    ))}
                  </div>
                )}

                <Link
                  to={topic.path as any}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 hover:text-amber-200 pt-1"
                >
                  Read guide <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Other Modular Topic Categories */}
      <div className="space-y-6">
        {otherCategories.map((cat) => {
          const visibleTopics = cat.topics.filter((t) => t.path !== '/learn')
          return (
            <section
              key={cat.id}
              className="rounded-3xl bg-white border border-slate-100 shadow-sm p-6 sm:p-7 space-y-5"
            >
              <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#0185B6]">
                    <FolderOpen className="w-4 h-4" />
                    Topic Group
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-[#0A4B7F] mt-1">{cat.title}</h2>
                  <p className="text-sm text-slate-500 mt-0.5">{cat.description}</p>
                </div>
                <span className="shrink-0 rounded-full bg-slate-100 text-slate-600 px-3 py-1 text-xs font-bold">
                  {visibleTopics.length} {visibleTopics.length === 1 ? 'guide' : 'guides'}
                </span>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                {visibleTopics.map((topic) => (
                  <div
                    key={topic.path}
                    className={cn(
                      'rounded-2xl border border-slate-100 bg-slate-50/70 hover:bg-white hover:border-[#0185B6]/40 hover:shadow-sm p-4 transition flex flex-col justify-between gap-3',
                    )}
                  >
                    <div className="space-y-1.5">
                      <Link
                        to={topic.path as any}
                        className="flex items-center gap-2 text-base font-bold text-[#0A4B7F] hover:text-[#0185B6]"
                      >
                        <BookOpen className="w-4 h-4 text-[#0185B6] shrink-0" />
                        <span>{topic.title}</span>
                      </Link>
                      <p className="text-xs text-slate-600 leading-relaxed">{topic.summary}</p>
                    </div>

                    {topic.subtopics && topic.subtopics.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {topic.subtopics.map((sub) => (
                          <Link
                            key={sub.id}
                            to={topic.path as any}
                            hash={sub.id}
                            className="text-[11px] rounded-lg bg-white border border-slate-200 hover:border-[#0185B6] px-2 py-0.5 text-slate-600 hover:text-[#0185B6] transition"
                          >
                            {sub.title}
                          </Link>
                        ))}
                      </div>
                    )}

                    <Link
                      to={topic.path as any}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0185B6] hover:text-[#0A4B7F]"
                    >
                      Open topic <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ))}
              </div>
            </section>
          )
        })}
      </div>
    </LearningShell>
  )
}
