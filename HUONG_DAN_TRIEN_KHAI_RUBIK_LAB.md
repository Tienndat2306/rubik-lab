# Cube Lab: Hướng dẫn triển khai web hướng dẫn giải Rubik

Tài liệu này mô tả cách xây dựng một website cho phép người dùng **nhập màu Rubik hiện tại**, sau đó hệ thống **tìm lời giải** và **hướng dẫn từng nước đi**, kèm hình Rubik (3D hoặc 2D) sau mỗi bước. Giao diện làm bằng **React** theo bố cục mẫu AlgoLab (nền tối, màu nhấn cam san hô, sidebar trái, khu trực quan ở giữa, panel giải thích bên phải, thanh bước ở dưới).

---

## 1. Mục tiêu và phạm vi

| Nhóm | Nội dung |
|---|---|
| Chức năng 1 | Người dùng tô màu 54 ô trên sơ đồ chữ thập (ô tâm bị khóa) |
| Kiểm tra | Phát hiện nhập sai: sai số lượng màu, cục không tồn tại, sai parity |
| Chức năng 2 | Giải bằng thuật toán Kociemba (khoảng 20 nước), trả về dãy ký hiệu `R U R' ...` |
| Hiển thị | Mỗi bước: tên nước đi bằng tiếng Việt, hoạt ảnh xoay 3D, hoặc bản 2D trải phẳng |
| Điều khiển | Trước / Sau / Tự động phát / Nhảy tới bước bất kỳ / phím ← → |
| Ngoài phạm vi (làm sau) | Quét màu bằng camera, chế độ Beginner (giải theo từng giai đoạn), lưu lịch sử |

**Quyết định kỹ thuật chính:** chạy hoàn toàn ở trình duyệt (không backend). Bộ giải chạy trong Web Worker để không làm đơ giao diện.

---

## 2. Kiến trúc tổng quan

```text
┌────────────────────────── Trình duyệt ──────────────────────────┐
│                                                                  │
│  UI (React)                                                      │
│  ├─ Nhập màu (CubeNet2D editable + Palette)                      │
│  ├─ Kiểm tra hợp lệ (validate.ts)                                │
│  └─ Trình chiếu lời giải (Cube3D / CubeNet2D + StepCard)         │
│            │ chuỗi 54 ký tự                     ▲ mảng nước đi   │
│            ▼                                    │                │
│  useSolver ──postMessage──▶ solver.worker.ts (cubejs / Kociemba) │
│                                                                  │
│  moves.ts: applyMove / buildStates → states[0..n]                │
└──────────────────────────────────────────────────────────────────┘
```

Luồng dữ liệu:

1. `facelets` (chuỗi 54 ký tự) được người dùng chỉnh sửa.
2. `validate(facelets)` kiểm tra, nếu hợp lệ thì gửi sang worker.
3. Worker trả về `moves: string[]`, ví dụ `["R", "U'", "F2"]`.
4. `buildStates(facelets, moves)` tạo `states[0..n]`, trong đó `states[k]` là trạng thái sau k nước đi.
5. UI chỉ cần giữ một con trỏ `step` và vẽ `states[step]`.

---

## 3. Khởi tạo dự án

```bash
npm create vite@latest rubik-lab -- --template react-ts
cd rubik-lab
npm i three @react-three/fiber @react-three/drei cubejs
npm i -D @types/three vitest
npm run dev
```

> **Lưu ý về `cubejs`:** thư viện này không có type nên cần khai báo module (mục 5.1). Nếu `import Cube from 'cubejs'` báo lỗi lúc build, đọc README của gói để import đúng file (`cubejs/lib/cube` và `cubejs/lib/solve`). `Cube.initSolver()` mất vài giây ở lần gọi đầu tiên, vì vậy phải gọi sớm trong worker (mục 5.6).

---

## 4. Cấu trúc thư mục

```text
src/
├─ main.tsx
├─ App.tsx
├─ index.css                    # theme + layout (mục 7.2)
├─ types/
│  └─ cubejs.d.ts
├─ cube/
│  ├─ facelets.ts               # kiểu Face, màu, hằng số, setCell
│  ├─ geometry.ts               # ánh xạ ô -> toạ độ 3D, parseMove
│  ├─ moves.ts                  # applyMove, invert, buildStates, scramble
│  ├─ notation.ts               # ký hiệu -> lời hướng dẫn tiếng Việt
│  ├─ validate.ts               # kiểm tra trạng thái hợp lệ
│  └─ solver.worker.ts          # Kociemba trong Web Worker
├─ hooks/
│  └─ useSolver.ts
└─ components/
   ├─ TopBar.tsx
   ├─ Sidebar.tsx
   ├─ Palette.tsx
   ├─ CubeNet2D.tsx
   ├─ Cube3D.tsx
   ├─ ValidationPanel.tsx
   ├─ StepCard.tsx
   ├─ MoveList.tsx
   └─ Stepper.tsx
```

---

## 5. Lõi logic

### 5.1. Quy ước (đọc kỹ, đây là chỗ dễ sai nhất)

- **Thứ tự mặt:** `U R F D L B` (Trên, Phải, Trước, Dưới, Trái, Sau).
- **Chuỗi 54 ký tự:** 9 ô của U, rồi R, F, D, L, B. Mỗi mặt đọc từ **trái sang phải, từ trên xuống dưới** theo sơ đồ chữ thập bên dưới. Chỉ số ô: `U 0-8`, `R 9-17`, `F 18-26`, `D 27-35`, `L 36-44`, `B 45-53`.
- **Ký tự = mặt mà màu đó thuộc về.** Để đơn giản, app dùng bảng màu chuẩn: U trắng, R đỏ, F xanh lá, D vàng, L cam, B xanh dương. Vì vậy ký tự trong chuỗi chính là màu của ô.
- **Cách cầm Rubik khi nhập:** tâm trắng hướng lên, tâm xanh lá hướng về phía người dùng. Hướng dẫn này phải hiển thị rõ trên giao diện.

```text
          ┌───┐
          │ U │
      ┌───┼───┼───┬───┐
      │ L │ F │ R │ B │
      └───┼───┼───┴───┘
          │ D │
          └───┘
```

- **Ký hiệu nước đi:** `R` là xoay mặt phải 90° theo chiều kim đồng hồ khi nhìn thẳng vào mặt đó; `R'` là ngược chiều; `R2` là 180°. Tương tự cho `U D L F B`.

`src/types/cubejs.d.ts`

```ts
declare module 'cubejs' {
  export default class Cube {
    static fromString(s: string): Cube
    static initSolver(): void
    asString(): string
    move(alg: string): Cube
    solve(maxDepth?: number): string
    isSolved(): boolean
  }
}
```

### 5.2. `cube/facelets.ts`

```ts
export type Face = 'U' | 'R' | 'F' | 'D' | 'L' | 'B'

export const FACES: Face[] = ['U', 'R', 'F', 'D', 'L', 'B']
export const SOLVED = FACES.map((f) => f.repeat(9)).join('')

export const COLOR_HEX: Record<Face, string> = {
  U: '#f4f1ea', // trắng
  R: '#d9382f', // đỏ
  F: '#1fa35c', // xanh lá
  D: '#f2c40f', // vàng
  L: '#f5801f', // cam
  B: '#2563d9', // xanh dương
}
export const COLOR_NAME: Record<Face, string> = {
  U: 'Trắng', R: 'Đỏ', F: 'Xanh lá', D: 'Vàng', L: 'Cam', B: 'Xanh dương',
}
export const FACE_NAME: Record<Face, string> = {
  U: 'Trên', R: 'Phải', F: 'Trước', D: 'Dưới', L: 'Trái', B: 'Sau',
}

export const isCenter = (i: number) => i % 9 === 4

export function setCell(state: string, idx: number, color: Face): string {
  if (isCenter(idx)) return state // tâm bị khóa
  return state.slice(0, idx) + color + state.slice(idx + 1)
}

export function countColors(state: string): Record<Face, number> {
  const out = { U: 0, R: 0, F: 0, D: 0, L: 0, B: 0 } as Record<Face, number>
  for (const c of state) out[c as Face]++
  return out
}
```

### 5.3. `cube/geometry.ts`

Ánh xạ mỗi ô (0 đến 53) sang vị trí khối nhỏ (cubelet) và hướng nhìn ra ngoài của nhãn dán. Dùng cho Cube3D.

```ts
import type { Face } from './facelets'

export type V3 = [number, number, number]

/** Vị trí cubelet (mỗi thành phần -1, 0, 1) và pháp tuyến của nhãn dán cho ô i. */
export function faceletPlacement(i: number): { pos: V3; normal: V3 } {
  const face = Math.floor(i / 9)
  const k = i % 9
  const r = Math.floor(k / 3)
  const c = k % 3
  switch (face) {
    case 0: return { pos: [c - 1, 1, r - 1], normal: [0, 1, 0] }     // U
    case 1: return { pos: [1, 1 - r, 1 - c], normal: [1, 0, 0] }     // R
    case 2: return { pos: [c - 1, 1 - r, 1], normal: [0, 0, 1] }     // F
    case 3: return { pos: [c - 1, -1, 1 - r], normal: [0, -1, 0] }   // D
    case 4: return { pos: [-1, 1 - r, c - 1], normal: [-1, 0, 0] }   // L
    default: return { pos: [1 - c, 1 - r, -1], normal: [0, 0, -1] }  // B
  }
}

const key = (p: V3, n: V3) => `${p.join(',')}|${n.join(',')}`
const LOOKUP = new Map<string, number>()
for (let i = 0; i < 54; i++) {
  const { pos, normal } = faceletPlacement(i)
  LOOKUP.set(key(pos, normal), i)
}
export const stickerIndex = (pos: V3, normal: V3) => LOOKUP.get(key(pos, normal))!

/** Phân tích nước đi: trục xoay, góc xoay (radian), lớp bị ảnh hưởng. */
const AXIS: Record<Face, { axis: 'x' | 'y' | 'z'; coord: number; sign: number }> = {
  R: { axis: 'x', coord: 1, sign: -1 },
  L: { axis: 'x', coord: -1, sign: 1 },
  U: { axis: 'y', coord: 1, sign: -1 },
  D: { axis: 'y', coord: -1, sign: 1 },
  F: { axis: 'z', coord: 1, sign: -1 },
  B: { axis: 'z', coord: -1, sign: 1 },
}

export function parseMove(m: string) {
  const face = m[0] as Face
  const { axis, coord, sign } = AXIS[face]
  const turns = m.endsWith('2') ? 2 : m.endsWith("'") ? -1 : 1
  const idx = { x: 0, y: 1, z: 2 }[axis]
  return {
    face,
    axis,
    angle: (sign * turns * Math.PI) / 2,
    inLayer: (p: V3) => p[idx] === coord,
  }
}
```

### 5.4. `cube/moves.ts`

Dùng chính `cubejs` để áp dụng nước đi, tránh phải tự viết 18 bảng hoán vị.

```ts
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

/** Tạo Rubik xáo trộn ngẫu nhiên để thử nghiệm. */
export function scrambledState(len = 22): string {
  let state = SOLVED
  let last: Face | null = null
  for (let i = 0; i < len; i++) {
    let f: Face
    do { f = FACES[Math.floor(Math.random() * 6)] } while (f === last)
    last = f
    state = applyMove(state, f + ['', "'", '2'][Math.floor(Math.random() * 3)])
  }
  return state
}
```

### 5.5. `cube/validate.ts`

Người dùng rất dễ tô sai. Nếu không kiểm tra, bộ giải có thể treo hoặc trả về kết quả vô nghĩa.

```ts
import { COLOR_NAME, FACES, countColors, type Face } from './facelets'

// Chuẩn Kociemba: thứ tự góc URF UFL ULB UBR DFR DLF DBL DRB
const CORNER_FACELET = [[8,9,20],[6,18,38],[0,36,47],[2,45,11],[29,26,15],[27,44,24],[33,53,42],[35,17,51]]
const CORNER_COLOR = ['URF','UFL','ULB','UBR','DFR','DLF','DBL','DRB']
// Thứ tự cạnh UR UF UL UB DR DF DL DB FR FL BL BR
const EDGE_FACELET = [[5,10],[7,19],[3,37],[1,46],[32,16],[28,25],[30,43],[34,52],[23,12],[21,41],[50,39],[48,14]]
const EDGE_COLOR = ['UR','UF','UL','UB','DR','DF','DL','DB','FR','FL','BL','BR']

const parity = (p: number[]) => {
  let inv = 0
  for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (p[i] > p[j]) inv++
  return inv % 2
}

export function validate(s: string): { ok: boolean; errors: string[] } {
  const errors: string[] = []

  // 1. Mỗi màu đúng 9 ô
  const counts = countColors(s)
  for (const f of FACES) {
    if (counts[f] !== 9) errors.push(`Màu ${COLOR_NAME[f].toLowerCase()} có ${counts[f]} ô, cần đúng 9 ô.`)
  }
  if (errors.length) return { ok: false, errors }

  // 2. Góc: mỗi góc phải là một tổ hợp 3 màu có thật và không trùng nhau
  const cp: number[] = [], co: number[] = []
  for (let i = 0; i < 8; i++) {
    const col = CORNER_FACELET[i].map((k) => s[k])
    let ori = 0
    while (ori < 3 && col[ori] !== 'U' && col[ori] !== 'D') ori++
    const c1 = col[(ori + 1) % 3], c2 = col[(ori + 2) % 3]
    const j = ori === 3 ? -1 : CORNER_COLOR.findIndex(
      (t) => t[0] === col[ori] && t[1] === c1 && t[2] === c2)
    if (j < 0) {
      errors.push(`Góc thứ ${i + 1} (${col.join('')}) không tồn tại trên Rubik thật. Kiểm tra lại 3 ô quanh góc này.`)
    } else { cp.push(j); co.push(ori) }
  }

  // 3. Cạnh
  const ep: number[] = [], eo: number[] = []
  for (let i = 0; i < 12; i++) {
    const a = s[EDGE_FACELET[i][0]], b = s[EDGE_FACELET[i][1]]
    let j = EDGE_COLOR.findIndex((t) => t === a + b)
    let flip = 0
    if (j < 0) { j = EDGE_COLOR.findIndex((t) => t === b + a); flip = 1 }
    if (j < 0) {
      errors.push(`Cạnh thứ ${i + 1} (${a}${b}) không tồn tại trên Rubik thật. Kiểm tra lại 2 ô của cạnh này.`)
    } else { ep.push(j); eo.push(flip) }
  }
  if (errors.length) return { ok: false, errors }

  // 4. Các cục không được lặp
  if (new Set(cp).size !== 8) errors.push('Có hai góc giống nhau, kiểm tra lại các ô ở góc.')
  if (new Set(ep).size !== 12) errors.push('Có hai cạnh giống nhau, kiểm tra lại các ô ở cạnh.')
  if (errors.length) return { ok: false, errors }

  // 5. Bất biến vật lý của Rubik
  if (co.reduce((a, b) => a + b, 0) % 3 !== 0) errors.push('Có một góc bị xoay sai hướng (một góc đang bị vặn tại chỗ).')
  if (eo.reduce((a, b) => a + b, 0) % 2 !== 0) errors.push('Có một cạnh bị lật ngược (hai ô của một cạnh bị đảo màu).')
  if (parity(cp) !== parity(ep)) errors.push('Có hai cục bị đổi chỗ, không thể xảy ra khi xoay Rubik thật.')

  return { ok: errors.length === 0, errors }
}
```

### 5.6. `cube/solver.worker.ts` và `hooks/useSolver.ts`

```ts
// cube/solver.worker.ts
import Cube from 'cubejs'

let inited = false
const init = () => { if (!inited) { Cube.initSolver(); inited = true } }

self.onmessage = (e: MessageEvent) => {
  const msg = e.data
  if (msg.type === 'init') { init(); self.postMessage({ type: 'ready' }); return }
  if (msg.type === 'solve') {
    try {
      init()
      const text = Cube.fromString(msg.state).solve().trim()
      self.postMessage({ type: 'solved', id: msg.id, moves: text ? text.split(/\s+/) : [] })
    } catch (err) {
      self.postMessage({ type: 'error', id: msg.id, message: (err as Error).message })
    }
  }
}
```

```ts
// hooks/useSolver.ts
import { useCallback, useEffect, useRef, useState } from 'react'

type Pending = { res: (m: string[]) => void; rej: (e: Error) => void }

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
      m.type === 'solved' ? p.res(m.moves) : p.rej(new Error(m.message || 'Không giải được trạng thái này.'))
    }
    w.postMessage({ type: 'init' }) // khởi tạo bảng tra sớm để lúc bấm Giải không phải chờ
    worker.current = w
    return () => w.terminate()
  }, [])

  const solve = useCallback(
    (state: string) =>
      new Promise<string[]>((res, rej) => {
        const id = ++seq.current
        pending.current.set(id, { res, rej })
        worker.current?.postMessage({ type: 'solve', id, state })
      }),
    [],
  )

  return { solve, ready }
}
```

### 5.7. `cube/notation.ts` (lời hướng dẫn tiếng Việt)

```ts
import type { Face } from './facelets'

const INFO: Record<Face, { mat: string; cw: string; ccw: string; how: string }> = {
  R: { mat: 'phải', cw: 'lên trên', ccw: 'xuống dưới',
       how: 'Giữ chặt cột bên phải rồi đẩy mặt trước của cột đó lên trên.' },
  L: { mat: 'trái', cw: 'xuống dưới', ccw: 'lên trên',
       how: 'Giữ chặt cột bên trái rồi kéo mặt trước của cột đó xuống dưới.' },
  U: { mat: 'trên', cw: 'sang trái', ccw: 'sang phải',
       how: 'Giữ chặt hàng trên cùng rồi xoay nó sang trái (nhìn từ phía trước).' },
  D: { mat: 'dưới', cw: 'sang phải', ccw: 'sang trái',
       how: 'Giữ chặt hàng dưới cùng rồi xoay nó sang phải (nhìn từ phía trước).' },
  F: { mat: 'trước', cw: 'theo chiều kim đồng hồ', ccw: 'ngược chiều kim đồng hồ',
       how: 'Nhìn thẳng vào mặt trước và xoay lớp ngoài cùng của mặt đó.' },
  B: { mat: 'sau', cw: 'theo chiều kim đồng hồ', ccw: 'ngược chiều kim đồng hồ',
       how: 'Mặt sau bị che, hãy lật Rubik lại để nhìn thẳng vào nó, xoay rồi lật về như cũ.' },
}

export function describeMove(m: string) {
  const face = m[0] as Face
  const i = INFO[face]
  const double = m.endsWith('2')
  const prime = m.endsWith("'")
  const title = double
    ? `Xoay mặt ${i.mat} 180°`
    : `Xoay mặt ${i.mat} ${prime ? i.ccw : i.cw}`
  return {
    notation: m,
    title,
    body: double
      ? `Xoay mặt ${i.mat} hai lần liên tiếp theo cùng một chiều, tổng cộng nửa vòng.`
      : i.how + (prime ? ' Lần này xoay theo chiều ngược lại.' : ''),
    tip: 'Chỉ xoay lớp ngoài cùng của mặt này, hai lớp còn lại đứng yên. Giữ Rubik đúng hướng ban đầu: tâm trắng ở trên, tâm xanh lá hướng về phía bạn.',
  }
}
```

---

## 6. Ánh xạ giao diện mẫu sang component

| Vùng trong ảnh mẫu | Trong Cube Lab | Component |
|---|---|---|
| Thanh trên: logo, tab Học / Luyện tập... | Logo Cube Lab, tab *Nhập màu* và *Hướng dẫn giải* | `TopBar` |
| Sidebar "Khóa học" với cây bài học | "Quy trình" (3 mục), bảng màu, bảng ký hiệu, thanh tiến độ | `Sidebar`, `Palette` |
| Khu giữa: khối 3D đồng hồ nhớ | Rubik 3D xoay được, hoặc sơ đồ chữ thập 2D | `Cube3D`, `CubeNet2D` |
| Thẻ "BƯỚC 3 / 7" + tiêu đề + ô "HIỂU LÀ" | Thẻ bước: ký hiệu, tiêu đề, giải thích, ô "Lưu ý", nút Quay lại / Tiếp | `StepCard` |
| Khối "Mã giả" có dòng được tô sáng | Danh sách nước đi, nước hiện tại được tô sáng | `MoveList` |
| Khối "Ai giữ cái gì" | Bản 2D thu nhỏ của trạng thái hiện tại | `CubeNet2D` (cell nhỏ) |
| Thanh "Trong bài này" với các vòng tròn 1..7 | Thanh các nước đi 1..n, bấm để nhảy tới bước | `Stepper` |

---

## 7. Giao diện React

### 7.1. Design token (rút ra từ ảnh mẫu)

| Token | Giá trị | Dùng cho |
|---|---|---|
| `--bg` | `#0b0b0c` | nền trang |
| `--panel` | `#111113` | thẻ, sidebar |
| `--line` | `#27272b` | viền |
| `--text` | `#f2eee7` | chữ chính |
| `--muted` | `#8f8f97` | chữ phụ |
| `--accent` | `#f26b4e` | nút chính, tab đang chọn, bước hiện tại |
| Font | Inter (giao diện), JetBrains Mono (ký hiệu nước đi) | |
| Bo góc | 16px thẻ lớn, 10px nút | |

`index.html`: thêm font

```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500&display=swap" rel="stylesheet" />
```

### 7.2. `src/index.css`

```css
:root {
  --bg: #0b0b0c; --panel: #111113; --panel-2: #17171a; --line: #27272b;
  --text: #f2eee7; --muted: #8f8f97;
  --accent: #f26b4e; --accent-soft: rgba(242, 107, 78, .14);
  --radius: 16px;
  --font: 'Inter', system-ui, sans-serif;
  --mono: 'JetBrains Mono', ui-monospace, monospace;
}
* { box-sizing: border-box; }
html, body, #root { height: 100%; }
body { margin: 0; background: var(--bg); color: var(--text); font: 15px/1.5 var(--font); }
button { font: inherit; color: inherit; cursor: pointer; }
button:disabled { opacity: .4; cursor: not-allowed; }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
kbd { font: 12px var(--mono); border: 1px solid var(--line); border-radius: 6px; padding: 1px 6px; }

/* ── Khung chính ── */
.app { display: grid; height: 100%; grid-template-columns: 300px minmax(0, 1fr) 380px; grid-template-rows: 64px minmax(0, 1fr); }
.topbar { grid-column: 1 / -1; display: flex; align-items: center; gap: 16px; padding: 0 24px; border-bottom: 1px solid var(--line); }
.sidebar { border-right: 1px solid var(--line); padding: 20px 16px; overflow-y: auto; display: flex; flex-direction: column; gap: 20px; }
.center { padding: 16px; display: flex; flex-direction: column; gap: 16px; min-height: 0; }
.right { padding: 16px 16px 16px 0; overflow-y: auto; display: flex; flex-direction: column; gap: 16px; }
.card { background: var(--panel); border: 1px solid var(--line); border-radius: var(--radius); padding: 20px; }

/* ── Thanh trên ── */
.logo { display: flex; align-items: center; gap: 8px; font-weight: 700; font-size: 20px; }
.logo-pill { background: var(--accent); color: #fff; border-radius: 8px; padding: 0 8px; }
.tabs { display: flex; gap: 8px; margin-left: 24px; }
.tab { background: none; border: 0; padding: 10px 18px; border-radius: 10px; color: var(--muted); font-weight: 600; }
.tab.on { background: var(--accent); color: #fff; box-shadow: 0 6px 24px rgba(242, 107, 78, .35); }

/* ── Sidebar ── */
.side-title { font-weight: 700; display: flex; justify-content: space-between; margin-bottom: 8px; }
.side-title small { color: var(--muted); font-weight: 400; }
.side-item { display: flex; justify-content: space-between; padding: 10px 12px; border-radius: 10px; color: var(--muted); }
.side-item.on { background: var(--accent-soft); color: var(--text); box-shadow: inset 0 0 0 1px rgba(242, 107, 78, .35); }
.legend { display: grid; gap: 6px; }
.legend-row { display: flex; align-items: center; gap: 10px; color: var(--muted); font-size: 13px; }
.legend-row b { font: 500 13px var(--mono); color: var(--text); background: var(--panel-2); border: 1px solid var(--line); border-radius: 6px; width: 30px; text-align: center; }
.progress { margin-top: auto; background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 12px 14px; display: flex; align-items: center; gap: 12px; }
.bar { flex: 1; height: 6px; background: var(--panel-2); border-radius: 99px; overflow: hidden; }
.bar > i { display: block; height: 100%; background: var(--accent); transition: width .3s; }

/* ── Bảng màu ── */
.palette { display: grid; gap: 6px; }
.swatch { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 10px; background: var(--panel); border: 1px solid var(--line); text-align: left; }
.swatch i { width: 22px; height: 22px; border-radius: 6px; background: var(--c); box-shadow: inset 0 0 0 1px rgba(0, 0, 0, .25); }
.swatch span { flex: 1; }
.swatch em { font: normal 12px var(--mono); color: var(--muted); }
.swatch em.bad { color: var(--accent); }
.swatch.on { border-color: var(--accent); background: var(--accent-soft); }

/* ── Khu trực quan ── */
.viz-card { flex: 1; min-height: 0; display: flex; flex-direction: column; padding: 20px 24px; }
.viz-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.viz-head h1 { margin: 0; font-size: 32px; letter-spacing: -.02em; }
.seg { display: flex; border: 1px solid var(--line); border-radius: 10px; overflow: hidden; }
.seg button { background: none; border: 0; padding: 8px 14px; color: var(--muted); }
.seg button.on { background: var(--accent-soft); color: var(--text); }
.viz { position: relative; flex: 1; min-height: 280px; margin-top: 12px; border-radius: 12px; background:
  linear-gradient(var(--line) 1px, transparent 1px) 0 0 / 48px 48px,
  linear-gradient(90deg, var(--line) 1px, transparent 1px) 0 0 / 48px 48px; background-color: #09090a; display: grid; place-items: center; overflow: hidden; }
.viz canvas { position: absolute; inset: 0; }
.net-wrap { width: min(100%, 640px); padding: 16px; }

/* ── Thẻ bước ── */
.step header { display: flex; justify-content: space-between; align-items: center; }
.kicker { font-size: 12px; letter-spacing: .08em; color: var(--muted); font-weight: 600; }
.badge { font: 500 13px var(--mono); background: var(--accent-soft); color: var(--accent); border-radius: 8px; padding: 2px 10px; }
.step h2 { margin: 8px 0; font-size: 24px; letter-spacing: -.01em; }
.step p { margin: 0 0 16px; color: #d6d2ca; }
.tip { display: flex; gap: 12px; align-items: baseline; border: 1px solid rgba(242, 107, 78, .45); background: var(--accent-soft); border-radius: 12px; padding: 12px 14px; font-size: 14px; }
.tip b { color: var(--accent); white-space: nowrap; }
.actions { display: flex; gap: 12px; margin-top: 20px; }
.btn { border: 1px solid var(--line); background: var(--panel); border-radius: 10px; padding: 12px 16px; font-weight: 600; }
.btn.primary { flex: 1; background: var(--accent); border-color: var(--accent); color: #fff; }

/* ── Danh sách nước đi ── */
.moves { list-style: none; margin: 12px 0 0; padding: 0; max-height: 220px; overflow-y: auto; font: 13px var(--mono); }
.moves li { display: flex; gap: 14px; padding: 6px 10px; color: var(--muted); border-left: 3px solid transparent; cursor: pointer; }
.moves li .no { width: 22px; opacity: .6; }
.moves li.on { background: var(--accent-soft); color: var(--text); border-left-color: var(--accent); }
.card h3 { margin: 0; font-size: 17px; }

/* ── Thanh bước ── */
.stepper { background: var(--panel); border: 1px solid var(--line); border-radius: var(--radius); padding: 16px 24px 12px; }
.stepper-head { display: flex; justify-content: space-between; color: var(--muted); font-size: 13px; margin-bottom: 14px; }
.st-track { list-style: none; margin: 0; padding: 0 0 4px; display: flex; overflow-x: auto; }
.st-track li { flex: 1 0 72px; position: relative; }
.st-track li + li::before { content: ''; position: absolute; top: 17px; right: 50%; width: 100%; height: 2px; background: var(--line); }
.st-track li.done + li::before, .st-track li.done::before { background: var(--accent); }
.st { position: relative; z-index: 1; width: 100%; background: none; border: 0; display: grid; justify-items: center; gap: 6px; color: var(--muted); font-size: 13px; }
.st i { font-style: normal; width: 34px; height: 34px; border-radius: 50%; display: grid; place-items: center; background: var(--panel-2); border: 1px solid var(--line); }
.st.done i, .st.cur i { background: var(--accent); border-color: var(--accent); color: #fff; }
.st.cur { color: var(--text); outline: 2px solid var(--accent); outline-offset: 4px; border-radius: 6px; }
.st span { font-family: var(--mono); }

/* ── Kiểm tra ── */
.errors { margin: 12px 0 0; padding: 0; list-style: none; display: grid; gap: 8px; }
.errors li { border-left: 3px solid var(--accent); background: var(--accent-soft); padding: 8px 12px; border-radius: 8px; font-size: 14px; }
.ok-note { color: #7bd88f; }

/* ── Responsive ── */
@media (max-width: 1100px) {
  .app { grid-template-columns: minmax(0, 1fr); grid-template-rows: 64px auto auto auto; height: auto; }
  .sidebar { border-right: 0; border-bottom: 1px solid var(--line); }
  .right { padding: 0 16px 16px; }
  .viz { min-height: 360px; }
}
@media (prefers-reduced-motion: reduce) { * { transition: none !important; } }
```

### 7.3. `components/CubeNet2D.tsx`

Dùng cho cả hai mục đích: **nhập màu** (kéo chuột để tô liên tục) và **xem** (chỉ đọc).

```tsx
import { COLOR_HEX, FACES, isCenter, type Face } from '../cube/facelets'

const FACE_POS: Record<Face, [number, number]> = {
  U: [3, 0], L: [0, 3], F: [3, 3], R: [6, 3], B: [9, 3], D: [3, 6],
}

type Props = {
  state: string
  editable?: boolean
  onPaint?: (index: number) => void
  cell?: number
}

export function CubeNet2D({ state, editable = false, onPaint, cell = 40 }: Props) {
  const gap = 3
  return (
    <svg viewBox={`0 0 ${12 * cell} ${9 * cell}`} width="100%" style={{ touchAction: 'none', userSelect: 'none' }}
         role="img" aria-label="Sơ đồ trải phẳng 6 mặt Rubik">
      {FACES.map((face, fi) => {
        const [fx, fy] = FACE_POS[face]
        return (
          <g key={face}>
            {Array.from({ length: 9 }, (_, k) => {
              const idx = fi * 9 + k
              const r = Math.floor(k / 3), c = k % 3
              const x = (fx + c) * cell + gap / 2
              const y = (fy + r) * cell + gap / 2
              const locked = isCenter(idx)
              const can = editable && !locked
              return (
                <g key={k}>
                  <rect x={x} y={y} width={cell - gap} height={cell - gap} rx={cell * 0.15}
                        fill={COLOR_HEX[state[idx] as Face]} stroke="#000" strokeOpacity={0.35}
                        style={{ cursor: can ? 'pointer' : 'default' }}
                        onPointerDown={() => can && onPaint?.(idx)}
                        onPointerEnter={(e) => can && e.buttons === 1 && onPaint?.(idx)} />
                  {locked && editable && (
                    <text x={x + (cell - gap) / 2} y={y + (cell - gap) / 2 + 5} textAnchor="middle"
                          fontSize={cell * 0.38} fontWeight={700} fill="#000" opacity={0.55}
                          style={{ pointerEvents: 'none' }}>{face}</text>
                  )}
                </g>
              )
            })}
          </g>
        )
      })}
    </svg>
  )
}
```

### 7.4. `components/Cube3D.tsx`

Nguyên lý hoạt ảnh: Rubik luôn được vẽ từ chuỗi 54 ký tự *trước* nước đi. Các cubelet thuộc lớp bị xoay được đưa vào một `group` riêng, `group` này quay dần 0 → ±90° (hoặc 180°). Khi xong, component cha chuyển sang trạng thái *sau* nước đi và `group` rỗng lại, nên không có hiện tượng giật hình.

```tsx
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, RoundedBox } from '@react-three/drei'
import { useLayoutEffect, useMemo, useRef } from 'react'
import type { Group } from 'three'
import { COLOR_HEX, type Face } from '../cube/facelets'
import { parseMove, stickerIndex, type V3 } from '../cube/geometry'

const CUBELETS: V3[] = []
for (let x = -1; x <= 1; x++)
  for (let y = -1; y <= 1; y++)
    for (let z = -1; z <= 1; z++) if (x || y || z) CUBELETS.push([x, y, z])

const NORMALS: { n: V3; rot: V3 }[] = [
  { n: [1, 0, 0], rot: [0, Math.PI / 2, 0] },
  { n: [-1, 0, 0], rot: [0, -Math.PI / 2, 0] },
  { n: [0, 1, 0], rot: [-Math.PI / 2, 0, 0] },
  { n: [0, -1, 0], rot: [Math.PI / 2, 0, 0] },
  { n: [0, 0, 1], rot: [0, 0, 0] },
  { n: [0, 0, -1], rot: [0, Math.PI, 0] },
]

function Cubelet({ pos, state }: { pos: V3; state: string }) {
  return (
    <group position={pos}>
      <RoundedBox args={[0.96, 0.96, 0.96]} radius={0.07} smoothness={3}>
        <meshStandardMaterial color="#141416" roughness={0.6} />
      </RoundedBox>
      {NORMALS.map(({ n, rot }) => {
        const exposed = pos[0] * n[0] + pos[1] * n[1] + pos[2] * n[2] === 1
        if (!exposed) return null
        const color = COLOR_HEX[state[stickerIndex(pos, n)] as Face]
        return (
          <mesh key={n.join()} position={[n[0] * 0.485, n[1] * 0.485, n[2] * 0.485]} rotation={rot}>
            <planeGeometry args={[0.84, 0.84]} />
            <meshStandardMaterial color={color} roughness={0.35} />
          </mesh>
        )
      })}
    </group>
  )
}

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)

function Scene({ state, move, onDone, duration }: Props & { duration: number }) {
  const spin = useRef<Group>(null)
  const t = useRef(0)
  const finished = useRef(false)
  const m = useMemo(() => (move ? parseMove(move) : null), [move])

  // Reset trước khi trình duyệt vẽ, tránh giật 1 khung hình khi bắt đầu nước đi mới
  useLayoutEffect(() => {
    t.current = 0
    finished.current = false
    spin.current?.rotation.set(0, 0, 0)
  }, [move])

  useFrame((_, dt) => {
    if (!m || !spin.current || finished.current) return
    t.current = Math.min(1, t.current + (dt * 1000) / duration)
    spin.current.rotation.set(0, 0, 0)
    spin.current.rotation[m.axis] = m.angle * ease(t.current)
    if (t.current >= 1) { finished.current = true; onDone() }
  })

  return (
    <>
      <group>
        {CUBELETS.filter((p) => !m?.inLayer(p)).map((p) => <Cubelet key={p.join()} pos={p} state={state} />)}
      </group>
      <group ref={spin}>
        {CUBELETS.filter((p) => m?.inLayer(p)).map((p) => <Cubelet key={p.join()} pos={p} state={state} />)}
      </group>
    </>
  )
}

type Props = { state: string; move: string | null; onDone: () => void }

export function Cube3D({ state, move, onDone, duration = 450 }: Props & { duration?: number }) {
  return (
    <Canvas camera={{ position: [4.6, 3.8, 5.4], fov: 34 }} dpr={[1, 2]}>
      <ambientLight intensity={0.9} />
      <directionalLight position={[5, 8, 6]} intensity={1.3} />
      <directionalLight position={[-6, -3, -4]} intensity={0.5} />
      <Scene state={state} move={move} onDone={onDone} duration={duration} />
      <OrbitControls enablePan={false} minDistance={5} maxDistance={12} />
    </Canvas>
  )
}
```

### 7.5. Các component nhỏ

`components/TopBar.tsx`

```tsx
type Mode = 'input' | 'solve'

export function TopBar({ mode, onMode, canGuide }: { mode: Mode; onMode: (m: Mode) => void; canGuide: boolean }) {
  return (
    <header className="topbar">
      <div className="logo">Cube<span className="logo-pill">Lab</span></div>
      <nav className="tabs">
        <button className={'tab' + (mode === 'input' ? ' on' : '')} onClick={() => onMode('input')}>Nhập màu</button>
        <button className={'tab' + (mode === 'solve' ? ' on' : '')} disabled={!canGuide} onClick={() => onMode('solve')}>
          Hướng dẫn giải
        </button>
      </nav>
    </header>
  )
}
```

`components/Palette.tsx`

```tsx
import type { CSSProperties } from 'react'
import { COLOR_HEX, COLOR_NAME, FACES, type Face } from '../cube/facelets'

type Props = { brush: Face; onBrush: (f: Face) => void; counts: Record<Face, number> }

export function Palette({ brush, onBrush, counts }: Props) {
  return (
    <div className="palette">
      {FACES.map((f, i) => (
        <button key={f} className={'swatch' + (brush === f ? ' on' : '')} aria-pressed={brush === f}
                style={{ '--c': COLOR_HEX[f] } as CSSProperties} onClick={() => onBrush(f)}
                title={`Phím tắt: ${i + 1}`}>
          <i /><span>{COLOR_NAME[f]}</span>
          <em className={counts[f] === 9 ? '' : 'bad'}>{counts[f]}/9</em>
        </button>
      ))}
    </div>
  )
}
```

`components/Sidebar.tsx`

```tsx
import type { ReactNode } from 'react'
import { FACES, FACE_NAME } from '../cube/facelets'

type Props = { mode: 'input' | 'solve'; step: number; total: number; children?: ReactNode }

export function Sidebar({ mode, step, total, children }: Props) {
  return (
    <aside className="sidebar">
      <div>
        <div className="side-title">Quy trình <small>3 bước</small></div>
        <div className={'side-item' + (mode === 'input' ? ' on' : '')}><span>Nhập màu</span></div>
        <div className="side-item"><span>Kiểm tra</span></div>
        <div className={'side-item' + (mode === 'solve' ? ' on' : '')}>
          <span>Lời giải</span><small>{step}/{total}</small>
        </div>
      </div>

      {children}

      <div>
        <div className="side-title">Bảng ký hiệu</div>
        <div className="legend">
          {FACES.map((f) => (
            <div className="legend-row" key={f}><b>{f}</b><span>Mặt {FACE_NAME[f].toLowerCase()}</span></div>
          ))}
          <div className="legend-row"><b>'</b><span>Xoay ngược chiều</span></div>
          <div className="legend-row"><b>2</b><span>Xoay 180°</span></div>
        </div>
      </div>

      {mode === 'solve' && total > 0 && (
        <div className="progress">
          <strong>Tiến độ</strong>
          <div className="bar"><i style={{ width: `${(step / total) * 100}%` }} /></div>
          <small>{step} / {total}</small>
        </div>
      )}
    </aside>
  )
}
```

`components/ValidationPanel.tsx`

```tsx
type Props = { errors: string[]; loading: boolean; ready: boolean; onSolve: () => void; onReset: () => void; onScramble: () => void }

export function ValidationPanel({ errors, loading, ready, onSolve, onReset, onScramble }: Props) {
  return (
    <section className="card">
      <h3>Nhập màu Rubik</h3>
      <p style={{ color: 'var(--muted)', marginTop: 8 }}>
        Cầm Rubik với <b>tâm trắng hướng lên</b>, <b>tâm xanh lá hướng về phía bạn</b>, rồi tô từng ô theo sơ đồ.
        Chọn màu ở thanh bên rồi bấm hoặc kéo chuột trên các ô. Ô tâm có chữ là cố định.
      </p>
      {errors.length > 0 && (
        <ul className="errors" role="alert">{errors.map((e) => <li key={e}>{e}</li>)}</ul>
      )}
      <div className="actions">
        <button className="btn" onClick={onReset}>Đặt lại</button>
        <button className="btn" onClick={onScramble}>Xáo ngẫu nhiên</button>
      </div>
      <div className="actions" style={{ marginTop: 12 }}>
        <button className="btn primary" disabled={loading || !ready} onClick={onSolve}>
          {!ready ? 'Đang khởi tạo bộ giải...' : loading ? 'Đang tìm lời giải...' : 'Giải Rubik'}
        </button>
      </div>
    </section>
  )
}
```

`components/StepCard.tsx`

```tsx
import { describeMove } from '../cube/notation'

type Props = { index: number; moves: string[]; onPrev: () => void; onNext: () => void }

export function StepCard({ index, moves, onPrev, onNext }: Props) {
  const n = moves.length
  const info = index > 0 ? describeMove(moves[index - 1]) : null
  const title = info ? info.title : n === 0 ? 'Rubik đã được giải' : 'Trạng thái ban đầu'
  const body = info
    ? info.body
    : n === 0
      ? 'Các mặt đã đồng màu, bạn không cần xoay thêm.'
      : `Đặt Rubik giống hình bên cạnh. Lời giải gồm ${n} nước, bấm Tiếp để xem nước đầu tiên.`

  return (
    <section className="card step" aria-live="polite">
      <header>
        <span className="kicker">BƯỚC {index} / {n}</span>
        <span className="badge">{info ? info.notation : 'Bắt đầu'}</span>
      </header>
      <h2>{title}</h2>
      <p>{body}</p>
      {info && <div className="tip"><b>Lưu ý</b><span>{info.tip}</span></div>}
      <div className="actions">
        <button className="btn" onClick={onPrev} disabled={index === 0}>← Quay lại</button>
        <button className="btn primary" onClick={onNext} disabled={index >= n}>
          {index >= n ? 'Đã hoàn thành' : `Tiếp: ${moves[index]} →`}
        </button>
      </div>
    </section>
  )
}
```

`components/MoveList.tsx`

```tsx
import { describeMove } from '../cube/notation'

type Props = { moves: string[]; target: number; onJump: (k: number) => void }

export function MoveList({ moves, target, onJump }: Props) {
  return (
    <section className="card">
      <h3>Chuỗi nước đi</h3>
      <ol className="moves">
        {moves.map((m, i) => (
          <li key={i} className={i + 1 === target ? 'on' : ''} onClick={() => onJump(i + 1)}>
            <span className="no">{i + 1}</span><b>{m}</b><span>{describeMove(m).title}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}
```

`components/Stepper.tsx`

```tsx
type Props = { moves: string[]; target: number; onJump: (k: number) => void }

export function Stepper({ moves, target, onJump }: Props) {
  const cls = (k: number) => (k < target ? 'done' : k === target ? 'cur' : '')
  const items = ['Đầu', ...moves]
  return (
    <section className="stepper">
      <div className="stepper-head">
        <strong style={{ color: 'var(--text)' }}>Trong lời giải</strong>
        <span><kbd>←</kbd> <kbd>→</kbd> để chuyển bước &nbsp; Bước {target} / {moves.length}</span>
      </div>
      <ol className="st-track">
        {items.map((label, k) => (
          <li key={k} className={cls(k)}>
            <button className={'st ' + cls(k)} onClick={() => onJump(k)}>
              <i>{k}</i><span>{label}</span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  )
}
```

### 7.6. `App.tsx`

```tsx
import { useCallback, useEffect, useMemo, useState } from 'react'
import { TopBar } from './components/TopBar'
import { Sidebar } from './components/Sidebar'
import { Palette } from './components/Palette'
import { CubeNet2D } from './components/CubeNet2D'
import { Cube3D } from './components/Cube3D'
import { ValidationPanel } from './components/ValidationPanel'
import { StepCard } from './components/StepCard'
import { MoveList } from './components/MoveList'
import { Stepper } from './components/Stepper'
import { SOLVED, FACES, countColors, setCell, type Face } from './cube/facelets'
import { buildStates, invert, scrambledState } from './cube/moves'
import { validate } from './cube/validate'
import { useSolver } from './hooks/useSolver'

type Anim = { move: string; dir: 'next' | 'prev' }

export default function App() {
  const [mode, setMode] = useState<'input' | 'solve'>('input')
  const [facelets, setFacelets] = useState(SOLVED)
  const [brush, setBrush] = useState<Face>('U')
  const [errors, setErrors] = useState<string[]>([])
  const [loading, setLoading] = useState(false)

  const [moves, setMoves] = useState<string[]>([])
  const [states, setStates] = useState<string[]>([SOLVED])
  const [step, setStep] = useState(0)
  const [anim, setAnim] = useState<Anim | null>(null)
  const [view, setView] = useState<'3d' | '2d'>('3d')
  const [playing, setPlaying] = useState(false)

  const { solve, ready } = useSolver()
  const n = moves.length
  const target = anim ? step + (anim.dir === 'next' ? 1 : -1) : step
  const counts = useMemo(() => countColors(facelets), [facelets])

  /* ── Nhập màu ── */
  const paint = useCallback((i: number) => setFacelets((s) => setCell(s, i, brush)), [brush])

  const handleSolve = async () => {
    const v = validate(facelets)
    setErrors(v.errors)
    if (!v.ok) return
    setLoading(true)
    try {
      const ms = await solve(facelets)
      setMoves(ms)
      setStates(buildStates(facelets, ms))
      setStep(0); setAnim(null); setPlaying(false)
      setMode('solve')
    } catch (e) {
      setErrors([(e as Error).message])
    } finally {
      setLoading(false)
    }
  }

  /* ── Điều khiển lời giải ── */
  const go = useCallback((dir: 'next' | 'prev') => {
    if (anim) return
    if (dir === 'next' && step < n) {
      view === '3d' ? setAnim({ move: moves[step], dir }) : setStep(step + 1)
    }
    if (dir === 'prev' && step > 0) {
      view === '3d' ? setAnim({ move: invert(moves[step - 1]), dir }) : setStep(step - 1)
    }
  }, [anim, step, n, moves, view])

  const onAnimEnd = useCallback(() => {
    if (!anim) return
    setStep((s) => s + (anim.dir === 'next' ? 1 : -1))
    setAnim(null)
  }, [anim])

  const jump = (k: number) => { if (!anim) { setStep(k); setPlaying(false) } }

  // Tự động phát
  useEffect(() => {
    if (!playing || anim) return
    if (step >= n) { setPlaying(false); return }
    const t = setTimeout(() => go('next'), view === '3d' ? 250 : 700)
    return () => clearTimeout(t)
  }, [playing, anim, step, n, view, go])

  // Phím tắt
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (mode === 'solve') {
        if (e.key === 'ArrowRight') go('next')
        if (e.key === 'ArrowLeft') go('prev')
      } else if (/^[1-6]$/.test(e.key)) {
        setBrush(FACES[Number(e.key) - 1])
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mode, go])

  const shown = states[step]

  return (
    <div className="app">
      <TopBar mode={mode} onMode={setMode} canGuide={states.length > 1 || n === 0 && states[0] !== SOLVED} />

      <Sidebar mode={mode} step={target} total={n}>
        {mode === 'input' && (
          <div>
            <div className="side-title">Bảng màu <small>phím 1–6</small></div>
            <Palette brush={brush} onBrush={setBrush} counts={counts} />
          </div>
        )}
      </Sidebar>

      <section className="center">
        <div className="card viz-card">
          <div className="viz-head">
            <h1>{mode === 'input' ? 'Nhập màu Rubik' : 'Lời giải Rubik'}</h1>
            {mode === 'solve' && (
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn" onClick={() => setPlaying((p) => !p)} disabled={n === 0}>
                  {playing ? 'Dừng' : 'Tự động phát'}
                </button>
                <div className="seg" role="group" aria-label="Chế độ xem">
                  <button className={view === '3d' ? 'on' : ''} onClick={() => setView('3d')}>3D</button>
                  <button className={view === '2d' ? 'on' : ''} onClick={() => { setAnim(null); setView('2d') }}>2D</button>
                </div>
              </div>
            )}
          </div>

          <div className="viz">
            {mode === 'input' ? (
              <div className="net-wrap"><CubeNet2D state={facelets} editable onPaint={paint} /></div>
            ) : view === '3d' ? (
              <Cube3D state={shown} move={anim?.move ?? null} onDone={onAnimEnd} />
            ) : (
              <div className="net-wrap"><CubeNet2D state={shown} /></div>
            )}
          </div>
        </div>

        {mode === 'solve' && <Stepper moves={moves} target={target} onJump={jump} />}
      </section>

      <aside className="right">
        {mode === 'input' ? (
          <ValidationPanel
            errors={errors} loading={loading} ready={ready}
            onSolve={handleSolve}
            onReset={() => { setFacelets(SOLVED); setErrors([]) }}
            onScramble={() => { setFacelets(scrambledState()); setErrors([]) }}
          />
        ) : (
          <>
            <StepCard index={target} moves={moves} onPrev={() => go('prev')} onNext={() => go('next')} />
            {n > 0 && <MoveList moves={moves} target={target} onJump={jump} />}
            <section className="card">
              <h3>Trạng thái hiện tại</h3>
              <div style={{ marginTop: 12 }}><CubeNet2D state={states[target]} cell={22} /></div>
            </section>
          </>
        )}
      </aside>
    </div>
  )
}
```

`main.tsx`

```tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
```

---

## 8. Kiểm thử

Chạy `npx vitest` với các test sau (`src/cube/cube.test.ts`).

```ts
import { describe, expect, it } from 'vitest'
import Cube from 'cubejs'
import { SOLVED } from './facelets'
import { applyMove, buildStates, invert, scrambledState } from './moves'
import { validate } from './validate'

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
```

Kiểm tra thủ công trên giao diện:

- Bấm *Xáo ngẫu nhiên* rồi *Giải Rubik*, bấm *Tự động phát* đến hết, hình cuối phải đồng màu từng mặt.
- Đối chiếu với Rubik thật: xáo một Rubik thật bằng vài nước đã biết (ví dụ `R U R' U'`), nhập lại màu, kiểm tra app có đưa lời giải đúng không. Đây là cách nhanh nhất để phát hiện sai quy ước hướng hoặc thứ tự ô.
- Thử nhập sai cố ý (đổi chỗ 2 ô cạnh, hoặc vặn 1 góc) để xem thông báo lỗi.

---

## 9. Triển khai

```bash
npm run build           # xuất thư mục dist/
```

- **Vercel / Netlify:** nối repo GitHub, build command `npm run build`, thư mục xuất `dist`.
- **GitHub Pages:** thêm `base: '/<tên-repo>/'` vào `vite.config.ts`, rồi dùng GitHub Actions hoặc gói `gh-pages`.
- Không cần biến môi trường hay server vì toàn bộ xử lý nằm ở trình duyệt.

---

## 10. Lộ trình gợi ý

| Giai đoạn | Việc cần làm | Kết quả |
|---|---|---|
| 1 | Dựng Vite + React, `facelets.ts`, `CubeNet2D` nhập màu, `validate.ts` | Nhập và kiểm tra được màu |
| 2 | Worker + `useSolver`, `moves.ts`, `StepCard`, `MoveList`, `Stepper` (chế độ 2D) | Có lời giải từng bước bằng 2D |
| 3 | `Cube3D` với hoạt ảnh xoay | Xem 3D, kéo chuột xoay camera |
| 4 | Hoàn thiện theme theo mẫu, responsive, phím tắt, thông báo lỗi tiếng Việt | Giao diện giống mẫu |
| 5 (mở rộng) | Chế độ **Beginner**: giải theo từng giai đoạn (dấu cộng trắng, góc trắng, lớp 2, dấu cộng vàng...) kèm giải thích | App thực sự dạy cách giải |
| 6 (mở rộng) | Quét màu bằng camera, hỗ trợ bảng màu khác (đối chiếu theo ô tâm), lưu lịch sử, PWA | Dùng thuận tiện trên điện thoại |

---

## 11. Lỗi thường gặp

| Hiện tượng | Nguyên nhân | Cách xử lý |
|---|---|---|
| Giải ra nước đi nhưng Rubik thật không về đúng | Người dùng cầm Rubik khác hướng quy ước | Nhắc rõ "tâm trắng lên, tâm xanh lá hướng về bạn"; có thể vẽ sơ đồ minh họa ở bước nhập |
| Mặt B (sau) bị nhập ngược | Đọc mặt sau từ phía trước thay vì nhìn thẳng vào mặt đó | Trong sơ đồ chữ thập, mặt B nằm bên phải mặt R; hãy nhìn Rubik từ phía sau khi tô |
| Bấm Giải bị đơ vài giây | `initSolver()` chạy lần đầu | Đã gọi sớm trong worker; nút Giải bị khóa đến khi `ready` |
| Hình 3D bị giật khi bắt đầu nước đi | Reset góc xoay chạy sau khi vẽ | Dùng `useLayoutEffect` như ở `Cube3D` |
| Nước đi `B` hoặc `D` xoay ngược chiều mong đợi | Nhầm dấu `sign` trong `AXIS` | Kiểm tra bằng test "nước đi và nước ngược triệt tiêu" và đối chiếu thủ công |
| Lỗi type khi import `cubejs` | Thư viện không có type | Thêm `src/types/cubejs.d.ts` như mục 5.1 |

---

## 12. Tài liệu tham khảo

- Thuật toán Kociemba (Two-Phase): trang của Herbert Kociemba.
- Gói `cubejs` trên npm: bộ giải JavaScript dùng được trong trình duyệt.
- three.js và `@react-three/fiber`: tài liệu chính thức về `useFrame`, `Canvas`, `OrbitControls`.
