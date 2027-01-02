export interface LearningSubtopic {
  id: string
  title: string
}

export interface LearningTopic {
  path: string
  stepNumber: string
  title: string
  summary: string
  badge?: string
  playProduct?: 'sureballs' | '590'
  subtopics?: LearningSubtopic[]
}

export interface LearningCategory {
  id: string
  stepLabel: string
  title: string
  badge?: string
  description: string
  defaultOpen?: boolean
  topics: LearningTopic[]
}

export const LEARNING_CATEGORIES: LearningCategory[] = [
  {
    id: 'sure-balls',
    stepLabel: 'Path 1',
    title: 'Step 1 · Sure Balls 6/48',
    badge: 'Live 10m',
    description: 'Start from the basics and work step-by-step through payouts, colours, side markets and jackpots.',
    defaultOpen: true,
    topics: [
      {
        path: '/learn/sure-balls',
        stepNumber: '1.1',
        title: 'Basics & How to Play 6/48',
        badge: 'Start',
        summary: 'How 35 of 48 balls are drawn every 10 minutes, placing your first ticket and checking drand results.',
        playProduct: 'sureballs',
        subtopics: [
          { id: 'what-is-sure-balls', title: 'What is Sure Balls 6/48?' },
          { id: 'how-to-play-sure-balls', title: 'How to play step by step' },
          { id: 'fair-play-and-results', title: 'Verification, replays & payouts' },
        ],
      },
      {
        path: '/learn/sure-balls/paytable-and-systems',
        stepNumber: '1.2',
        title: 'Paytable & System Bets (7–10)',
        summary: 'All 30 draw position multipliers (10,000x down to 1x) and System 7–10 combination tables.',
        playProduct: 'sureballs',
        subtopics: [
          { id: 'system-bets', title: 'System 7, 8, 9 & 10 tables' },
          { id: 'paytable', title: 'Full 35-ball paytable (6–35)' },
        ],
      },
      {
        path: '/learn/sure-balls/markets-and-colours',
        stepNumber: '1.3',
        title: '8 Colours & Side Markets',
        summary: 'Fixed 6-ball Colour sets, First/Last Ball Odd/Even, Over/Under, Sums and Exact Ball numbers.',
        playProduct: 'sureballs',
        subtopics: [
          { id: 'colours-and-side-bets', title: '8 Colours & Side markets' },
        ],
      },
      {
        path: '/learn/sure-balls/bonuses-and-jackpot',
        stepNumber: '1.4',
        title: 'Clovers, Yellow Screen & Jackpot',
        badge: 'Bonuses',
        summary: 'Bonus Clovers (2x/3x), Yellow Screen (2x), +5 Ball 1x saver, Progressive Jackpot & Daily Free Shot.',
        playProduct: 'sureballs',
        subtopics: [
          { id: 'bonus-clovers', title: 'Bonus Clovers (2x / 3x)' },
          { id: 'yellow-screen', title: 'Yellow Screen (2x round)' },
          { id: 'plus-5-ball', title: '+5 Ball Bonus (1x saver)' },
          { id: 'progressive-jackpot', title: 'Progressive Jackpot' },
          { id: 'daily-free-shot', title: 'Daily Free 6/48 Shot' },
        ],
      },
    ],
  },
  {
    id: 'classic-590',
    stepLabel: 'Path 2',
    title: 'Step 2 · Classic 5/90 Lotto',
    description: 'Understand Nigerian 5/90 terms, then review official odds and strategy for 2 Sure, Perm and Banker.',
    defaultOpen: true,
    topics: [
      {
        path: '/lotto-in-nigeria',
        stepNumber: '2.1',
        title: '5/90 Basics & Shop vs Online',
        summary: 'How Nigerian 5/90 works, common lotto shop terms, and what changes when you play on MaxiLotto.',
        playProduct: '590',
        subtopics: [
          { id: 'what-is-5-90-lotto', title: 'What is 5/90 lotto?' },
          { id: 'lotto-shop-or-online', title: 'Shop vs online comparison' },
          { id: 'lotto-bet-types', title: 'Bet names glossary' },
          { id: 'lotto-results', title: 'Checking results & fair play' },
        ],
      },
      {
        path: '/how-to-play',
        stepNumber: '2.2',
        title: 'Maxi Drive: Official Odds & Rules',
        summary: 'Step-by-step 5/90 ticket guide, Normal vs Machine, Double Chance, Direct odds & Accumulators.',
        playProduct: '590',
        subtopics: [
          { id: 'get-started', title: '7 Easy Steps' },
          { id: 'single-bet', title: 'Single vs Accumulator bets' },
          { id: 'odds-and-payouts', title: 'Official Direct Odds' },
          { id: 'double-chance', title: 'Double Chance' },
          { id: 'accumulator-rules', title: 'Accumulator Blocking Rules' },
        ],
      },
      {
        path: '/2-sure-lotto',
        stepNumber: '2.3',
        title: '2 Sure, Perm 2 & Banker Strategy',
        summary: 'Deep dive into 2 Sure (240x), interactive Perm 2 line calculator, Banker pairs and true probabilities.',
        playProduct: '590',
        subtopics: [
          { id: 'what-is-2-sure', title: 'How 2 Sure works' },
          { id: 'perm-2', title: 'Perm 2 line table & calculator' },
          { id: 'banker', title: 'Banker pairings' },
          { id: 'chances', title: 'Real probabilities' },
        ],
      },
    ],
  },
  {
    id: 'wallets-and-safety',
    stepLabel: 'Path 3',
    title: 'Step 3 · Wallets, Promos & Help',
    description: 'Bonuses, bank withdrawals, Android app installation, responsible gaming and FAQs.',
    defaultOpen: false,
    topics: [
      {
        path: '/promotions',
        stepNumber: '3.1',
        title: 'Deposit Bonuses & Referrals',
        summary: 'First deposit offer, subsequent bonuses, Ambassador & Shop Agent commissions.',
        subtopics: [
          { id: 'deposit-bonus', title: 'Deposit bonus tiers' },
          { id: 'ambassador', title: 'Ambassador referrals' },
          { id: 'agent-commission', title: 'Shop agent commission' },
        ],
      },
      {
        path: '/withdrawal-policy',
        stepNumber: '3.2',
        title: 'Withdrawals & KYC Policy',
        summary: 'Bank transfer timelines, KYC verification documents and withdrawal limits.',
      },
      {
        path: '/download-app',
        stepNumber: '3.3',
        title: 'Download Android App (APK)',
        summary: 'Install the official MaxiLotto Android APK safely from maxilotto.ng.',
        subtopics: [
          { id: 'what-you-can-do', title: 'App features' },
          { id: 'install-on-android', title: 'Install steps' },
        ],
      },
      {
        path: '/responsible-gambling',
        stepNumber: '3.4',
        title: 'Responsible Gaming (18+)',
        summary: 'Play safely with budgets, self-exclusion limits and free support helplines.',
      },
      {
        path: '/faq',
        stepNumber: '3.5',
        title: 'Maxi Ask (General FAQ)',
        summary: 'Quick answers on funding, tickets, Double Chance, KYC and payouts.',
        playProduct: '590',
      },
    ],
  },
]

const normalizeRoute = (p: string) => {
  const cleaned = p.replace(/\/+$/, '').toLowerCase()
  return cleaned === '' ? '/' : cleaned
}

export function findLearningContext(pathname: string): {
  currentCategory: LearningCategory | null
  currentTopic: LearningTopic | null
  prevTopic: LearningTopic | null
  nextTopic: LearningTopic | null
  lessonIndex: number
  categoryTotal: number
} {
  const target = normalizeRoute(pathname)
  const ordered = LEARNING_CATEGORIES.flatMap((cat) =>
    cat.topics.map((topic, idx) => ({
      cat,
      topic,
      lessonIndex: idx + 1,
      categoryTotal: cat.topics.length,
    })),
  )
  const index = ordered.findIndex(({ topic }) => normalizeRoute(topic.path) === target)
  if (index === -1) {
    return {
      currentCategory: null,
      currentTopic: null,
      prevTopic: null,
      nextTopic: null,
      lessonIndex: 0,
      categoryTotal: 0,
    }
  }
  return {
    currentCategory: ordered[index].cat,
    currentTopic: ordered[index].topic,
    prevTopic: index > 0 ? ordered[index - 1].topic : null,
    nextTopic: index < ordered.length - 1 ? ordered[index + 1].topic : null,
    lessonIndex: ordered[index].lessonIndex,
    categoryTotal: ordered[index].categoryTotal,
  }
}
