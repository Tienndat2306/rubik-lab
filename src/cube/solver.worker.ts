import Cube from 'cubejs'
import { solveBeginner } from './beginner'
import type { SolutionResult, SolverMode } from './solution'

let inited = false
const init = () => {
  if (!inited) {
    Cube.initSolver()
    inited = true
  }
}

self.onmessage = (e: MessageEvent) => {
  const msg = e.data
  if (msg.type === 'init') {
    init()
    self.postMessage({ type: 'ready' })
    return
  }
  if (msg.type === 'solve') {
    try {
      const mode: SolverMode = msg.mode === 'beginner' ? 'beginner' : 'kociemba'
      let result: SolutionResult

      if (mode === 'beginner') {
        result = solveBeginner(msg.state)
      } else {
        init()
        const text = Cube.fromString(msg.state).solve().trim()
        const moves = text ? text.split(/\s+/) : []
        result = {
          mode: 'kociemba',
          moves,
          steps: moves.map((m) => ({ move: m, stageIndex: 0 })),
          stages: [
            {
              id: 'kociemba',
              index: 1,
              title: {
                vi: '01. Lời giải tối ưu (Kociemba)',
                en: '01. Optimal Solution (Kociemba)',
              },
              goal: {
                vi: 'Thuật toán hai pha Kociemba tìm chuỗi nước đi ngắn nhất (~20 nước) để đưa toàn bộ khối Rubik về trạng thái hoàn chỉnh.',
                en: 'Two-Phase Kociemba algorithm computes a near-optimal short sequence (~20 moves) to solve the cube.',
              },
              startStep: 0,
              endStep: moves.length,
            },
          ],
        }
      }

      self.postMessage({ type: 'solved', id: msg.id, result })
    } catch (err) {
      self.postMessage({ type: 'error', id: msg.id, message: (err as Error).message })
    }
  }
}
