import { describeMove } from '../cube/notation'
import type { SolutionStage, SolutionStep } from '../cube/solution'
import { UI, tText, type Lang } from '../i18n'

type Props = {
  lang: Lang
  index: number
  moves: string[]
  steps?: SolutionStep[]
  stages?: SolutionStage[]
  onPrev: () => void
  onNext: () => void
}

export function StepCard({ lang, index, moves, steps = [], stages = [], onPrev, onNext }: Props) {
  const t = UI[lang]
  const n = moves.length
  const info = index > 0 ? describeMove(moves[index - 1], lang) : null
  const stepMeta = index > 0 ? steps[index - 1] : null
  const stage = stepMeta ? stages[stepMeta.stageIndex] : stages[0]

  const title = info ? info.title : n === 0 ? t.solvedTitle : t.initialTitle
  const body = info ? info.body : n === 0 ? t.solvedBody : t.initialBody(n)

  return (
    <section className="card step" aria-live="polite">
      <header>
        <span className="kicker">
          {stage && stages.length > 1
            ? t.stepStageKicker(tText(stage.title, lang), index, n)
            : t.stepKicker(index, n)}
        </span>
        <span className="badge">{info ? info.notation : t.startBadge}</span>
      </header>
      <h2>{title}</h2>
      <p>{body}</p>

      {stepMeta?.formula && (
        <div className="formula-chip-row">
          <span className="kicker">{t.activeFormula}</span>
          <code>{stepMeta.formula}</code>
        </div>
      )}

      {(stepMeta?.reason || info) && (
        <div className="tip">
          <span className="tip-icon" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" />
              <path d="M9 18h6" />
              <path d="M10 22h4" />
            </svg>
          </span>
          <div className="tip-body">
            <b>{stepMeta?.reason ? t.insightLabel : t.noteLabel}</b>
            <span>{stepMeta?.reason ? tText(stepMeta.reason, lang) : info?.tip}</span>
          </div>
        </div>
      )}

      <div className="actions">
        <button className="btn" onClick={onPrev} disabled={index === 0}>
          {t.prevBtn}
        </button>
        <button className="btn primary" onClick={onNext} disabled={index >= n}>
          {index >= n ? t.doneBtn : t.nextBtn(moves[index])}
        </button>
      </div>
    </section>
  )
}
