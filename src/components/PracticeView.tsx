import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CubeNet2D } from './CubeNet2D'
import { SOLVED } from '../cube/facelets'
import { applyMove, generateScramble } from '../cube/moves'
import { UI, type Lang } from '../i18n'

type SolveRecord = {
  id: number
  ms: number
  scramble: string
  at: number
}

const STORAGE_KEY = 'rubik-lab-times'

function loadRecords(): SolveRecord[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function formatTime(ms: number): string {
  const totalSec = ms / 1000
  const mins = Math.floor(totalSec / 60)
  const secs = totalSec % 60
  if (mins > 0) {
    return `${mins}:${secs.toFixed(2).padStart(5, '0')}`
  }
  return secs.toFixed(2)
}

function trimmedAvg(records: SolveRecord[], n: number): number | null {
  if (records.length < n) return null
  const slice = records.slice(0, n).map((r) => r.ms).sort((a, b) => a - b)
  const middle = slice.slice(1, -1)
  return middle.reduce((a, b) => a + b, 0) / middle.length
}

export function PracticeView({ lang }: { lang: Lang }) {
  const t = UI[lang]
  const [scrambleMoves, setScrambleMoves] = useState<string[]>(() => generateScramble(20))
  const [records, setRecords] = useState<SolveRecord[]>(loadRecords)
  const [running, setRunning] = useState(false)
  const [elapsed, setElapsed] = useState(0)

  const startRef = useRef<number>(0)
  const rafRef = useRef<number>(0)

  const scrambleText = useMemo(() => scrambleMoves.join(' '), [scrambleMoves])
  const previewState = useMemo(
    () => scrambleMoves.reduce((st, m) => applyMove(st, m), SOLVED),
    [scrambleMoves],
  )

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records))
  }, [records])

  const nextScramble = useCallback(() => {
    setScrambleMoves(generateScramble(20))
  }, [])

  const startTimer = useCallback(() => {
    startRef.current = performance.now()
    setElapsed(0)
    setRunning(true)
  }, [])

  const stopTimer = useCallback(() => {
    const finalMs = Math.max(10, Math.round(performance.now() - startRef.current))
    cancelAnimationFrame(rafRef.current)
    setRunning(false)
    setElapsed(finalMs)
    setRecords((prev) => [
      { id: Date.now(), ms: finalMs, scramble: scrambleText, at: Date.now() },
      ...prev.slice(0, 99),
    ])
    setScrambleMoves(generateScramble(20))
  }, [scrambleText])

  const toggleTimer = useCallback(() => {
    if (running) stopTimer()
    else startTimer()
  }, [running, startTimer, stopTimer])

  useEffect(() => {
    if (!running) return
    const tick = () => {
      setElapsed(performance.now() - startRef.current)
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
  }, [running])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        const tag = (e.target as HTMLElement | null)?.tagName
        if (tag === 'INPUT' || tag === 'TEXTAREA') return
        e.preventDefault()
        toggleTimer()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [toggleTimer])

  const best = useMemo(
    () => (records.length ? Math.min(...records.map((r) => r.ms)) : null),
    [records],
  )
  const ao5 = useMemo(() => trimmedAvg(records, 5), [records])
  const ao12 = useMemo(() => trimmedAvg(records, 12), [records])

  const deleteRecord = (id: number) => setRecords((prev) => prev.filter((r) => r.id !== id))

  return (
    <>
      <aside className="sidebar">
        <div className="side-section">
          <div className="side-title">
            <span className="side-title-left">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="13" r="8" />
                <path d="M12 9v4l2 2" />
                <path d="M5 3 2 6M22 6l-3-3M9 2h6" />
              </svg>
              {t.practiceStats}
            </span>
            <small>{t.solvesCount(records.length)}</small>
          </div>

          <div className="stat-grid">
            <div className="stat-box">
              <span className="kicker">{t.pbLabel}</span>
              <strong>{best !== null ? formatTime(best) : '--'}</strong>
            </div>
            <div className="stat-box">
              <span className="kicker">{t.ao5Label}</span>
              <strong>{ao5 !== null ? formatTime(ao5) : '--'}</strong>
            </div>
            <div className="stat-box">
              <span className="kicker">{t.ao12Label}</span>
              <strong>{ao12 !== null ? formatTime(ao12) : '--'}</strong>
            </div>
            <div className="stat-box">
              <span className="kicker">{t.totalSolvesLabel}</span>
              <strong>{records.length}</strong>
            </div>
          </div>
        </div>

        <div className="side-section">
          <div className="side-title">
            <span className="side-title-left">{t.scramblePreview}</span>
            <small>2D</small>
          </div>
          <div className="mini-net" style={{ marginTop: 0 }}>
            <CubeNet2D state={previewState} cell={20} lang={lang} />
          </div>
        </div>
      </aside>

      <section className="center">
        <div className="card viz-card">
          <div className="viz-head">
            <h1>{t.timerHeading}</h1>
            <div className="viz-meta">
              <button className="btn sm" onClick={nextScramble} disabled={running}>
                {t.newScramble}
              </button>
            </div>
          </div>

          <div className="scramble-banner">
            <span className="kicker">{t.scrambleBanner}</span>
            <div className="scramble-text">{scrambleText}</div>
          </div>

          <div className="viz timer-stage">
            <div className={'timer-display' + (running ? ' running' : '')}>
              {formatTime(elapsed)}
            </div>
            <p className="timer-hint">
              {t.timerHintPrefix} <kbd>Space</kbd> {running ? t.timerHintStop : t.timerHintStart}
            </p>
            <button
              className={'btn' + (running ? '' : ' primary')}
              style={{ minWidth: 200, flex: 'none' }}
              onClick={toggleTimer}
            >
              {running ? t.stopTimerBtn : t.startTimerBtn}
            </button>
          </div>
        </div>
      </section>

      <aside className="right">
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="card-head">
            <h3>{t.historyTitle}</h3>
            {records.length > 0 && (
              <button className="btn sm" onClick={() => setRecords([])} disabled={running}>
                {t.clearAll}
              </button>
            )}
          </div>

          {records.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--muted)', fontSize: 13.5 }}>
              {t.historyEmptyPrefix} <kbd>Space</kbd> {t.historyEmptySuffix}
            </p>
          ) : (
            <ol className="history-list">
              {records.map((r, i) => (
                <li key={r.id} className={r.ms === best ? 'best' : ''}>
                  <span className="no">#{records.length - i}</span>
                  <strong className="time">{formatTime(r.ms)}</strong>
                  <span className="scr" title={r.scramble}>
                    {r.scramble}
                  </span>
                  <button
                    className="del-btn"
                    onClick={() => deleteRecord(r.id)}
                    aria-label={t.deleteSolveAria}
                    title={t.deleteSolveAria}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ol>
          )}
        </section>
      </aside>
    </>
  )
}
