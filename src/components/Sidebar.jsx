import './Sidebar.css'

const FAULT_META = {
  bearing_wear:    { icon: '⚙️', label: 'Bearing Wear',      color: '#ef4444' },
  valve_failure:   { icon: '🔧', label: 'Valve Failure',     color: '#f97316' },
  filter_clog:     { icon: '🔵', label: 'Filter Clog',       color: '#f59e0b' },
  imbalance:       { icon: '⚖️', label: 'Rotor Imbalance',   color: '#a855f7' },
  misalignment:    { icon: '📐', label: 'Misalignment',      color: '#06b6d4' },
  cooling_failure: { icon: '🌡️', label: 'Cooling Failure',   color: '#f97316' },
  overload:        { icon: '⚡', label: 'Motor Overload',    color: '#ef4444' },
}

export default function Sidebar({ open, fault, setFault, faults, data, urgColor, concl, onDownloadExcel, onDownloadPDF, downloading }) {
  const fta  = data?.fta || {}
  const fmea = data?.fmea_summary || {}
  const sens = data?.sensor || {}
  const causes = data?.root_causes || []
  const topCause = causes[0] || {}

  return (
    <aside className={`sidebar ${open ? 'open' : 'closed'}`}>
      {/* Logo */}
      <div className="sidebar-logo">
        <span className="logo-icon">🔍</span>
        <div className="logo-text">
          <span className="logo-title">RCA System</span>
          <span className="logo-sub">Industrial Analysis</span>
        </div>
      </div>

      {/* Fault Selector */}
      <div className="sidebar-section">
        <div className="sidebar-label">Fault Scenario</div>
        <div className="fault-list">
          {faults.map(f => {
            const meta = FAULT_META[f] || { icon: '🔴', label: f, color: '#ef4444' }
            const active = f === fault
            return (
              <button
                key={f}
                className={`fault-btn ${active ? 'active' : ''}`}
                onClick={() => setFault(f)}
                style={{ '--fault-color': meta.color }}
              >
                <span className="fault-icon">{meta.icon}</span>
                <span className="fault-label">{meta.label}</span>
                {active && <span className="fault-dot" />}
              </button>
            )
          })}
        </div>
      </div>

      {/* Quick Stats */}
      <div className="sidebar-section">
        <div className="sidebar-label">Quick Stats</div>
        <div className="stat-list">
          <div className="stat-row">
            <span className="stat-key">FTA Probability</span>
            <span className="stat-val mono" style={{color:'var(--purple)'}}>{(fta.top_event_probability||0).toExponential(1)}</span>
          </div>
          <div className="stat-row">
            <span className="stat-key">Single-Point Fail</span>
            <span className="stat-val" style={{color: fta.n_single_point_failures > 0 ? 'var(--red)' : 'var(--green)'}}>
              {fta.n_single_point_failures || 0} {fta.n_single_point_failures > 0 ? '⚠️' : '✅'}
            </span>
          </div>
          <div className="stat-row">
            <span className="stat-key">FMEA Critical</span>
            <span className="stat-val" style={{color:'var(--red)'}}>{fmea.n_critical || 0}</span>
          </div>
          <div className="stat-row">
            <span className="stat-key">Max RPN</span>
            <span className="stat-val" style={{color:'var(--orange)'}}>{fmea.max_rpn || 0}</span>
          </div>
          <div className="stat-row">
            <span className="stat-key">Anomalies</span>
            <span className="stat-val" style={{color:'var(--amber)'}}>{sens.n_anomalies || 0}</span>
          </div>
          <div className="stat-row">
            <span className="stat-key">ML Anomaly Rate</span>
            <span className="stat-val mono">{(sens.anomaly_rate||0).toFixed(1)}%</span>
          </div>
        </div>
      </div>

      {/* Top Conclusion */}
      <div className="sidebar-section">
        <div className="sidebar-label">Top Conclusion</div>
        <div className="conclusion-box" style={{'--urg': urgColor}}>
          <div className="conc-cause">{(concl.cause || '—').replace(/_/g,' ')}</div>
          <div className="conc-prob">{(topCause.probability_pct||0).toFixed(0)}% confidence</div>
          <div className="conc-urgency">{(concl.urgency||'24h').toUpperCase()}</div>
        </div>
      </div>

      {/* Downloads */}
      <div className="sidebar-section sidebar-downloads">
        <div className="sidebar-label">Export Reports</div>
        <button className="dl-btn dl-excel" onClick={onDownloadExcel} disabled={downloading}>
          {downloading ? '⏳' : '📊'} Excel Report <span className="dl-badge">7 sheets</span>
        </button>
        <button className="dl-btn dl-pdf" onClick={onDownloadPDF} disabled={downloading}>
          {downloading ? '⏳' : '📄'} PDF Report <span className="dl-badge">Full</span>
        </button>
      </div>

      {/* Footer */}
      <div className="sidebar-footer">
        <div className="footer-author">Wassim BELAID</div>
        <div className="footer-sub">MSc EE · HES-SO Lausanne</div>
        <div className="footer-standards">IEC 61025 · IEC 60812 · ISO 9001</div>
      </div>
    </aside>
  )
}
