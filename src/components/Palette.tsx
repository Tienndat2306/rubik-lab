import type { CSSProperties } from 'react'
import { COLOR_HEX, FACES, type Face } from '../cube/facelets'
import { COLOR_NAME_I18N, UI, type Lang } from '../i18n'

type Props = {
  lang: Lang
  brush: Face
  onBrush: (f: Face) => void
  counts: Record<Face, number>
}

export function Palette({ lang, brush, onBrush, counts }: Props) {
  const names = COLOR_NAME_I18N[lang]
  const t = UI[lang]

  return (
    <div className="palette">
      {FACES.map((f, i) => (
        <button
          key={f}
          className={'swatch' + (brush === f ? ' on' : '')}
          aria-pressed={brush === f}
          style={{ '--c': COLOR_HEX[f] } as CSSProperties}
          onClick={() => onBrush(f)}
          title={t.shortcutKey(i + 1)}
        >
          <i />
          <span>{names[f]}</span>
          <em className={counts[f] === 9 ? '' : 'bad'}>{counts[f]}/9</em>
        </button>
      ))}
    </div>
  )
}
