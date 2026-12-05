'use client'

import { Suspense, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from 'recharts'
import { Button } from '@/components/ui/button'
import { WordReview } from '@/components/word/word-review'
import { listChildren, useAccount, type Child } from '@/lib/account/account'
import { gameKey, gameLabel, reportGameTabs } from '@/lib/game/game-catalog'
import { tableAttemptsForPlayer, tablePlans, type TableAttempt } from '@/lib/game/times-tables-progress'
import { access, usePass, useSettings } from '@/lib/account/pass'
import {
  clearPlayer,
  formatSeconds,
  getPlayers,
  subjectBreakdown,
  summarise,
  trend,
  wordsLearned,
  wordsToPractise,
  type PlayerRecord,
} from '@/lib/stats'

function formatDuration(ms: number) {
  const mins = Math.round(ms / 60000)
  if (mins < 1) return '<1 min'
  if (mins < 60) return `${mins} min`
  return `${Math.floor(mins / 60)}h ${mins % 60}m`
}

function ProgressPage() {
  const params = useSearchParams()
  const [players, setPlayers] = useState<PlayerRecord[]>([])
  const [children, setChildren] = useState<Child[]>([])
  const { user } = useAccount()
  const [selected, setSelected] = useState<string | null>(null)
  const [tab, setTab] = useState<string>('all')
  const [confirmClear, setConfirmClear] = useState(false)

  useEffect(() => {
    let active = true
    const local = getPlayers()
    const show = (list: PlayerRecord[]) => {
      if (!active) return
      setPlayers(list)
      const wanted = params.get('player')?.toLowerCase()
      setSelected(current =>
        list.find(p => p.name.toLowerCase() === (wanted || current?.toLowerCase()))?.name
        ?? list[0]?.name ?? null)
    }
    show(local)
    if (user) {
      listChildren().then(family => {
        if (!active) return
        setChildren(family)
        const combined = new Map(local.map(p => [p.name.toLowerCase(), p]))
        for (const child of family) {
          const key = child.nickname.toLowerCase()
          const existing = combined.get(key)
          const remote = (child.progress?.sessions ?? []) as PlayerRecord['sessions']
          const sessions = new Map<string, PlayerRecord['sessions'][number]>()
          for (const session of [...(existing?.sessions ?? []), ...remote]) if (session?.id) sessions.set(session.id, session)
          combined.set(key, {
            name: child.nickname, avatar: child.avatar,
            sessions: [...sessions.values()].sort((a, b) => a.startedAt - b.startedAt),
          })
        }
        show([...combined.values()])
      }).catch(() => { if (active) setChildren([]) })
    } else {
      setChildren([])
    }
    return () => { active = false }
  }, [params, user])

  const player = players.find(p => p.name === selected) ?? null
  const tabs = useMemo(() => reportGameTabs(players.flatMap(p => p.sessions)), [players])
  const linkedChild = children.find(c => c.nickname.toLowerCase() === selected?.toLowerCase())
  const remoteTables = (linkedChild?.progress as { times_tables?: TableAttempt[] } | undefined)?.times_tables ?? []
  const allTableAttempts = useMemo(
    () => selected ? tableAttemptsForPlayer(selected, linkedChild?.id, remoteTables) : [],
    // remoteTables is included to refresh when switching family profiles.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selected, linkedChild?.id, children],
  )
  // Without Buddies Pass (once charging is on), show only the last few days.
  const can = access(useSettings(), usePass().pass)
  const historyDays = can.historyDays
  const allForTab = useMemo(
    () => (player ? player.sessions.filter(s => tab === 'all' || gameKey(s) === tab) : []),
    [player, tab],
  )
  const sessions = useMemo(
    () => (historyDays === null ? allForTab : allForTab.filter(s => s.endedAt > Date.now() - historyDays * 864e5)),
    [allForTab, historyDays],
  )
  const hiddenGames = allForTab.length - sessions.length
  const tableAttempts = useMemo(
    () => historyDays === null ? allTableAttempts : allTableAttempts.filter(a => a.at > Date.now() - historyDays * 864e5),
    [allTableAttempts, historyDays],
  )
  const tableStats = useMemo(() => tablePlans(tableAttempts), [tableAttempts])
  const summary = useMemo(() => summarise(sessions), [sessions])
  const points = useMemo(() => trend(sessions).slice(-20), [sessions])
  const learned = useMemo(() => wordsLearned(sessions).slice(0, 30), [sessions])
  const practise = useMemo(() => wordsToPractise(sessions).slice(0, 15), [sessions])
  const subjects = useMemo(() => subjectBreakdown(sessions), [sessions])

  if (players.length === 0) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center p-6 text-center gap-4">
        <div className="text-6xl">📈</div>
        <h1 className="text-3xl font-bold">No games played yet</h1>
        <p className="text-muted-foreground max-w-sm">
          Play any game and your times, accuracy and words learned will appear here. Progress is saved on this device.
        </p>
        <Button asChild size="lg">
          <Link href="/">Play a game</Link>
        </Button>
      </main>
    )
  }

  const tiles = [
    { label: 'Games played', value: String(summary.games), sub: `${summary.wins} won` },
    { label: 'Accuracy', value: summary.answered ? `${Math.round(summary.accuracy * 100)}%` : '—', sub: `${summary.correct} of ${summary.answered} right` },
    { label: 'Average time', value: formatSeconds(summary.averageMs), sub: 'per correct answer' },
    { label: 'Fastest answer', value: formatSeconds(summary.fastestMs), sub: summary.fastestItem ? `“${summary.fastestItem}”` : '' },
    { label: 'Best streak', value: String(summary.bestStreak), sub: 'right in a row' },
    { label: 'Time played', value: formatDuration(summary.totalPlayMs), sub: '' },
  ]

  return (
    <main className="min-h-screen p-4 md:p-8 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-extrabold">📈 Progress</h1>
        <Button asChild variant="outline">
          <Link href="/">← Play</Link>
        </Button>
      </div>

      {/* Child picker */}
      <div className="flex flex-wrap gap-2 mb-4">
        {players.map(p => (
          <button
            key={p.name}
            onClick={() => {
              setSelected(p.name)
              setConfirmClear(false)
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-full border-2 font-semibold transition ${
              p.name === selected ? 'bg-primary text-primary-foreground border-primary' : 'bg-card border-border hover:border-primary/50'
            }`}
          >
            <span className="text-xl">{p.avatar}</span> {p.name}
          </button>
        ))}
      </div>

      {/* Game filter */}
      <div className="flex flex-wrap gap-2 mb-6">
        {tabs.map(t => (
          <button
            key={t.value}
            onClick={() => setTab(t.value)}
            className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition ${
              tab === t.value ? 'bg-secondary text-foreground ring-2 ring-primary' : 'bg-secondary/60 text-muted-foreground hover:text-foreground'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {hiddenGames > 0 && (
        <p className="text-center text-sm mb-4 bg-primary/10 text-primary font-semibold rounded-xl px-4 py-2">
          ⭐ Showing the last {historyDays} days. {hiddenGames} older {hiddenGames === 1 ? 'game is' : 'games are'} kept safe:{' '}
          older games are hidden.
        </p>
      )}

      {(tab === 'all' || tab === 'times-tables') && tableAttempts.length > 0 && (
        <section className="rounded-2xl border-2 border-border bg-card p-4 mb-6 space-y-3">
          <h2 className="text-xl font-bold"><span className="text-green-600">×</span> Times Tables learning &amp; practice</h2>
          <p className="text-sm text-muted-foreground">
            {tableAttempts.length} practice questions · {tableAttempts.filter(a => a.correct).length} right
            · {Math.round(100 * tableAttempts.filter(a => a.correct).length / tableAttempts.length)}% accuracy.
            Includes table practice and questions answered in Times Tables Tug.
          </p>
          <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
            {tableStats.map(t => (
              <div key={t.table} className="rounded-lg bg-secondary p-2 text-center">
                <p className="font-bold">{t.table}×</p>
                <p className="text-sm">{t.score}% mastery</p>
                <p className="text-xs">{t.attempts} attempts</p>
              </div>
            ))}
          </div>
        </section>
      )}
      {sessions.length === 0 ? (
        <p className="text-center text-muted-foreground py-8">
          {tab === 'times-tables' && tableAttempts.length > 0
            ? 'No completed Times Tables Tug matches yet. Practice results are shown above.'
            : 'No ' + (tab === 'all' ? '' : gameLabel(tab) + ' ') + 'games yet.'}
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-8">
            {tiles.map(t => (
              <div key={t.label} className="bg-card border-2 border-border rounded-2xl p-4">
                <p className="text-sm text-muted-foreground">{t.label}</p>
                <p className="text-3xl font-extrabold mt-1">{t.value}</p>
                {t.sub && <p className="text-xs text-muted-foreground mt-1 truncate">{t.sub}</p>}
              </div>
            ))}
          </div>

          {points.length >= 2 && (
            <div className="grid md:grid-cols-2 gap-4 mb-8">
              <TrendChart
                title="Average answer time (seconds)"
                hint="Lower is faster"
                data={points}
                dataKey="averageSeconds"
                unit="s"
              />
              <TrendChart title="Accuracy (%)" hint="Higher is better" data={points} dataKey="accuracy" unit="%" domain={[0, 100]} />
            </div>
          )}

          {subjects.length > 0 && (
            <div className="bg-card border-2 border-border rounded-2xl p-4 mb-8">
              <h2 className="text-xl font-bold mb-1">Quiz subjects</h2>
              <p className="text-sm text-muted-foreground mb-4">Share of questions answered correctly in each subject.</p>
              <ul className="space-y-3">
                {subjects.map((row, i) => {
                  const pct = Math.round(row.accuracy * 100)
                  const tag =
                    subjects.length > 1 && i === 0 && pct >= 60
                      ? { text: 'Strongest', cls: 'bg-green-100 text-green-800' }
                      : pct < 60 && row.answered >= 3
                        ? { text: 'Needs practice', cls: 'bg-amber-100 text-amber-800' }
                        : null
                  return (
                    <li key={row.subject}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="font-semibold">
                          {row.subject}
                          {tag && <span className={`ml-2 text-[11px] px-2 py-0.5 rounded-full ${tag.cls}`}>{tag.text}</span>}
                        </span>
                        <span className="text-muted-foreground">
                          {pct}% · {row.correct}/{row.answered}
                        </span>
                      </div>
                      <div className="h-2.5 bg-secondary rounded-full overflow-hidden">
                        <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}

          {(tab === 'all' || tab === 'word-tug' || tab === 'scramble') && (practise.length > 0 || learned.length > 0) && (
            <div className="grid md:grid-cols-2 gap-6 mb-8">
              <WordReview title="📚 Words to practise" items={practise.map(word => ({ word, tag: 'missed' as const }))} />
              <WordReview title="⭐ Words learned" items={learned.map(word => ({ word, tag: 'you' as const }))} />
            </div>
          )}

          <h2 className="text-xl font-bold mb-3">Recent games</h2>
          <div className="overflow-x-auto mb-8 border-2 border-border rounded-2xl">
            <table className="w-full text-sm">
              <thead className="bg-secondary/60 text-left">
                <tr>
                  <th className="p-3">When</th>
                  <th className="p-3">Game</th>
                  <th className="p-3">Result</th>
                  <th className="p-3 text-right">Accuracy</th>
                  <th className="p-3 text-right">Avg time</th>
                </tr>
              </thead>
              <tbody>
                {[...sessions]
                  .reverse()
                  .slice(0, 15)
                  .map(s => {
                    const sum = summarise([s])
                    return (
                      <tr key={s.id} className="border-t border-border">
                        <td className="p-3 whitespace-nowrap">
                          {new Date(s.endedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}{' '}
                          <span className="text-muted-foreground">
                            {new Date(s.endedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </td>
                        <td className="p-3">
                          {gameLabel(gameKey(s))}
                          <span className="block text-xs text-muted-foreground">{s.settings}</span>
                        </td>
                        <td className="p-3">{s.result === 'win' ? '🏆 Won' : 'Lost'}</td>
                        <td className="p-3 text-right">{sum.answered ? `${Math.round(sum.accuracy * 100)}%` : '—'}</td>
                        <td className="p-3 text-right">{formatSeconds(sum.averageMs)}</td>
                      </tr>
                    )
                  })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {player && (
        <div className="text-center pb-8">
          {confirmClear ? (
            <div className="inline-flex flex-wrap items-center justify-center gap-3">
              <span className="text-sm">Delete all of {player.name}&apos;s progress on this device?</span>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => {
                  clearPlayer(player.name)
                  const list = getPlayers()
                  setPlayers(list)
                  setSelected(list[0]?.name ?? null)
                  setConfirmClear(false)
                }}
              >
                Yes, delete
              </Button>
              <Button variant="outline" size="sm" onClick={() => setConfirmClear(false)}>
                Cancel
              </Button>
            </div>
          ) : (
            <button onClick={() => setConfirmClear(true)} className="text-sm text-muted-foreground hover:text-destructive underline-offset-4 hover:underline">
              Clear {player.name}&apos;s progress
            </button>
          )}
          <SavedWhere />
        </div>
      )}
    </main>
  )
}

function TrendChart({
  title,
  hint,
  data,
  dataKey,
  unit,
  domain,
}: {
  title: string
  hint: string
  data: ReturnType<typeof trend>
  dataKey: 'averageSeconds' | 'accuracy'
  unit: string
  domain?: [number, number]
}) {
  return (
    <div className="bg-card border-2 border-border rounded-2xl p-4">
      <p className="font-semibold">{title}</p>
      <p className="text-xs text-muted-foreground mb-2">{hint} · last {data.length} games</p>
      <div className="h-44">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} />
            <YAxis
              domain={domain ?? [0, 'auto']}
              tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
              tickLine={false}
              axisLine={false}
              width={44}
              tickFormatter={(v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1))}
            />
            <Tooltip
              formatter={(v: number) => [`${v}${unit}`, title.split(' (')[0]]}
              labelFormatter={(_, payload) => {
                const d = payload?.[0]?.payload?.date
                return d ? new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''
              }}
              contentStyle={{ borderRadius: 12, border: '1px solid var(--border)', background: 'var(--card)', color: 'var(--foreground)' }}
            />
            <Line
              type="monotone"
              dataKey={dataKey}
              stroke="var(--primary)"
              strokeWidth={2}
              dot={{ r: 4, fill: 'var(--primary)', stroke: 'var(--card)', strokeWidth: 2 }}
              activeDot={{ r: 6 }}
              connectNulls
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <ProgressPage />
    </Suspense>
  )
}

/** Offline edition: progress lives in this browser only. */
function SavedWhere() {
  return <p className="text-xs text-muted-foreground mt-3">Saved in this browser only. Nothing is sent anywhere.</p>
}
