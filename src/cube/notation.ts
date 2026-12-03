import type { Face } from './facelets'
import type { Lang } from '../i18n'

const INFO_VI: Record<Face, { mat: string; cw: string; ccw: string; how: string }> = {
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

const INFO_EN: Record<Face, { face: string; cw: string; ccw: string; how: string }> = {
  R: {
    face: 'Right',
    cw: 'upward (CW)',
    ccw: 'downward (CCW)',
    how: 'Hold the right column and push its front edge upward.',
  },
  L: {
    face: 'Left',
    cw: 'downward (CW)',
    ccw: 'upward (CCW)',
    how: 'Hold the left column and pull its front edge downward.',
  },
  U: {
    face: 'Up',
    cw: 'to the left (CW)',
    ccw: 'to the right (CCW)',
    how: 'Turn the top layer to the left as viewed from the front.',
  },
  D: {
    face: 'Down',
    cw: 'to the right (CW)',
    ccw: 'to the left (CCW)',
    how: 'Turn the bottom layer to the right as viewed from the front.',
  },
  F: {
    face: 'Front',
    cw: 'clockwise',
    ccw: 'counter-clockwise',
    how: 'Look directly at the front face and turn its outer layer.',
  },
  B: {
    face: 'Back',
    cw: 'clockwise',
    ccw: 'counter-clockwise',
    how: 'Turn the back layer clockwise as if looking straight at the back face.',
  },
}

export function describeMove(m: string, lang: Lang = 'vi') {
  const face = m[0] as Face
  const double = m.endsWith('2')
  const prime = m.endsWith("'")

  if (lang === 'en') {
    const i = INFO_EN[face]
    const title = double
      ? `Turn ${i.face} face 180°`
      : `Turn ${i.face} face ${prime ? i.ccw : i.cw}`
    return {
      notation: m,
      title,
      body: double
        ? `Rotate the ${i.face.toLowerCase()} face twice in the same direction (a half turn).`
        : i.how + (prime ? ' Rotate in the opposite direction this time.' : ''),
      tip: 'Turn only the outermost layer of this face while keeping the other two layers steady. Keep White on top and Green facing you.',
    }
  }

  const i = INFO_VI[face]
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
