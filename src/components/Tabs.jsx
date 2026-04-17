import './Tabs.css'
// TabFTA.jsx
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'

const TooltipStyle = {
  backgroundColor: '#141720',
  border: '1px solid rgba(255,255,255,0.08)',
  borderRadius: 8,
  fontSize: 11,
  color: '#f1f5f9',
}

export function TabFTA({ data }) {
  const fta = data?.fta || {}
  const mcs = fta.minimal_cut_sets || []
  const ranking = fta.risk_ranking || []

  const rankingData = ranking.slice(0, 8).map(r => ({
    name: r.name?.slice(0, 20) || '',
    criticality: +(r.criticality * 1000).toFixed(3),
    fv: +(r.fussell_vesely * 100).toFixed(2),
    prob: +(r.probability * 100).toFixed(2),
    sev: r.severity,
  }))

  const mcsColors = { 1: '#ef4444', 2: '#f97316', 3: '#f59e0b' }

  return (
    <div className="tab-fta fade-up">
      {/* KPIs */}
      <div className="kpi-grid">
        <div className="kpi-card" style={{ '--accent-color': 'var(--purple)' }}>
          <div className="kpi-value">{(fta.top_event_probability||0).toExponential(2)}</div>
          <div className="kpi-label">Top Event Probability</div>
          <div className="kpi-sub">P(system failure)</div>
        </div>
        <div className="kpi-card" style={{ '--accent-color': fta.n_single_point_failures > 0 ? 'var(--red)' : 'var(--green)' }}>
          <div className="kpi-value">{fta.n_single_point_failures || 0}</div>
          <div className="kpi-label">Single-Point Failures</div>
          <div className="kpi-sub">Order-1 minimal cut sets</div>
        </div>
        <div className="kpi-card" style={{ '--accent-color': 'var(--blue)' }}>
          <div className="kpi-value">{fta.n_minimal_cut_sets || 0}</div>
          <div className="kpi-label">Minimal Cut Sets</div>
          <div className="kpi-sub">Failure combinations</div>
        </div>
        <div className="kpi-card" style={{ '--accent-color': 'var(--cyan)' }}>
          <div className="kpi-value">{fta.tree_summary?.n_basic_events || 0}</div>
          <div className="kpi-label">Basic Events</div>
          <div className="kpi-sub">Component failure modes</div>
        </div>
      </div>

      <div className="grid-2-1">
        {/* Importance Chart */}
        <div className="card">
          <div className="card-title"><span className="icon">📊</span>Importance Measures — Maintenance Priority</div>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={rankingData} layout="vertical" margin={{ left: 10, right: 30 }}>
              <XAxis type="number" tick={{ fill: '#475569', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }} width={130} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={TooltipStyle} formatter={(v, n) => [v, n]} />
              <Bar dataKey="criticality" name="Criticality ×1000" fill="#a855f7" radius={[0, 3, 3, 0]}>
                {rankingData.map((_, i) => <Cell key={i} fill={i === 0 ? '#ef4444' : i === 1 ? '#f97316' : '#a855f7'} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div className="chart-legend">
            <span style={{color:'#ef4444'}}>■</span> Rank 1 — Highest priority
            <span style={{color:'#f97316',marginLeft:12}}>■</span> Rank 2
            <span style={{color:'#a855f7',marginLeft:12}}>■</span> Others
          </div>
        </div>

        {/* MCS List */}
        <div className="card">
          <div className="card-title"><span className="icon">✂️</span>Minimal Cut Sets</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {mcs.slice(0, 8).map(m => (
              <div key={m.id} className="mcs-item" style={{ '--mcs-color': mcsColors[m.order] || '#f59e0b' }}>
                <div className="mcs-header">
                  <span className={`badge badge-${m.order === 1 ? 'spof' : m.order === 2 ? 'critical' : 'high'}`}>
                    {m.order === 1 ? '⚠️ SPOF' : `Order ${m.order}`}
                  </span>
                  <span className="mcs-prob mono">{m.probability?.toExponential(2)}</span>
                  <span className="mcs-risk">{m.risk_pct?.toFixed(1)}%</span>
                </div>
                <div className="mcs-desc">{m.description}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Risk Ranking Table */}
      <div className="section-label">Component Risk Ranking</div>
      <div className="card" style={{ padding: 0 }}>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Rank</th><th>Component / Event</th><th>Probability</th>
                <th>Birnbaum</th><th>Fussell-Vesely</th><th>Criticality</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {ranking.slice(0, 10).map((r, i) => (
                <tr key={r.event_id}>
                  <td><span className="rank-num">{i + 1}</span></td>
                  <td>
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: 12 }}>{r.name}</div>
                    <div style={{ fontSize: 10, color: 'var(--text-dim)' }}>{r.detection_method}</div>
                  </td>
                  <td className="mono" style={{ color: 'var(--amber)' }}>{(r.probability * 100).toFixed(1)}%</td>
                  <td className="mono" style={{ fontSize: 11 }}>{r.birnbaum?.toFixed(5)}</td>
                  <td className="mono" style={{ fontSize: 11 }}>{r.fussell_vesely?.toFixed(5)}</td>
                  <td>
                    <span style={{
                      fontFamily: 'var(--font-mono)', fontSize: 11,
                      color: i < 2 ? 'var(--red)' : i < 4 ? 'var(--orange)' : 'var(--text-secondary)'
                    }}>
                      {r.criticality?.toFixed(6)}
                    </span>
                  </td>
                  <td style={{ fontSize: 10.5, color: 'var(--text-muted)', maxWidth: 180 }}>{r.corrective_action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Theory box */}
      <div className="theory-box">
        <div className="theory-title">📚 FTA Theory</div>
        <div className="theory-grid">
          <div>
            <div className="theory-term">Minimal Cut Set</div>
            <div className="theory-def">Smallest combination of failures sufficient to cause the top event. Order-1 = single component failure causes shutdown.</div>
          </div>
          <div>
            <div className="theory-term">Criticality = I_B × p_i / P_top</div>
            <div className="theory-def">Best metric for maintenance prioritization. Combines probability × sensitivity. High criticality → invest in reliability first.</div>
          </div>
          <div>
            <div className="theory-term">Fussell-Vesely</div>
            <div className="theory-def">% of system failures contributed by this event. I_FV=1 means this event accounts for 100% of top event probability.</div>
          </div>
          <div>
            <div className="theory-term">Birnbaum Importance</div>
            <div className="theory-def">How much system reliability improves if this component is made perfectly reliable. Justifies investment in redundancy.</div>
          </div>
        </div>
      </div>
    </div>
  )
}

// TabFMEA.jsx
import { PieChart, Pie, Cell as PieCell, Tooltip as PieTT, Legend, RadarChart, PolarGrid, PolarAngleAxis, Radar } from 'recharts'

export function TabFMEA({ data }) {
  const summ = data?.fmea_summary || {}
  const top  = data?.fmea_top || []
  const all  = data?.fmea_all || []

  const pieData = [
    { name: 'CRITICAL ≥200', value: summ.n_critical || 0, fill: '#ef4444' },
    { name: 'HIGH ≥125',     value: summ.n_high || 0,     fill: '#f97316' },
    { name: 'MEDIUM ≥60',    value: summ.n_medium || 0,   fill: '#f59e0b' },
    { name: 'LOW <60',       value: summ.n_low || 0,       fill: '#22c55e' },
  ].filter(d => d.value > 0)

  const rpnData = top.map(f => ({
    name: f.component?.slice(0, 16) || '',
    RPN: f.RPN || 0,
    risk: f.risk_level || 'LOW',
  }))

  const riskColor = { CRITICAL: '#ef4444', HIGH: '#f97316', MEDIUM: '#f59e0b', LOW: '#22c55e' }

  return (
    <div className="tab-fmea fade-up">
      <div className="kpi-grid">
        <div className="kpi-card" style={{ '--accent-color': 'var(--text-secondary)' }}>
          <div className="kpi-value">{summ.n_failure_modes || 0}</div>
          <div className="kpi-label">Failure Modes</div>
        </div>
        <div className="kpi-card" style={{ '--accent-color': 'var(--red)' }}>
          <div className="kpi-value">{summ.n_critical || 0}</div>
          <div className="kpi-label">Critical RPN≥200</div>
        </div>
        <div className="kpi-card" style={{ '--accent-color': 'var(--orange)' }}>
          <div className="kpi-value">{summ.max_rpn || 0}</div>
          <div className="kpi-label">Max RPN</div>
        </div>
        <div className="kpi-card" style={{ '--accent-color': 'var(--amber)' }}>
          <div className="kpi-value">{summ.avg_rpn?.toFixed(0) || 0}</div>
          <div className="kpi-label">Avg RPN</div>
        </div>
        <div className="kpi-card" style={{ '--accent-color': 'var(--cyan)' }}>
          <div className="kpi-value">{summ.pareto_pct?.toFixed(0) || 0}%</div>
          <div className="kpi-label">Pareto</div>
          <div className="kpi-sub">of modes → 80% risk</div>
        </div>
      </div>

      <div className="grid-2">
        {/* Bar chart */}
        <div className="card">
          <div className="card-title"><span className="icon">📊</span>RPN by Component</div>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={rpnData} margin={{ left: 0, right: 20 }}>
              <XAxis dataKey="name" tick={{ fill: '#475569', fontSize: 9 }} axisLine={false} tickLine={false} interval={0} angle={-25} textAnchor="end" height={50} />
              <YAxis tick={{ fill: '#475569', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={TooltipStyle} />
              <Bar dataKey="RPN" radius={[3, 3, 0, 0]}>
                {rpnData.map((d, i) => <Cell key={i} fill={riskColor[d.risk] || '#f59e0b'} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          {/* Reference lines */}
          <div style={{ display:'flex', gap:12, marginTop:8, fontSize:10, color:'var(--text-dim)' }}>
            {[['#ef4444','CRITICAL ≥200'],['#f97316','HIGH ≥125'],['#f59e0b','MEDIUM ≥60'],['#22c55e','LOW <60']].map(([c,l]) => (
              <span key={l}><span style={{color:c}}>■</span> {l}</span>
            ))}
          </div>
        </div>

        {/* Pie */}
        <div className="card" style={{ display:'flex', flexDirection:'column', alignItems:'center' }}>
          <div className="card-title"><span className="icon">🥧</span>Risk Distribution</div>
          <PieChart width={220} height={200}>
            <Pie data={pieData} cx={110} cy={100} innerRadius={55} outerRadius={85} dataKey="value" paddingAngle={3}>
              {pieData.map((d, i) => <PieCell key={i} fill={d.fill} />)}
            </Pie>
            <PieTT contentStyle={TooltipStyle} />
            <Legend iconSize={10} wrapperStyle={{ fontSize: 10 }} />
          </PieChart>
        </div>
      </div>

      {/* FMEA Table */}
      <div className="section-label">Full FMEA Table — S × O × D</div>
      <div className="card" style={{ padding: 0 }}>
        <div className="table-wrap" style={{ maxHeight: 400 }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th><th>Component</th><th>Failure Mode</th><th>Effect</th>
                <th style={{textAlign:'center'}}>S</th><th style={{textAlign:'center'}}>O</th>
                <th style={{textAlign:'center'}}>D</th><th style={{textAlign:'center'}}>RPN</th>
                <th>Risk</th><th>Action</th>
              </tr>
            </thead>
            <tbody>
              {all.map(fm => {
                const rc = { CRITICAL:'badge-critical', HIGH:'badge-high', MEDIUM:'badge-medium', LOW:'badge-low' }[fm.risk_level] || 'badge-medium'
                return (
                  <tr key={fm.fm_id}>
                    <td className="mono" style={{ fontSize: 10, color: 'var(--text-dim)' }}>{fm.fm_id}</td>
                    <td style={{ fontWeight: 600, fontSize: 12 }}>{fm.component}</td>
                    <td style={{ fontSize: 11, maxWidth: 140 }}>{fm.failure_mode}</td>
                    <td style={{ fontSize: 10, color: 'var(--text-muted)', maxWidth: 140 }}>{fm.effect_system}</td>
                    <td style={{ textAlign:'center', fontWeight:700, color: fm.S >= 8 ? 'var(--red)' : 'var(--text-secondary)' }}>{fm.S}</td>
                    <td style={{ textAlign:'center', fontWeight:700, color: fm.O >= 7 ? 'var(--orange)' : 'var(--text-secondary)' }}>{fm.O}</td>
                    <td style={{ textAlign:'center', fontWeight:700 }}>{fm.D}</td>
                    <td style={{ textAlign:'center' }}><span className={`badge ${rc}`}>{fm.RPN}</span></td>
                    <td><span className={`badge ${rc}`}>{fm.risk_level}</span></td>
                    <td style={{ fontSize: 10, color: 'var(--text-muted)', maxWidth: 200 }}>{fm.action}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="theory-box" style={{ marginTop: 16 }}>
        <div className="theory-title">📋 FMEA Formula</div>
        <div className="theory-grid">
          <div><div className="theory-term">RPN = S × O × D</div><div className="theory-def">Severity × Occurrence × Detection. AIAG scale 1-10. Max = 1000.</div></div>
          <div><div className="theory-term">Critical: RPN ≥ 200</div><div className="theory-def">Immediate engineering review. Stop production risk. Root cause investigation mandatory.</div></div>
          <div><div className="theory-term">Reduce O (Occurrence)</div><div className="theory-def">Preventive maintenance, better materials, process control. Most cost-effective improvement.</div></div>
          <div><div className="theory-term">Reduce D (Detection)</div><div className="theory-def">Add sensors, inspection protocols, online monitoring. Reduces risk even if failure rate unchanged.</div></div>
        </div>
      </div>
    </div>
  )
}

// TabSensors.jsx
import { LineChart, Line, ReferenceLine, XAxis as LX, YAxis as LY, Tooltip as LT, Legend as LL, ResponsiveContainer as LR } from 'recharts'

const SENSOR_COLORS = ['#f59e0b','#ef4444','#3b82f6','#22c55e','#a855f7','#06b6d4','#f97316','#ec4899']
const SEV_CLASS = { critical:'badge-critical', alarm:'badge-high', warning:'badge-medium' }

export function TabSensors({ data }) {
  const sensor = data?.sensor || {}
  const ts = sensor.timeseries || {}
  const names = sensor.sensor_names || Object.keys(ts)
  const anomalies = sensor.anomalies || []
  const correlations = sensor.top_correlations || []

  // Build chart data
  const len = ts[names[0]]?.length || 60
  const chartData = Array.from({ length: len }, (_, i) => {
    const pt = { i }
    names.slice(0, 6).forEach(n => { pt[n] = ts[n]?.[i] })
    return pt
  })

  // Normalize for multi-sensor view
  const normalized = chartData.map(pt => {
    const norm = { i: pt.i }
    names.slice(0, 6).forEach(n => {
      const arr = ts[n] || [0]
      const mn = Math.min(...arr), mx = Math.max(...arr)
      norm[n] = mx > mn ? ((pt[n] - mn) / (mx - mn) * 100) : 50
    })
    return norm
  })

  const faultStart = Math.floor(len * 0.6)

  return (
    <div className="tab-sensors fade-up">
      <div className="kpi-grid">
        <div className="kpi-card" style={{ '--accent-color': 'var(--cyan)' }}>
          <div className="kpi-value">{sensor.n_sensors || 0}</div>
          <div className="kpi-label">Sensors Active</div>
        </div>
        <div className="kpi-card" style={{ '--accent-color': sensor.n_anomalies > 0 ? 'var(--red)' : 'var(--green)' }}>
          <div className="kpi-value">{sensor.n_anomalies || 0}</div>
          <div className="kpi-label">Anomalies Detected</div>
        </div>
        <div className="kpi-card" style={{ '--accent-color': 'var(--orange)' }}>
          <div className="kpi-value">{(sensor.anomaly_rate || 0).toFixed(1)}%</div>
          <div className="kpi-label">ML Anomaly Rate</div>
          <div className="kpi-sub">Isolation Forest</div>
        </div>
        <div className="kpi-card" style={{ '--accent-color': 'var(--purple)' }}>
          <div className="kpi-value">{correlations.length}</div>
          <div className="kpi-label">Sensor Pairs</div>
          <div className="kpi-sub">Correlation analyzed</div>
        </div>
      </div>

      {/* Time series */}
      <div className="card">
        <div className="card-title"><span className="icon">📡</span>Multi-Sensor Time Series — Normalized (%)</div>
        <LR width="100%" height={260}>
          <LineChart data={normalized}>
            <LX dataKey="i" tick={{ fill: '#475569', fontSize: 9 }} axisLine={false} tickLine={false} label={{ value:'Sample', fill:'#475569', fontSize:10, position:'insideBottomRight', offset:-5 }} />
            <LY domain={[0,100]} tick={{ fill: '#475569', fontSize: 9 }} axisLine={false} tickLine={false} tickFormatter={v => `${v}%`} />
            <LT contentStyle={TooltipStyle} formatter={(v, n) => [`${v.toFixed(1)}%`, n]} />
            {names.slice(0,6).map((n, i) => (
              <Line key={n} type="monotone" dataKey={n} stroke={SENSOR_COLORS[i]} strokeWidth={1.5} dot={false} name={n} />
            ))}
            <ReferenceLine x={faultStart} stroke="#ef4444" strokeDasharray="4 4" label={{ value:'Fault →', fill:'#ef4444', fontSize:9 }} />
            <LL iconSize={8} wrapperStyle={{ fontSize: 10, paddingTop: 8 }} />
          </LineChart>
        </LR>
        <div style={{ fontSize: 10, color: 'var(--text-dim)', marginTop: 4 }}>
          Fault injected at sample {faultStart}. Red line marks start of fault condition.
        </div>
      </div>

      <div className="grid-2">
        {/* Anomalies */}
        <div className="card">
          <div className="card-title"><span className="icon">⚠️</span>Detected Anomalies (Z-Score)</div>
          {anomalies.length === 0
            ? <div className="empty-state">No anomalies detected</div>
            : <div className="anomaly-list">
                {anomalies.map((an, i) => (
                  <div key={i} className="anomaly-item">
                    <div className="anomaly-header">
                      <span style={{ fontWeight: 600, fontSize: 12 }}>{an.sensor}</span>
                      <span className={`badge ${SEV_CLASS[an.severity] || 'badge-medium'}`}>{an.zscore?.toFixed(1)}σ</span>
                      <span className={`badge ${SEV_CLASS[an.severity] || 'badge-medium'}`}>{an.severity?.toUpperCase()}</span>
                    </div>
                    <div style={{ fontSize: 10.5, color: 'var(--text-muted)', margin: '4px 0' }}>{an.cause}</div>
                    <div style={{ fontSize: 10, color: 'var(--cyan)' }}>→ {an.action}</div>
                  </div>
                ))}
              </div>
          }
        </div>

        {/* Correlations */}
        <div className="card">
          <div className="card-title"><span className="icon">🔗</span>Top Sensor Correlations</div>
          <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
            {correlations.map((c, i) => {
              const r = Math.abs(c.pearson_r || 0)
              const color = r > 0.8 ? 'var(--red)' : r > 0.6 ? 'var(--orange)' : r > 0.4 ? 'var(--amber)' : 'var(--text-dim)'
              return (
                <div key={i} className="corr-item">
                  <div className="corr-sensors">
                    <span className="corr-s">{c.sensor_a}</span>
                    <span className="corr-arrow">↔</span>
                    <span className="corr-s">{c.sensor_b}</span>
                    <span className="mono" style={{ fontSize:11, color, marginLeft:'auto', fontWeight:700 }}>r={c.pearson_r?.toFixed(3)}</span>
                  </div>
                  <div style={{ fontSize:10, color:'var(--text-muted)', marginTop:2 }}>{c.cause_effect}</div>
                  <div style={{ width:'100%', height:3, background:'var(--bg-hover)', borderRadius:99, marginTop:4 }}>
                    <div style={{ width:`${r*100}%`, height:3, background:color, borderRadius:99, transition:'width 0.6s ease' }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

// TabRootCauses.jsx
export function TabRootCauses({ data, urgColor }) {
  const causes = data?.root_causes || []
  const concl  = data?.top_conclusion || {}

  const barData = causes.map(c => ({
    name: c.cause?.slice(0, 20).replace(/_/g,' ') || '',
    prob: c.probability_pct || 0,
    conf: c.confidence || 'low',
  }))

  const confColor = { high: '#ef4444', medium: '#f97316', low: '#475569' }

  return (
    <div className="tab-causes fade-up">
      {/* Top conclusion */}
      <div className="top-conclusion" style={{ '--urg': urgColor }}>
        <div className="top-conc-header">
          <span className="top-conc-icon">🎯</span>
          <div>
            <div className="top-conc-label">Most Probable Root Cause</div>
            <div className="top-conc-cause">{(concl.cause||'Unknown').replace(/_/g,' ')}</div>
          </div>
          <div className="top-conc-prob">{(causes[0]?.probability_pct||0).toFixed(0)}%</div>
        </div>
        <div className="top-conc-action">{concl.immediate_action}</div>
      </div>

      <div className="grid-2">
        {/* Bar chart */}
        <div className="card">
          <div className="card-title"><span className="icon">🧮</span>Bayesian Posterior Probabilities</div>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={barData} layout="vertical" margin={{ left: 10, right: 40 }}>
              <XAxis type="number" tick={{ fill: '#475569', fontSize: 10 }} tickFormatter={v => `${v}%`} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }} width={120} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={TooltipStyle} formatter={(v) => [`${v.toFixed(1)}%`, 'Probability']} />
              <Bar dataKey="prob" radius={[0, 3, 3, 0]}>
                {barData.map((d, i) => <Cell key={i} fill={confColor[d.conf] || '#475569'} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div style={{ fontSize: 10, color: 'var(--text-dim)', marginTop: 4 }}>
            P(cause | sensor anomalies) — Bayesian inference. Red = high confidence.
          </div>
        </div>

        {/* Evidence */}
        <div className="card">
          <div className="card-title"><span className="icon">🔬</span>Supporting Evidence</div>
          <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
            {causes.slice(0,5).map((c, i) => (
              <div key={i} className={`cause-evidence ${i===0?'top-cause':''}`}>
                <div className="ce-header">
                  <span className="ce-rank">#{c.rank}</span>
                  <span className="ce-name">{c.cause?.replace(/_/g,' ')}</span>
                  <span className="mono ce-prob" style={{ color: i===0?urgColor:'var(--text-muted)' }}>
                    {c.probability_pct?.toFixed(1)}%
                  </span>
                </div>
                <div style={{ paddingLeft: 24 }}>
                  {(c.evidence || []).slice(0,2).map((ev, j) => (
                    <div key={j} style={{ fontSize:10, color:'var(--text-dim)', marginTop:2 }}>• {ev}</div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Detailed hypotheses */}
      <div className="section-label">Hypothesis Details</div>
      <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
        {causes.map(c => {
          const urgColor2 = {immediate:'var(--red)','24h':'var(--orange)',planned:'var(--green)'}[c.urgency]||'var(--orange)'
          const urgBadge  = {immediate:'badge-immediate','24h':'badge-24h',planned:'badge-planned'}[c.urgency]||'badge-24h'
          return (
            <div key={c.rank} className="hyp-card" style={{ '--hyp-color': urgColor2 }}>
              <div className="hyp-header">
                <span className="hyp-rank">#{c.rank}</span>
                <div className="hyp-info">
                  <span className="hyp-name">{c.cause?.replace(/_/g,' ')}</span>
                  <div className="hyp-badges">
                    <span className={`badge ${urgBadge}`}>{c.urgency?.toUpperCase()}</span>
                    <span className={`badge badge-${c.confidence==='high'?'critical':c.confidence==='medium'?'high':'low'}`}>
                      {c.confidence?.toUpperCase()} CONFIDENCE
                    </span>
                    <span className="badge badge-medium">{c.iso_ref}</span>
                  </div>
                </div>
                <div className="hyp-prob" style={{ color: urgColor2 }}>{c.probability_pct?.toFixed(0)}%</div>
              </div>
              <div className="hyp-action">{c.action}</div>
            </div>
          )
        })}
      </div>

      <div className="theory-box" style={{ marginTop: 16 }}>
        <div className="theory-title">🧮 Bayesian Formula</div>
        <div className="theory-grid">
          <div><div className="theory-term">P(cause | evidence) ∝ P(evidence | cause) × P(cause)</div><div className="theory-def">Prior × Likelihood → unnormalized posterior. Normalize over all hypotheses.</div></div>
          <div><div className="theory-term">Prior P(cause)</div><div className="theory-def">Historical failure rates from FMEA / reliability database. Bearing wear has highest prior for rotating equipment.</div></div>
          <div><div className="theory-term">Likelihood P(evidence | cause)</div><div className="theory-def">How probable are the observed anomalies IF this cause is true? High temperature anomaly → bearing failure very likely.</div></div>
          <div><div className="theory-term">Confidence level</div><div className="theory-def">HIGH: posterior &gt;40%. MEDIUM: 20-40%. LOW: &lt;20%. More sensor anomalies = higher discrimination power.</div></div>
        </div>
      </div>
    </div>
  )
}

// TabActions.jsx
export function TabActions({ data, urgColor }) {
  const causes = data?.root_causes || []
  const fmea   = data?.fmea_top || []

  const immediate = causes.filter(c => c.urgency === 'immediate')
  const h24 = causes.filter(c => c.urgency === '24h')
  const planned = causes.filter(c => c.urgency === 'planned')

  const urgIcon  = {immediate:'🔴','24h':'🟠',planned:'🟢'}
  const urgClass = {immediate:'badge-immediate','24h':'badge-24h',planned:'badge-planned'}
  const urgBorder= {immediate:'var(--red)','24h':'var(--orange)',planned:'var(--green)'}

  return (
    <div className="tab-actions fade-up">
      {/* Summary */}
      <div className="kpi-grid">
        <div className="kpi-card" style={{ '--accent-color': 'var(--red)' }}>
          <div className="kpi-value">{immediate.length}</div>
          <div className="kpi-label">🔴 Immediate</div>
          <div className="kpi-sub">Stop now — act within hours</div>
        </div>
        <div className="kpi-card" style={{ '--accent-color': 'var(--orange)' }}>
          <div className="kpi-value">{h24.length}</div>
          <div className="kpi-label">🟠 Within 24h</div>
          <div className="kpi-sub">Schedule today</div>
        </div>
        <div className="kpi-card" style={{ '--accent-color': 'var(--green)' }}>
          <div className="kpi-value">{planned.length}</div>
          <div className="kpi-label">🟢 Planned</div>
          <div className="kpi-sub">Next maintenance cycle</div>
        </div>
        <div className="kpi-card" style={{ '--accent-color': 'var(--amber)' }}>
          <div className="kpi-value">{fmea.filter(f => f.RPN >= 125).length}</div>
          <div className="kpi-label">FMEA High Priority</div>
          <div className="kpi-sub">RPN ≥ 125</div>
        </div>
      </div>

      {/* ISO notice */}
      <div className="iso-notice">
        <span className="iso-badge">ISO 9001:2015 Clause 10.2</span>
        All corrective actions must be recorded in CMMS with completion date, technician ID, and before/after measurements. Non-conformance closure requires re-measurement verification.
      </div>

      {/* Root cause actions */}
      {[...immediate, ...h24, ...planned].map(cause => {
        const urg = cause.urgency || '24h'
        const border = urgBorder[urg] || 'var(--orange)'
        const steps = cause.steps || []
        return (
          <div key={cause.rank} className="action-card" style={{ '--act-color': border }}>
            <div className="action-header">
              <div className="action-rank">{urgIcon[urg]} #{cause.rank}</div>
              <div className="action-info">
                <div className="action-cause">{cause.cause?.replace(/_/g,' ')}</div>
                <div className="action-badges">
                  <span className={`badge ${urgClass[urg]}`}>{urg.toUpperCase()}</span>
                  <span className="badge badge-medium">{cause.probability_pct?.toFixed(0)}% probability</span>
                  <span className="badge badge-low">{cause.iso_ref}</span>
                </div>
              </div>
            </div>
            <div className="action-summary">{cause.action}</div>
            {steps.length > 0 && (
              <div className="step-list" style={{ marginTop: 10 }}>
                {steps.map((step, i) => (
                  <div key={i} className="step-item">
                    <span className="step-num">0{i+1}</span>
                    <span>{step}</span>
                  </div>
                ))}
              </div>
            )}
            <div className="action-verify">
              🔍 <strong>Verify:</strong> Re-measure sensors after action to confirm resolution. Update CMMS ticket.
            </div>
          </div>
        )
      })}

      {/* FMEA critical actions */}
      <div className="section-label">FMEA Critical Actions (RPN ≥ 125)</div>
      {fmea.filter(f => f.RPN >= 125).map(fm => {
        const rc = { CRITICAL:'var(--red)', HIGH:'var(--orange)', MEDIUM:'var(--amber)' }[fm.risk_level] || 'var(--amber)'
        return (
          <div key={fm.fm_id} className="fmea-action" style={{ '--fmea-c': rc }}>
            <div className="fmea-act-header">
              <span className={`badge badge-${fm.risk_level?.toLowerCase() || 'medium'}`}>{fm.risk_level}</span>
              <span className="fmea-comp">{fm.component}</span>
              <span className="mono" style={{ color: rc, fontWeight:700 }}>RPN {fm.RPN}</span>
            </div>
            <div className="fmea-act-mode">{fm.failure_mode}</div>
            <div className="fmea-act-action">→ {fm.recommended_action}</div>
            <div className="fmea-act-meta">
              <span>👤 {fm.responsible}</span>
              <span style={{ marginLeft: 16 }}>⏰ {typeof fm.target_date === 'string' ? fm.target_date : '30 days'}</span>
            </div>
          </div>
        )
      })}
    </div>
  )
}
