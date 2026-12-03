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
