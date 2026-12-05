export interface LearningSubtopic {
  id: string
  title: string
}

export interface LearningTopic {
  path: string
  title: string
  summary: string
  badge?: string
  playProduct?: 'sureballs' | '590'
  subtopics?: LearningSubtopic[]
}

export interface LearningCategory {
  id: string
  title: string
  badge?: string
  description: string
  defaultOpen?: boolean
  topics: LearningTopic[]
}

export const LEARNING_CATEGORIES: LearningCategory[] = [
  {
    id: 'getting-started',
    title: 'Getting Started',
    description: 'New to MaxiLotto? Start here with Nigerian lotto basics and top questions.',
    defaultOpen: true,
    topics: [
      {
        path: '/learn',
        title: 'Learning Hub Overview',
        summary: 'Browse all MaxiLotto game guides, rules, payout tables and tutorials by topic.',
        playProduct: 'sureballs',
      },
      {
        path: '/lotto-in-nigeria',
        title: 'Lotto in Nigeria Guide',
        summary: 'Plain-English guide to Nigerian 5/90 terms, results and online vs shop play.',
        playProduct: '590',
        subtopics: [
          { id: 'what-is-5-90-lotto', title: 'What is 5/90 lotto?' },
          { id: 'one-game-many-brands', title: 'One game, many brands' },
          { id: 'lotto-shop-or-online', title: 'Shop vs online play' },
          { id: 'lotto-bet-types', title: '2 Sure, NAP, Perm & Banker' },
          { id: 'lotto-results', title: 'Checking lotto results' },
        ],
      },
      {
        path: '/faq',
        title: 'Maxi Ask (FAQ)',
        summary: 'Quick answers on funding, tickets, Double Chance, KYC and withdrawals.',
        playProduct: '590',
      },
    ],
  },
  {
    id: 'sure-balls',
    title: 'Sure Balls 6/48',
    badge: 'Live 6/48',
    description: 'Complete modular guides for our 10-minute live 35/48 fast-draw game.',
    defaultOpen: true,
    topics: [
      {
        path: '/learn/sure-balls',
        title: 'Overview & How to Play 6/48',
        badge: 'Start',
        summary: '35 balls drawn from 48 every 10 minutes — step-by-step betting & drand verification.',
        playProduct: 'sureballs',
        subtopics: [
          { id: 'what-is-sure-balls', title: 'What is Sure Balls 6/48?' },
          { id: 'how-to-play-sure-balls', title: 'How to play step by step' },
          { id: 'fair-play-and-results', title: 'Verification, replays & payouts' },
        ],
      },
      {
        path: '/learn/sure-balls/paytable-and-systems',
        title: 'Paytable & System Bets (7–10)',
        summary: 'Full 30-position multipliers (10,000x to 1x) and System 7–10 line combinations.',
        playProduct: 'sureballs',
        subtopics: [
          { id: 'system-bets', title: 'System 7, 8, 9 & 10 tables' },
          { id: 'paytable', title: 'Full 35-ball paytable (6–35)' },
        ],
      },
      {
        path: '/learn/sure-balls/markets-and-colours',
        title: '8 Colours & Side Markets',
        summary: 'Fixed 6-ball Colour groups, Odd/Even, Over/Under, Sums & Exact Ball picks.',
        playProduct: 'sureballs',
        subtopics: [
          { id: 'colours-and-side-bets', title: '8 Colours & Side markets' },
        ],
      },
      {
        path: '/learn/sure-balls/bonuses-and-jackpot',
        title: 'Clovers, Yellow Screen & Jackpot',
        badge: 'Bonus',
        summary: 'Bonus Clovers (2x/3x), Yellow Screen (2x), +5 Ball saver, Jackpot & Daily Free Shot.',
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
    title: 'Classic 5/90 Lotto',
    description: 'Rules, payout examples, Perm calculator and odds for daily 5/90 draws.',
    defaultOpen: true,
    topics: [
      {
        path: '/how-to-play',
        title: 'Maxi Drive — Rules, Single Bets & Odds',
        summary: 'Single Bets, Directs, Perm, Double Chance and Accumulator rules with visual examples.',
        playProduct: '590',
        subtopics: [
          { id: 'get-started', title: '7 Easy Steps' },
          { id: 'single-bet', title: 'Single Bets' },
          { id: 'double-chance', title: 'Double Chance' },
          { id: 'odds-and-payouts', title: 'Official Odds Table' },
          { id: 'accumulator-rules', title: 'Accumulator Blocking Rules' },
        ],
      },
      {
        path: '/2-sure-lotto',
        title: '2 Sure (NAP 2), Perm & Banker',
        summary: 'How 2 Sure works at 240x odds, plus interactive Perm 2 calculator & Banker.',
        playProduct: '590',
        subtopics: [
          { id: 'what-is-2-sure', title: 'What is 2 Sure?' },
          { id: 'how-to-play-2-sure', title: 'How to play 2 Sure' },
          { id: 'perm-2', title: 'Perm 2 & Calculator' },
          { id: 'banker', title: 'Banker bets' },
          { id: 'machine-and-double-chance', title: 'Machine & Double Chance' },
          { id: 'chances', title: 'Real probabilities' },
        ],
      },
    ],
  },
  {
    id: 'wallets-and-safety',
    title: 'Bonuses, App & Safety',
    description: 'Deposit promotions, Android APK installation, withdrawals and safe play.',
    defaultOpen: false,
    topics: [
      {
        path: '/promotions',
        title: 'Deposit Bonuses & Referrals',
        summary: 'First deposit offer, subsequent bonuses, Ambassador & Agent commission.',
        subtopics: [
          { id: 'deposit-bonus', title: 'Deposit bonus tiers' },
          { id: 'ambassador', title: 'Ambassador referrals' },
          { id: 'agent-commission', title: 'Shop agent commission' },
        ],
      },
      {
        path: '/download-app',
        title: 'Download Android App',
        summary: 'Install the official MaxiLotto Android APK safely from maxilotto.ng.',
        subtopics: [
          { id: 'what-you-can-do', title: 'App features' },
          { id: 'install-on-android', title: 'Install steps' },
        ],
      },
      {
        path: '/withdrawal-policy',
        title: 'Withdrawal & KYC Policy',
        summary: 'How wallet withdrawals, identity checks and processing times work.',
      },
      {
        path: '/responsible-gambling',
        title: 'Responsible Gaming (18+)',
        summary: 'Play safely with budgets, self-limits and support resources.',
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
} {
  const target = normalizeRoute(pathname)
  const ordered = LEARNING_CATEGORIES.flatMap((cat) =>
    cat.topics.map((topic) => ({ cat, topic })),
  )
  const index = ordered.findIndex(({ topic }) => normalizeRoute(topic.path) === target)
  if (index === -1) {
    return { currentCategory: null, currentTopic: null, prevTopic: null, nextTopic: null }
  }
  return {
    currentCategory: ordered[index].cat,
    currentTopic: ordered[index].topic,
    prevTopic: index > 0 ? ordered[index - 1].topic : null,
    nextTopic: index < ordered.length - 1 ? ordered[index + 1].topic : null,
  }
}
