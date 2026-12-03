import type { CSSProperties } from 'react'
import { COLOR_HEX, COLOR_NAME, FACES, type Face } from '../cube/facelets'

type Props = { brush: Face; onBrush: (f: Face) => void; counts: Record<Face, number> }

export function Palette({ brush, onBrush, counts }: Props) {
  return (
    <div className="palette">
      {FACES.map((f, i) => (
        <button
          key={f}
          className={'swatch' + (brush === f ? ' on' : '')}
          aria-pressed={brush === f}
          style={{ '--c': COLOR_HEX[f] } as CSSProperties}
          onClick={() => onBrush(f)}
          title={`Phím tắt: ${i + 1}`}
        >
          <i />
          <span>{COLOR_NAME[f]}</span>
          <em className={counts[f] === 9 ? '' : 'bad'}>{counts[f]}/9</em>
        </button>
      ))}
    </div>
  )
}
