import type { ContentSection, FaqEntry, GuideContent } from './types'

const SECTION_WHAT_IS: ContentSection = {
  id: 'what-is-sure-balls',
  heading: 'What is Sure Balls 6/48 on MaxiLotto?',
  blocks: [
    {
      type: 'p',
      text: 'In every Sure Balls round, 35 numbered balls are drawn one by one from a drum of 48 balls (1 to 48). Unlike traditional 5/90 draws where any match within five winning balls pays fixed odds, Sure Balls rewards speed: the earlier your 6th matching ball appears in the 35-ball draw, the higher your multiplier climbs — from 1x at position 35 all the way up to 10,000x at position 6.',
    },
    {
      type: 'terms',
      items: [
        { term: 'Draw format', text: '35 balls drawn from 48 (numbered 1 to 48) across 8 repeating colour groups.' },
        { term: 'Schedule', text: 'A new live round every 10 minutes daily between 05:00 and 24:00 WAT.' },
        { term: 'Stake per line', text: '₦50 minimum to ₦500 maximum per line in Nigerian Naira.' },
        { term: 'Top multiplier', text: '10,000x your line stake if all 6 of your numbers land in the first 6 balls drawn.' },
        { term: 'Maximum payout', text: '₦2,000,000 maximum standard payout per ticket (excluding Progressive Jackpot wins).' },
        { term: 'Progressive Jackpot', text: 'Every qualifying ticket from ₦200 receives a free 4–6 digit Jackpot code.' },
      ],
    },
  ],
}

const SECTION_HOW_TO_PLAY: ContentSection = {
  id: 'how-to-play-sure-balls',
  heading: 'How to play Sure Balls online step by step',
  blocks: [
    {
      type: 'steps',
      items: [
        '[Log in](/auth/login) or [create a free MaxiLotto account](/auth/signup) and fund your wallet via Instant Bank Transfer, Card or USSD (18+ only).',
        'Open [Sure Balls](/sure-balls) to view the live countdown for the current open 10-minute round, active paytable and Progressive Jackpot pool.',
        'Choose your market: pick 6 numbers from 1 to 48 for a straight line, select 7 to 10 numbers for a System Bet, choose one of the 8 Colour sets (6 balls), or add Side Bets (First/Last Ball Odd/Even, Over/Under, Colour or Exact Number).',
        'Set your stake per line (from ₦50 to ₦500) and review your total lines and potential payout on the bet slip.',
        'Place your ticket before the round locks (betting closes a few seconds before draw reveal). Tickets of ₦200 or more automatically receive a Progressive Jackpot code.',
        'Watch the 35-ball animated live broadcast on desktop, [mobile web, or the Android app](/download-app). Winning tickets settle straight into your Naira wallet for fast bank withdrawal.',
      ],
    },
  ],
}

const SECTION_SYSTEM_BETS: ContentSection = {
  id: 'system-bets',
  heading: 'System 7, 8, 9 and 10 multi-line bets',
  blocks: [
    {
      type: 'p',
      text: 'Picking more than 6 numbers activates a System Bet automatically. Every distinct 6-number combination inside your selection plays as its own ticket line, increasing your chance of completing 6 matches early — and letting multiple winning lines pay out on the same draw.',
    },
    {
      type: 'table',
      head: ['Numbers picked', 'Bet type', '6-ball lines generated', 'Cost at ₦50/line', 'Cost at ₦100/line'],
      rows: [
        ['6 numbers', 'Straight 6', '1 line', '₦50', '₦100'],
        ['7 numbers', 'System 7', '7 lines', '₦350', '₦700'],
        ['8 numbers', 'System 8', '28 lines', '₦1,400', '₦2,800'],
        ['9 numbers', 'System 9', '84 lines', '₦4,200', '₦8,400'],
        ['10 numbers', 'System 10', '210 lines', '₦10,500', '₦21,000'],
      ],
    },
    {
      type: 'note',
      text: 'If you hit 7 of your picked numbers in a System 7 ticket, all 7 combinations win according to the draw position of each combination’s 6th completed ball.',
    },
  ],
}

const SECTION_PAYTABLE: ContentSection = {
  id: 'paytable',
  heading: 'Sure Balls 6/48 paytable (positions 6 to 35)',
  blocks: [
    {
      type: 'p',
      text: 'Your 6-number line or 6-ball Colour bet pays according to the exact position (6th through 35th ball drawn) where your 6th matching number lands. Positions 6–15 (top prizes) and positions 34–35 (1x stake back) stay the same across every round; middle tiers (16–33) shown below reflect the standard live schedule.',
    },
    {
      type: 'table',
      head: ['6th-ball position', 'Standard multiplier', 'Return on ₦50 stake', 'Return on ₦100 stake'],
      rows: [
        ['Position 6', '10,000x', '₦500,000', '₦1,000,000'],
        ['Position 7', '7,500x', '₦375,000', '₦750,000'],
        ['Position 8', '5,000x', '₦250,000', '₦500,000'],
        ['Position 9', '2,500x', '₦125,000', '₦250,000'],
        ['Position 10', '1,000x', '₦50,000', '₦100,000'],
        ['Position 11', '500x', '₦25,000', '₦50,000'],
        ['Position 12', '300x', '₦15,000', '₦30,000'],
        ['Position 13', '200x', '₦10,000', '₦20,000'],
        ['Position 14', '150x', '₦7,500', '₦15,000'],
        ['Position 15', '100x', '₦5,000', '₦10,000'],
        ['Position 16', '80x', '₦4,000', '₦8,000'],
        ['Position 17', '65x', '₦3,250', '₦6,500'],
        ['Position 18', '50x', '₦2,500', '₦5,000'],
        ['Position 19', '40x', '₦2,000', '₦4,000'],
        ['Position 20', '30x', '₦1,500', '₦3,000'],
        ['Position 21', '22x', '₦1,100', '₦2,200'],
        ['Position 22', '17x', '₦850', '₦1,700'],
        ['Position 23', '13x', '₦650', '₦1,300'],
        ['Position 24', '10x', '₦500', '₦1,000'],
        ['Position 25', '8x', '₦400', '₦800'],
        ['Position 26', '6x', '₦300', '₦600'],
        ['Position 27', '5x', '₦250', '₦500'],
        ['Position 28', '4x', '₦200', '₦400'],
        ['Position 29', '3x', '₦150', '₦300'],
        ['Position 30', '2x', '₦100', '₦200'],
        ['Position 31', '2x', '₦100', '₦200'],
        ['Position 32', '1.5x', '₦75', '₦150'],
        ['Position 33', '1.5x', '₦75', '₦150'],
        ['Position 34', '1x', '₦50', '₦100'],
        ['Position 35', '1x', '₦50', '₦100'],
      ],
    },
    {
      type: 'note',
      text: 'Always check the live Paytable button on the Sure Balls play board before confirming a slip: every ticket locks in the exact paytable active for that round, and total standard payouts are capped at ₦2,000,000 per ticket.',
    },
  ],
}

const SECTION_COLOURS_AND_SIDE: ContentSection = {
  id: 'colours-and-side-bets',
  heading: '8 Colour sets and Side / Exact markets',
  blocks: [
    {
      type: 'p',
      text: 'Every ball from 1 to 48 belongs to one of 8 fixed colour groups of 6 balls each. Backing a Colour Bet plays all 6 balls of that colour as a full 6/48 line using the same position paytable and Bonus Clovers / Yellow Screen multipliers.',
    },
    {
      type: 'table',
      head: ['Colour', '6 assigned balls (1–48)'],
      rows: [
        ['1 — Red', '1, 9, 17, 25, 33, 41'],
        ['2 — Green', '2, 10, 18, 26, 34, 42'],
        ['3 — Blue', '3, 11, 19, 27, 35, 43'],
        ['4 — Purple', '4, 12, 20, 28, 36, 44'],
        ['5 — Brown', '5, 13, 21, 29, 37, 45'],
        ['6 — Yellow', '6, 14, 22, 30, 38, 46'],
        ['7 — Orange', '7, 15, 23, 31, 39, 47'],
        ['8 — Black', '8, 16, 24, 32, 40, 48'],
      ],
    },
    {
      type: 'p',
      text: 'In addition to 6-number and Colour bets, you can toggle quick Side Markets directly from the play slip (live multipliers are displayed beside each option on the board):',
    },
    {
      type: 'list',
      items: [
        'First Ball Odd / Even & First Ball Over / Under 24.5 — predicts whether the very first ball drawn (position 1) is odd/even or above/below 24.5 (standard 1.70x).',
        'Last Ball (35th) Odd / Even & Last Ball Over / Under 24.5 — settles on the 35th drawn ball (standard 1.70x).',
        'First 5 Balls Sum Over / Under 122.5 — totals the first 5 balls drawn against 122.5 (standard 1.70x).',
        'First 5 Balls More Odd / More Even — settles on whether the first 5 drawn balls contain more odd numbers or more even numbers (standard 1.70x).',
        'First Ball Colour & Last Ball (35th) Colour — pick any of the 8 colours for position 1 or position 35 (standard 6.80x).',
        'Exact First Ball Number & Exact Last Ball (35th) Number — predict the exact ball (1–48) drawn at position 1 or position 35 (standard 40.80x).',
      ],
    },
  ],
}

const SECTION_BONUSES: ContentSection = {
  id: 'bonus-features-and-jackpot',
  heading: 'Bonus Clovers, Yellow Screen, +5 Ball and Progressive Jackpot',
  blocks: [
    {
      type: 'p',
      text: 'Every Sure Balls round can boost standard 6-number and Colour wins through four built-in bonus mechanics:',
    },
    {
      type: 'terms',
      items: [
        {
          id: 'bonus-clovers',
          term: 'Bonus Clovers (2x / 3x)',
          text: 'Before balls are drawn, 2 Clover markers are placed on random positions between 6 and 35. If 1 of your 6 winning numbers lands on a Clover slot, your win doubles (2x); land 2 winning numbers on Clover slots to triple your win (3x).',
        },
        {
          id: 'yellow-screen',
          term: 'Yellow Screen (2x round)',
          text: 'Selected rounds trigger the golden Yellow Screen bonus overlay (~4% of rounds), doubling every winning 6-ball and Colour payout in that draw.',
        },
        {
          id: 'plus-5-ball',
          term: '+5 Ball Bonus (1x saver)',
          text: 'Occasionally triggered after ball 35 (~10% of rounds): 5 extra balls (positions 36–40) drop. If your 6th matching number arrives in positions 36–40, you get a 1x stake refund.',
        },
        {
          id: 'progressive-jackpot',
          term: 'Progressive Jackpot',
          text: 'The shared jackpot pool grows continuously from every qualifying round (seeding from ₦10,000 upward). Place a Sure Balls ticket of at least ₦200 to receive a free 4–6 digit Jackpot code; match the round’s winning code to claim the pool.',
        },
      ],
    },
  ],
}

const SECTION_DAILY_FREE_SHOT: ContentSection = {
  id: 'daily-free-shot',
  heading: 'Daily Free 6/48 Shot for logged-in players',
  blocks: [
    {
      type: 'p',
      text: 'Logged-in MaxiLotto customers receive one free 6/48 entry per day with zero real-money deduction. Pick 6 numbers (or let Quick Pick choose them) directly on the Sure Balls card to enter the next open round.',
    },
    {
      type: 'list',
      items: [
        'Winnings from a Daily Free Shot credit as bonus credit up to the configured Daily Free Shot win cap.',
        'Bonus winnings carry a light wagering rollover requirement on real-money stakes before moving to withdrawable payout balance.',
        'Cancelling or voiding a round automatically voids the free entry without affecting your cash balance.',
      ],
    },
  ],
}

const SECTION_FAIR_PLAY: ContentSection = {
  id: 'fair-play-and-results',
  heading: 'Live verification, round replay and fast wallet payouts',
  blocks: [
    {
      type: 'p',
      text: 'Each 10-minute draw is derived from a publicly verifiable randomness beacon and published immediately on completion. Open the Live & Past Draw Results explorer on [Sure Balls](/sure-balls#results) or browse [MaxiLotto Results](/results?tab=sure-balls) at any time to inspect the full 35-ball sequence, Clover slots, +5 Bonus balls, Jackpot code, Drand round proof, and replay any draw ball by ball.',
    },
    {
      type: 'p',
      text: 'MaxiLotto is operated by LukzerNet Nigeria Limited for adults aged 18 and over. Looking for classic Nigerian 5/90 draws instead? Visit [Play 5/90](/play), read the [How to Play 5/90 guide](/how-to-play) or [2 Sure Lotto guide](/2-sure-lotto).',
    },
  ],
}

const SURE_BALLS_FAQ: FaqEntry[] = [
  {
    question: 'What is Sure Balls 6/48 on MaxiLotto?',
    answer:
      'Sure Balls 6/48 is MaxiLotto’s fast live number game drawn every 10 minutes between 05:00 and 24:00 WAT. Out of 48 numbered balls (1–48), 35 are drawn live. Matching all 6 numbers of your ticket within those 35 balls wins a multiplier from 1x up to 10,000x depending on how early your 6th number lands.',
  },
  {
    question: 'How often do Sure Balls draws take place?',
    answer:
      'A new Sure Balls round runs every 10 minutes daily from 05:00 to midnight (WAT), giving players dozens of live draws every day on maxilotto.ng, the MaxiLotto Android app, and authorised MaxiLotto shops.',
  },
  {
    question: 'What are the minimum stake, maximum stake and max win on Sure Balls?',
    answer:
      'You can stake from ₦50 to ₦500 per line on Sure Balls. The top paytable multiplier is 10,000x (when all 6 numbers drop in the first 6 balls), with standard non-jackpot payouts capped at ₦2,000,000 per ticket.',
  },
  {
    question: 'How do System 7, System 8, System 9 and System 10 bets work?',
    answer:
      'Picking 7, 8, 9 or 10 numbers generates every 6-ball combination inside your selection: 7 lines for 7 numbers, 28 lines for 8 numbers, 84 lines for 9 numbers, and 210 lines for 10 numbers. Every combination whose 6 numbers drop in the 35 drawn balls pays separately.',
  },
  {
    question: 'How do Bonus Clovers, Yellow Screen and +5 Ball work?',
    answer:
      'Bonus Clovers mark two positions between 6 and 35 each round — matching 1 clover doubles your line payout (2x) and matching 2 clovers triples it (3x). Yellow Screen is a bonus round overlay that doubles all 6-ball and Colour wins. The +5 Ball bonus draws 5 extra balls (positions 36–40) on selected rounds and refunds 1x your stake if your 6th ball lands there.',
  },
  {
    question: 'How do I qualify for the Sure Balls Progressive Jackpot?',
    answer:
      'Any single Sure Balls ticket with a total stake of at least ₦200 automatically receives a free 4–6 digit Progressive Jackpot code printed on the slip and saved in My Tickets. If your ticket’s code matches the round’s winning Jackpot code, you win the shared jackpot pool.',
  },
  {
    question: 'What are Sure Balls Colour Bets and Side Markets?',
    answer:
      'Every ball from 1 to 48 belongs to one of 8 colours (Red, Green, Blue, Purple, Brown, Yellow, Orange, Black), with 6 balls per colour. A Colour Bet plays all 6 balls of that colour on the same position paytable as a straight 6-ball bet. Side Markets let you bet on the First Ball (pos 1) or Last Ball (pos 35) Odd/Even, Over/Under 24.5, Colour, Exact Number (1–48), or the First 5 Balls Sum (Over/Under 122.5) and More Odd/Even.',
  },
  {
    question: 'How are Sure Balls winnings paid out?',
    answer:
      'Winning online tickets settle automatically into your MaxiLotto Naira wallet shortly after the 35-ball draw completes, and you can withdraw directly to your Nigerian bank account.',
  },
]

const SURE_BALLS_DISCLAIMER =
  '18+ only. Play responsibly. Paytable multipliers, bonus triggers and side-market odds shown on the live Sure Balls play board govern each round; standard non-jackpot payouts are subject to a ₦2,000,000 per-ticket cap.'

/** Combined master guide (used for build-time AI reference llms-full.txt & full JSON-LD). */
export const SURE_BALLS_GUIDE: GuideContent = {
  title: 'Sure Balls 6/48',
  subtitle: 'Live fast-draw 6/48 game every 10 minutes — complete rules, paytable, system bets, side markets and bonuses',
  toc: true,
  intro:
    'Sure Balls 6/48 is MaxiLotto’s fast live number draw held every 10 minutes daily from 05:00 to 24:00 (WAT) in Nigeria. Pick 6 to 10 numbers from 1 to 48 (or play one of 8 Colour sets or Side Bets) and watch 35 balls drawn live on stage. When all 6 numbers of your line drop inside the 35 drawn balls, your payout depends on which draw position (6th to 35th) completes your line — paying up to 10,000 times your stake, plus Bonus Clovers (up to 3x), Yellow Screen (2x), +5 Ball stake-back, and a Progressive Jackpot for tickets from ₦200.',
  sections: [
    SECTION_WHAT_IS,
    SECTION_HOW_TO_PLAY,
    SECTION_SYSTEM_BETS,
    SECTION_PAYTABLE,
    SECTION_COLOURS_AND_SIDE,
    SECTION_BONUSES,
    SECTION_DAILY_FREE_SHOT,
    SECTION_FAIR_PLAY,
  ],
  faq: SURE_BALLS_FAQ,
  disclaimer: SURE_BALLS_DISCLAIMER,
}

/** Modular Learning Hub Sub-Pages (step-wise with non-overlapping FAQs) */
export const SURE_BALLS_OVERVIEW_GUIDE: GuideContent = {
  title: 'Step 1.1 · Sure Balls 6/48 Basics & How to Play',
  subtitle: 'How 35 of 48 balls are drawn every 10 minutes, placing your first ticket and verifying results',
  toc: true,
  intro:
    'Welcome to Lesson 1 of Sure Balls 6/48. Here you learn the core format, the 10-minute daily schedule (05:00–24:00 WAT), and the exact 6 steps from picking numbers to checking verifiable draw results.',
  sections: [SECTION_WHAT_IS, SECTION_HOW_TO_PLAY, SECTION_FAIR_PLAY],
  faq: [SURE_BALLS_FAQ[0], SURE_BALLS_FAQ[1], SURE_BALLS_FAQ[7]],
  disclaimer: SURE_BALLS_DISCLAIMER,
}

export const SURE_BALLS_PAYTABLE_GUIDE: GuideContent = {
  title: 'Step 1.2 · Paytable & System Bets (7–10)',
  subtitle: 'Full 30-position multipliers (10,000x down to 1x) and multi-line System 7–10 combinations',
  toc: true,
  intro:
    'Lesson 2 breaks down how your 6th matching ball determines your multiplier (positions 6 to 35) and how picking 7 to 10 balls automatically creates multiple 6-ball combinations on one ticket.',
  sections: [SECTION_SYSTEM_BETS, SECTION_PAYTABLE],
  faq: [SURE_BALLS_FAQ[2], SURE_BALLS_FAQ[3]],
  disclaimer: SURE_BALLS_DISCLAIMER,
}

export const SURE_BALLS_MARKETS_GUIDE: GuideContent = {
  title: 'Step 1.3 · 8 Colours & Side Markets',
  subtitle: 'Fixed 6-ball Colour groups, First/35th Ball predictions, sums and exact ball numbers',
  toc: true,
  intro:
    'Lesson 3 covers fast alternative ways to play Sure Balls beyond Straight 6 picks — including 8 repeating 6-ball Colour sets and instant First/Last Ball & Sum side markets.',
  sections: [SECTION_COLOURS_AND_SIDE],
  faq: [SURE_BALLS_FAQ[6]],
  disclaimer: SURE_BALLS_DISCLAIMER,
}

export const SURE_BALLS_BONUSES_GUIDE: GuideContent = {
  title: 'Step 1.4 · Clovers, Yellow Screen & Jackpot',
  subtitle: 'How Bonus Clovers (up to 3x), Yellow Screen (2x), +5 Ball saver and Progressive Jackpot work',
  toc: true,
  intro:
    'Lesson 4 explains the built-in Sure Balls boosters that can multiply your winnings or save late-landing lines: Bonus Clovers, Yellow Screen 2x golden draws, +5 Ball refunds, Daily Free 6/48 Shot and the Progressive Jackpot.',
  sections: [SECTION_BONUSES, SECTION_DAILY_FREE_SHOT],
  faq: [SURE_BALLS_FAQ[4], SURE_BALLS_FAQ[5]],
  disclaimer: SURE_BALLS_DISCLAIMER,
}
