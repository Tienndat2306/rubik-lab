import { applyMove } from './moves'
import { SOLVED, type Face } from './facelets'
import type { LocalizedText } from '../i18n'
import type { SolutionResult, SolutionStage, SolutionStep } from './solution'

/**
 * Bộ giải Rubik 3x3 theo phương pháp Beginner (Layer-by-Layer, 7 giai đoạn).
 * Quy ước giữ cố định: U = Trắng (trên), D = Vàng (dưới), F = Xanh lá, R = Đỏ, L = Cam, B = Xanh dương.
 */

type SideFace = 'F' | 'R' | 'B' | 'L'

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
  throw new Error('Could not find a Beginner step for this state.')
}

class Builder {
  state: string
  steps: SolutionStep[] = []
  stages: SolutionStage[] = []
  private curStage = -1

  constructor(start: string) {
    this.state = start
  }

  beginStage(id: string, title: LocalizedText, goal: LocalizedText) {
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

  push(moves: string[], formula?: string, reason?: LocalizedText) {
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

/** Stage 1: White Cross on U */
function solveWhiteCross(b: Builder) {
  b.beginStage(
    'white-cross',
    { vi: '01. Dấu cộng trắng', en: '01. White Cross' },
    {
      vi: 'Đưa 4 viên cạnh có màu trắng lên mặt trên (U) sao cho khớp màu với 4 tâm xung quanh.',
      en: 'Place all 4 white edges on the Up (U) face matching their adjacent side centers.',
    },
  )
  const crossEdges = ['UF', 'UR', 'UB', 'UL']
  const edgeLabel: Record<string, LocalizedText> = {
    UF: { vi: 'Trắng–Xanh lá', en: 'White–Green' },
    UR: { vi: 'Trắng–Đỏ', en: 'White–Red' },
    UB: { vi: 'Trắng–Xanh dương', en: 'White–Blue' },
    UL: { vi: 'Trắng–Cam', en: 'White–Orange' },
  }

  for (let i = 0; i < crossEdges.length; i++) {
    const target = crossEdges[i]
    const keep = crossEdges.slice(0, i)
    if (isEdgeSolved(b.state, target)) continue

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
    b.push(path, path.join(' '), {
      vi: `Đưa cạnh ${edgeLabel[target].vi} lên đúng vị trí dấu cộng trắng mà không làm lệch các cạnh trắng đã xếp.`,
      en: `Move the ${edgeLabel[target].en} edge into the white cross without disturbing previously solved white edges.`,
    })
  }
  b.endStage()
}

/** Stage 2: White Corners (First Layer) */
function solveWhiteCorners(b: Builder) {
  b.beginStage(
    'white-corners',
    { vi: '02. 4 góc tầng 1', en: '02. White Corners' },
    {
      vi: "Đưa 4 viên góc trắng về đúng góc mặt trên bằng công thức lặp R' D' R D.",
      en: "Insert all 4 white corners into the top layer using the repeated R' D' R D trigger.",
    },
  )

  const targets: {
    uSlot: string
    dSlot: string
    colors: [Face, Face, Face]
    rotK: number
    label: LocalizedText
  }[] = [
    { uSlot: 'URF', dSlot: 'DFR', colors: ['U', 'R', 'F'], rotK: 0, label: { vi: 'Trắng–Đỏ–Xanh lá', en: 'White–Red–Green' } },
    { uSlot: 'UBR', dSlot: 'DRB', colors: ['U', 'B', 'R'], rotK: 1, label: { vi: 'Trắng–Xanh dương–Đỏ', en: 'White–Blue–Red' } },
    { uSlot: 'ULB', dSlot: 'DBL', colors: ['U', 'L', 'B'], rotK: 2, label: { vi: 'Trắng–Cam–Xanh dương', en: 'White–Orange–Blue' } },
    { uSlot: 'UFL', dSlot: 'DLF', colors: ['U', 'F', 'L'], rotK: 3, label: { vi: 'Trắng–Xanh lá–Cam', en: 'White–Green–Orange' } },
  ]

  const uSlots = ['URF', 'UBR', 'ULB', 'UFL']
  const uSlotRot: Record<string, number> = { URF: 0, UBR: 1, ULB: 2, UFL: 3 }

  for (const t of targets) {
    if (isCornerSolved(b.state, t.uSlot)) continue

    const stuckSlot = uSlots.find((slot) => cornerHasColors(b.state, slot, t.colors))
    if (stuckSlot) {
      const popAlg = rotAlg("R' D' R D", uSlotRot[stuckSlot])
      b.push(popAlg, popAlg.join(' '), {
        vi: `Viên góc ${t.label.vi} đang nằm sai ở tầng trên — dùng công thức ${popAlg.join(' ')} để đưa nó xuống tầng dưới.`,
        en: `The ${t.label.en} corner is stuck in the top layer — use ${popAlg.join(' ')} to pop it down to the bottom layer.`,
      })
    }

    for (const dm of [[], ['D'], ["D'"], ['D2']]) {
      const test = dm.reduce((st, m) => applyMove(st, m), b.state)
      if (cornerHasColors(test, t.dSlot, t.colors)) {
        if (dm.length) {
          b.push(dm, dm.join(' '), {
            vi: `Xoay mặt dưới để đặt góc ${t.label.vi} ngay bên dưới vị trí đích ở tầng 1.`,
            en: `Turn the bottom face to position the ${t.label.en} corner directly beneath its target slot.`,
          })
        }
        break
      }
    }

    const insertAlg = rotAlg("R' D' R D", t.rotK)
    for (let rep = 0; rep < 5 && !isCornerSolved(b.state, t.uSlot); rep++) {
      b.push(insertAlg, insertAlg.join(' '), {
        vi: `Lặp công thức ${insertAlg.join(' ')} để nhét góc ${t.label.vi} lên tầng 1 mà không làm hỏng dấu cộng trắng.`,
        en: `Repeat ${insertAlg.join(' ')} to insert and orient the ${t.label.en} corner while preserving the white cross.`,
      })
    }
  }
  b.endStage()
}

/** Stage 3: Middle Layer Edges */
function solveMiddleLayer(b: Builder) {
  b.beginStage(
    'middle-layer',
    { vi: '03. 4 cạnh tầng 2', en: '03. Middle Layer' },
    {
      vi: 'Đưa 4 viên cạnh không chứa màu vàng vào đúng vị trí tầng giữa mà không làm xáo trộn tầng 1.',
      en: 'Insert the 4 non-yellow edges into the middle layer without disturbing the first layer.',
    },
  )

  const middleTargets: {
    slot: string
    a: Face
    bFace: Face
    rotK: number
    dfSlot: string
    drSlot: string
    label: LocalizedText
  }[] = [
    { slot: 'FR', a: 'F', bFace: 'R', rotK: 0, dfSlot: 'DF', drSlot: 'DR', label: { vi: 'Xanh lá–Đỏ', en: 'Green–Red' } },
    { slot: 'BR', a: 'R', bFace: 'B', rotK: 1, dfSlot: 'DR', drSlot: 'DB', label: { vi: 'Đỏ–Xanh dương', en: 'Red–Blue' } },
    { slot: 'BL', a: 'B', bFace: 'L', rotK: 2, dfSlot: 'DB', drSlot: 'DL', label: { vi: 'Xanh dương–Cam', en: 'Blue–Orange' } },
    { slot: 'FL', a: 'L', bFace: 'F', rotK: 3, dfSlot: 'DL', drSlot: 'DF', label: { vi: 'Cam–Xanh lá', en: 'Orange–Green' } },
  ]

  const slotRotMap: Record<string, number> = { FR: 0, BR: 1, BL: 2, FL: 3 }
  const middleSlots = ['FR', 'BR', 'BL', 'FL']

  for (const t of middleTargets) {
    if (isEdgeSolved(b.state, t.slot)) continue

    const stuck = middleSlots.find((sl) => edgeHasColors(b.state, sl, t.a, t.bFace))
    if (stuck) {
      const pop = rotAlg("D' R' D R D F D' F'", slotRotMap[stuck])
      b.push(pop, pop.join(' '), {
        vi: `Cạnh ${t.label.vi} đang kẹt ở tầng 2 — dùng công thức chèn cạnh để đẩy nó xuống tầng dưới trước.`,
        en: `The ${t.label.en} edge is stuck in the middle layer — pop it out to the bottom layer first.`,
      })
    }

    let inserted = false
    for (const dm of [[], ['D'], ["D'"], ['D2']]) {
      const test = dm.reduce((st, m) => applyMove(st, m), b.state)
      const eDf = EDGES.find((x) => x.name === t.dfSlot)!
      if (test[eDf.idx[1]] === t.a && test[eDf.idx[0]] === t.bFace) {
        if (dm.length) {
          b.push(dm, dm.join(' '), {
            vi: `Xoay tầng dưới để căn màu cạnh ${t.label.vi} trùng với tâm mặt bên.`,
            en: `Turn the bottom face to align the ${t.label.en} edge with its matching side center.`,
          })
        }
        const alg = rotAlg("D' R' D R D F D' F'", t.rotK)
        b.push(alg, alg.join(' '), {
          vi: `Chèn cạnh ${t.label.vi} từ tầng dưới lên khe phải ở tầng 2 bằng công thức ${alg.join(' ')}.`,
          en: `Insert the ${t.label.en} edge into the right middle-layer slot using ${alg.join(' ')}.`,
        })
        inserted = true
        break
      }

      const eDr = EDGES.find((x) => x.name === t.drSlot)!
      if (test[eDr.idx[1]] === t.bFace && test[eDr.idx[0]] === t.a) {
        if (dm.length) {
          b.push(dm, dm.join(' '), {
            vi: `Xoay tầng dưới để căn màu cạnh ${t.label.vi} trùng với tâm mặt bên.`,
            en: `Turn the bottom face to align the ${t.label.en} edge with its matching side center.`,
          })
        }
        const alg = rotAlg("D F D' F' D' R' D R", t.rotK)
        b.push(alg, alg.join(' '), {
          vi: `Chèn cạnh ${t.label.vi} từ tầng dưới lên khe trái ở tầng 2 bằng công thức ${alg.join(' ')}.`,
          en: `Insert the ${t.label.en} edge into the left middle-layer slot using ${alg.join(' ')}.`,
        })
        inserted = true
        break
      }
    }

    if (!inserted) {
      throw new Error(`Could not insert middle edge: ${t.slot}`)
    }
  }
  b.endStage()
}

/** Stage 4: Yellow Cross on D */
function solveYellowCross(b: Builder) {
  b.beginStage(
    'yellow-cross',
    { vi: '04. Dấu cộng vàng', en: '04. Yellow Cross' },
    {
      vi: "Tạo chữ thập vàng ở mặt dưới (D) bằng công thức F L D L' D' F' (chưa cần khớp màu cạnh bên).",
      en: "Form a yellow cross on the Down (D) face using F L D L' D' F'.",
    },
  )

  const isCross = (s: string) => s[28] === 'D' && s[32] === 'D' && s[34] === 'D' && s[30] === 'D'

  for (let guard = 0; guard < 6 && !isCross(b.state); guard++) {
    const f = b.state[28] === 'D'
    const r = b.state[32] === 'D'
    const bk = b.state[34] === 'D'
    const l = b.state[30] === 'D'
    const count = [f, r, bk, l].filter(Boolean).length

    if (count === 0) {
      const alg = ['F', 'L', 'D', "L'", "D'", "F'"]
      b.push(alg, alg.join(' '), {
        vi: "Chưa có cạnh vàng nào đúng hướng (dạng Chấm) — áp dụng F L D L' D' F' để tạo góc chữ L.",
        en: "Dot pattern (0 yellow edges) — apply F L D L' D' F' to form an L-shape.",
      })
    } else if ((l && r) || (f && bk)) {
      if (f && bk) {
        b.push(['D'], 'D', {
          vi: 'Xoay mặt dưới để đặt đường thẳng vàng nằm ngang trước khi áp dụng công thức.',
          en: 'Turn the bottom face so the yellow line lies horizontally before applying the formula.',
        })
      }
      const alg = ['F', 'L', 'D', "L'", "D'", "F'"]
      b.push(alg, alg.join(' '), {
        vi: "Dạng Đường thẳng — áp dụng F L D L' D' F' để hoàn thành dấu cộng vàng.",
        en: "Line pattern — apply F L D L' D' F' to complete the yellow cross.",
      })
    } else {
      let dMove: string[] = []
      if (f && r) dMove = ['D']
      else if (f && l) dMove = ['D2']
      else if (bk && l) dMove = ["D'"]
      if (dMove.length) {
        b.push(dMove, dMove.join(' '), {
          vi: 'Xoay mặt dưới để đặt góc chữ L vàng về đúng hướng chuẩn bị.',
          en: 'Turn the bottom face to align the yellow L-shape into position.',
        })
      }
      const alg = ['F', 'L', 'D', "L'", "D'", "F'"]
      b.push(alg, alg.join(' '), {
        vi: "Dạng Chữ L — áp dụng F L D L' D' F' để tiến tới dấu cộng vàng.",
        en: "L-shape pattern — apply F L D L' D' F' to advance toward the yellow cross.",
      })
    }
  }

  b.endStage()
}

/** Stage 5: Align Yellow Edges */
function solveYellowEdges(b: Builder) {
  b.beginStage(
    'yellow-edges',
    { vi: '05. Khớp cạnh vàng', en: '05. Align Yellow Edges' },
    {
      vi: "Hoán đổi các cạnh vàng bằng công thức Sune (L D L' D L D2 L') để cả 4 cạnh trùng màu với 4 mặt bên.",
      en: "Permute the yellow cross edges using Sune (L D L' D L D2 L') so all 4 match their side centers.",
    },
  )

  const dEdges = ['DF', 'DR', 'DB', 'DL'] as const
  const matched = (s: string) => dEdges.filter((name) => isEdgeSolved(s, name))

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
      b.push(bestMove, bestMove.join(' '), {
        vi: 'Xoay mặt dưới để có tối đa cạnh vàng trùng màu với tâm mặt bên.',
        en: 'Turn the bottom face to match as many yellow edges as possible with their side centers.',
      })
    }
  }

  alignD()

  for (let guard = 0; guard < 4 && matched(b.state).length < 4; guard++) {
    const m = matched(b.state)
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
        ? {
            vi: `Hai cạnh đúng đang nằm đối diện — áp dụng Sune (${alg.join(' ')}) một lần để đưa về cặp kề nhau.`,
            en: `Two opposite edges match — apply Sune (${alg.join(' ')}) once to get two adjacent matches.`,
          }
        : {
            vi: `Áp dụng công thức Sune (${alg.join(' ')}) để hoán đổi 2 cạnh vàng chưa khớp.`,
            en: `Apply Sune (${alg.join(' ')}) to swap the two unmatched yellow edges.`,
          },
    )
    alignD()
  }

  b.endStage()
}

/** Stage 6: Position Yellow Corners */
function solveYellowCornerPositions(b: Builder) {
  b.beginStage(
    'yellow-corner-pos',
    { vi: '06. Xếp vị trí góc vàng', en: '06. Position Yellow Corners' },
    {
      vi: "Dùng công thức Niklas (D L D' R' D L' D' R) để xoay vòng 3 góc vàng còn lại về đúng vị trí.",
      en: "Cycle the yellow corners into their correct slots using Niklas (D L D' R' D L' D' R).",
    },
  )

  const dCornerSlots: { slot: string; colors: [Face, Face, Face] }[] = [
    { slot: 'DFR', colors: ['D', 'F', 'R'] },
    { slot: 'DRB', colors: ['D', 'R', 'B'] },
    { slot: 'DBL', colors: ['D', 'B', 'L'] },
    { slot: 'DLF', colors: ['D', 'L', 'F'] },
  ]

  const inPlaceCount = (s: string) =>
    dCornerSlots.filter((c) => cornerHasColors(s, c.slot, c.colors)).length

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
        ? {
            vi: `Chưa có góc vàng nào đúng vị trí — áp dụng Niklas (${alg.join(' ')}) để tạo 1 góc làm mốc.`,
            en: `No corner is in place yet — apply Niklas (${alg.join(' ')}) to anchor one corner.`,
          }
        : {
            vi: `Giữ cố định góc đã đúng vị trí và dùng Niklas (${alg.join(' ')}) để xoay vòng 3 góc còn lại.`,
            en: `Keep the solved corner fixed and apply Niklas (${alg.join(' ')}) to cycle the other 3 corners.`,
          },
    )
  }

  b.endStage()
}

/** Stage 7: Orient Yellow Corners & Finish */
function solveYellowCornerOrientation(b: Builder) {
  b.beginStage(
    'yellow-corner-orient',
    { vi: '07. Xoay góc vàng & hoàn tất', en: '07. Orient Corners & Finish' },
    {
      vi: "Đưa từng góc chưa lật vàng về ô DFR, lặp bộ 4 nước R U R' U' đến khi mặt vàng hướng xuống dưới, rồi xoay lại mặt D.",
      en: "Bring each unoriented corner to DFR, repeat R U R' U' until yellow faces down, then align the D face.",
    },
  )

  const trigger = ['R', 'U', "R'", "U'"]

  for (let i = 0; i < 4; i++) {
    for (let rep = 0; rep < 4 && b.state[29] !== 'D'; rep++) {
      b.push(trigger, "R U R' U'", {
        vi: "Lặp bộ 4 nước R U R' U' để xoay góc vàng tại vị trí DFR cho đến khi mặt vàng úp xuống dưới (tầng trên tạm xáo nhưng sẽ tự phục hồi).",
        en: "Repeat R U R' U' to twist the corner at DFR until yellow faces down (the top layer temporarily scrambles and self-restores on the final corner).",
      })
    }
    if (i < 3) {
      if (b.state[27] !== 'D' || b.state[29] !== 'D' || b.state[33] !== 'D' || b.state[35] !== 'D') {
        b.push(['D'], 'D', {
          vi: 'Chỉ xoay mặt dưới (D) để đưa góc vàng tiếp theo vào vị trí DFR.',
          en: 'Turn only the bottom face (D) to bring the next unoriented corner to DFR.',
        })
      }
    }
  }

  if (b.state !== SOLVED) {
    for (const dm of [['D'], ["D'"], ['D2']]) {
      const test = dm.reduce((st, m) => applyMove(st, m), b.state)
      if (test === SOLVED) {
        b.push(dm, dm.join(' '), {
          vi: 'Xoay mặt dưới lần cuối để hoàn thành toàn bộ khối Rubik!',
          en: 'Final D-layer alignment to complete the Rubik’s Cube!',
        })
        break
      }
    }
  }

  b.endStage()
}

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
    throw new Error('Beginner solver did not reach the solved state.')
  }

  return {
    mode: 'beginner',
    moves: b.steps.map((s) => s.move),
    steps: b.steps,
    stages: b.stages,
  }
}
