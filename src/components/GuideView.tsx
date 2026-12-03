import { Suspense, lazy, useCallback, useEffect, useState } from 'react'
import { COLOR_HEX, FACES, SOLVED, type Face } from '../cube/facelets'
import { applyMove } from '../cube/moves'
import { describeMove } from '../cube/notation'
import { COLOR_NAME_I18N, FACE_NAME_I18N, UI, tText, type Lang, type LocalizedText } from '../i18n'

const Cube3D = lazy(() => import('./Cube3D').then((m) => ({ default: m.Cube3D })))

type SectionId = 'basics' | 'notation' | 'stages' | 'formulas'

const SECTIONS: { id: SectionId; title: LocalizedText; badge: LocalizedText }[] = [
  { id: 'basics', title: { vi: '01. Cấu tạo & Cách cầm', en: '01. Anatomy & Grip' }, badge: { vi: 'NỀN TẢNG', en: 'BASICS' } },
  { id: 'notation', title: { vi: '02. Quy tắc ký hiệu WCA', en: '02. WCA Notation' }, badge: { vi: 'KÝ HIỆU', en: 'NOTATION' } },
  { id: 'stages', title: { vi: '03. 7 giai đoạn Beginner', en: '03. 7 Beginner Stages' }, badge: { vi: 'LỘ TRÌNH', en: 'ROADMAP' } },
  { id: 'formulas', title: { vi: '04. Bảng công thức cơ bản', en: '04. Core Formulas' }, badge: { vi: 'CÔNG THỨC', en: 'FORMULAS' } },
]

type FormulaItem = {
  id: string
  stage: LocalizedText
  name: LocalizedText
  alg: string
  when: LocalizedText
  tip: LocalizedText
}

const FORMULAS: FormulaItem[] = [
  {
    id: 'corner-insert',
    stage: { vi: 'Giai đoạn 2', en: 'Stage 2' },
    name: { vi: 'Đưa góc trắng vào tầng 1', en: 'Insert White Corner (Layer 1)' },
    alg: "R' D' R D",
    when: {
      vi: 'Đặt viên góc trắng ngay dưới vị trí đích (DFR) rồi lặp 1–5 lần đến khi góc khớp.',
      en: 'Place the white corner directly below its target slot (DFR) and repeat 1–5 times until solved.',
    },
    tip: {
      vi: 'Đây là bộ 4 nước dễ nhớ nhất: Xuống – Trái – Lên – Phải. Không làm hỏng dấu cộng trắng.',
      en: 'Easy 4-move rhythm (Down – Left – Up – Right) that preserves the entire white cross.',
    },
  },
  {
    id: 'mid-right',
    stage: { vi: 'Giai đoạn 3', en: 'Stage 3' },
    name: { vi: 'Chèn cạnh tầng 2 (khe phải)', en: 'Middle Edge Insert (Right Slot)' },
    alg: "D' R' D R D F D' F'",
    when: {
      vi: 'Cạnh ở mặt trước–dưới (DF) cần đưa lên khe giữa bên phải (FR).',
      en: 'Move an aligned edge from Front–Down (DF) up into the Front–Right (FR) middle slot.',
    },
    tip: {
      vi: "Đẩy cạnh ra xa hướng đích trước (D'), mở khe phải, đưa cạnh vào rồi đóng tầng 1 lại.",
      en: "Move the edge away from its target first (D'), open the slot, pair it, and restore Layer 1.",
    },
  },
  {
    id: 'mid-left',
    stage: { vi: 'Giai đoạn 3', en: 'Stage 3' },
    name: { vi: 'Chèn cạnh tầng 2 (khe trái)', en: 'Middle Edge Insert (Left Slot)' },
    alg: "D F D' F' D' R' D R",
    when: {
      vi: 'Cạnh ở mặt phải–dưới (DR) cần đưa lên khe giữa phía trước (FR).',
      en: 'Move an aligned edge from Down–Right (DR) up into the Front–Right (FR) middle slot.',
    },
    tip: {
      vi: 'Là phép đối xứng của công thức chèn khe phải.',
      en: 'Exact mirror image of the right-slot middle edge insertion.',
    },
  },
  {
    id: 'yellow-cross',
    stage: { vi: 'Giai đoạn 4', en: 'Stage 4' },
    name: { vi: 'Tạo dấu cộng vàng', en: 'Form Yellow Cross' },
    alg: "F L D L' D' F'",
    when: {
      vi: 'Biến đổi mặt vàng theo thứ tự: Chấm → Chữ L → Đường thẳng → Dấu cộng.',
      en: 'Progresses the bottom face through: Dot → L-Shape → Line → Yellow Cross.',
    },
    tip: {
      vi: 'Với dạng Đường thẳng, luôn đặt đường thẳng nằm ngang trước khi xoay.',
      en: 'For the Line pattern, always orient the yellow line horizontally before applying.',
    },
  },
  {
    id: 'sune',
    stage: { vi: 'Giai đoạn 5', en: 'Stage 5' },
    name: { vi: 'Khớp màu 4 cạnh vàng (Sune)', en: 'Align Yellow Edges (Sune)' },
    alg: "L D L' D L D2 L'",
    when: {
      vi: 'Khi đã có 2 cạnh vàng khớp tâm mặt bên, dùng để hoán đổi 2 cạnh còn lại.',
      en: 'When 2 yellow edges match their side centers, swap the remaining 2 edges.',
    },
    tip: {
      vi: 'Nhịp xoay rất dễ thuộc: Lên – Xoay – Xuống – Xoay – Lên – Xoay đôi – Xuống.',
      en: 'Memorable cadence: Turn – Push – Back – Push – Turn – Double Push – Back.',
    },
  },
  {
    id: 'niklas',
    stage: { vi: 'Giai đoạn 6', en: 'Stage 6' },
    name: { vi: 'Xếp vị trí góc vàng (Niklas)', en: 'Position Yellow Corners (Niklas)' },
    alg: "D L D' R' D L' D' R",
    when: {
      vi: 'Giữ cố định 1 góc vàng đã đúng vị trí và xoay vòng 3 góc còn lại.',
      en: 'Keeps 1 solved-position corner anchored while cycling the other 3 corners.',
    },
    tip: {
      vi: 'Nếu chưa có góc nào đúng chỗ, áp dụng 1 lần bất kỳ sẽ xuất hiện ít nhất 1 góc làm mốc.',
      en: 'If no corner is in the right slot yet, apply once from any angle to create an anchor.',
    },
  },
  {
    id: 'sexy-move',
    stage: { vi: 'Giai đoạn 7', en: 'Stage 7' },
    name: { vi: 'Xoay hướng góc vàng (Sexy Move)', en: 'Orient Yellow Corners (Sexy Move)' },
    alg: "R U R' U'",
    when: {
      vi: 'Đặt từng góc vàng chưa lật vào ô DFR, lặp bộ 4 nước này 2 hoặc 4 lần đến khi mặt vàng úp xuống.',
      en: 'Bring each unoriented corner to DFR and repeat 2 or 4 times until yellow faces down.',
    },
    tip: {
      vi: 'Tầng trên sẽ tạm xáo trong lúc xoay, nhưng chỉ cần xoay mặt D giữa các góc — tầng trên sẽ tự phục hồi ở góc cuối!',
      en: 'The top layer temporarily scrambles—just turn ONLY the D face between corners and it self-restores on the final corner!',
    },
  },
]

const STAGES_OVERVIEW: { no: string; name: LocalizedText; goal: LocalizedText }[] = [
  {
    no: '01',
    name: { vi: 'Dấu cộng trắng', en: 'White Cross' },
    goal: {
      vi: 'Đưa 4 cạnh trắng lên mặt trên (U), trùng màu 4 tâm xung quanh.',
      en: 'Place all 4 white edges on top (U) matching their adjacent side centers.',
    },
  },
  {
    no: '02',
    name: { vi: '4 góc tầng 1', en: 'White Corners (Layer 1)' },
    goal: {
      vi: "Hoàn thiện toàn bộ mặt trắng và dải màu tầng 1 bằng R' D' R D.",
      en: "Complete the white face and first layer using R' D' R D.",
    },
  },
  {
    no: '03',
    name: { vi: '4 cạnh tầng 2', en: 'Middle Layer Edges' },
    goal: {
      vi: 'Chèn 4 cạnh không chứa màu vàng vào đúng khe tầng giữa.',
      en: 'Insert the 4 non-yellow edges into the middle layer.',
    },
  },
  {
    no: '04',
    name: { vi: 'Dấu cộng vàng', en: 'Yellow Cross' },
    goal: {
      vi: "Lật 4 cạnh mặt dưới (D) thành hình chữ thập vàng bằng F L D L' D' F'.",
      en: "Orient the 4 bottom edges into a yellow cross using F L D L' D' F'.",
    },
  },
  {
    no: '05',
    name: { vi: 'Khớp cạnh vàng', en: 'Align Yellow Edges' },
    goal: {
      vi: 'Hoán đổi 4 cạnh vàng trùng màu tâm các mặt bên bằng Sune.',
      en: 'Match all 4 yellow cross edges to their side centers using Sune.',
    },
  },
  {
    no: '06',
    name: { vi: 'Xếp vị trí góc vàng', en: 'Position Yellow Corners' },
    goal: {
      vi: 'Đưa 4 góc vàng về đúng ô góc của nó bằng Niklas.',
      en: 'Cycle all 4 yellow corners into their correct positions using Niklas.',
    },
  },
  {
    no: '07',
    name: { vi: 'Xoay góc & hoàn tất', en: 'Orient Corners & Finish' },
    goal: {
      vi: "Lật đúng hướng mặt vàng cho từng góc bằng R U R' U' để giải xong.",
      en: "Twist each yellow corner into place using R U R' U' to finish the cube.",
    },
  },
]

export function GuideView({ lang }: { lang: Lang }) {
  const t = UI[lang]
  const colorNames = COLOR_NAME_I18N[lang]
  const faceNames = FACE_NAME_I18N[lang]

  const [section, setSection] = useState<SectionId>('basics')
  const [demoState, setDemoState] = useState(SOLVED)
  const [queue, setQueue] = useState<string[]>([])
  const [activeMove, setActiveMove] = useState<string | null>(null)
  const [demoLabel, setDemoLabel] = useState<string | null>(null)

  useEffect(() => {
    if (activeMove || queue.length === 0) return
    const [next, ...rest] = queue
    const timer = setTimeout(() => {
      setActiveMove(next)
      setQueue(rest)
    }, 120)
    return () => clearTimeout(timer)
  }, [activeMove, queue])

  const onDemoDone = useCallback(() => {
    if (!activeMove) return
    setDemoState((s) => applyMove(s, activeMove))
    setActiveMove(null)
  }, [activeMove])

  const playMoves = (alg: string, label: string, resetFirst = true) => {
    const ms = alg.trim().split(/\s+/).filter(Boolean)
    if (resetFirst) setDemoState(SOLVED)
    setActiveMove(null)
    setQueue(ms)
    setDemoLabel(label)
  }

  const curSection = SECTIONS.find((s) => s.id === section)!

  return (
    <>
      <aside className="sidebar">
        <div className="side-section">
          <div className="side-title">
            <span className="side-title-left">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
              </svg>
              {t.guideSidebarTitle}
            </span>
            <small>{t.guideSectionsCount}</small>
          </div>

          <div className="tree-group">
            {SECTIONS.map((s) => (
              <button
                key={s.id}
                className={'side-item' + (section === s.id ? ' on' : '')}
                onClick={() => setSection(s.id)}
              >
                <span className="side-item-label">{tText(s.title, lang)}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="side-section">
          <div className="side-title">
            <span className="side-title-left">{t.oppositePairs}</span>
            <small>{t.fixedLabel}</small>
          </div>
          <div className="pair-list">
            <div className="pair-row">
              <span className="dot-chip" style={{ background: COLOR_HEX.U }} /> {colorNames.U} ↔{' '}
              <span className="dot-chip" style={{ background: COLOR_HEX.D }} /> {colorNames.D}
            </div>
            <div className="pair-row">
              <span className="dot-chip" style={{ background: COLOR_HEX.F }} /> {colorNames.F} ↔{' '}
              <span className="dot-chip" style={{ background: COLOR_HEX.B }} /> {colorNames.B}
            </div>
            <div className="pair-row">
              <span className="dot-chip" style={{ background: COLOR_HEX.R }} /> {colorNames.R} ↔{' '}
              <span className="dot-chip" style={{ background: COLOR_HEX.L }} /> {colorNames.L}
            </div>
          </div>
        </div>
      </aside>

      <section className="center guide-scroll">
        <div className="card guide-card">
          <div className="viz-head" style={{ marginBottom: 16 }}>
            <div>
              <span className="kicker">{tText(curSection.badge, lang)}</span>
              <h1 style={{ marginTop: 4 }}>{tText(curSection.title, lang)}</h1>
            </div>
          </div>

          {section === 'basics' && (
            <div className="guide-body">
              <p>{t.basicsIntro}</p>

              <div className="guide-grid">
                {t.basicsCards.map((c) => (
                  <div className="guide-box" key={c.badge}>
                    <span className="badge">{c.badge}</span>
                    <h4>{c.title}</h4>
                    <p>{c.desc}</p>
                  </div>
                ))}
              </div>

              <div className="tip" style={{ marginTop: 16 }}>
                <span className="tip-icon" aria-hidden="true">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" />
                    <path d="M9 18h6" />
                    <path d="M10 22h4" />
                  </svg>
                </span>
                <div className="tip-body">
                  <b>{t.basicsHoldTitle}</b>
                  <span>{t.basicsHoldBody}</span>
                </div>
              </div>
            </div>
          )}

          {section === 'notation' && (
            <div className="guide-body">
              <p>{t.notationIntro}</p>

              <div className="guide-grid">
                {t.notationCards.map((c) => (
                  <div className="guide-box" key={c.badge}>
                    <span className="badge">{c.badge}</span>
                    <h4>{c.title}</h4>
                    <p>{c.desc}</p>
                  </div>
                ))}
              </div>

              <h3 style={{ marginTop: 20, marginBottom: 10 }}>{t.tryNotationHeading}</h3>
              <div className="notation-table">
                {FACES.map((f: Face) => (
                  <div className="notation-row" key={f}>
                    <div className="notation-info">
                      <span className="dot-chip" style={{ background: COLOR_HEX[f] }} />
                      <b>{f}</b>
                      <span>
                        {lang === 'vi' ? `${t.facePrefix} ${faceNames[f]}` : `${faceNames[f]} ${t.facePrefix}`}
                      </span>
                    </div>
                    <div className="notation-btns">
                      {[f, f + "'", f + '2'].map((mv) => (
                        <button
                          key={mv}
                          className="btn sm"
                          onClick={() => playMoves(mv, `${mv} — ${describeMove(mv, lang).title}`, false)}
                        >
                          {mv}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {section === 'stages' && (
            <div className="guide-body">
              <p>{t.stagesIntro}</p>

              <div className="stage-cards">
                {STAGES_OVERVIEW.map((st) => (
                  <div className="stage-card-row" key={st.no}>
                    <span className="badge">{st.no}</span>
                    <div>
                      <strong>{tText(st.name, lang)}</strong>
                      <p>{tText(st.goal, lang)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {section === 'formulas' && (
            <div className="guide-body">
              <p>{t.formulasIntro}</p>

              <div className="formula-list">
                {FORMULAS.map((f) => (
                  <div className="formula-card" key={f.id}>
                    <div className="formula-top">
                      <div>
                        <span className="kicker">{tText(f.stage, lang)}</span>
                        <h4>{tText(f.name, lang)}</h4>
                      </div>
                      <button
                        className="btn sm primary"
                        style={{ flex: 'none' }}
                        onClick={() => playMoves(f.alg, `${tText(f.name, lang)} (${f.alg})`, true)}
                      >
                        {t.watch3dBtn}
                      </button>
                    </div>
                    <div className="formula-alg">{f.alg}</div>
                    <p className="formula-when">
                      <strong>{t.whenToUse}</strong> {tText(f.when, lang)}
                    </p>
                    <div className="tip">
                      <div className="tip-body">
                        <b>{t.memoryTip}</b>
                        <span>{tText(f.tip, lang)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <aside className="right">
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="card-head">
            <h3>{t.live3dTitle}</h3>
            <span className="badge">{activeMove ?? t.readyBadge}</span>
          </div>
          <p style={{ margin: 0, color: 'var(--muted)', fontSize: 13.5 }}>
            {demoLabel ?? t.defaultCubeLabel}
          </p>

          <div className="viz" style={{ minHeight: 290, marginTop: 0 }}>
            <Suspense fallback={<div className="viz-loading">{t.loading3d}</div>}>
              <Cube3D state={demoState} move={activeMove} onDone={onDemoDone} duration={420} />
            </Suspense>
          </div>

          <div className="actions" style={{ marginTop: 4 }}>
            <button
              className="btn"
              style={{ flex: 1 }}
              onClick={() => {
                setQueue([])
                setActiveMove(null)
                setDemoState(SOLVED)
                setDemoLabel(null)
              }}
            >
              {t.resetCubeBtn}
            </button>
            <button
              className="btn primary"
              onClick={() => playMoves("R U R' U'", "Sexy Move (R U R' U')", false)}
            >
              {t.trySexyBtn}
            </button>
          </div>
        </section>
      </aside>
    </>
  )
}
