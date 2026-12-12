import { createFileRoute, redirect } from '@tanstack/react-router'
import { APP_SECTION_ID } from '@/content/download-app'

/**
 * maxilotto.ng/get-app: a short address to share (SMS, posts, QR codes) that opens the home page at the
 * app download banner. Not a page of its own, so it is not in seo/site.ts and is never indexed.
 */
export const Route = createFileRoute('/get-app')({
  beforeLoad: () => {
    throw redirect({ to: '/', hash: APP_SECTION_ID, replace: true })
  },
})
