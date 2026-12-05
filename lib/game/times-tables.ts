// Times tables learning: pure helpers shared by practice and progress views.
export type TableFact = { table:number; multiplier:number; expression:string; answer:number; division:boolean }
export function makeFact(table:number, multiplier:number, division=false):TableFact {
 if(!Number.isInteger(table)||table<2||table>12||!Number.isInteger(multiplier)||multiplier<1||multiplier>12) throw new Error('invalid_fact')
 return {table,multiplier,expression:division?`${table*multiplier} ÷ ${table}`:`${table} × ${multiplier}`,answer:division?multiplier:table*multiplier,division}
}
export function allFacts(table:number,division=false):TableFact[]{return Array.from({length:12},(_,i)=>makeFact(table,i+1,division))}
export function mastery(answers:{correct:boolean;ms:number}[]):number {
 if(answers.length===0)return 0
 const recent=answers.slice(-24),correct=recent.filter(a=>a.correct)
 const accuracy=correct.length/recent.length
 const speed=correct.length?correct.filter(a=>a.ms<=6000).length/correct.length:0
 const confidence=Math.min(1,recent.length/12)
 return Math.round(100*(accuracy*.8+speed*.2)*confidence)
}
export function nextFact(table:number, previous:readonly number[], division=false):TableFact {
 const options=Array.from({length:12},(_,i)=>i+1)
 const unseen=options.filter(n=>!previous.slice(-8).includes(n))
 const pool=unseen.length?unseen:options
 return makeFact(table,pool[Math.floor(Math.random()*pool.length)],division)
}

/** Creates a full four-answer tug-of-war round for a chosen 2–12 table.
 * Both solo and friend games use equivalent multiplication/division facts. */
export function generateTableQuestion(table: number | 'mixed', division = false, recentMultipliers: readonly number[] = []) {
  const chosenTable = table === 'mixed' ? 2 + Math.floor(Math.random() * 11) : table
  const fact = nextFact(chosenTable, recentMultipliers, division)
  const answer = fact.answer
  const choices = new Set<number>([answer])
  const neighbors = division
    ? [answer + 1, answer - 1, answer + 2, answer - 2, answer + 3, answer + 4, answer - 3]
    : [answer + chosenTable, answer - chosenTable, answer + 1, answer - 1, answer + 2 * chosenTable, answer - 2 * chosenTable, answer + 2]
  for (const value of neighbors) {
    if (value > 0) choices.add(value)
    if (choices.size >= 4) break
  }
  let candidate = answer + 1
  while (choices.size < 4) choices.add(candidate++)
  const options = [...choices].slice(0, 4)
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[options[i], options[j]] = [options[j], options[i]]
  }
  return {
    id: crypto.randomUUID(),
    expression: fact.expression,
    correctAnswer: answer,
    options,
    type: division ? 'division' as const : 'multiplication' as const,
  }
}

/** Recover the multiplier for mastery tracking from a displayed table question. */
export function multiplierFromTableExpression(table: number, expression: string, division = false): number | null {
  if (!Number.isInteger(table) || table < 2 || table > 12) return null
  const multiplication = expression.match(/^(\d+) × (\d+)$/)
  const quotient = expression.match(/^(\d+) ÷ (\d+)$/)
  const multiplier = division
    ? quotient && Number(quotient[2]) === table ? Number(quotient[1]) / table : null
    : multiplication && Number(multiplication[1]) === table ? Number(multiplication[2]) : null
  return multiplier !== null && Number.isInteger(multiplier) && multiplier >= 1 && multiplier <= 12 ? multiplier : null
}

/** Derive the actual table and multiplier from a completed game question.
 * Mixed games MUST credit the table that was asked, not a synthetic "mixed" table. */
export function tableFactFromExpression(expression: string, division: boolean): { table: number; multiplier: number } | null {
  const match = division
    ? expression.match(/^(\d+) ÷ (\d+)$/)
    : expression.match(/^(\d+) × (\d+)$/)
  if (!match) return null
  const table = Number(division ? match[2] : match[1])
  const multiplier = Number(division ? Number(match[1]) / table : match[2])
  if (!Number.isInteger(table) || table < 2 || table > 12 ||
      !Number.isInteger(multiplier) || multiplier < 1 || multiplier > 12) return null
  return { table, multiplier }
}
