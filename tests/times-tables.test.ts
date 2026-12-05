import {describe,it,expect,vi} from 'vitest'
import {makeFact,allFacts,mastery,nextFact,generateTableQuestion,multiplierFromTableExpression,tableFactFromExpression} from '@/lib/game/times-tables'
describe('Times Tables Tug',()=>{
 it('generates multiplication and related division facts',()=>{expect(makeFact(7,8)).toMatchObject({expression:'7 × 8',answer:56});expect(makeFact(7,8,true)).toMatchObject({expression:'56 ÷ 7',answer:8})})
 it('covers twelve facts for each table',()=>{expect(allFacts(12)).toHaveLength(12);expect(allFacts(2)[11].answer).toBe(24)})
 it('rejects out of range tables',()=>{expect(()=>makeFact(13,2)).toThrow()})
 it('requires repeated correct practice for mastery',()=>{expect(mastery([])).toBe(0);expect(mastery([{correct:true,ms:1000}])).toBeLessThan(20);expect(mastery(Array.from({length:12},()=>({correct:true,ms:2000})))).toBe(100)})
 it('returns valid practice facts',()=>{for(let i=0;i<20;i++){const f=nextFact(6,[1,2,3]);expect(f.table).toBe(6);expect(f.multiplier).toBeGreaterThanOrEqual(1);expect(f.multiplier).toBeLessThanOrEqual(12)}})
})

describe('Times Tables Tug: rope-game questions', () => {
 it('creates distinct, positive four-option multiplication facts for every 2–12 table', () => {
   for (let table = 2; table <= 12; table++) {
     for (let n = 0; n < 12; n++) {
       const q = generateTableQuestion(table)
       expect(q.options).toHaveLength(4)
       expect(new Set(q.options).size).toBe(4)
       expect(q.options.every(v => Number.isInteger(v) && v > 0)).toBe(true)
       expect(q.options).toContain(q.correctAnswer)
       expect(q.expression).toMatch(new RegExp('^' + table + ' × (?:[1-9]|1[0-2])$'))
       expect(multiplierFromTableExpression(table, q.expression)).not.toBeNull()
     }
   }
 })
 it('generates division facts using the chosen table as the divisor', () => {
   for (let table = 2; table <= 12; table++) {
     for (let n = 0; n < 12; n++) {
       const q = generateTableQuestion(table, true)
       expect(q.expression).toMatch(new RegExp('^(?:[0-9]+) ÷ ' + table + '$'))
       expect(q.options).toHaveLength(4)
       expect(new Set(q.options).size).toBe(4)
       expect(q.options).toContain(q.correctAnswer)
       expect(multiplierFromTableExpression(table, q.expression, true)).toBe(q.correctAnswer)
       expect(q.correctAnswer).toBeGreaterThanOrEqual(1)
       expect(q.correctAnswer).toBeLessThanOrEqual(12)
     }
   }
 })
 it('does not count expressions from another table', () => {
    expect(multiplierFromTableExpression(7, '8 × 6')).toBeNull()
    expect(multiplierFromTableExpression(7, '56 ÷ 8', true)).toBeNull()
    expect(multiplierFromTableExpression(7, '56 ÷ 7', true)).toBe(8)
    expect(multiplierFromTableExpression(7, '7 × 8')).toBe(8)
    expect(multiplierFromTableExpression(7, 'oops')).toBeNull()
 })
})

describe('Mixed Tables Tug 2–12', () => {
 it('uses every table across many independently generated rounds', () => {
   const tables = new Set<number>()
   for (let i = 0; i < 600; i++) {
     const q = generateTableQuestion('mixed')
     const fact = tableFactFromExpression(q.expression, false)
     expect(fact).not.toBeNull()
     tables.add(fact!.table)
     expect(fact!.table).toBeGreaterThanOrEqual(2)
     expect(fact!.table).toBeLessThanOrEqual(12)
     expect(q.correctAnswer).toBe(fact!.table * fact!.multiplier)
     expect(q.options).toHaveLength(4)
     expect(new Set(q.options).size).toBe(4)
     expect(q.options).toContain(q.correctAnswer)
   }
   expect([...tables].sort((a,b)=>a-b)).toEqual([2,3,4,5,6,7,8,9,10,11,12])
 })
 it('selects mixed-table endpoints from a uniform 2–12 range', () => {
   const random = vi.spyOn(Math, 'random')
   try {
     random.mockReturnValue(0)
     expect(tableFactFromExpression(generateTableQuestion('mixed').expression, false)?.table).toBe(2)
     random.mockReturnValue(0.999)
     expect(tableFactFromExpression(generateTableQuestion('mixed').expression, false)?.table).toBe(12)
   } finally {
     random.mockRestore()
   }
 })
 it('supports mixed related division with a different divisor each round', () => {
   for (let i = 0; i < 150; i++) {
     const q = generateTableQuestion('mixed', true)
     const fact = tableFactFromExpression(q.expression, true)
     expect(fact).not.toBeNull()
     expect(fact!.table).toBeGreaterThanOrEqual(2)
     expect(fact!.table).toBeLessThanOrEqual(12)
     expect(q.correctAnswer).toBe(fact!.multiplier)
     expect(q.options).toContain(q.correctAnswer)
     expect(new Set(q.options).size).toBe(4)
   }
 })
 it('rejects invalid or out-of-range progress expressions', () => {
   expect(tableFactFromExpression('13 × 7', false)).toBeNull()
   expect(tableFactFromExpression('7 × 13', false)).toBeNull()
   expect(tableFactFromExpression('15 ÷ 7', true)).toBeNull()
   expect(tableFactFromExpression('24 ÷ 2', true)).toEqual({table:2,multiplier:12})
   expect(tableFactFromExpression('7 × 8', false)).toEqual({table:7,multiplier:8})
 })
})
