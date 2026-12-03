import type { SolverMode } from '../cube/solution'

type Props = {
  errors: string[]
  loading: boolean
  ready: boolean
  solverMode: SolverMode
  onSolverMode: (m: SolverMode) => void
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
  onSolve: () => void
  onReset: () => void
  onScramble: () => void
}

export function ValidationPanel({
  errors,
  loading,
  ready,
  solverMode,
  onSolverMode,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onSolve,
  onReset,
  onScramble,
}: Props) {
  const canSolve = !loading && (solverMode === 'beginner' || ready)

  return (
    <section className="card step">
      <header>
        <span className="kicker">BƯỚC 1 / 3</span>
        <span className="badge">NHẬP MÀU</span>
      </header>
      <h2>Tô màu Rubik hiện tại</h2>
      <p>
        Chọn màu ở bảng bên trái (hoặc nhấn phím <kbd>1</kbd>–<kbd>6</kbd>) rồi bấm hoặc kéo chuột
        trên sơ đồ 6 mặt. Ô tâm có chữ là cố định.
      </p>

      <div className="mode-picker" role="radiogroup" aria-label="Chọn chế độ giải">
        <button
          type="button"
          className={'mode-opt' + (solverMode === 'beginner' ? ' on' : '')}
          onClick={() => onSolverMode('beginner')}
          aria-pressed={solverMode === 'beginner'}
        >
          <div className="mode-opt-head">
            <strong>Học giải (Beginner)</strong>
            <span className="badge">7 giai đoạn</span>
          </div>
          <small>Giải từng tầng có giải thích công thức, dễ hiểu cho người mới.</small>
        </button>

        <button
          type="button"
          className={'mode-opt' + (solverMode === 'kociemba' ? ' on' : '')}
          onClick={() => onSolverMode('kociemba')}
          aria-pressed={solverMode === 'kociemba'}
        >
          <div className="mode-opt-head">
            <strong>Giải nhanh (Kociemba)</strong>
            <span className="badge">~20 nước</span>
          </div>
          <small>Tối ưu số nước đi ngắn nhất để hoàn thành nhanh.</small>
        </button>
      </div>

      <div className="tip">
        <span className="tip-icon" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" />
            <path d="M9 18h6" />
            <path d="M10 22h4" />
          </svg>
        </span>
        <div className="tip-body">
          <b>CÁCH CẦM RUBIK</b>
          <span>
            Giữ <strong>tâm trắng hướng lên trên</strong> và{' '}
            <strong>tâm xanh lá hướng về phía bạn</strong> khi đọc màu từng mặt.
          </span>
        </div>
      </div>

      {errors.length > 0 && (
        <ul className="errors" role="alert">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}

      <div className="actions">
        <button className="btn sm" onClick={onUndo} disabled={!canUndo} title="Hoàn tác (Ctrl+Z)">
          ↶ Hoàn tác
        </button>
        <button className="btn sm" onClick={onRedo} disabled={!canRedo} title="Làm lại (Ctrl+Y)">
          ↷ Làm lại
        </button>
      </div>
      <div className="actions" style={{ marginTop: 8 }}>
        <button className="btn" style={{ flex: 1 }} onClick={onReset}>
          Đặt lại
        </button>
        <button className="btn" style={{ flex: 1 }} onClick={onScramble}>
          Xáo ngẫu nhiên
        </button>
      </div>
      <div className="actions" style={{ marginTop: 10 }}>
        <button className="btn primary" disabled={!canSolve} onClick={onSolve}>
          {!canSolve && !loading
            ? 'Đang khởi tạo bộ giải...'
            : loading
              ? 'Đang tìm lời giải...'
              : solverMode === 'beginner'
                ? 'Giải theo 7 giai đoạn →'
                : 'Giải nhanh (~20 nước) →'}
        </button>
      </div>
    </section>
  )
}
