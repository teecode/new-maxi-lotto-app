import FaqData from '@/components/faq-data'
import { LearningShell } from '@/components/content/learning-shell'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_layout/faq')({
  component: RouteComponent,
})

function RouteComponent() {
  return (
    <LearningShell
      title="Maxi Ask — Frequently Asked Questions"
      subtitle="Quick answers on funding, tickets, 5/90 rules, Sure Balls, KYC and withdrawals"
      playProduct="590"
    >
      <div className="space-y-8">
        <div className="space-y-2">
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
            Frequently Asked <span className="text-pink-500">Questions</span>
          </h2>
          <p className="text-base text-slate-500 font-medium max-w-2xl">
            Everything you need to know about MaxiLotto. Can&apos;t find what you&apos;re looking for? Reach out to our support team.
          </p>
        </div>

        <FaqData />
      </div>
    </LearningShell>
  )
}
