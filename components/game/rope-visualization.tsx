'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { isSoundOn, onSoundChange, playSound, setSoundOn } from '@/lib/sound'

interface RopeVisualizationProps {
  /** Negative = player 1 (left) is winning, positive = player 2 (right). */
  position: number
  maxDistance: number
  player1Avatar?: string
  player2Avatar?: string
  player1Name?: string
  player2Name?: string
  isAnimating?: boolean
  /** No sound effects or mute button (e.g. the home-screen demo). */
  silent?: boolean
}

// Scene geometry (SVG units)
const W = 800
const H = 230
const GROUND_Y = 168
const FEET_Y = 206
const ROPE_Y = 150
const MUD_X = 400
const MUD_RX = 52
const LEFT_TEAM = [238, 192, 146]
const RIGHT_TEAM = [562, 608, 654]
// Distance from the front puller to the edge of the mud.
const GAP = MUD_X - MUD_RX - LEFT_TEAM[0]

const COLORS = {
  skyTop: '#7cc8f8',
  skyBottom: '#d6f0ff',
  grass: '#69bf4a',
  grassDark: '#4f9a33',
  mud: '#7a4a2a',
  mudDark: '#5a3319',
  rope: '#c98f52',
  ropeDark: '#9c6a36',
  flag: '#ff4d4d',
  team1: '#7c5cff',
  team2: '#8b9bb3',
}

function Puller({
  x,
  head,
  shirt,
  side,
  state,
  index,
  reduced,
}: {
  x: number
  head: string
  shirt: string
  side: 'left' | 'right'
  state: 'pulling' | 'won' | 'lost'
  index: number
  reduced: boolean
}) {
  // Lean back away from the middle while pulling.
  const lean = side === 'left' ? -16 : 16
  const fall = side === 'left' ? 38 : -38
  const animate =
    state === 'lost'
      ? { rotate: fall, y: 22 }
      : state === 'won' && !reduced
        ? { rotate: lean / 2, y: [0, -14, 0, -10, 0] }
        : { rotate: lean, y: 0 }
  return (
    <motion.g
      style={{ originX: `${x}px`, originY: `${FEET_Y}px`, transformBox: 'view-box' }}
      initial={false}
      animate={animate}
      transition={
        state === 'won'
          ? { duration: 1.2, delay: 0.5 + index * 0.08 }
          : state === 'lost'
            ? { type: 'spring', stiffness: 120, damping: 10, delay: 0.25 + index * 0.1 }
            : { type: 'spring', stiffness: 260, damping: 18 }
      }
    >
      {/* legs */}
      <line x1={x} y1={176} x2={x - 9} y2={FEET_Y} stroke="#2f2a3a" strokeWidth={6} strokeLinecap="round" />
      <line x1={x} y1={176} x2={x + 9} y2={FEET_Y} stroke="#2f2a3a" strokeWidth={6} strokeLinecap="round" />
      {/* body */}
      <rect x={x - 13} y={136} width={26} height={44} rx={11} fill={shirt} />
      {/* arm reaching to the rope */}
      <line
        x1={x}
        y1={146}
        x2={x + (side === 'left' ? 22 : -22)}
        y2={ROPE_Y + 2}
        stroke={shirt}
        strokeWidth={8}
        strokeLinecap="round"
      />
      {/* head */}
      <text x={x} y={128} fontSize={34} textAnchor="middle" dominantBaseline="middle">
        {head}
      </text>
    </motion.g>
  )
}

export function RopeVisualization({
  position,
  maxDistance,
  player1Avatar = '🦁',
  player2Avatar = '🐯',
  player1Name = 'Player 1',
  player2Name = 'Player 2',
  isAnimating = false,
  silent = false,
}: RopeVisualizationProps) {
  const reduced = !!useReducedMotion()
  const [soundOn, setSoundState] = useState(true)
  const [puff, setPuff] = useState<{ side: 'left' | 'right'; key: number } | null>(null)
  const prev = useRef(position)

  const clamped = Math.max(-maxDistance, Math.min(maxDistance, position))
  const offset = (clamped / maxDistance) * GAP
  const finished = Math.abs(position) >= maxDistance
  const leftState = finished ? (position < 0 ? 'won' : 'lost') : 'pulling'
  const rightState = finished ? (position > 0 ? 'won' : 'lost') : 'pulling'

  useEffect(() => {
    setSoundState(isSoundOn())
    return onSoundChange(setSoundState)
  }, [])

  // Effects when the rope moves: dust at the pulling team's feet, and sounds.
  useEffect(() => {
    const delta = position - prev.current
    prev.current = position
    if (delta === 0) return
    setPuff({ side: delta < 0 ? 'left' : 'right', key: Date.now() })
    if (silent) return
    playSound('pull')
    if (Math.abs(position) >= maxDistance) {
      const t1 = setTimeout(() => playSound('splash'), 450)
      const t2 = setTimeout(() => playSound('win'), 700)
      return () => {
        clearTimeout(t1)
        clearTimeout(t2)
      }
    }
  }, [position, maxDistance, silent])

  const leftLeft = Math.max(0, maxDistance + position)
  const rightLeft = Math.max(0, maxDistance - position)
  const loserSide = finished ? (position < 0 ? 'right' : 'left') : null

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="relative rounded-3xl overflow-hidden border-4 border-white shadow-lg ring-1 ring-black/5">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block" role="img" aria-label={`Tug of war: ${player1Name} needs ${leftLeft} more pulls, ${player2Name} needs ${rightLeft} more pulls`}>
          <defs>
            <linearGradient id="tug-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={COLORS.skyTop} />
              <stop offset="1" stopColor={COLORS.skyBottom} />
            </linearGradient>
            <pattern id="tug-rope" width="14" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
              <rect width="14" height="8" fill={COLORS.rope} />
              <rect width="5" height="8" fill={COLORS.ropeDark} opacity="0.55" />
            </pattern>
          </defs>

          {/* Sky, sun, clouds */}
          <rect width={W} height={H} fill="url(#tug-sky)" />
          <circle cx={70} cy={46} r={26} fill="#ffd84a" />
          <circle cx={70} cy={46} r={36} fill="#ffd84a" opacity={0.25} />
          <g fill="#ffffff" opacity={0.95}>
            <ellipse cx={250} cy={48} rx={42} ry={14} />
            <ellipse cx={278} cy={38} rx={26} ry={14} />
            <ellipse cx={560} cy={62} rx={50} ry={15} />
            <ellipse cx={590} cy={50} rx={28} ry={14} />
            <ellipse cx={720} cy={34} rx={30} ry={10} />
          </g>

          {/* Field */}
          <rect y={GROUND_Y} width={W} height={H - GROUND_Y} fill={COLORS.grass} />
          <rect y={GROUND_Y} width={W} height={6} fill={COLORS.grassDark} opacity={0.5} />
          {Array.from({ length: 26 }, (_, i) => (
            <path
              key={i}
              d={`M${15 + i * 31} ${H - 6} l3 -9 l3 9`}
              stroke={COLORS.grassDark}
              strokeWidth={2}
              fill="none"
              strokeLinecap="round"
            />
          ))}

          {/* Step markers: how far each team is from the mud */}
          {Array.from({ length: maxDistance }, (_, i) => {
            const d = ((i + 1) / maxDistance) * GAP
            return (
              <g key={i} opacity={0.55}>
                <rect x={MUD_X - MUD_RX - d - 1.5} y={GROUND_Y + 6} width={3} height={8} rx={1.5} fill="#ffffff" />
                <rect x={MUD_X + MUD_RX + d - 1.5} y={GROUND_Y + 6} width={3} height={8} rx={1.5} fill="#ffffff" />
              </g>
            )
          })}

          {/* Mud pit */}
          <ellipse cx={MUD_X} cy={FEET_Y - 4} rx={MUD_RX + 6} ry={19} fill={COLORS.mudDark} />
          <ellipse cx={MUD_X} cy={FEET_Y - 6} rx={MUD_RX} ry={15} fill={COLORS.mud} />
          <circle cx={MUD_X - 18} cy={FEET_Y - 8} r={3} fill={COLORS.mudDark} />
          <circle cx={MUD_X + 14} cy={FEET_Y - 3} r={2.5} fill={COLORS.mudDark} />

          {/* Rope + teams move together */}
          <motion.g initial={false} animate={{ x: offset }} transition={{ type: 'spring', stiffness: 140, damping: 14 }}>
            <motion.g
              animate={isAnimating && !reduced && !finished ? { y: [0, -3, 2, -1, 0] } : { y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <rect x={60} y={ROPE_Y - 4} width={W - 120} height={8} rx={4} fill="url(#tug-rope)" />
              {/* centre flag */}
              <line x1={MUD_X} y1={ROPE_Y} x2={MUD_X} y2={ROPE_Y + 24} stroke="#5b4a3a" strokeWidth={3} />
              <motion.path
                d={`M${MUD_X} ${ROPE_Y + 2} l22 7 l-22 7 z`}
                fill={COLORS.flag}
                animate={reduced ? {} : { scaleX: [1, 0.85, 1] }}
                transition={{ duration: 1.6, repeat: Infinity }}
                style={{ originX: `${MUD_X}px`, transformBox: 'view-box' }}
              />
            </motion.g>

            {LEFT_TEAM.map((x, i) => (
              <Puller key={`l${i}`} x={x} head={player1Avatar} shirt={COLORS.team1} side="left" state={leftState} index={i} reduced={reduced} />
            ))}
            {RIGHT_TEAM.map((x, i) => (
              <Puller key={`r${i}`} x={x} head={player2Avatar} shirt={COLORS.team2} side="right" state={rightState} index={i} reduced={reduced} />
            ))}

            {/* Dust puffs at the feet of the team that just pulled */}
            {puff && !reduced && (
              <g key={puff.key}>
                {(puff.side === 'left' ? LEFT_TEAM : RIGHT_TEAM).map((x, i) => (
                  <motion.circle
                    key={i}
                    cx={x + (puff.side === 'left' ? -14 : 14)}
                    cy={FEET_Y}
                    r={7}
                    fill="#e9dcc3"
                    initial={{ opacity: 0.9, scale: 0.4 }}
                    animate={{ opacity: 0, scale: 2.2, x: puff.side === 'left' ? -18 : 18, y: -8 }}
                    transition={{ duration: 0.7, delay: i * 0.05 }}
                  />
                ))}
              </g>
            )}
          </motion.g>

          {/* Splash when the losing team lands in the mud */}
          {loserSide && !reduced && (
            <g>
              {Array.from({ length: 10 }, (_, i) => {
                const angle = (Math.PI * (i + 0.5)) / 10
                return (
                  <motion.circle
                    key={i}
                    cx={MUD_X + (loserSide === 'left' ? -20 : 20)}
                    cy={FEET_Y - 8}
                    r={5}
                    fill={COLORS.mud}
                    initial={{ opacity: 0, x: 0, y: 0 }}
                    animate={{ opacity: [0, 1, 0], x: Math.cos(angle) * 60, y: -Math.sin(angle) * 55 }}
                    transition={{ duration: 0.9, delay: 0.45 }}
                  />
                )
              })}
            </g>
          )}
        </svg>

        {!silent && (
        <button
          type="button"
          onClick={() => setSoundOn(!soundOn)}
          aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}
          aria-pressed={soundOn}
          className="absolute top-2 right-2 w-9 h-9 rounded-full bg-white/80 hover:bg-white shadow text-lg flex items-center justify-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
        >
          {soundOn ? '🔊' : '🔇'}
        </button>
        )}
      </div>

      {/* How close each side is */}
      <div className="flex justify-between items-center mt-2 px-1 text-sm">
        <PullsLeft name={player1Name} left={leftLeft} max={maxDistance} color={COLORS.team1} align="left" />
        <PullsLeft name={player2Name} left={rightLeft} max={maxDistance} color={COLORS.team2} align="right" />
      </div>
    </div>
  )
}

function PullsLeft({
  name,
  left,
  max,
  color,
  align,
}: {
  name: string
  left: number
  max: number
  color: string
  align: 'left' | 'right'
}) {
  // Filled dots show how many pulls this side has banked towards winning.
  const banked = Math.max(0, max - left)
  const dots = Array.from({ length: max }, (_, i) => (
    <span
      key={i}
      className="inline-block w-2.5 h-2.5 rounded-full border-2"
      style={{ borderColor: color, background: i < banked ? color : 'transparent' }}
    />
  ))
  return (
    <div className={`flex flex-col gap-1 ${align === 'right' ? 'items-end' : 'items-start'}`}>
      <div className={`flex gap-1 ${align === 'right' ? 'flex-row-reverse' : ''}`}>{dots}</div>
      <span className="text-muted-foreground">
        <span className="font-semibold text-foreground">{name}</span>{' '}
        {left === 0 ? 'wins!' : `${left} more ${left === 1 ? 'pull' : 'pulls'}`}
      </span>
    </div>
  )
}
