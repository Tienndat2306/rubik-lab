import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react'
import { TopBar, type AppTab, type Theme } from './components/TopBar'
import { Sidebar } from './components/Sidebar'
import { Palette } from './components/Palette'
import { CubeNet2D } from './components/CubeNet2D'
import { ValidationPanel } from './components/ValidationPanel'
import { StepCard } from './components/StepCard'
import { MoveList } from './components/MoveList'
import { Stepper } from './components/Stepper'
import { GuideView } from './components/GuideView'
import { PracticeView } from './components/PracticeView'
import { SOLVED, FACES, countColors, setCell, type Face } from './cube/facelets'
import { buildStates, invert, scrambledState } from './cube/moves'
import { validate } from './cube/validate'
import type { SolutionResult, SolverMode } from './cube/solution'
import { useSolver } from './hooks/useSolver'

const Cube3D = lazy(() => import('./components/Cube3D').then((m) => ({ default: m.Cube3D })))

type Anim = { move: string; dir: 'next' | 'prev' }
type Speed = 'slow' | 'normal' | 'fast'

const SPEED_MS: Record<Speed, { anim: number; gap3d: number; gap2d: number; label: string }> = {
  slow: { anim: 750, gap3d: 450, gap2d: 1000, label: 'Chậm' },
  normal: { anim: 420, gap3d: 250, gap2d: 680, label: 'Vừa' },
  fast: { anim: 190, gap3d: 110, gap2d: 360, label: 'Nhanh' },
}

function getInitialTheme(): Theme {
  if (typeof window === 'undefined') return 'dark'
  const saved = window.localStorage.getItem('rubik-lab-theme')
  if (saved === 'light' || saved === 'dark') return saved
  return 'dark'
}

export default function App() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme)
  const [tab, setTab] = useState<AppTab>('input')
  const [solverMode, setSolverMode] = useState<SolverMode>('beginner')
  const [facelets, setFacelets] = useState(SOLVED)
  const [past, setPast] = useState<string[]>([])
  const [future, setFuture] = useState<string[]>([])
  const [brush, setBrush] = useState<Face>('U')
  const [errors, setErrors] = useState<string[]>([])
  const [loading, setLoading] = useState(false)

  const [solution, setSolution] = useState<SolutionResult | null>(null)
  const [states, setStates] = useState<string[]>([SOLVED])
  const [step, setStep] = useState(0)
  const [anim, setAnim] = useState<Anim | null>(null)
  const [view, setView] = useState<'3d' | '2d'>('3d')
  const [speed, setSpeed] = useState<Speed>('normal')
  const [playing, setPlaying] = useState(false)

  const { solve, ready } = useSolver()
  const moves = useMemo(() => solution?.moves ?? [], [solution])
  const n = moves.length
  const target = anim ? step + (anim.dir === 'next' ? 1 : -1) : step
  const counts = useMemo(() => countColors(facelets), [facelets])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    window.localStorage.setItem('rubik-lab-theme', theme)
  }, [theme])

  const toggleTheme = useCallback(
    () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')),
    [],
  )

  /* ── Nhập màu kèm Undo / Redo ── */
  const updateFacelets = useCallback((next: string) => {
    setFacelets((cur) => {
      if (cur === next) return cur
      setPast((p) => [...p.slice(-39), cur])
      setFuture([])
      return next
    })
  }, [])

  const paint = useCallback(
    (i: number) => {
      setFacelets((cur) => {
        const next = setCell(cur, i, brush)
        if (next === cur) return cur
        setPast((p) => [...p.slice(-39), cur])
        setFuture([])
        return next
      })
    },
    [brush],
  )

  const undo = useCallback(() => {
    setPast((p) => {
      if (p.length === 0) return p
      const prev = p[p.length - 1]
      setFacelets((cur) => {
        setFuture((f) => [cur, ...f.slice(0, 39)])
        return prev
      })
      return p.slice(0, -1)
    })
  }, [])

  const redo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f
      const next = f[0]
      setFacelets((cur) => {
        setPast((p) => [...p.slice(-39), cur])
        return next
      })
      return f.slice(1)
    })
  }, [])

  const runSolve = useCallback(
    async (targetMode: SolverMode) => {
      const v = validate(facelets)
      setErrors(v.errors)
      if (!v.ok) return
      setLoading(true)
      try {
        const res = await solve(facelets, targetMode)
        setSolution(res)
        setStates(buildStates(facelets, res.moves))
        setStep(0)
        setAnim(null)
        setPlaying(false)
        setTab('solve')
      } catch (e) {
        setErrors([(e as Error).message])
      } finally {
        setLoading(false)
      }
    },
    [facelets, solve],
  )

  const switchSolveModeInPlace = async (nextMode: SolverMode) => {
    setSolverMode(nextMode)
    if (tab === 'solve') {
      await runSolve(nextMode)
    }
  }

  /* ── Điều khiển lời giải ── */
  const go = useCallback(
    (dir: 'next' | 'prev') => {
      if (anim) return
      if (dir === 'next' && step < n) {
        if (view === '3d') {
          setAnim({ move: moves[step], dir })
        } else {
          const next = step + 1
          setStep(next)
          if (next >= n) setPlaying(false)
        }
      }
      if (dir === 'prev' && step > 0) {
        if (view === '3d') {
          setAnim({ move: invert(moves[step - 1]), dir })
        } else {
          setStep(step - 1)
        }
      }
    },
    [anim, step, n, moves, view],
  )

  const onAnimEnd = useCallback(() => {
    if (!anim) return
    const next = step + (anim.dir === 'next' ? 1 : -1)
    setStep(next)
    if (next >= n) setPlaying(false)
    setAnim(null)
  }, [anim, step, n])

  const jump = (k: number) => {
    if (!anim) {
      setStep(k)
      setPlaying(false)
    }
  }

  // Tự động phát theo tốc độ đang chọn
  useEffect(() => {
    if (!playing || anim || step >= n || tab !== 'solve') return
    const delay = view === '3d' ? SPEED_MS[speed].gap3d : SPEED_MS[speed].gap2d
    const t = setTimeout(() => go('next'), delay)
    return () => clearTimeout(t)
  }, [playing, anim, step, n, view, speed, tab, go])

  // Phím tắt
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (tab === 'solve') {
        if (e.key === 'ArrowRight') go('next')
        if (e.key === 'ArrowLeft') go('prev')
      } else if (tab === 'input') {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
          e.preventDefault()
          undo()
        } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
          e.preventDefault()
          redo()
        } else if (/^[1-6]$/.test(e.key)) {
          setBrush(FACES[Number(e.key) - 1])
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [tab, go, undo, redo])

  const shown = states[step]

  return (
    <div className="app">
      <TopBar
        tab={tab}
        onTab={setTab}
        canGuide={solution !== null}
        theme={theme}
        onToggleTheme={toggleTheme}
        ready={ready}
      />

      {tab === 'guide' ? (
        <GuideView />
      ) : tab === 'practice' ? (
        <PracticeView />
      ) : (
        <>
          <Sidebar
            mode={tab}
            step={target}
            total={n}
            stages={solution?.stages}
            onJumpStage={jump}
          >
            {tab === 'input' && (
              <div className="side-section">
                <div className="side-title">
                  <span className="side-title-left">Bảng màu</span>
                  <small>phím 1–6</small>
                </div>
                <Palette brush={brush} onBrush={setBrush} counts={counts} />
              </div>
            )}
          </Sidebar>

          <section className="center">
            <div className="card viz-card">
              <div className="viz-head">
                <h1>
                  {tab === 'input'
                    ? 'Nhập màu Rubik'
                    : solution?.mode === 'beginner'
                      ? 'Học giải Rubik (7 giai đoạn)'
                      : 'Lời giải tối ưu (Kociemba)'}
                </h1>
                <div className="viz-meta">
                  {tab === 'input' ? (
                    <span className="stage-tag">
                      <b>01</b> Sơ đồ 6 mặt
                    </span>
                  ) : (
                    <>
                      <div className="seg" role="group" aria-label="Thuật toán giải">
                        <button
                          className={solverMode === 'beginner' ? 'on' : ''}
                          disabled={loading}
                          onClick={() => switchSolveModeInPlace('beginner')}
                        >
                          Beginner
                        </button>
                        <button
                          className={solverMode === 'kociemba' ? 'on' : ''}
                          disabled={loading || !ready}
                          onClick={() => switchSolveModeInPlace('kociemba')}
                        >
                          Kociemba
                        </button>
                      </div>

                      <div className="seg" role="group" aria-label="Tốc độ xoay">
                        {(['slow', 'normal', 'fast'] as Speed[]).map((sp) => (
                          <button
                            key={sp}
                            className={speed === sp ? 'on' : ''}
                            onClick={() => setSpeed(sp)}
                            title={`Tốc độ xoay: ${SPEED_MS[sp].label}`}
                          >
                            {SPEED_MS[sp].label}
                          </button>
                        ))}
                      </div>

                      <button
                        className="btn sm"
                        onClick={() => setPlaying((p) => !p)}
                        disabled={n === 0}
                      >
                        {playing ? 'Tạm dừng' : 'Tự động phát'}
                      </button>

                      <div className="seg" role="group" aria-label="Chế độ xem">
                        <button className={view === '3d' ? 'on' : ''} onClick={() => setView('3d')}>
                          3D
                        </button>
                        <button
                          className={view === '2d' ? 'on' : ''}
                          onClick={() => {
                            setAnim(null)
                            setView('2d')
                          }}
                        >
                          2D
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="viz">
                {tab === 'input' ? (
                  <div className="net-wrap">
                    <CubeNet2D state={facelets} editable onPaint={paint} />
                  </div>
                ) : view === '3d' ? (
                  <Suspense fallback={<div className="viz-loading">Đang tải khối Rubik 3D...</div>}>
                    <Cube3D
                      state={shown}
                      move={anim?.move ?? null}
                      onDone={onAnimEnd}
                      duration={SPEED_MS[speed].anim}
                    />
                  </Suspense>
                ) : (
                  <div className="net-wrap">
                    <CubeNet2D state={shown} />
                  </div>
                )}
              </div>
            </div>

            {tab === 'solve' && <Stepper moves={moves} target={target} onJump={jump} />}
          </section>

          <aside className="right">
            {tab === 'input' ? (
              <ValidationPanel
                errors={errors}
                loading={loading}
                ready={ready}
                solverMode={solverMode}
                onSolverMode={setSolverMode}
                canUndo={past.length > 0}
                canRedo={future.length > 0}
                onUndo={undo}
                onRedo={redo}
                onSolve={() => runSolve(solverMode)}
                onReset={() => {
                  updateFacelets(SOLVED)
                  setErrors([])
                }}
                onScramble={() => {
                  updateFacelets(scrambledState())
                  setErrors([])
                }}
              />
            ) : (
              <>
                <StepCard
                  index={target}
                  moves={moves}
                  steps={solution?.steps}
                  stages={solution?.stages}
                  onPrev={() => go('prev')}
                  onNext={() => go('next')}
                />
                {n > 0 && (
                  <MoveList
                    moves={moves}
                    steps={solution?.steps}
                    stages={solution?.stages}
                    target={target}
                    onJump={jump}
                  />
                )}
                <section className="card">
                  <div className="card-head">
                    <h3>Trạng thái hiện tại</h3>
                    <span className="badge">
                      {target}/{n}
                    </span>
                  </div>
                  <div className="mini-net">
                    <CubeNet2D state={states[target]} cell={22} />
                  </div>
                </section>
              </>
            )}
          </aside>
        </>
      )}
    </div>
  )
}
