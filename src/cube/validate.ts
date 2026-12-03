import { FACES, countColors } from './facelets'
import { COLOR_NAME_I18N, type Lang } from '../i18n'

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

export function validate(s: string, lang: Lang = 'vi'): { ok: boolean; errors: string[] } {
  const errors: string[] = []
  const en = lang === 'en'
  const colorNames = COLOR_NAME_I18N[lang]

  // 1. Mỗi màu đúng 9 ô
  const counts = countColors(s)
  for (const f of FACES) {
    if (counts[f] !== 9) {
      errors.push(
        en
          ? `${colorNames[f]} has ${counts[f]} stickers, expected exactly 9.`
          : `Màu ${colorNames[f].toLowerCase()} có ${counts[f]} ô, cần đúng 9 ô.`,
      )
    }
  }
  if (errors.length) return { ok: false, errors }

  // 2. Góc
  const cp: number[] = [], co: number[] = []
  for (let i = 0; i < 8; i++) {
    const col = CORNER_FACELET[i].map((k) => s[k])
    let ori = 0
    while (ori < 3 && col[ori] !== 'U' && col[ori] !== 'D') ori++
    const c1 = col[(ori + 1) % 3], c2 = col[(ori + 2) % 3]
    const j = ori === 3 ? -1 : CORNER_COLOR.findIndex(
      (t) => t[0] === col[ori] && t[1] === c1 && t[2] === c2)
    if (j < 0) {
      errors.push(
        en
          ? `Corner #${i + 1} (${col.join('')}) does not exist on a real cube. Check its 3 stickers.`
          : `Góc thứ ${i + 1} (${col.join('')}) không tồn tại trên Rubik thật. Kiểm tra lại 3 ô quanh góc này.`,
      )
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
      errors.push(
        en
          ? `Edge #${i + 1} (${a}${b}) does not exist on a real cube. Check its 2 stickers.`
          : `Cạnh thứ ${i + 1} (${a}${b}) không tồn tại trên Rubik thật. Kiểm tra lại 2 ô của cạnh này.`,
      )
    } else { ep.push(j); eo.push(flip) }
  }
  if (errors.length) return { ok: false, errors }

  // 4. Các cục không được lặp
  if (new Set(cp).size !== 8) {
    errors.push(
      en
        ? 'Duplicate corners detected. Check your corner stickers.'
        : 'Có hai góc giống nhau, kiểm tra lại các ô ở góc.',
    )
  }
  if (new Set(ep).size !== 12) {
    errors.push(
      en
        ? 'Duplicate edges detected. Check your edge stickers.'
        : 'Có hai cạnh giống nhau, kiểm tra lại các ô ở cạnh.',
    )
  }
  if (errors.length) return { ok: false, errors }

  // 5. Bất biến vật lý của Rubik
  if (co.reduce((a, b) => a + b, 0) % 3 !== 0) {
    errors.push(
      en
        ? 'A corner is twisted in place (invalid corner orientation sum).'
        : 'Có một góc bị xoay sai hướng (một góc đang bị vặn tại chỗ).',
    )
  }
  if (eo.reduce((a, b) => a + b, 0) % 2 !== 0) {
    errors.push(
      en
        ? 'An edge is flipped in place (two stickers of one edge are swapped).'
        : 'Có một cạnh bị lật ngược (hai ô của một cạnh bị đảo màu).',
    )
  }
  if (parity(cp) !== parity(ep)) {
    errors.push(
      en
        ? 'Parity error: two pieces are swapped, which is impossible on a real cube.'
        : 'Có hai cục bị đổi chỗ, không thể xảy ra khi xoay Rubik thật.',
    )
  }

  return { ok: errors.length === 0, errors }
}
