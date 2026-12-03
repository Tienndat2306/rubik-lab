import { applyMove } from './moves'
import { SOLVED, type Face } from './facelets'
import type { SolutionResult, SolutionStage, SolutionStep } from './solution'

/**
 * Bộ giải Rubik 3x3 theo phương pháp Beginner (Layer-by-Layer, 7 giai đoạn).
 * Quy ước giữ cố định: U = Trắng (trên), D = Vàng (dưới), F = Xanh lá, R = Đỏ, L = Cam, B = Xanh dương.
 */

type SideFace = 'F' | 'R' | 'B' | 'L'
const SIDE_CW: SideFace[] = ['F', 'L', 'B', 'R'] // xoay theo chiều D (nhìn từ trên xuống: F->R->B->L là D', F->L->B->R là D? Ta sẽ dùng bảng ánh xạ rõ ràng)

// Xoay tên mặt quanh trục Y (nhìn từ trên U xuống, bước k*90° theo chiều kim đồng hồ: F -> L -> B -> R)
const Y_ROT: Record<SideFace, SideFace[]> = {
  F: ['F', 'R', 'B', 'L'],
  R: ['R', 'B', 'L', 'F'],
  B: ['B', 'L', 'F', 'R'],
  L: ['L', 'F', 'R', 'B'],
}

function rotFace(f: Face, k: number): Face {
  if (f === 'U' || f === 'D') return f
  return Y_ROT[f][((k % 4) + 4) % 4]
}

function rotMove(m: string, k: number): string {
  return rotFace(m[0] as Face, k) + m.slice(1)
}

function rotAlg(alg: string, k: number): string[] {
  return alg
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((m) => rotMove(m, k))
}

// Chỉ số facelet của 12 cạnh (cặp [ô1, ô2])
const EDGES: { name: string; idx: [number, number]; colors: [Face, Face] }[] = [
  { name: 'UR', idx: [5, 10], colors: ['U', 'R'] },
  { name: 'UF', idx: [7, 19], colors: ['U', 'F'] },
  { name: 'UL', idx: [3, 37], colors: ['U', 'L'] },
  { name: 'UB', idx: [1, 46], colors: ['U', 'B'] },
  { name: 'DR', idx: [32, 16], colors: ['D', 'R'] },
  { name: 'DF', idx: [28, 25], colors: ['D', 'F'] },
  { name: 'DL', idx: [30, 43], colors: ['D', 'L'] },
  { name: 'DB', idx: [34, 52], colors: ['D', 'B'] },
  { name: 'FR', idx: [23, 12], colors: ['F', 'R'] },
  { name: 'FL', idx: [21, 41], colors: ['F', 'L'] },
  { name: 'BL', idx: [50, 39], colors: ['B', 'L'] },
  { name: 'BR', idx: [48, 14], colors: ['B', 'R'] },
]

// Chỉ số facelet của 8 góc (bộ 3 [U/D, mặt1, mặt2])
const CORNERS: { name: string; idx: [number, number, number]; colors: [Face, Face, Face] }[] = [
  { name: 'URF', idx: [8, 9, 20], colors: ['U', 'R', 'F'] },
  { name: 'UFL', idx: [6, 18, 38], colors: ['U', 'F', 'L'] },
  { name: 'ULB', idx: [0, 36, 47], colors: ['U', 'L', 'B'] },
  { name: 'UBR', idx: [2, 45, 11], colors: ['U', 'B', 'R'] },
  { name: 'DFR', idx: [29, 26, 15], colors: ['D', 'F', 'R'] },
  { name: 'DLF', idx: [27, 44, 24], colors: ['D', 'L', 'F'] },
  { name: 'DBL', idx: [33, 53, 42], colors: ['D', 'B', 'L'] },
  { name: 'DRB', idx: [35, 17, 51], colors: ['D', 'R', 'B'] },
]

const ALL_MOVES = [
  'U', "U'", 'U2',
  'D', "D'", 'D2',
  'R', "R'", 'R2',
  'L', "L'", 'L2',
  'F', "F'", 'F2',
  'B', "B'", 'B2',
]

function isEdgeSolved(state: string, edgeName: string): boolean {
  const e = EDGES.find((x) => x.name === edgeName)!
  return state[e.idx[0]] === e.colors[0] && state[e.idx[1]] === e.colors[1]
}

function isCornerSolved(state: string, cornerName: string): boolean {
  const c = CORNERS.find((x) => x.name === cornerName)!
  return (
    state[c.idx[0]] === c.colors[0] &&
    state[c.idx[1]] === c.colors[1] &&
    state[c.idx[2]] === c.colors[2]
  )
}

function cornerHasColors(state: string, slotName: string, target: [Face, Face, Face]): boolean {
  const c = CORNERS.find((x) => x.name === slotName)!
  const cols = [state[c.idx[0]], state[c.idx[1]], state[c.idx[2]]]
  return target.every((t) => cols.includes(t))
}

function edgeHasColors(state: string, slotName: string, a: Face, b: Face): boolean {
  const e = EDGES.find((x) => x.name === slotName)!
  const c0 = state[e.idx[0]]
  const c1 = state[e.idx[1]]
  return (c0 === a && c1 === b) || (c0 === b && c1 === a)
}

/** BFS nhỏ tìm dãy nước ngắn nhất thoả mãn điều kiện mục tiêu. */
function bfs(
  start: string,
  goal: (s: string) => boolean,
  allowedMoves: string[],
  maxDepth: number,
  keyFn: (s: string) => string,
): string[] {
  if (goal(start)) return []
  const visited = new Set<string>([keyFn(start)])
  const queue: { s: string; path: string[]; lastFace: string }[] = [
    { s: start, path: [], lastFace: '' },
  ]
  while (queue.length > 0) {
    const cur = queue.shift()!
    if (cur.path.length >= maxDepth) continue
    for (const m of allowedMoves) {
      if (m[0] === cur.lastFace) continue
      const ns = applyMove(cur.s, m)
      const path = [...cur.path, m]
      if (goal(ns)) return path
      const k = keyFn(ns)
      if (!visited.has(k)) {
        visited.add(k)
        queue.push({ s: ns, path, lastFace: m[0] })
      }
    }
  }
  throw new Error('Không tìm thấy bước giải Beginner cho trạng thái hiện tại.')
}

class Builder {
  state: string
  steps: SolutionStep[] = []
  stages: SolutionStage[] = []
  private curStage = -1

  constructor(start: string) {
    this.state = start
  }

  beginStage(id: string, title: string, goal: string) {
    this.curStage = this.stages.length
    this.stages.push({
      id,
      index: this.curStage + 1,
      title,
      goal,
      startStep: this.steps.length,
      endStep: this.steps.length,
    })
  }

  endStage() {
    if (this.curStage >= 0) {
      this.stages[this.curStage].endStep = this.steps.length
    }
  }

  push(moves: string[], formula?: string, reason?: string) {
    for (const m of moves) {
      this.state = applyMove(this.state, m)
      this.steps.push({
        move: m,
        stageIndex: this.curStage,
        formula,
        reason,
      })
    }
  }
}

/** Giai đoạn 1: Dấu cộng trắng ở mặt U (UF, UR, UB, UL). */
function solveWhiteCross(b: Builder) {
  b.beginStage(
    'white-cross',
    '01. Dấu cộng trắng',
    'Đưa 4 viên cạnh có màu trắng lên mặt trên (U) sao cho khớp màu với 4 tâm xung quanh.',
  )
  const crossEdges = ['UF', 'UR', 'UB', 'UL']
  const edgeLabel: Record<string, string> = {
    UF: 'Trắng–Xanh lá',
    UR: 'Trắng–Đỏ',
    UB: 'Trắng–Xanh dương',
    UL: 'Trắng–Cam',
  }

  for (let i = 0; i < crossEdges.length; i++) {
    const target = crossEdges[i]
    const keep = crossEdges.slice(0, i)
    if (isEdgeSolved(b.state, target)) continue

    // Chỉ theo dõi các ô thuộc cạnh cần giữ và vị trí của viên target
    const targetColors = EDGES.find((e) => e.name === target)!.colors
    const keyFn = (s: string) => {
      const kept = keep.map((name) => {
        const e = EDGES.find((x) => x.name === name)!
        return s[e.idx[0]] + s[e.idx[1]]
      })
      let pos = ''
      for (const e of EDGES) {
        const c0 = s[e.idx[0]]
        const c1 = s[e.idx[1]]
        if (
          (c0 === targetColors[0] && c1 === targetColors[1]) ||
          (c0 === targetColors[1] && c1 === targetColors[0])
        ) {
          pos = e.name + ':' + c0 + c1
          break
        }
      }
      return kept.join('|') + '#' + pos
    }

    const path = bfs(
      b.state,
      (s) => keep.every((k) => isEdgeSolved(s, k)) && isEdgeSolved(s, target),
      ALL_MOVES,
      6,
      keyFn,
    )
    b.push(
      path,
      path.join(' '),
      `Đưa cạnh ${edgeLabel[target]} lên đúng vị trí dấu cộng trắng mà không làm lệch các cạnh trắng đã xếp.`,
    )
  }
  b.endStage()
}

/** Giai đoạn 2: 4 góc trắng hoàn thành tầng 1 (URF, UBR, ULB, UFL). */
function solveWhiteCorners(b: Builder) {
  b.beginStage(
    'white-corners',
    '02. 4 góc tầng 1',
    'Đưa 4 viên góc trắng về đúng góc mặt trên bằng công thức lặp R\' D\' R D (và biến thể tương ứng từng góc).',
  )

  const targets: {
    uSlot: string
    dSlot: string
    colors: [Face, Face, Face]
    rotK: number
    label: string
  }[] = [
    { uSlot: 'URF', dSlot: 'DFR', colors: ['U', 'R', 'F'], rotK: 0, label: 'Trắng–Đỏ–Xanh lá' },
    { uSlot: 'UBR', dSlot: 'DRB', colors: ['U', 'B', 'R'], rotK: 1, label: 'Trắng–Xanh dương–Đỏ' },
    { uSlot: 'ULB', dSlot: 'DBL', colors: ['U', 'L', 'B'], rotK: 2, label: 'Trắng–Cam–Xanh dương' },
    { uSlot: 'UFL', dSlot: 'DLF', colors: ['U', 'F', 'L'], rotK: 3, label: 'Trắng–Xanh lá–Cam' },
  ]

  const uSlots = ['URF', 'UBR', 'ULB', 'UFL']
  const uSlotRot: Record<string, number> = { URF: 0, UBR: 1, ULB: 2, UFL: 3 }

  for (const t of targets) {
    if (isCornerSolved(b.state, t.uSlot)) continue

    // Nếu viên góc đang kẹt ở tầng U (sai chỗ hoặc sai hướng), đẩy xuống tầng D bằng trigger của ô đó
    const stuckSlot = uSlots.find((slot) => cornerHasColors(b.state, slot, t.colors))
    if (stuckSlot) {
      const popAlg = rotAlg("R' D' R D", uSlotRot[stuckSlot])
      b.push(
        popAlg,
        popAlg.join(' '),
        `Viên góc ${t.label} đang nằm sai ở tầng trên — dùng công thức ${popAlg.join(' ')} để đưa nó xuống tầng dưới.`,
      )
    }

    // Xoay tầng D để đưa viên góc về ngay dưới ô đích (dSlot)
    for (const dm of [[], ['D'], ["D'"], ['D2']]) {
      const test = dm.reduce((st, m) => applyMove(st, m), b.state)
      if (cornerHasColors(test, t.dSlot, t.colors)) {
        if (dm.length) {
          b.push(
            dm,
            dm.join(' '),
            `Xoay mặt dưới để đặt góc ${t.label} ngay bên dưới vị trí đích ở tầng 1.`,
          )
        }
        break
      }
    }

    // Lặp công thức R' D' R D (đã xoay theo góc) tối đa 5 lần cho đến khi góc khớp hoàn toàn
    const insertAlg = rotAlg("R' D' R D", t.rotK)
    for (let rep = 0; rep < 5 && !isCornerSolved(b.state, t.uSlot); rep++) {
      b.push(
        insertAlg,
        insertAlg.join(' '),
        `Lặp công thức ${insertAlg.join(' ')} để nhét góc ${t.label} lên tầng 1 mà không làm hỏng dấu cộng trắng.`,
      )
    }
  }
  b.endStage()
}

/** Giai đoạn 3: 4 cạnh tầng 2 (FR, BR, BL, FL). */
function solveMiddleLayer(b: Builder) {
  b.beginStage(
    'middle-layer',
    '03. 4 cạnh tầng 2',
    'Đưa 4 viên cạnh không chứa màu vàng vào đúng vị trí tầng giữa mà không làm xáo trộn tầng 1.',
  )

  // Với U (Trắng) ở trên, D (Vàng) ở dưới:
  // Khi nhìn mặt F (rotK = 0), ô đích là FR (bên phải F):
  // - Đưa cạnh từ DF (màu F ở F, màu R ở D) lên FR: D' R' D R D F D' F'
  // - Đưa cạnh từ DR (màu R ở R, màu F ở D) lên FR: D F D' F' D' R' D R
  const middleTargets: {
    slot: string
    a: Face
    bFace: Face
    rotK: number
    dfSlot: string
    drSlot: string
    label: string
  }[] = [
    { slot: 'FR', a: 'F', bFace: 'R', rotK: 0, dfSlot: 'DF', drSlot: 'DR', label: 'Xanh lá–Đỏ' },
    { slot: 'BR', a: 'R', bFace: 'B', rotK: 1, dfSlot: 'DR', drSlot: 'DB', label: 'Đỏ–Xanh dương' },
    { slot: 'BL', a: 'B', bFace: 'L', rotK: 2, dfSlot: 'DB', drSlot: 'DL', label: 'Xanh dương–Cam' },
    { slot: 'FL', a: 'L', bFace: 'F', rotK: 3, dfSlot: 'DL', drSlot: 'DF', label: 'Cam–Xanh lá' },
  ]

  const slotRotMap: Record<string, number> = { FR: 0, BR: 1, BL: 2, FL: 3 }
  const middleSlots = ['FR', 'BR', 'BL', 'FL']

  for (const t of middleTargets) {
    if (isEdgeSolved(b.state, t.slot)) continue

    // Nếu cạnh đang kẹt ở tầng giữa (sai ô hoặc bị lật), đẩy nó xuống tầng D
    const stuck = middleSlots.find((sl) => edgeHasColors(b.state, sl, t.a, t.bFace))
    if (stuck) {
      const pop = rotAlg("D' R' D R D F D' F'", slotRotMap[stuck])
      b.push(
        pop,
        pop.join(' '),
        `Cạnh ${t.label} đang kẹt ở tầng 2 — dùng công thức chèn cạnh để đẩy nó xuống tầng dưới trước.`,
      )
    }

    // Xoay tầng D để đặt cạnh vào dfSlot (nếu mặt bên khớp a) hoặc drSlot (nếu mặt bên khớp bFace)
    let inserted = false
    for (const dm of [[], ['D'], ["D'"], ['D2']]) {
      const test = dm.reduce((st, m) => applyMove(st, m), b.state)
      const eDf = EDGES.find((x) => x.name === t.dfSlot)!
      // eDf.idx = [D-facelet, side-facelet]
      if (test[eDf.idx[1]] === t.a && test[eDf.idx[0]] === t.bFace) {
        if (dm.length) {
          b.push(dm, dm.join(' '), `Xoay tầng dưới để căn màu cạnh ${t.label} trùng với tâm mặt bên.`)
        }
        const alg = rotAlg("D' R' D R D F D' F'", t.rotK)
        b.push(
          alg,
          alg.join(' '),
          `Chèn cạnh ${t.label} từ tầng dưới lên khe phải ở tầng 2 bằng công thức ${alg.join(' ')}.`,
        )
        inserted = true
        break
      }

      const eDr = EDGES.find((x) => x.name === t.drSlot)!
      if (test[eDr.idx[1]] === t.bFace && test[eDr.idx[0]] === t.a) {
        if (dm.length) {
          b.push(dm, dm.join(' '), `Xoay tầng dưới để căn màu cạnh ${t.label} trùng với tâm mặt bên.`)
        }
        const alg = rotAlg("D F D' F' D' R' D R", t.rotK)
        b.push(
          alg,
          alg.join(' '),
          `Chèn cạnh ${t.label} từ tầng dưới lên khe trái ở tầng 2 bằng công thức ${alg.join(' ')}.`,
        )
        inserted = true
        break
      }
    }

    if (!inserted) {
      throw new Error(`Không chèn được cạnh tầng 2: ${t.slot}`)
    }
  }
  b.endStage()
}

/** Giai đoạn 4: Dấu cộng vàng ở mặt D (lật 4 cạnh tầng dưới sao cho màu vàng hướng xuống D). */
function solveYellowCross(b: Builder) {
  b.beginStage(
    'yellow-cross',
    '04. Dấu cộng vàng',
    'Tạo chữ thập vàng ở mặt dưới (D) bằng công thức F L D L\' D\' F\' (chưa cần khớp màu cạnh bên).',
  )

  // 4 ô cạnh trên mặt D: DF(28), DR(32), DB(34), DL(30)
  const isCross = (s: string) => s[28] === 'D' && s[32] === 'D' && s[34] === 'D' && s[30] === 'D'

  for (let guard = 0; guard < 6 && !isCross(b.state); guard++) {
    const f = b.state[28] === 'D'
    const r = b.state[32] === 'D'
    const bk = b.state[34] === 'D'
    const l = b.state[30] === 'D'
    const count = [f, r, bk, l].filter(Boolean).length

    if (count === 0) {
      const alg = ['F', 'L', 'D', "L'", "D'", "F'"]
      b.push(alg, alg.join(' '), 'Chưa có cạnh vàng nào đúng hướng (dạng Chấm) — áp dụng F L D L\' D\' F\' để tạo góc chữ L.')
    } else if ((l && r) || (f && bk)) {
      // Dạng Đường thẳng: cần đặt đường thẳng nằm ngang (L-R) trước khi chạy F L D L' D' F'
      if (f && bk) {
        b.push(['D'], 'D', 'Xoay mặt dưới để đặt đường thẳng vàng nằm ngang trước khi áp dụng công thức.')
      }
      const alg = ['F', 'L', 'D', "L'", "D'", "F'"]
      b.push(alg, alg.join(' '), 'Dạng Đường thẳng — áp dụng F L D L\' D\' F\' để hoàn thành dấu cộng vàng.')
    } else {
      // Dạng Chữ L (2 cạnh kề nhau): công thức F L D L' D' F' biến 0110 (R và B đã vàng) -> 0101 (Đường ngang L-R) -> 1111.
      let dMove: string[] = []
      if (f && r) dMove = ['D']
      else if (f && l) dMove = ['D2']
      else if (bk && l) dMove = ["D'"]
      if (dMove.length) {
        b.push(dMove, dMove.join(' '), 'Xoay mặt dưới để đặt góc chữ L vàng về đúng hướng chuẩn bị.')
      }
      const alg = ['F', 'L', 'D', "L'", "D'", "F'"]
      b.push(alg, alg.join(' '), 'Dạng Chữ L — áp dụng F L D L\' D\' F\' để tiến tới dấu cộng vàng.')
    }
  }

  b.endStage()
}

/** Giai đoạn 5: Khớp màu 4 cạnh vàng với 4 tâm mặt bên. */
function solveYellowEdges(b: Builder) {
  b.beginStage(
    'yellow-edges',
    '05. Khớp cạnh vàng',
    'Hoán đổi các cạnh vàng bằng công thức Sune (L D L\' D L D2 L\') để cả 4 cạnh trùng màu với 4 mặt bên.',
  )

  const dEdges = ['DF', 'DR', 'DB', 'DL'] as const
  const matched = (s: string) => dEdges.filter((name) => isEdgeSolved(s, name))

  // Xoay D để có ít nhất 2 cạnh khớp tâm
  const alignD = () => {
    let bestMove: string[] = []
    let bestCount = matched(b.state).length
    for (const dm of [['D'], ["D'"], ['D2']]) {
      const test = dm.reduce((st, m) => applyMove(st, m), b.state)
      const cnt = matched(test).length
      if (cnt > bestCount) {
        bestCount = cnt
        bestMove = dm
      }
    }
    if (bestMove.length) {
      b.push(bestMove, bestMove.join(' '), 'Xoay mặt dưới để có tối đa cạnh vàng trùng màu với tâm mặt bên.')
    }
  }

  alignD()

  // Công thức Sune trên mặt D: L D L' D L D2 L' D giữ cố định DF và DR? Ta kiểm tra trực tiếp bằng xoay rotK!
  for (let guard = 0; guard < 4 && matched(b.state).length < 4; guard++) {
    const m = matched(b.state)
    // Nếu 2 cạnh khớp kề nhau, thử 4 hướng xoay rotK của Sune xem hướng nào đưa thẳng về 4 cạnh khớp (sau align D)
    let chosenK = 0
    let foundDirect = false
    for (let k = 0; k < 4; k++) {
      const alg = rotAlg("L D L' D L D2 L'", k)
      const after = alg.reduce((st, mv) => applyMove(st, mv), b.state)
      for (const dm of [[], ['D'], ["D'"], ['D2']]) {
        const afterD = dm.reduce((st, mv) => applyMove(st, mv), after)
        if (matched(afterD).length === 4) {
          chosenK = k
          foundDirect = true
          break
        }
      }
      if (foundDirect) break
    }

    const alg = rotAlg("L D L' D L D2 L'", chosenK)
    b.push(
      alg,
      alg.join(' '),
      m.length === 2 && !foundDirect
        ? `Hai cạnh đúng đang nằm đối diện — áp dụng Sune (${alg.join(' ')}) một lần để đưa về cặp kề nhau.`
        : `Áp dụng công thức Sune (${alg.join(' ')}) để hoán đổi 2 cạnh vàng chưa khớp.`,
    )
    alignD()
  }

  b.endStage()
}

/** Giai đoạn 6: Đưa 4 góc vàng về đúng ô vị trí (chưa cần đúng hướng màu vàng). */
function solveYellowCornerPositions(b: Builder) {
  b.beginStage(
    'yellow-corner-pos',
    '06. Xếp vị trí góc vàng',
    'Dùng công thức Niklas (D L D\' R\' D L\' D\' R) để xoay vòng 3 góc vàng còn lại về đúng vị trí.',
  )

  const dCornerSlots: { slot: string; colors: [Face, Face, Face] }[] = [
    { slot: 'DFR', colors: ['D', 'F', 'R'] },
    { slot: 'DRB', colors: ['D', 'R', 'B'] },
    { slot: 'DBL', colors: ['D', 'B', 'L'] },
    { slot: 'DLF', colors: ['D', 'L', 'F'] },
  ]

  const inPlaceCount = (s: string) =>
    dCornerSlots.filter((c) => cornerHasColors(s, c.slot, c.colors)).length

  // Niklas trên mặt D: D L D' R' D L' D' R giữ cố định 1 góc và xoay vòng 3 góc còn lại
  for (let guard = 0; guard < 6 && inPlaceCount(b.state) < 4; guard++) {
    let bestK = 0
    let bestScore = -1
    for (let k = 0; k < 4; k++) {
      const alg = rotAlg("D L D' R' D L' D' R", k)
      const after = alg.reduce((st, mv) => applyMove(st, mv), b.state)
      const sc = inPlaceCount(after)
      if (sc > bestScore) {
        bestScore = sc
        bestK = k
      }
    }
    const alg = rotAlg("D L D' R' D L' D' R", bestK)
    b.push(
      alg,
      alg.join(' '),
      inPlaceCount(b.state) === 0
        ? `Chưa có góc vàng nào đúng vị trí — áp dụng Niklas (${alg.join(' ')}) để tạo 1 góc làm mốc.`
        : `Giữ cố định góc đã đúng vị trí và dùng Niklas (${alg.join(' ')}) để xoay vòng 3 góc còn lại.`,
    )
  }

  b.endStage()
}

/** Giai đoạn 7: Xoay đúng hướng các góc vàng và hoàn tất khối Rubik. */
function solveYellowCornerOrientation(b: Builder) {
  b.beginStage(
    'yellow-corner-orient',
    '07. Xoay góc vàng & hoàn tất',
    'Đưa từng góc chưa lật vàng về ô DFR, lặp bộ 4 nước R U R\' U\' đến khi mặt vàng hướng xuống dưới, rồi xoay lại mặt D.',
  )

  // Lưu ý: chỉ xoay mặt D để đưa từng góc cần lật về vị trí DFR (ô 29 là mặt D của góc DFR)
  const trigger = ['R', 'U', "R'", "U'"]

  for (let i = 0; i < 4; i++) {
    // Lặp R U R' U' tối đa 4 lần cho góc đang ở DFR cho tới khi ô 29 là 'D'
    for (let rep = 0; rep < 4 && b.state[29] !== 'D'; rep++) {
      b.push(
        trigger,
        "R U R' U'",
        'Lặp bộ 4 nước R U R\' U\' để xoay góc vàng tại vị trí DFR cho đến khi mặt vàng úp xuống dưới (tầng trên tạm xáo nhưng sẽ tự phục hồi).',
      )
    }
    if (i < 3) {
      // Nếu còn góc nào ở D chưa có màu vàng ở mặt D (27, 29, 33, 35)
      if (b.state[27] !== 'D' || b.state[29] !== 'D' || b.state[33] !== 'D' || b.state[35] !== 'D') {
        b.push(['D'], 'D', 'Chỉ xoay mặt dưới (D) để đưa góc vàng tiếp theo vào vị trí DFR.')
      }
    }
  }

  // Xoay mặt D lần cuối để khớp toàn bộ 6 mặt
  if (b.state !== SOLVED) {
    for (const dm of [['D'], ["D'"], ['D2']]) {
      const test = dm.reduce((st, m) => applyMove(st, m), b.state)
      if (test === SOLVED) {
        b.push(dm, dm.join(' '), 'Xoay mặt dưới lần cuối để hoàn thành toàn bộ khối Rubik!')
        break
      }
    }
  }

  b.endStage()
}

// Giữ SIDE_CW được dùng để tránh cảnh báo unused nếu cần
void SIDE_CW

export function solveBeginner(start: string): SolutionResult {
  const b = new Builder(start)
  if (start !== SOLVED) {
    solveWhiteCross(b)
    solveWhiteCorners(b)
    solveMiddleLayer(b)
    solveYellowCross(b)
    solveYellowEdges(b)
    solveYellowCornerPositions(b)
    solveYellowCornerOrientation(b)
  }

  if (b.state !== SOLVED) {
    throw new Error('Bộ giải Beginner chưa đưa được Rubik về trạng thái hoàn chỉnh.')
  }

  return {
    mode: 'beginner',
    moves: b.steps.map((s) => s.move),
    steps: b.steps,
    stages: b.stages,
  }
}
