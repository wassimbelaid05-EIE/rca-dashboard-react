import './Header.css'

export default function Header({ data, fault, concl, urgColor, urgency, onToggleSidebar }) {
  const urgBg = { immediate:'rgba(239,68,68,0.08)', '24h':'rgba(249,115,22,0.08)', planned:'rgba(34,197,94,0.08)' }[urgency] || 'rgba(249,115,22,0.08)'
  const urgIcon = { immediate:'🔴', '24h':'🟠', planned:'🟢' }[urgency] || '🟠'

  return (
    <header className="app-header">
      <button className="menu-btn" onClick={onToggleSidebar} title="Toggle sidebar">☰</button>

      <div className="header-main">
        <div className="header-equipment">
          <span className="equip-dot" style={{ background: urgColor }} />
          <span className="equip-label">Compressor Unit C-01</span>
          <span className="equip-fault">{fault.replace(/_/g,' ').toUpperCase()}</span>
        </div>
        <div className="header-title">
          {urgIcon}
          <span className="header-cause" style={{ color: urgColor }}>
            {(concl.cause || 'Unknown').replace(/_/g,' ')}
          </span>
          <span className="header-action">— {concl.immediate_action || 'Investigating...'}</span>
        </div>
      </div>

      <div className="header-urgency" style={{ background: urgBg, borderColor: urgColor + '33' }}>
        <span className="urg-label" style={{ color: urgColor }}>
          {urgency.toUpperCase()}
        </span>
        <span className="urg-sub">Action required</span>
      </div>

      <div className="header-time">
        <span>{data.run_time ? data.run_time.slice(0,10) : '—'}</span>
      </div>
    </header>
  )
}
