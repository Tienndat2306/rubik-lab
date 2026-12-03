import { useEffect, useRef } from 'react'
import { describeMove } from '../cube/notation'
import type { SolutionStage, SolutionStep } from '../cube/solution'
import { UI, tText, type Lang } from '../i18n'

type Props = {
  lang: Lang
  moves: string[]
  steps?: SolutionStep[]
  stages?: SolutionStage[]
  target: number
  onJump: (k: number) => void
}

export function MoveList({ lang, moves, steps = [], stages = [], target, onJump }: Props) {
  const t = UI[lang]
  const activeRef = useRef<HTMLLIElement | null>(null)
  const showStageHeaders = stages.length > 1

  useEffect(() => {
    activeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [target])

  return (
    <section className="card">
      <div className="card-head">
        <h3 className="card-title">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="8" y1="6" x2="21" y2="6" />
            <line x1="8" y1="12" x2="21" y2="12" />
            <line x1="8" y1="18" x2="21" y2="18" />
            <line x1="3" y1="6" x2="3.01" y2="6" />
            <line x1="3" y1="12" x2="3.01" y2="12" />
            <line x1="3" y1="18" x2="3.01" y2="18" />
          </svg>
          {t.moveListTitle}
        </h3>
        <span className="kicker">{t.movesCount(moves.length)}</span>
      </div>
      <ol className="moves">
        {moves.map((m, i) => {
          const curStageIdx = steps[i]?.stageIndex
          const prevStageIdx = i > 0 ? steps[i - 1]?.stageIndex : -1
          const header =
            showStageHeaders && curStageIdx !== undefined && curStageIdx !== prevStageIdx
              ? stages[curStageIdx]
              : null
          const isCurrent = i + 1 === target

          return (
            <div key={i}>
              {header && <div className="move-stage-sep">{tText(header.title, lang)}</div>}
              <li
                ref={isCurrent ? activeRef : null}
                className={isCurrent ? 'on' : ''}
                onClick={() => onJump(i + 1)}
              >
                <span className="no">{i + 1}</span>
                <span className="mv">{m}</span>
                <span className="desc">{'// ' + describeMove(m, lang).title}</span>
              </li>
            </div>
          )
        })}
      </ol>
    </section>
  )
}
