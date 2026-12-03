export type AppTab = 'input' | 'solve' | 'practice' | 'guide'
export type Theme = 'dark' | 'light'

type Props = {
  tab: AppTab
  onTab: (t: AppTab) => void
  canGuide: boolean
  theme: Theme
  onToggleTheme: () => void
  ready: boolean
}

export function TopBar({ tab, onTab, canGuide, theme, onToggleTheme, ready }: Props) {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <div className="logo">
          <span className="logo-mark" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2 3 7l9 5 9-5-9-5Z" />
              <path d="m3 12 9 5 9-5" />
              <path d="m3 17 9 5 9-5" />
            </svg>
          </span>
          <span>Cube</span>
          <span className="logo-pill">Lab</span>
        </div>

        <nav className="tabs" aria-label="Điều hướng chính">
          <button
            className={'tab' + (tab === 'input' ? ' on' : '')}
            onClick={() => onTab('input')}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="3" width="7" height="7" rx="1" />
              <rect x="3" y="14" width="7" height="7" rx="1" />
              <rect x="14" y="14" width="7" height="7" rx="1" />
            </svg>
            Nhập màu
          </button>

          <button
            className={'tab' + (tab === 'solve' ? ' on' : '')}
            disabled={!canGuide}
            onClick={() => onTab('solve')}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polygon points="5 3 19 12 5 21 5 3" />
            </svg>
            Hướng dẫn giải
          </button>

          <button
            className={'tab' + (tab === 'practice' ? ' on' : '')}
            onClick={() => onTab('practice')}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="13" r="8" />
              <path d="M12 9v4l2 2" />
              <path d="M9 2h6" />
            </svg>
            Luyện tập
          </button>

          <button
            className={'tab' + (tab === 'guide' ? ' on' : '')}
            onClick={() => onTab('guide')}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
              <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
            </svg>
            Công thức &amp; Quy tắc
          </button>
        </nav>
      </div>

      <div className="topbar-right">
        <span className={'status-pill' + (ready ? ' ok' : '')} title="Trạng thái bộ giải trong trình duyệt">
          <span className="status-dot" />
          {ready ? 'Bộ giải sẵn sàng' : 'Đang khởi tạo...'}
        </span>

        <button
          className="icon-btn"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'}
          title={theme === 'dark' ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'}
        >
          {theme === 'dark' ? (
            <>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
              </svg>
              <span>Sáng</span>
            </>
          ) : (
            <>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
              </svg>
              <span>Tối</span>
            </>
          )}
        </button>
      </div>
    </header>
  )
}
