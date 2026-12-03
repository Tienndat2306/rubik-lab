import { Suspense, lazy, useCallback, useEffect, useState } from 'react'
import { COLOR_HEX, FACES, FACE_NAME, SOLVED, type Face } from '../cube/facelets'
import { applyMove } from '../cube/moves'
import { describeMove } from '../cube/notation'

const Cube3D = lazy(() => import('./Cube3D').then((m) => ({ default: m.Cube3D })))

type SectionId = 'basics' | 'notation' | 'stages' | 'formulas'

const SECTIONS: { id: SectionId; title: string; badge: string }[] = [
  { id: 'basics', title: '01. Cấu tạo & Cách cầm', badge: 'NỀN TẢNG' },
  { id: 'notation', title: '02. Quy tắc ký hiệu WCA', badge: 'KÝ HIỆU' },
  { id: 'stages', title: '03. 7 giai đoạn Beginner', badge: 'LỘ TRÌNH' },
  { id: 'formulas', title: '04. Bảng công thức cơ bản', badge: 'CÔNG THỨC' },
]

type FormulaItem = {
  id: string
  stage: string
  name: string
  alg: string
  when: string
  tip: string
}

const FORMULAS: FormulaItem[] = [
  {
    id: 'corner-insert',
    stage: 'Giai đoạn 2',
    name: 'Đưa góc trắng vào tầng 1',
    alg: "R' D' R D",
    when: 'Đặt viên góc trắng ngay dưới vị trí đích (DFR) rồi lặp 1–5 lần đến khi góc khớp.',
    tip: 'Đây là bộ 4 nước dễ nhớ nhất: Xuống – Trái – Lên – Phải. Không làm hỏng dấu cộng trắng.',
  },
  {
    id: 'mid-right',
    stage: 'Giai đoạn 3',
    name: 'Chèn cạnh tầng 2 (khe phải)',
    alg: "D' R' D R D F D' F'",
    when: 'Cạnh ở mặt trước–dưới (DF) cần đưa lên khe giữa bên phải (FR).',
    tip: 'Đẩy cạnh ra xa hướng đích trước (D\'), mở khe phải, đưa cạnh vào rồi đóng tầng 1 lại.',
  },
  {
    id: 'mid-left',
    stage: 'Giai đoạn 3',
    name: 'Chèn cạnh tầng 2 (khe trái)',
    alg: "D F D' F' D' R' D R",
    when: 'Cạnh ở mặt phải–dưới (DR) cần đưa lên khe giữa phía trước (FR).',
    tip: 'Là phép đối xứng của công thức chèn khe phải.',
  },
  {
    id: 'yellow-cross',
    stage: 'Giai đoạn 4',
    name: 'Tạo dấu cộng vàng (F-R-U ngược)',
    alg: "F L D L' D' F'",
    when: 'Biến đổi mặt vàng theo thứ tự: Chấm → Chữ L → Đường thẳng → Dấu cộng.',
    tip: 'Với dạng Đường thẳng, luôn đặt đường thẳng nằm ngang trước khi xoay.',
  },
  {
    id: 'sune',
    stage: 'Giai đoạn 5',
    name: 'Khớp màu 4 cạnh vàng (Sune)',
    alg: "L D L' D L D2 L'",
    when: 'Khi đã có 2 cạnh vàng khớp tâm mặt bên, dùng để hoán đổi 2 cạnh còn lại.',
    tip: 'Nhịp xoay rất dễ thuộc: Lên – Xoay – Xuống – Xoay – Lên – Xoay đôi – Xuống.',
  },
  {
    id: 'niklas',
    stage: 'Giai đoạn 6',
    name: 'Xếp vị trí góc vàng (Niklas)',
    alg: "D L D' R' D L' D' R",
    when: 'Giữ cố định 1 góc vàng đã đúng vị trí và xoay vòng 3 góc còn lại.',
    tip: 'Nếu chưa có góc nào đúng chỗ, áp dụng 1 lần bất kỳ sẽ xuất hiện ít nhất 1 góc làm mốc.',
  },
  {
    id: 'sexy-move',
    stage: 'Giai đoạn 7',
    name: 'Xoay hướng góc vàng (Sexy Move)',
    alg: "R U R' U'",
    when: 'Đặt từng góc vàng chưa lật vào ô DFR, lặp bộ 4 nước này 2 hoặc 4 lần đến khi mặt vàng úp xuống.',
    tip: 'Tầng trên sẽ tạm xáo trong lúc xoay, nhưng chỉ cần xoay mặt D giữa các góc — tầng trên sẽ tự phục hồi ở góc cuối!',
  },
]

const STAGES_OVERVIEW = [
  { no: '01', name: 'Dấu cộng trắng', goal: 'Đưa 4 cạnh trắng lên mặt trên (U), trùng màu 4 tâm xung quanh.' },
  { no: '02', name: '4 góc tầng 1', goal: 'Hoàn thiện toàn bộ mặt trắng và dải màu tầng 1 bằng R\' D\' R D.' },
  { no: '03', name: '4 cạnh tầng 2', goal: 'Chèn 4 cạnh không chứa màu vàng vào đúng khe tầng giữa.' },
  { no: '04', name: 'Dấu cộng vàng', goal: 'Lật 4 cạnh mặt dưới (D) thành hình chữ thập vàng bằng F L D L\' D\' F\'.' },
  { no: '05', name: 'Khớp cạnh vàng', goal: 'Hoán đổi 4 cạnh vàng trùng màu tâm các mặt bên bằng Sune.' },
  { no: '06', name: 'Xếp vị trí góc vàng', goal: 'Đưa 4 góc vàng về đúng ô góc của nó bằng Niklas.' },
  { no: '07', name: 'Xoay góc & hoàn tất', goal: 'Lật đúng hướng mặt vàng cho từng góc bằng R U R\' U\' để giải xong.' },
]

export function GuideView() {
  const [section, setSection] = useState<SectionId>('basics')
  const [demoState, setDemoState] = useState(SOLVED)
  const [queue, setQueue] = useState<string[]>([])
  const [activeMove, setActiveMove] = useState<string | null>(null)
  const [demoLabel, setDemoLabel] = useState('Khối Rubik chuẩn (đã giải)')

  // Tự động rút nước tiếp theo trong hàng đợi mô phỏng 3D
  useEffect(() => {
    if (activeMove || queue.length === 0) return
    const [next, ...rest] = queue
    const t = setTimeout(() => {
      setActiveMove(next)
      setQueue(rest)
    }, 120)
    return () => clearTimeout(t)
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
              Cẩm nang người mới
            </span>
            <small>4 mục</small>
          </div>

          <div className="tree-group">
            {SECTIONS.map((s) => (
              <button
                key={s.id}
                className={'side-item' + (section === s.id ? ' on' : '')}
                onClick={() => setSection(s.id)}
              >
                <span className="side-item-label">{s.title}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="side-section">
          <div className="side-title">
            <span className="side-title-left">Cặp mặt đối diện</span>
            <small>Cố định</small>
          </div>
          <div className="pair-list">
            <div className="pair-row">
              <span className="dot-chip" style={{ background: COLOR_HEX.U }} /> Trắng ↔{' '}
              <span className="dot-chip" style={{ background: COLOR_HEX.D }} /> Vàng
            </div>
            <div className="pair-row">
              <span className="dot-chip" style={{ background: COLOR_HEX.F }} /> Xanh lá ↔{' '}
              <span className="dot-chip" style={{ background: COLOR_HEX.B }} /> Xanh dương
            </div>
            <div className="pair-row">
              <span className="dot-chip" style={{ background: COLOR_HEX.R }} /> Đỏ ↔{' '}
              <span className="dot-chip" style={{ background: COLOR_HEX.L }} /> Cam
            </div>
          </div>
        </div>
      </aside>

      <section className="center guide-scroll">
        <div className="card guide-card">
          <div className="viz-head" style={{ marginBottom: 16 }}>
            <div>
              <span className="kicker">{curSection.badge}</span>
              <h1 style={{ marginTop: 4 }}>{curSection.title}</h1>
            </div>
          </div>

          {section === 'basics' && (
            <div className="guide-body">
              <p>
                Trước khi học công thức, bạn chỉ cần nắm 3 quy tắc cốt lõi về cấu tạo khối Rubik
                3×3. Mọi phương pháp giải đều dựa trên những quy tắc này.
              </p>

              <div className="guide-grid">
                <div className="guide-box">
                  <span className="badge">6 VIÊN TÂM</span>
                  <h4>Cố định vị trí</h4>
                  <p>
                    Mỗi viên tâm chỉ có <strong>1 màu</strong> và không bao giờ đổi vị trí tương đối
                    với nhau. Màu của viên tâm quyết định màu cuối cùng của cả mặt đó.
                  </p>
                </div>

                <div className="guide-box">
                  <span className="badge">12 VIÊN CẠNH</span>
                  <h4>Có 2 màu</h4>
                  <p>
                    Nằm ở giữa hai góc. Viên cạnh luôn ở vị trí cạnh và chỉ có 2 hướng lật (đúng
                    hoặc ngược).
                  </p>
                </div>

                <div className="guide-box">
                  <span className="badge">8 VIÊN GÓC</span>
                  <h4>Có 3 màu</h4>
                  <p>
                    Nằm ở 8 đỉnh khối lập phương. Viên góc luôn di chuyển giữa các vị trí góc và có
                    3 hướng xoay.
                  </p>
                </div>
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
                  <b>QUY TẮC CẦM RUBIK TRONG CUBE LAB</b>
                  <span>
                    Luôn giữ <strong>tâm Trắng (U) hướng lên trên</strong> và{' '}
                    <strong>tâm Xanh lá (F) hướng về phía bạn</strong>. Không xoay cả khối Rubik
                    khi đang thực hiện giữa chừng một công thức.
                  </span>
                </div>
              </div>
            </div>
          )}

          {section === 'notation' && (
            <div className="guide-body">
              <p>
                Mỗi chữ cái đại diện cho <strong>1 mặt</strong> của Rubik. Quy ước chiều xoay luôn
                tính khi bạn <strong>nhìn thẳng vào mặt đó</strong>:
              </p>

              <div className="guide-grid">
                <div className="guide-box">
                  <span className="badge">KHÔNG DẤU (vd: R)</span>
                  <h4>Xoay 90° cùng chiều kim đồng hồ</h4>
                  <p>Xoay 1/4 vòng theo chiều kim đồng hồ khi nhìn thẳng vào mặt đó.</p>
                </div>
                <div className="guide-box">
                  <span className="badge">DẤU PHẨY (vd: R&apos;)</span>
                  <h4>Xoay 90° ngược chiều kim đồng hồ</h4>
                  <p>Đọc là &ldquo;R prime&rdquo; hoặc &ldquo;R phẩy&rdquo; — xoay ngược lại.</p>
                </div>
                <div className="guide-box">
                  <span className="badge">SỐ 2 (vd: R2)</span>
                  <h4>Xoay 180° (nửa vòng)</h4>
                  <p>Xoay 2 lần liên tiếp cùng chiều (chiều nào cũng ra cùng kết quả).</p>
                </div>
              </div>

              <h3 style={{ marginTop: 20, marginBottom: 10 }}>
                Bấm thử từng ký hiệu để xem mô phỏng 3D bên phải
              </h3>
              <div className="notation-table">
                {FACES.map((f: Face) => (
                  <div className="notation-row" key={f}>
                    <div className="notation-info">
                      <span className="dot-chip" style={{ background: COLOR_HEX[f] }} />
                      <b>{f}</b>
                      <span>Mặt {FACE_NAME[f]}</span>
                    </div>
                    <div className="notation-btns">
                      {[f, f + "'", f + '2'].map((mv) => (
                        <button
                          key={mv}
                          className="btn sm"
                          onClick={() => playMoves(mv, `${mv} — ${describeMove(mv).title}`, false)}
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
              <p>
                Phương pháp <strong>Beginner (Layer-by-Layer)</strong> giải từng tầng một từ trên
                xuống dưới. Ở tab <strong>Nhập màu</strong>, bạn chỉ cần chọn chế độ{' '}
                <strong>Học giải (Beginner)</strong> để app chia sẵn lời giải theo đúng 7 giai đoạn
                này:
              </p>

              <div className="stage-cards">
                {STAGES_OVERVIEW.map((st) => (
                  <div className="stage-card-row" key={st.no}>
                    <span className="badge">{st.no}</span>
                    <div>
                      <strong>{st.name}</strong>
                      <p>{st.goal}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {section === 'formulas' && (
            <div className="guide-body">
              <p>
                Chỉ cần nhớ <strong>7 công thức ngắn</strong> dưới đây, bạn có thể tự giải mọi trạng
                thái Rubik 3×3. Bấm <strong>Xem mô phỏng 3D</strong> ở bất kỳ công thức nào để quan
                sát trực tiếp.
              </p>

              <div className="formula-list">
                {FORMULAS.map((f) => (
                  <div className="formula-card" key={f.id}>
                    <div className="formula-top">
                      <div>
                        <span className="kicker">{f.stage}</span>
                        <h4>{f.name}</h4>
                      </div>
                      <button
                        className="btn sm primary"
                        style={{ flex: 'none' }}
                        onClick={() => playMoves(f.alg, `${f.name} (${f.alg})`, true)}
                      >
                        Xem mô phỏng 3D
                      </button>
                    </div>
                    <div className="formula-alg">{f.alg}</div>
                    <p className="formula-when">
                      <strong>Khi nào dùng:</strong> {f.when}
                    </p>
                    <div className="tip">
                      <div className="tip-body">
                        <b>MẸO NHỚ</b>
                        <span>{f.tip}</span>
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
            <h3>Mô phỏng 3D trực tiếp</h3>
            <span className="badge">{activeMove ?? 'SẴN SÀNG'}</span>
          </div>
          <p style={{ margin: 0, color: 'var(--muted)', fontSize: 13.5 }}>{demoLabel}</p>

          <div className="viz" style={{ minHeight: 290, marginTop: 0 }}>
            <Suspense fallback={<div className="viz-loading">Đang tải khối 3D...</div>}>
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
                setDemoLabel('Khối Rubik chuẩn (đã giải)')
              }}
            >
              Đặt lại khối chuẩn
            </button>
            <button
              className="btn primary"
              onClick={() => playMoves("R U R' U'", "Sexy Move (R U R' U')", false)}
            >
              Thử R U R&apos; U&apos;
            </button>
          </div>
        </section>
      </aside>
    </>
  )
}
