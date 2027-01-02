import type { BetType, BettingRulesConfig } from '@/types/game'

/** The accumulator markets the site offers, by group code. */
export const ACCUMULATOR_GROUP_CODES = [
  'HI_LO', 'COMP', 'SUM', 'OE', 'DEC', 'PRIME_F', 'PRIME_L', 'SQR_F', 'SQR_L', 'SEQ', 'SUM_OE', 'MOD3_F',
] as const

export interface MarketChoice {
  betType: BetType
  /** What the tile says: the whole description, or only the part after the row's heading ("30" under "Higher than") */
  label: string
  /** The whole description, for screen readers and tooltips */
  fullLabel: string
}

export interface MarketRow {
  key: string
  /** Shown above the row when its choices share words ("Higher than"); null when the tiles say it all */
  heading: string | null
  /** Short tiles fit many to a row */
  compact: boolean
  choices: MarketChoice[]
}

export interface MarketGroup {
  title: string
  groupCode: string
  rows: MarketRow[]
}

const words = (text: string) => text.trim().split(/\s+/)

/** The words every description starts with. */
function sharedStart(descriptions: string[]) {
  const split = descriptions.map(words)
  const shortest = Math.min(...split.map((w) => w.length))
  let n = 0
  while (n < shortest - 1 && split.every((w) => w[n].toLowerCase() === split[0][n].toLowerCase())) n++
  return split[0].slice(0, n)
}

const comparison: Record<string, string> = { '>': 'Higher than', '<': 'Lower than' }

/** The row heading once the words already in the group title are dropped ("First Ball >" in "First Ball High/Low" → "Higher than"). */
function rowHeading(prefix: string[], groupTitle: string) {
  const title = words(groupTitle).map((w) => w.toLowerCase())
  let i = 0
  while (i < prefix.length && prefix[i].toLowerCase() === title[i]) i++
  const rest = prefix.slice(i)
  if (!rest.length) return null
  const last = rest[rest.length - 1]
  if (comparison[last]) rest[rest.length - 1] = rest.length === 1 ? comparison[last] : comparison[last].toLowerCase()
  return rest.join(' ')
}

/**
 * Groups the accumulator bet types the way the page shows them: one group per market (its NapDescription), and inside
 * it one row per set of choices that limit each other (a blocking-rule group, else the NAP). A row of four or more
 * choices that start with the same words shows those words once as its heading and only the rest on each tile.
 */
export function buildMarketGroups(betTypes: BetType[] | undefined, rules?: BettingRulesConfig | null): MarketGroup[] {
  if (!betTypes) return []
  const relevant = betTypes.filter((bt) => (ACCUMULATOR_GROUP_CODES as readonly string[]).includes(bt.groupCode))

  const ruleOf = (bt: BetType) => rules?.groups?.find((g) => g.codes.includes(bt.quickPlayCode))

  const groups = new Map<string, BetType[]>()
  for (const bt of relevant) {
    const title = bt.napDescription || bt.nap || 'Other'
    if (!groups.has(title)) groups.set(title, [])
    groups.get(title)!.push(bt)
  }

  return [...groups.entries()].map(([title, items]) => {
    const sorted = [...items].sort((a, b) => a.code.localeCompare(b.code))
    const rows = new Map<string, BetType[]>()
    for (const bt of sorted) {
      const key = ruleOf(bt)?.groupId ?? bt.nap ?? bt.code
      if (!rows.has(key)) rows.set(key, [])
      rows.get(key)!.push(bt)
    }

    const builtRows: MarketRow[] = [...rows.entries()].map(([key, rowItems]) => {
      const descriptions = rowItems.map((bt) => bt.description || bt.code.replace(/_/g, ' '))
      const prefix = rowItems.length >= 4 ? sharedStart(descriptions) : []
      const choices = rowItems.map((bt, i) => ({
        betType: bt,
        fullLabel: descriptions[i],
        label: prefix.length ? words(descriptions[i]).slice(prefix.length).join(' ') : descriptions[i],
      }))
      return {
        key,
        heading: prefix.length ? rowHeading(prefix, title) : null,
        compact: choices.every((c) => c.label.length <= 7),
        choices,
      }
    })

    // A single row needs no heading of its own: the group title says it
    if (builtRows.length === 1) builtRows[0].heading = null

    return { title, groupCode: sorted[0]?.groupCode ?? '', rows: builtRows }
  })
}
