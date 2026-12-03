import type { Face } from './facelets'

const INFO: Record<Face, { mat: string; cw: string; ccw: string; how: string }> = {
  R: {
    mat: 'phải',
    cw: 'lên trên',
    ccw: 'xuống dưới',
    how: 'Giữ chặt cột bên phải rồi đẩy mặt trước của cột đó lên trên.',
  },
  L: {
    mat: 'trái',
    cw: 'xuống dưới',
    ccw: 'lên trên',
    how: 'Giữ chặt cột bên trái rồi kéo mặt trước của cột đó xuống dưới.',
  },
  U: {
    mat: 'trên',
    cw: 'sang trái',
    ccw: 'sang phải',
    how: 'Giữ chặt hàng trên cùng rồi xoay nó sang trái (nhìn từ phía trước).',
  },
  D: {
    mat: 'dưới',
    cw: 'sang phải',
    ccw: 'sang trái',
    how: 'Giữ chặt hàng dưới cùng rồi xoay nó sang phải (nhìn từ phía trước).',
  },
  F: {
    mat: 'trước',
    cw: 'theo chiều kim đồng hồ',
    ccw: 'ngược chiều kim đồng hồ',
    how: 'Nhìn thẳng vào mặt trước và xoay lớp ngoài cùng của mặt đó.',
  },
  B: {
    mat: 'sau',
    cw: 'theo chiều kim đồng hồ',
    ccw: 'ngược chiều kim đồng hồ',
    how: 'Mặt sau bị che, hãy lật Rubik lại để nhìn thẳng vào nó, xoay rồi lật về như cũ.',
  },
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
