import { describe, expect, it } from 'vitest'
import Cube from 'cubejs'
import { SOLVED } from './facelets'
import { applyMove, buildStates, invert, scrambledState } from './moves'
import { validate } from './validate'
import { solveBeginner } from './beginner'

describe('validate', () => {
  it('chấp nhận Rubik đã giải', () => expect(validate(SOLVED).ok).toBe(true))

  it('chấp nhận Rubik xáo ngẫu nhiên', () => {
    for (let i = 0; i < 20; i++) expect(validate(scrambledState()).ok).toBe(true)
  })

  it('bắt lỗi sai số lượng màu', () => {
    const bad = 'R' + SOLVED.slice(1)
    expect(validate(bad).ok).toBe(false)
  })

  it('bắt lỗi một cạnh bị lật', () => {
    const s = SOLVED.split('')
    ;[s[5], s[10]] = [s[10], s[5]] // đổi 2 ô của cạnh UR
    expect(validate(s.join('')).ok).toBe(false)
  })
})

describe('moves', () => {
  it('nước đi và nước ngược triệt tiêu nhau', () => {
    for (const m of ['R', "U'", 'F2', 'B', "L'", 'D2'])
      expect(applyMove(applyMove(SOLVED, m), invert(m))).toBe(SOLVED)
  })

  it('áp dụng lời giải thì ra trạng thái đã giải', () => {
    Cube.initSolver()
    const start = scrambledState()
    const moves = Cube.fromString(start).solve().trim().split(/\s+/).filter(Boolean)
    const states = buildStates(start, moves)
    expect(states[states.length - 1]).toBe(SOLVED)
  })
})

describe('beginner solver', () => {
  it('trả về rỗng nếu Rubik đã giải', () => {
    const res = solveBeginner(SOLVED)
    expect(res.moves).toEqual([])
  })

  it('giải thành công 30 trạng thái xáo ngẫu nhiên qua 7 giai đoạn', () => {
    for (let i = 0; i < 30; i++) {
      const start = scrambledState(22)
      const res = solveBeginner(start)
      expect(res.stages.length).toBe(7)
      const states = buildStates(start, res.moves)
      expect(states[states.length - 1]).toBe(SOLVED)
    }
  })
})
