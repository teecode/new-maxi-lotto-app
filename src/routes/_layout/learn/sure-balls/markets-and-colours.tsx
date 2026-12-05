import { createFileRoute } from '@tanstack/react-router'
import { GuidePage } from '@/components/content/guide-page'
import { SURE_BALLS_MARKETS_GUIDE } from '@/content/sure-balls'

export const Route = createFileRoute('/_layout/learn/sure-balls/markets-and-colours')({
  component: RouteComponent,
})

function RouteComponent() {
  return <GuidePage guide={SURE_BALLS_MARKETS_GUIDE} id="sure-balls-markets" playProduct="sureballs" />
}
