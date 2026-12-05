import type { GuideContent } from './types'

// Deliberately names no other lotto brand: the legal position on naming competitors
// is still being confirmed. Talk about "other operators" or "a lotto shop" instead.
// (A version that named and compared brands is in git history, commit 2984564.)

export const LOTTO_GUIDE: GuideContent = {
  title: 'Lotto in Nigeria',
  subtitle: 'How 5/90 works, what the bet names mean, and playing online',
  toc: true,
  intro:
    'Lotto is one of the most popular games of chance in Nigeria, and almost every brand you will see at a lotto shop runs the same game underneath: 5/90 lotto. This guide explains how 5/90 works, what the common bet names mean, how results work, how playing online compares with buying from a lotto shop, and how to play 5/90 online with MaxiLotto.',
  sections: [
    {
      id: 'what-is-5-90-lotto',
      heading: 'What is 5/90 lotto?',
      blocks: [
        {
          type: 'p',
          text: 'In 5/90 lotto, five winning numbers are drawn from the numbers 1 to 90. You choose your own numbers, a bet type and a stake, and you win when your numbers match the draw the way your bet type requires. Many draws also publish five machine numbers next to the winning numbers — at MaxiLotto you can play those with a Machine bet, or cover both sets at once with Double Chance.',
        },
        {
          type: 'p',
          text: 'For complete line payout examples and the official 1-Direct to 5-Direct odds table, continue to Step 2.2: [Maxi Drive Rules & Official Odds](/how-to-play).',
        },
      ],
    },
    {
      id: 'lotto-shop-or-online',
      heading: 'Lotto shop vs playing online on MaxiLotto',
      blocks: [
        {
          type: 'table',
          head: ['', 'Buying at a lotto shop', 'Playing online on MaxiLotto'],
          rows: [
            ['The format', '5/90: five winning numbers from 1 to 90', 'The exact same 5/90 format across Nigeria'],
            ['Where you play', 'At an open retail shop', 'Online at maxilotto.ng, on the Android app, or in shops'],
            ['Your ticket', 'Paper slip you must keep safe', 'Stored safely in My Tickets with instant verification'],
            ['Winning payouts', 'Collected in cash from the shop', 'Credited straight to your MaxiLotto wallet for bank payout'],
          ],
        },
        {
          type: 'p',
          text: 'Shop owners who want to sell MaxiLotto can also [apply to become an agent](/become-an-agent).',
        },
      ],
    },
    {
      id: 'lotto-bet-types',
      heading: 'Common Nigerian 5/90 bet names',
      blocks: [
        {
          type: 'terms',
          items: [
            { term: '1 Direct', text: 'Pick 1 number; it must be the very first ball drawn (40x odds).' },
            { term: '2 Sure / NAP 2 / 2 Direct', text: 'Pick 2 numbers; both must drop in the 5 winning numbers (240x odds). Deep dive in Step 2.3: [2 Sure Guide](/2-sure-lotto).' },
            { term: '3–5 Direct', text: 'Pick 3, 4 or 5 numbers; all picked numbers must drop (up to 44,000x odds).' },
            { term: 'Perm / Banker / Against', text: 'Systematically cover multiple pairs from a pool of numbers. Calculate combinations on [2 Sure & Perm 2](/2-sure-lotto#perm-2).' },
          ],
        },
      ],
    },
    {
      id: 'lotto-results',
      heading: 'Checking official results & staying safe',
      blocks: [
        {
          type: 'p',
          text: "Every lotto operator draws and publishes its own results. MaxiLotto draws publish immediately on the [Results](/results) page, and today's open draw schedule is on [Today's Games](/games).",
        },
        {
          type: 'note',
          text: 'Every draw is random and independent — nobody can sell guaranteed "sure banker" or "fixed" numbers. Always play responsibly (18+ only).',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Is MaxiLotto connected to other lotto brands?',
      answer:
        'No. MaxiLotto is an independent Nigerian lotto brand operated by LukzerNet Nigeria Limited.',
    },
    {
      question: 'Is it the same 5/90 game whether I play online or at a shop?',
      answer:
        'Yes. You play numbers 1 to 90 using the same 2 Sure, Perm, Banker and Against rules — online simply saves your tickets automatically and pays wins straight to your wallet.',
    },
  ],
}
