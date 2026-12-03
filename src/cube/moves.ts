import Cube from 'cubejs'
import { FACES, SOLVED, type Face } from './facelets'

export const applyMove = (state: string, move: string) =>
  Cube.fromString(state).move(move).asString()

export function invert(move: string): string {
  if (move.endsWith('2')) return move
  return move.endsWith("'") ? move[0] : move[0] + "'"
}

/** states[k] = trạng thái sau k nước đi (states[0] là trạng thái người dùng nhập). */
export function buildStates(start: string, moves: string[]): string[] {
  const out = [start]
  for (const m of moves) out.push(applyMove(out[out.length - 1], m))
  return out
}

const AXIS_OF: Record<Face, number> = { U: 0, D: 0, R: 1, L: 1, F: 2, B: 2 }

/** Sinh chuỗi scramble chuẩn (không lặp cùng mặt hoặc lặp vô nghĩa trên cùng trục như R L R). */
export function generateScramble(len = 20): string[] {
  const moves: string[] = []
  let last: Face | null = null
  let prev: Face | null = null
  for (let i = 0; i < len; i++) {
    let f: Face
    do {
      f = FACES[Math.floor(Math.random() * 6)]
    } while (f === last || (prev !== null && AXIS_OF[f] === AXIS_OF[last!] && f === prev))
    prev = last
    last = f
    moves.push(f + ['', "'", '2'][Math.floor(Math.random() * 3)])
  }
  return moves
}

/** Tạo Rubik xáo trộn ngẫu nhiên để thử nghiệm. */
export function scrambledState(len = 22): string {
  return generateScramble(len).reduce((st, m) => applyMove(st, m), SOLVED)
}
