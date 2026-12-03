import { useCallback, useEffect, useRef, useState } from 'react'
import type { SolutionResult, SolverMode } from '../cube/solution'

type Pending = { res: (r: SolutionResult) => void; rej: (e: Error) => void }

export function useSolver() {
  const worker = useRef<Worker | null>(null)
  const pending = useRef(new Map<number, Pending>())
  const seq = useRef(0)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const w = new Worker(new URL('../cube/solver.worker.ts', import.meta.url), { type: 'module' })
    w.onmessage = (e) => {
      const m = e.data
      if (m.type === 'ready') return setReady(true)
      const p = pending.current.get(m.id)
      if (!p) return
      pending.current.delete(m.id)
      if (m.type === 'solved') {
        p.res(m.result)
      } else {
        p.rej(new Error(m.message || 'Không giải được trạng thái này.'))
      }
    }
    w.postMessage({ type: 'init' }) // khởi tạo bảng tra sớm cho Kociemba
    worker.current = w
    return () => w.terminate()
  }, [])

  const solve = useCallback(
    (state: string, mode: SolverMode = 'kociemba') =>
      new Promise<SolutionResult>((res, rej) => {
        const id = ++seq.current
        pending.current.set(id, { res, rej })
        worker.current?.postMessage({ type: 'solve', id, state, mode })
      }),
    [],
  )

  return { solve, ready }
}
