import { describeMove } from '../cube/notation'
import type { SolutionStage, SolutionStep } from '../cube/solution'

type Props = {
  index: number
  moves: string[]
  steps?: SolutionStep[]
  stages?: SolutionStage[]
  onPrev: () => void
  onNext: () => void
}

export function StepCard({ index, moves, steps = [], stages = [], onPrev, onNext }: Props) {
  const n = moves.length
  const info = index > 0 ? describeMove(moves[index - 1]) : null
  const stepMeta = index > 0 ? steps[index - 1] : null
  const stage = stepMeta ? stages[stepMeta.stageIndex] : stages[0]

  const title = info ? info.title : n === 0 ? 'Rubik đã được giải' : 'Trạng thái ban đầu'
  const body = info
    ? info.body
    : n === 0
      ? 'Các mặt đã đồng màu, bạn không cần xoay thêm.'
      : `Đặt Rubik giống hình bên cạnh. Lời giải gồm ${n} nước, bấm Tiếp để xem nước đầu tiên.`

  return (
    <section className="card step" aria-live="polite">
      <header>
        <span className="kicker">
          {stage && stages.length > 1
            ? `${stage.title} · BƯỚC ${index}/${n}`
            : `BƯỚC ${index} / ${n}`}
        </span>
        <span className="badge">{info ? info.notation : 'BẮT ĐẦU'}</span>
      </header>
      <h2>{title}</h2>
      <p>{body}</p>

      {stepMeta?.formula && (
        <div className="formula-chip-row">
          <span className="kicker">CÔNG THỨC ĐANG DÙNG</span>
          <code>{stepMeta.formula}</code>
        </div>
      )}

      {(stepMeta?.reason || info) && (
        <div className="tip">
          <span className="tip-icon" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" />
              <path d="M9 18h6" />
              <path d="M10 22h4" />
            </svg>
          </span>
          <div className="tip-body">
            <b>{stepMeta?.reason ? 'HIỂU LÀ' : 'LƯU Ý'}</b>
            <span>{stepMeta?.reason ?? info?.tip}</span>
          </div>
        </div>
      )}

      <div className="actions">
        <button className="btn" onClick={onPrev} disabled={index === 0}>
          ← Quay lại
        </button>
        <button className="btn primary" onClick={onNext} disabled={index >= n}>
          {index >= n ? 'Đã hoàn thành' : `Tiếp: ${moves[index]} →`}
        </button>
      </div>
    </section>
  )
}
