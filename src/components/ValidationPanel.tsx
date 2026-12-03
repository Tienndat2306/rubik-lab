import type { SolverMode } from '../cube/solution'
import { UI, type Lang } from '../i18n'

type Props = {
  lang: Lang
  errors: string[]
  loading: boolean
  ready: boolean
  solverMode: SolverMode
  onSolverMode: (m: SolverMode) => void
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
  onSolve: () => void
  onReset: () => void
  onScramble: () => void
}

export function ValidationPanel({
  lang,
  errors,
  loading,
  ready,
  solverMode,
  onSolverMode,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onSolve,
  onReset,
  onScramble,
}: Props) {
  const t = UI[lang]
  const canSolve = !loading && (solverMode === 'beginner' || ready)

  return (
    <section className="card step">
      <header>
        <span className="kicker">{t.valKicker}</span>
        <span className="badge">{t.valBadge}</span>
      </header>
      <h2>{t.valTitle}</h2>
      <p>
        {t.valDescPrefix} <kbd>1</kbd>–<kbd>6</kbd>
        {t.valDescSuffix}
      </p>

      <div className="mode-picker" role="radiogroup" aria-label={t.modeBeginnerTitle}>
        <button
          type="button"
          className={'mode-opt' + (solverMode === 'beginner' ? ' on' : '')}
          onClick={() => onSolverMode('beginner')}
          aria-pressed={solverMode === 'beginner'}
        >
          <div className="mode-opt-head">
            <strong>{t.modeBeginnerTitle}</strong>
            <span className="badge">{t.modeBeginnerBadge}</span>
          </div>
          <small>{t.modeBeginnerDesc}</small>
        </button>

        <button
          type="button"
          className={'mode-opt' + (solverMode === 'kociemba' ? ' on' : '')}
          onClick={() => onSolverMode('kociemba')}
          aria-pressed={solverMode === 'kociemba'}
        >
          <div className="mode-opt-head">
            <strong>{t.modeKociembaTitle}</strong>
            <span className="badge">{t.modeKociembaBadge}</span>
          </div>
          <small>{t.modeKociembaDesc}</small>
        </button>
      </div>

      <div className="tip">
        <span className="tip-icon" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" />
            <path d="M9 18h6" />
            <path d="M10 22h4" />
          </svg>
        </span>
        <div className="tip-body">
          <b>{t.holdTipTitle}</b>
          <span>
            {t.holdTip1} <strong>{t.holdTipWhite}</strong> {t.holdTipAnd}{' '}
            <strong>{t.holdTipGreen}</strong> {t.holdTipEnd}
          </span>
        </div>
      </div>

      {errors.length > 0 && (
        <ul className="errors" role="alert">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}

      <div className="actions">
        <button className="btn sm" onClick={onUndo} disabled={!canUndo} title="Ctrl+Z">
          {t.undo}
        </button>
        <button className="btn sm" onClick={onRedo} disabled={!canRedo} title="Ctrl+Y">
          {t.redo}
        </button>
      </div>
      <div className="actions" style={{ marginTop: 8 }}>
        <button className="btn" style={{ flex: 1 }} onClick={onReset}>
          {t.reset}
        </button>
        <button className="btn" style={{ flex: 1 }} onClick={onScramble}>
          {t.scramble}
        </button>
      </div>
      <div className="actions" style={{ marginTop: 10 }}>
        <button className="btn primary" disabled={!canSolve} onClick={onSolve}>
          {!canSolve && !loading
            ? t.solverInit
            : loading
              ? t.solving
              : solverMode === 'beginner'
                ? t.solveBeginnerBtn
                : t.solveKociembaBtn}
        </button>
      </div>
    </section>
  )
}
