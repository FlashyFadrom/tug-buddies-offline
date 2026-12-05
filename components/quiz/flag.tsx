// Simple drawn flags (emoji flags don't show on Windows). Proportions are simplified for
// small sizes; each is recognisable rather than an exact official specification.

import type { FlagCode } from './flag-codes'
export { FLAG_CODES } from './flag-codes'

type Stripe = string[]

const tricolourV = (cols: Stripe) => (
  <>
    {cols.map((c, i) => (
      <rect key={i} x={(i * 60) / cols.length} y={0} width={60 / cols.length + 0.5} height={40} fill={c} />
    ))}
  </>
)
const tricolourH = (cols: Stripe) => (
  <>
    {cols.map((c, i) => (
      <rect key={i} x={0} y={(i * 40) / cols.length} width={60} height={40 / cols.length + 0.5} fill={c} />
    ))}
  </>
)

function star(cx: number, cy: number, r: number, fill: string) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI / 5) * i - Math.PI / 2
    const rad = i % 2 === 0 ? r : r * 0.42
    return `${cx + rad * Math.cos(a)},${cy + rad * Math.sin(a)}`
  }).join(' ')
  return <polygon points={pts} fill={fill} />
}

// Typed by FlagCode so a code without a drawing fails the type-check.
const FLAGS: Record<FlagCode, React.ReactNode> = {
  fr: tricolourV(['#0055A4', '#FFFFFF', '#EF4135']),
  it: tricolourV(['#009246', '#FFFFFF', '#CE2B37']),
  ie: tricolourV(['#169B62', '#FFFFFF', '#FF883E']),
  ng: tricolourV(['#008751', '#FFFFFF', '#008751']),
  be: tricolourV(['#000000', '#FDDA24', '#EF3340']),
  de: tricolourH(['#000000', '#DD0000', '#FFCE00']),
  nl: tricolourH(['#AE1C28', '#FFFFFF', '#21468B']),
  ru: tricolourH(['#FFFFFF', '#0039A6', '#D52B1E']),
  ua: tricolourH(['#0057B7', '#FFD700']),
  pl: tricolourH(['#FFFFFF', '#DC143C']),
  at: tricolourH(['#ED2939', '#FFFFFF', '#ED2939']),
  jp: (
    <>
      <rect width={60} height={40} fill="#FFFFFF" />
      <circle cx={30} cy={20} r={12} fill="#BC002D" />
    </>
  ),
  ca: (
    <>
      <rect width={60} height={40} fill="#FFFFFF" />
      <rect width={15} height={40} fill="#D52B1E" />
      <rect x={45} width={15} height={40} fill="#D52B1E" />
      <text x={30} y={22} fontSize={20} textAnchor="middle" dominantBaseline="middle" fill="#D52B1E">
        🍁
      </text>
    </>
  ),
  in: (
    <>
      {tricolourH(['#FF9933', '#FFFFFF', '#138808'])}
      <circle cx={30} cy={20} r={5} fill="none" stroke="#000080" strokeWidth={1.2} />
    </>
  ),
  cn: (
    <>
      <rect width={60} height={40} fill="#DE2910" />
      {star(10, 10, 6, '#FFDE00')}
      {star(20, 4, 2, '#FFDE00')}
      {star(24, 8, 2, '#FFDE00')}
      {star(24, 14, 2, '#FFDE00')}
      {star(20, 18, 2, '#FFDE00')}
    </>
  ),
  jm: (
    <>
      <rect width={60} height={40} fill="#009B3A" />
      <polygon points="0,0 30,20 0,40" fill="#000000" />
      <polygon points="60,0 30,20 60,40" fill="#000000" />
      <line x1={0} y1={0} x2={60} y2={40} stroke="#FED100" strokeWidth={6} />
      <line x1={60} y1={0} x2={0} y2={40} stroke="#FED100" strokeWidth={6} />
    </>
  ),
  gh: (
    <>
      {tricolourH(['#CE1126', '#FCD116', '#006B3F'])}
      {star(30, 20, 6, '#000000')}
    </>
  ),
  br: (
    <>
      <rect width={60} height={40} fill="#009C3B" />
      <polygon points="30,4 56,20 30,36 4,20" fill="#FFDF00" />
      <circle cx={30} cy={20} r={8} fill="#002776" />
    </>
  ),
  se: (
    <>
      <rect width={60} height={40} fill="#006AA7" />
      <rect x={18} width={7} height={40} fill="#FECC00" />
      <rect y={16.5} width={60} height={7} fill="#FECC00" />
    </>
  ),
  dk: (
    <>
      <rect width={60} height={40} fill="#C8102E" />
      <rect x={18} width={6} height={40} fill="#FFFFFF" />
      <rect y={17} width={60} height={6} fill="#FFFFFF" />
    </>
  ),
  no: (
    <>
      <rect width={60} height={40} fill="#BA0C2F" />
      <rect x={16} width={10} height={40} fill="#FFFFFF" />
      <rect y={15} width={60} height={10} fill="#FFFFFF" />
      <rect x={18.5} width={5} height={40} fill="#00205B" />
      <rect y={17.5} width={60} height={5} fill="#00205B" />
    </>
  ),
  ch: (
    <>
      <rect width={60} height={40} fill="#DA291C" />
      <rect x={26} y={10} width={8} height={20} fill="#FFFFFF" />
      <rect x={20} y={16} width={20} height={8} fill="#FFFFFF" />
    </>
  ),
  us: (
    <>
      {Array.from({ length: 13 }, (_, i) => (
        <rect key={i} y={(i * 40) / 13} width={60} height={40 / 13 + 0.2} fill={i % 2 === 0 ? '#B22234' : '#FFFFFF'} />
      ))}
      <rect width={26} height={21.5} fill="#3C3B6E" />
      {Array.from({ length: 20 }, (_, i) => (
        <circle key={i} cx={2.6 + (i % 5) * 5.2} cy={2.6 + Math.floor(i / 5) * 5.4} r={0.9} fill="#FFFFFF" />
      ))}
    </>
  ),
  england: (
    <>
      <rect width={60} height={40} fill="#FFFFFF" />
      <rect x={26} width={8} height={40} fill="#CE1124" />
      <rect y={16} width={60} height={8} fill="#CE1124" />
    </>
  ),
  scotland: (
    <>
      <rect width={60} height={40} fill="#005EB8" />
      <line x1={0} y1={0} x2={60} y2={40} stroke="#FFFFFF" strokeWidth={7} />
      <line x1={60} y1={0} x2={0} y2={40} stroke="#FFFFFF" strokeWidth={7} />
    </>
  ),
  wales: (
    <>
      <rect width={60} height={20} fill="#FFFFFF" />
      <rect y={20} width={60} height={20} fill="#00B140" />
      <text x={30} y={21} fontSize={24} textAnchor="middle" dominantBaseline="middle">
        🐉
      </text>
    </>
  ),
  gb: (
    <>
      <rect width={60} height={40} fill="#012169" />
      <line x1={0} y1={0} x2={60} y2={40} stroke="#FFFFFF" strokeWidth={8} />
      <line x1={60} y1={0} x2={0} y2={40} stroke="#FFFFFF" strokeWidth={8} />
      <line x1={0} y1={0} x2={60} y2={40} stroke="#C8102E" strokeWidth={2.6} />
      <line x1={60} y1={0} x2={0} y2={40} stroke="#C8102E" strokeWidth={2.6} />
      <rect x={24} width={12} height={40} fill="#FFFFFF" />
      <rect y={14} width={60} height={12} fill="#FFFFFF" />
      <rect x={26.5} width={7} height={40} fill="#C8102E" />
      <rect y={16.5} width={60} height={7} fill="#C8102E" />
    </>
  ),
}

export function Flag({ code, className = '' }: { code: string; className?: string }) {
  const body = FLAGS[code as FlagCode]
  if (!body) return <span className={className}>🏳️</span>
  return (
    <svg viewBox="0 0 60 40" className={`rounded-md shadow ring-1 ring-black/10 ${className}`} role="img" aria-label="Flag">
      {body}
    </svg>
  )
}

/** Renders a picture string: "flag:xx" → drawn flag, otherwise emoji/text. */
export function Picture({ value, flagClass = 'w-28 h-auto', className = '' }: { value: string; flagClass?: string; className?: string }) {
  if (value.startsWith('flag:')) return <Flag code={value.slice(5)} className={flagClass} />
  return <span className={className}>{value}</span>
}
