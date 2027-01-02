import { describe, expect, it } from 'vitest'
import type { BetType, BettingRulesConfig } from '@/types/game'
import { buildMarketGroups } from './accumulator-markets'

let id = 1
const bt = (code: string, napDescription: string, description: string, quickPlayCode: number, groupCode: string, nap = code): BetType => ({
  betTypeID: id++, code, nap, napDescription, description, quickPlayCode, groupCode, winFactor: 1.5,
  minimumNumberOfBalls: 1, maximumNumberOfBalls: 5, minimumStake: 50, maximumStake: 1000,
})

const firstHigh = [10, 20, 30, 40].map((n, i) => bt(`FB_HI_${n}`, 'First Ball High/Low', `First Ball > ${n}`, 1001 + i, 'HI_LO', 'FB_HI'))
const firstLow = [10, 20, 30, 40].map((n, i) => bt(`FB_LO_${n}`, 'First Ball High/Low', `First Ball < ${n}`, 1009 + i, 'HI_LO', 'FB_LO'))
const sums = [
  ...[100, 150, 200, 250].map((n, i) => bt(`SUM_HI_${n}`, 'Total Sum', `Sum > ${n}`, 5001 + i, 'SUM', 'SUM')),
  ...[100, 150, 200, 250].map((n, i) => bt(`SUM_LO_${n}`, 'Total Sum', `Sum < ${n}`, 5005 + i, 'SUM', 'SUM')),
]
const decades = ['1-9', '10-19', '20-29', '30-39', '40-49'].map((r, i) => bt(`F_DEC_${i}`, 'First Ball Decade', `First Ball ${r}`, 6001 + i, 'DEC', 'F_DEC'))
const oddEven = [
  bt('F_OE', 'Odd / Even', 'First Odd', 4005, 'OE'), bt('F_EV', 'Odd / Even', 'First Even', 4006, 'OE'),
  bt('L_OE', 'Odd / Even', 'Last Odd', 4007, 'OE'), bt('L_EV', 'Odd / Even', 'Last Even', 4008, 'OE'),
]
const sequence = [
  bt('SEQ_INC', 'Sequence', 'Strictly Increasing', 8001, 'SEQ', 'SEQ'),
  bt('SEQ_DEC', 'Sequence', 'Strictly Decreasing', 8002, 'SEQ', 'SEQ'),
  bt('SEQ_MIX', 'Sequence', 'Mixed Sequence', 8003, 'SEQ', 'SEQ'),
]
const fiveNinety = bt('PERM 2', 'Perm 2', 'Perm 2', 0, '')

const rules: BettingRulesConfig = {
  groups: [
    { groupId: 'FB_HI', maxSelections: 2, codes: [1001, 1002, 1003, 1004] },
    { groupId: 'FB_LO', maxSelections: 2, codes: [1009, 1010, 1011, 1012] },
    { groupId: 'SUM_HI', maxSelections: 1, codes: [5001, 5002, 5003, 5004] },
    { groupId: 'SUM_LO', maxSelections: 1, codes: [5005, 5006, 5007, 5008] },
    { groupId: 'OE_F', maxSelections: 1, codes: [4005, 4006] },
    { groupId: 'OE_L', maxSelections: 1, codes: [4007, 4008] },
  ],
}

const groups = buildMarketGroups([...firstLow, ...firstHigh, ...sums, ...decades, ...oddEven, ...sequence, fiveNinety], rules)
const group = (title: string) => groups.find((g) => g.title === title)!

describe('buildMarketGroups', () => {
  it('keeps only accumulator markets, one group per market', () => {
    expect(groups.map((g) => g.title)).toEqual(['First Ball High/Low', 'Total Sum', 'First Ball Decade', 'Odd / Even', 'Sequence'])
  })

  it('splits high/low into rows headed "Higher than" and "Lower than" with the number on each tile', () => {
    const rows = group('First Ball High/Low').rows
    expect(rows.map((r) => r.heading)).toEqual(['Higher than', 'Lower than'])
    expect(rows[0].choices.map((c) => c.label)).toEqual(['10', '20', '30', '40'])
    expect(rows[0].choices[2].fullLabel).toBe('First Ball > 30')
    expect(rows[0].compact).toBe(true)
  })

  it('uses the blocking-rule groups to split a market whose choices share one NAP', () => {
    const rows = group('Total Sum').rows
    expect(rows.map((r) => r.heading)).toEqual(['Sum higher than', 'Sum lower than'])
    expect(rows[1].choices.map((c) => c.label)).toEqual(['100', '150', '200', '250'])
  })

  it('gives a single-row market no row heading', () => {
    const rows = group('First Ball Decade').rows
    expect(rows).toHaveLength(1)
    expect(rows[0].heading).toBeNull()
    expect(rows[0].choices.map((c) => c.label)).toEqual(['1-9', '10-19', '20-29', '30-39', '40-49'])
  })

  it('leaves short rows as whole descriptions', () => {
    const rows = group('Odd / Even').rows
    expect(rows.map((r) => r.choices.map((c) => c.label))).toEqual([['First Even', 'First Odd'], ['Last Even', 'Last Odd']])
    expect(rows.every((r) => r.heading === null)).toBe(true)
    expect(group('Sequence').rows[0].choices.map((c) => c.label)).toEqual(['Strictly Decreasing', 'Strictly Increasing', 'Mixed Sequence'])
    expect(group('Sequence').rows[0].compact).toBe(false)
  })

  it('falls back to the NAP when there are no blocking rules', () => {
    const plain = buildMarketGroups([...firstHigh, ...firstLow])
    expect(plain[0].rows.map((r) => r.key)).toEqual(['FB_HI', 'FB_LO'])
  })

  it('returns nothing before the bet types arrive', () => {
    expect(buildMarketGroups(undefined, rules)).toEqual([])
  })
})
