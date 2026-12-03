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
  U: 'Trắng',
  R: 'Đỏ',
  F: 'Xanh lá',
  D: 'Vàng',
  L: 'Cam',
  B: 'Xanh dương',
}

export const FACE_NAME: Record<Face, string> = {
  U: 'Trên',
  R: 'Phải',
  F: 'Trước',
  D: 'Dưới',
  L: 'Trái',
  B: 'Sau',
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
