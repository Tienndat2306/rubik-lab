import { useEffect, useRef } from 'react'
import { UI, type Lang } from '../i18n'

type Props = { lang: Lang; moves: string[]; target: number; onJump: (k: number) => void }

export function Stepper({ lang, moves, target, onJump }: Props) {
  const t = UI[lang]
  const activeRef = useRef<HTMLLIElement | null>(null)
  const cls = (k: number) => (k < target ? 'done' : k === target ? 'cur' : '')
  const items = [t.stepperStart, ...moves]

  useEffect(() => {
    activeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
  }, [target])

  return (
    <section className="stepper">
      <div className="stepper-head">
        <strong>{t.stepperTitle}</strong>
        <span className="stepper-keys">
          <kbd>←</kbd>
          <kbd>→</kbd>
          <span>{t.stepperHint}</span>
          <span className="stepper-count">{t.stepperCount(target, moves.length)}</span>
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
