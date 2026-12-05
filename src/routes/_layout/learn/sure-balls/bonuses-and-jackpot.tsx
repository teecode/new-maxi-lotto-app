import { createFileRoute } from '@tanstack/react-router'
import { GuidePage } from '@/components/content/guide-page'
import { SURE_BALLS_BONUSES_GUIDE } from '@/content/sure-balls'

export const Route = createFileRoute('/_layout/learn/sure-balls/bonuses-and-jackpot')({
  component: RouteComponent,
})

function RouteComponent() {
  return <GuidePage guide={SURE_BALLS_BONUSES_GUIDE} id="sure-balls-bonuses" playProduct="sureballs" />
}
