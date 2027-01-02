import { createFileRoute } from '@tanstack/react-router'
import { GuidePage } from '@/components/content/guide-page'
import { SURE_BALLS_PAYTABLE_GUIDE } from '@/content/sure-balls'

export const Route = createFileRoute('/_layout/learn/sure-balls/paytable-and-systems')({
  component: RouteComponent,
})

function RouteComponent() {
  return <GuidePage guide={SURE_BALLS_PAYTABLE_GUIDE} id="sure-balls-paytable" playProduct="sureballs" />
}
