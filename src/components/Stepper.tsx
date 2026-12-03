import { useEffect, useRef } from 'react'

type Props = { moves: string[]; target: number; onJump: (k: number) => void }

export function Stepper({ moves, target, onJump }: Props) {
  const activeRef = useRef<HTMLLIElement | null>(null)
  const cls = (k: number) => (k < target ? 'done' : k === target ? 'cur' : '')
  const items = ['Đầu', ...moves]

  useEffect(() => {
    activeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
  }, [target])

  return (
    <section className="stepper">
      <div className="stepper-head">
        <strong>TRONG LỜI GIẢI</strong>
        <span className="stepper-keys">
          <kbd>←</kbd>
          <kbd>→</kbd>
          <span>để chuyển bước</span>
          <span className="stepper-count">
            Bước {target} / {moves.length}
          </span>
        </span>
      </div>
      <ol className="st-track">
        {items.map((label, k) => (
          <li key={k} ref={k === target ? activeRef : null} className={cls(k)}>
            <button className={'st ' + cls(k)} onClick={() => onJump(k)}>
              <i>{k}</i>
              <span>{label}</span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  )
}
