import { createFileRoute } from '@tanstack/react-router'
import PageHeader from '@/components/layouts/page-header.tsx'
import { MessagePreferencesPanel } from '@/components/settings/message-preferences-panel'

export const Route = createFileRoute('/_authenticated/settings/notifications')({
  component: RouteComponent,
})

function RouteComponent() {
  return (
    <>
      <PageHeader title="Notifications" subtitle="Choose what we send you, and how" />
      <section className="bg-slate-50/60 py-8 sm:py-12">
        <div className="container mx-auto px-4">
          <MessagePreferencesPanel />
        </div>
      </section>
    </>
  )
}
