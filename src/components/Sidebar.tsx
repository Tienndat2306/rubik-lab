import type { ReactNode } from 'react'
import { FACES, FACE_NAME } from '../cube/facelets'
import type { SolutionStage } from '../cube/solution'

type Props = {
  mode: 'input' | 'solve'
  step: number
  total: number
  stages?: SolutionStage[]
  onJumpStage?: (stepIndex: number) => void
  children?: ReactNode
}

export function Sidebar({ mode, step, total, stages = [], onJumpStage, children }: Props) {
  const pct = total > 0 ? Math.round((step / total) * 100) : 0

  return (
    <aside className="sidebar">
      {mode === 'solve' && stages.length > 1 ? (
        <div className="side-section">
          <div className="side-title">
            <span className="side-title-left">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z" />
              </svg>
              Lộ trình Beginner
            </span>
            <small>{stages.length} giai đoạn</small>
          </div>

          <div className="tree-group">
            {stages.map((st) => {
              const len = st.endStep - st.startStep
              const isDone = len === 0 || step >= st.endStep
              const isCur = len > 0 && step > st.startStep && step <= st.endStep
              const isNext = len > 0 && step === st.startStep
              const cls = isCur || isNext ? ' on' : isDone ? ' done' : ''
              const doneInStage = Math.max(0, Math.min(len, step - st.startStep))
              return (
                <button
                  key={st.id}
                  className={'side-item' + cls}
                  onClick={() => onJumpStage?.(len > 0 ? st.startStep + 1 : st.startStep)}
                  title={st.goal}
                >
                  <span className="side-item-label">{st.title}</span>
                  <small>{len === 0 ? 'Xong' : `${doneInStage}/${len}`}</small>
                </button>
              )
            })}
          </div>
        </div>
      ) : (
        <div className="side-section">
          <div className="side-title">
            <span className="side-title-left">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z" />
              </svg>
              Quy trình giải
            </span>
            <small>3 bước</small>
          </div>

          <div className="tree-group">
            <div className={'side-item' + (mode === 'input' ? ' on' : ' done')}>
              <span className="side-item-label">01. Nhập màu 6 mặt</span>
            </div>
            <div className={'side-item' + (mode === 'solve' ? ' done' : '')}>
              <span className="side-item-label">02. Kiểm tra hợp lệ</span>
            </div>
            <div className={'side-item' + (mode === 'solve' ? ' on' : '')}>
              <span className="side-item-label">03. Hướng dẫn từng bước</span>
              <small>
                {step}/{total}
              </small>
            </div>
          </div>
        </div>
      )}

      {children}

      <div className="side-section">
        <div className="side-title">
          <span className="side-title-left">Bảng ký hiệu</span>
          <small>Chuẩn WCA</small>
        </div>
        <div className="legend">
          {FACES.map((f) => (
            <div className="legend-row" key={f}>
              <b>{f}</b>
              <span>{FACE_NAME[f]}</span>
            </div>
          ))}
          <div className="legend-row">
            <b>&apos;</b>
            <span>Ngược chiều</span>
          </div>
          <div className="legend-row">
            <b>2</b>
            <span>Xoay 180°</span>
          </div>
        </div>
      </div>

      <div className="progress">
        <strong>Tiến độ</strong>
        <div className="bar">
          <i style={{ width: `${mode === 'solve' ? pct : 0}%` }} />
        </div>
        <small>
          {mode === 'solve' ? step : 0} / {total}
        </small>
      </div>
    </aside>
  )
}
