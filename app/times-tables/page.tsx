'use client'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { GamePlayGate } from '@/components/account/game-play-gate'
import { allFacts, mastery, nextFact, type TableFact } from '@/lib/game/times-tables'
import { tablePlans, weakestTables, type TableAttempt } from '@/lib/game/times-tables-progress'
import { listChildren, useAccount, type Child } from '@/lib/account/account'
import { saveChildTimesTables, goalFromProgress, goalProgress, goalTableProgress, nextAssignedTable } from '@/lib/account/times-tables'
import { access, usePass, useSettings } from '@/lib/account/pass'

const STORAGE = 'tugbuddies:times-tables:v2:'
const TABLES = Array.from({ length: 11 }, (_, i) => i + 2)

function readLocal(profile: string): TableAttempt[] {
  try {
    const raw = window.localStorage.getItem(STORAGE + profile)
    const saved = JSON.parse(raw || '[]') as TableAttempt[]
    return Array.isArray(saved) ? saved.filter(a => Number.isInteger(a.table) && a.table >= 2 && a.table <= 12 && typeof a.at === 'number').slice(-1000) : []
  } catch { return [] }
}

function mergeAttempts(local: TableAttempt[], remote: TableAttempt[]): TableAttempt[] {
  const attempts = new Map<string, TableAttempt>()
  for (const a of [...remote, ...local]) {
    if (!Number.isInteger(a.table) || a.table < 2 || a.table > 12 || !Number.isFinite(a.at)) continue
    attempts.set([a.at, a.table, a.multiplier, Boolean(a.division), a.ms, a.correct].join(':'), a)
  }
  return [...attempts.values()].sort((a, b) => a.at - b.at).slice(-1000)
}

function remoteAttempts(child: Child): TableAttempt[] {
  const progress = child.progress as Child['progress'] & { times_tables?: TableAttempt[] }
  return Array.isArray(progress.times_tables) ? progress.times_tables : []
}

export default function TimesTablesPage() {
  const { user } = useAccount()
  const { pass } = usePass()
  const settings = useSettings()
  const premium = !settings?.pass_required || access(settings, pass).hasPass
  const [children, setChildren] = useState<Child[]>([])
  const [profile, setProfile] = useState('device')
  const [assignedTables, setAssignedTables] = useState<number[]>([])
  const [syncStatus, setSyncStatus] = useState('')
  const [table, setTable] = useState(2)
  const [division, setDivision] = useState(false)
  const [mode, setMode] = useState<'learn' | 'practice'>('learn')
  const [history, setHistory] = useState<TableAttempt[]>([])
  const [fact, setFact] = useState<TableFact>(() => nextFact(2, []))
  const [answer, setAnswer] = useState('')
  const [feedback, setFeedback] = useState('')
  const [started, setStarted] = useState(0)
  const saveQueue = useRef<Promise<void>>(Promise.resolve())

  useEffect(() => {
    setHistory(readLocal('device'))
    const selectedTable = Number(new URLSearchParams(window.location.search).get('table'))
    if (Number.isInteger(selectedTable) && selectedTable >= 2 && selectedTable <= 12) {
      setTable(selectedTable)
      setFact(nextFact(selectedTable, []))
    }
    setStarted(Date.now())
  }, [])
  useEffect(() => {
    if (!user) { setChildren([]); return }
    let active = true
    listChildren().then(data => {
      if (!active) return
      setChildren(data)
      // Links from the Parent Hub may pre-select only a child in this account.
      const requested = new URLSearchParams(window.location.search).get('child')
      const child = data.find(c => c.id === requested)
      if (child) {
        setProfile(child.id)
        const device = mergeAttempts(readLocal(child.id), readLocal('games:' + child.nickname.trim().toLowerCase()))
        setHistory(mergeAttempts(device, remoteAttempts(child)))
      }
    })
      .catch(() => { if (active) setSyncStatus('Could not load child profiles. Try again later.') })
    return () => { active = false }
  }, [user])

  const selectProfile = (id: string) => {
    setProfile(id)
    setAssignedTables([])
    setSyncStatus('')
    const child = children.find(c => c.id === id)
    const attempts = child
      ? mergeAttempts(mergeAttempts(readLocal(id), readLocal('games:' + child.nickname.trim().toLowerCase())), remoteAttempts(child))
      : readLocal('device')
    setHistory(attempts)
    setAnswer('')
    setFeedback('')
    setStarted(Date.now())
  }

  const choose = (value: number, useDivision = division, existing = history, inAssignedPractice = false) => {
    if (!inAssignedPractice) setAssignedTables([])
    setTable(value)
    setFact(nextFact(value, existing.filter(a => a.table === value && Boolean(a.division) === useDivision).map(a => a.multiplier), useDivision))
    setAnswer('')
    setFeedback('')
    setStarted(Date.now())
  }
  const changeMode = (value: 'learn' | 'practice') => { setMode(value); choose(table) }
  const toggleDivision = () => {
    const value = !division
    setDivision(value)
    choose(table, value)
  }

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!answer.trim() || feedback) return
    const correct = Number(answer) === fact.answer
    const attempt: TableAttempt = {
      table: fact.table, multiplier: fact.multiplier, division: fact.division,
      correct, ms: Math.max(0, Date.now() - started), at: Date.now(),
    }
    const updated = [...history, attempt].slice(-1000)
    setHistory(updated)
    try { window.localStorage.setItem(STORAGE + profile, JSON.stringify(updated)) }
    catch { setSyncStatus('Progress could not be saved on this device.') }
    if (profile !== 'device') {
      // Serialise writes so rapid answers cannot overwrite newer child progress.
      saveQueue.current = saveQueue.current.catch(() => undefined).then(async () => {
        try {
          await saveChildTimesTables(profile, updated)
          setSyncStatus('Saved to your family account')
        } catch {
          setSyncStatus('Offline or unable to sync. Results are saved on this device.')
        }
      })
    }
    setFeedback(correct ? 'Correct! Great work! 🎉' : 'Good try! ' + fact.expression + ' = ' + fact.answer)
  }

  const attempts = history.filter(a => a.table === table)
  const score = mastery(attempts)
  const plans = tablePlans(history)
  const suggested = weakestTables(history).filter(n => history.some(a => a.table === n))
  const selectedChild = children.find(c => c.id === profile)
  const activeGoal = selectedChild ? goalFromProgress(selectedChild.progress) : null
  const activeGoalProgress = activeGoal ? goalProgress(activeGoal, history) : 0
  const activeGoalCounts = activeGoal ? goalTableProgress(activeGoal, history) : {}
  const startAssignedPractice = () => {
    if (!activeGoal || Date.parse(activeGoal.due_at) <= Date.now()) return
    setAssignedTables(activeGoal.tables)
    setMode('practice')
    choose(activeGoal.tables[0], division, history, true)
  }
  const nextPracticeQuestion = () => {
    const inAssignedPractice = assignedTables.length > 0
    const nextTable = inAssignedPractice ? nextAssignedTable(assignedTables, fact.table) : table
    choose(nextTable, division, history, inAssignedPractice)
  }
  return (
    <main className="mx-auto max-w-3xl min-h-screen p-4 md:p-8 space-y-5">
      <Link href="/" className="text-sm underline">← Tug Buddies game menu</Link>
      <header className="space-y-1">
        <h1 className="text-3xl font-extrabold"><span className="text-green-600" aria-hidden="true">×</span> Times Tables Tug</h1>
        <p className="text-muted-foreground">Learn, practise and master your 2–12 times tables.</p>
        <p className="text-sm">Want the rope-pulling race? <Link href="/" className="font-semibold text-primary underline">Choose Times Tables Tug from Play Now →</Link></p>
      </header>
      {user && (
        <label className="block font-semibold">
          Practising as:
          <select className="ml-2 rounded-lg border p-2 bg-background" value={profile} onChange={e => selectProfile(e.target.value)}>
            <option value="device" disabled>Choose child profile</option>
            {children.map(child => <option key={child.id} value={child.id}>{child.nickname}</option>)}
          </select>
        </label>
      )}
      {user && profile === 'device' && <p className="text-xs text-muted-foreground">Select a child profile to save their learning to your family account.</p>}
      {syncStatus && <p role="status" className="text-sm text-muted-foreground">{syncStatus}</p>}
      {activeGoal && Date.parse(activeGoal.due_at) > Date.now() && (
        <section className="rounded-xl border-2 border-primary/30 p-4 space-y-1">
          <p className="font-bold">🎯 Your grown-up's weekly challenge</p>
          <p>Practise {activeGoal.tables.map(t => t + '×').join(', ')} by {new Date(activeGoal.due_at).toLocaleDateString('en-GB')}.</p>
          <p className="text-sm">{activeGoal.target} questions per table · {activeGoalProgress} of {activeGoal.target * activeGoal.tables.length} attempted</p>
          <div className="flex flex-wrap gap-2">
            {activeGoal.tables.map(t => (
              <span key={t} className="rounded-lg bg-secondary px-3 py-2 text-sm">
                <b>{t}×</b> {Math.min(activeGoal.target, activeGoalCounts[t] ?? 0)}/{activeGoal.target}
              </span>
            ))}
          </div>
          <Button variant="outline" onClick={startAssignedPractice}>Practise my assigned tables →</Button>
        </section>
      )}
      {user && !selectedChild ? (
        <p className="rounded-xl border p-4 text-sm">Select a child profile above to start practising with family play-time controls.</p>
      ) : (
      <GamePlayGate playerName={selectedChild?.nickname ?? 'Guest'}>
      <div className="grid grid-cols-4 sm:grid-cols-6 gap-2" aria-label="Choose a times table">
        {TABLES.map(n => <Button key={n} variant={table === n ? 'default' : 'outline'} onClick={() => choose(n)}>{n}×</Button>)}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant={mode === 'learn' ? 'default' : 'outline'} onClick={() => changeMode('learn')}>Learn</Button>
        <Button variant={mode === 'practice' ? 'default' : 'outline'} onClick={() => changeMode('practice')}>Practice</Button>
        <Button variant={division ? 'default' : 'outline'} onClick={toggleDivision}>Division facts: {division ? 'On' : 'Off'}</Button>
      </div>
      <section className="rounded-2xl border-2 border-border bg-card p-5 space-y-4">
        {mode === 'learn' ? (
          <>
            <h2 className="text-xl font-bold">The {table} {division ? 'division facts' : 'times table'}</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {allFacts(table, division).map(f => <div key={f.multiplier} className="rounded-xl bg-secondary p-3 text-center font-semibold">{f.expression} = {f.answer}</div>)}
            </div>
            <Button onClick={() => changeMode('practice')}>Ready to practise?</Button>
          </>
        ) : (
          <>
            <p className="text-sm font-semibold">
              {assignedTables.length > 0 ? `Assigned practice: ${assignedTables.map(t => t + '×').join(', ')} · ` : ''}
              Question · {table} {division ? 'division facts' : 'times table'}
            </p>
            <div className="text-4xl font-extrabold text-center py-4">{fact.expression} = ?</div>
            <form onSubmit={submit} className="flex gap-2">
              <input aria-label="Your answer" inputMode="numeric" type="number" min="0" className="w-full min-w-0 rounded-xl border-2 border-input bg-background p-3 text-xl" value={answer} onChange={e => setAnswer(e.target.value)} disabled={Boolean(feedback)} />
              <Button type="submit" disabled={Boolean(feedback) || !answer.trim()}>Check</Button>
            </form>
            {feedback && <div role="status" className="space-y-2"><p className="font-bold">{feedback}</p><Button onClick={nextPracticeQuestion}>Next question →</Button></div>}
          </>
        )}
      </section>
      <section className="rounded-xl border p-4 space-y-2">
        <h2 className="font-bold">Progress for the {table} times table</h2>
        <p>{attempts.length} attempts · {attempts.length ? Math.round(100 * attempts.filter(a => a.correct).length / attempts.length) : 0}% accuracy · {score}% mastery</p>
        <div className="h-3 bg-secondary rounded-full overflow-hidden"><div className="h-full bg-primary" style={{ width: score + '%' }} /></div>
        <p className="text-xs text-muted-foreground">Mastery considers accuracy, response speed and repeated practice. Progress is not an official assessment.</p>
      </section>
      {premium && (
        <section className="rounded-xl border p-4 space-y-2">
          <h2 className="font-bold">Your personalised practice plan</h2>
          {history.length ? <p>Suggested next: {suggested.join('×, ')}×. Focus on tables with the lowest mastery.</p> : <p>Try any times table to start building your personalised plan.</p>}
          <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
            {plans.map(p => <button key={p.table} onClick={() => { choose(p.table); setMode('practice') }} className="rounded-lg bg-secondary p-2 text-center"><b>{p.table}×</b><span className="block text-sm">{p.score}%</span></button>)}
          </div>
        </section>
      )}
      </GamePlayGate>
      )}
    </main>
  )
}
