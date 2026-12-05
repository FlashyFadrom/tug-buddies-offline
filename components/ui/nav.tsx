'use client'

import { ArrowLeft, ArrowRight } from 'lucide-react'

/** A clear "← Back" pill for the top-left of a screen. */
export function BackButton({ onClick, label = 'Back', className = '' }: { onClick: () => void; label?: string; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-2 h-11 pl-3 pr-4 rounded-full bg-card border-2 border-border font-bold text-base shadow-sm hover:border-primary hover:text-primary active:scale-95 transition ${className}`}
    >
      <ArrowLeft className="size-5" aria-hidden />
      {label}
    </button>
  )
}

/** Top row of a screen: back button on the left. */
export function TopBar({ onBack, label }: { onBack: () => void; label?: string }) {
  return (
    <div className="w-full flex justify-start mb-4">
      <BackButton onClick={onBack} label={label} />
    </div>
  )
}

/** "Step 2 of 3" with progress dots, for the multi-step settings screens. */
export function StepProgress({ count, index }: { count: number; index: number }) {
  return (
    <div className="flex flex-col items-center gap-2 mt-3" aria-label={`Step ${index + 1} of ${count}`}>
      <div className="flex justify-center gap-2">
        {Array.from({ length: count }, (_, k) => (
          <div
            key={k}
            className={`h-2.5 rounded-full transition-all ${k === index ? 'w-8 bg-primary' : k < index ? 'w-2.5 bg-primary/60' : 'w-2.5 bg-secondary'}`}
          />
        ))}
      </div>
      <p className="text-sm font-semibold text-muted-foreground">
        Step {index + 1} of {count}
      </p>
    </div>
  )
}

/**
 * Back / Next buttons for the settings steps. They stay stuck to the bottom of the screen on
 * phones, so the child never has to hunt for them below a long list.
 */
export function StepFooter({
  onBack,
  onNext,
  nextLabel = 'Next',
  backLabel = 'Back',
  nextDisabled = false,
  last = false,
}: {
  onBack?: () => void
  onNext: () => void
  nextLabel?: string
  backLabel?: string
  nextDisabled?: boolean
  last?: boolean
}) {
  return (
    <div className="sticky bottom-0 z-10 -mx-4 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] mt-6 bg-background/95 backdrop-blur border-t border-border/60 md:static md:mx-0 md:px-0 md:border-0 md:bg-transparent md:backdrop-blur-none">
      <div className="flex gap-3">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="flex-1 inline-flex items-center justify-center gap-2 h-14 rounded-2xl border-2 border-border bg-card text-lg font-bold hover:border-primary hover:text-primary active:scale-95 transition"
          >
            <ArrowLeft className="size-5" aria-hidden />
            {backLabel}
          </button>
        )}
        <button
          type="button"
          onClick={onNext}
          disabled={nextDisabled}
          className={`flex-[2] inline-flex items-center justify-center gap-2 h-14 rounded-2xl text-lg font-extrabold text-primary-foreground shadow-lg active:scale-95 transition disabled:opacity-50 disabled:pointer-events-none ${
            last ? 'bg-green-600 hover:bg-green-700' : 'bg-primary hover:bg-primary/90'
          }`}
        >
          {nextLabel}
          {last ? <span aria-hidden>▶</span> : <ArrowRight className="size-5" aria-hidden />}
        </button>
      </div>
    </div>
  )
}
