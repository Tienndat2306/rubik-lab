import { COLOR_HEX, FACES, isCenter, type Face } from '../cube/facelets'
import { UI, type Lang } from '../i18n'

const FACE_POS: Record<Face, [number, number]> = {
  U: [3, 0], L: [0, 3], F: [3, 3], R: [6, 3], B: [9, 3], D: [3, 6],
}

type Props = {
  state: string
  editable?: boolean
  onPaint?: (index: number) => void
  cell?: number
  lang?: Lang
}

export function CubeNet2D({ state, editable = false, onPaint, cell = 40, lang = 'vi' }: Props) {
  const gap = 3
  return (
    <svg
      viewBox={`0 0 ${12 * cell} ${9 * cell}`}
      width="100%"
      style={{ touchAction: 'none', userSelect: 'none' }}
      role="img"
      aria-label={UI[lang].netAriaLabel}
    >
      {FACES.map((face, fi) => {
        const [fx, fy] = FACE_POS[face]
        return (
          <g key={face}>
            {Array.from({ length: 9 }, (_, k) => {
              const idx = fi * 9 + k
              const r = Math.floor(k / 3)
              const c = k % 3
              const x = (fx + c) * cell + gap / 2
              const y = (fy + r) * cell + gap / 2
              const locked = isCenter(idx)
              const can = editable && !locked
              return (
                <g key={k}>
                  <rect
                    x={x}
                    y={y}
                    width={cell - gap}
                    height={cell - gap}
                    rx={cell * 0.15}
                    fill={COLOR_HEX[state[idx] as Face]}
                    stroke="#000"
                    strokeOpacity={0.35}
                    style={{ cursor: can ? 'pointer' : 'default' }}
                    onPointerDown={() => can && onPaint?.(idx)}
                    onPointerEnter={(e) => can && e.buttons === 1 && onPaint?.(idx)}
                  />
                  {locked && editable && (
                    <text
                      x={x + (cell - gap) / 2}
                      y={y + (cell - gap) / 2 + 5}
                      textAnchor="middle"
                      fontSize={cell * 0.38}
                      fontWeight={700}
                      fill="#000"
                      opacity={0.55}
                      style={{ pointerEvents: 'none' }}
                    >
                      {face}
                    </text>
                  )}
                </g>
              )
            })}
          </g>
        )
      })}
    </svg>
  )
}
