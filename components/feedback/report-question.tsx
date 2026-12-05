'use client'

import { useState } from 'react'
import type { ReportReason } from '@/lib/feedback'

const REASONS: { id: ReportReason; label: string }[] = [
  { id: 'wrong', label: 'The answer is wrong' },
  { id: 'confusing', label: 'It was confusing' },
  { id: 'too-hard', label: 'Much too hard' },
]

/** A small "something wrong with this question?" link. Children only tap a reason — no typing. */
export function ReportQuestion({ onReport }: { onReport: (reason: ReportReason) => void }) {
  const [state, setState] = useState<'closed' | 'open' | 'sent'>('closed')
  if (state === 'sent') return <p className="text-xs text-muted-foreground mt-2">Thanks! A grown-up will check this question.</p>
  if (state === 'closed')
    return (
      <button type="button" onClick={() => setState('open')} className="text-xs text-muted-foreground hover:underline mt-2">
        🚩 Something wrong with this question?
      </button>
    )
  return (
    <div className="flex flex-wrap justify-center gap-2 mt-2">
      {REASONS.map(r => (
        <button
          key={r.id}
          type="button"
          onClick={() => {
            onReport(r.id)
            setState('sent')
          }}
          className="rounded-full border-2 border-border bg-card px-3 py-1 text-xs font-semibold hover:border-primary"
        >
          {r.label}
        </button>
      ))}
      <button type="button" onClick={() => setState('closed')} className="text-xs text-muted-foreground px-2">
        Cancel
      </button>
    </div>
  )
}
