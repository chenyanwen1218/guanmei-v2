import type { Hexagram } from '../core/types'

interface Props {
  hexagram: Hexagram
  movingLine?: number
  compact?: boolean
  highlighted?: boolean
}

export function HexagramLines({ hexagram, movingLine, compact = false, highlighted = false }: Props) {
  const displayLines = hexagram.lines.map((bit, index) => ({ bit, position: index + 1 })).reverse()
  return (
    <div className={`hexagram-visual ${compact ? 'is-compact' : ''} ${highlighted ? 'is-highlighted' : ''}`}>
      <svg
        viewBox="0 0 132 132"
        role="img"
        aria-label={`${hexagram.fullName}，六爻由下至上为${hexagram.lines.map((line) => line === 1 ? '阳' : '阴').join('、')}${movingLine ? `，第${movingLine}爻动` : ''}`}
      >
        {displayLines.map(({ bit, position }, displayIndex) => {
          const y = 10 + displayIndex * 21
          const moving = movingLine === position
          return (
            <g key={position} className={moving ? 'moving-yao' : ''}>
              {bit === 1
                ? <rect x="12" y={y} width="108" height="10" rx="3" />
                : <><rect x="12" y={y} width="45" height="10" rx="3" /><rect x="75" y={y} width="45" height="10" rx="3" /></>}
              {moving && <circle cx="3" cy={y + 5} r="3" />}
            </g>
          )
        })}
      </svg>
    </div>
  )
}
