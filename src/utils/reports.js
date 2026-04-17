/**
 * Report generation utilities for RCA Dashboard
 * Generates Excel (via CSV) and HTML/PDF reports client-side
 */

// ── Excel Report ──────────────────────────────────────────────────────────────

export async function downloadExcel(data) {
  const { fault, fta = {}, fmea_summary = {}, fmea_all = [], sensor = {}, root_causes = [], top_conclusion = {} } = data
  const now = new Date().toLocaleString()

  // Build multi-sheet workbook as HTML (opens in Excel)
  const workbook = buildExcelHTML(data, now)
  const blob = new Blob([workbook], { type: 'application/vnd.ms-excel;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `rca_report_${fault}_${new Date().toISOString().slice(0,10)}.xls`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

function buildExcelHTML(data, now) {
  const { fault = '', fta = {}, fmea_summary = {}, fmea_all = [], fmea_top = [],
          sensor = {}, root_causes = [], top_conclusion = {} } = data

  const sev = (v) => {
    if (v === 'CRITICAL' || v === 'critical' || v === 'immediate') return '#FFCDD2'
    if (v === 'HIGH'     || v === 'high'     || v === '24h')       return '#FFF9C4'
    if (v === 'MEDIUM'   || v === 'medium')                         return '#FFF3E0'
    return '#E8F5E9'
  }

  const mcs = fta.minimal_cut_sets || []
  const ranking = fta.risk_ranking || []
  const anomalies = sensor.anomalies || []
  const correlations = sensor.top_correlations || []
  const concl = top_conclusion
  const steps = concl.steps || []

  return `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
  xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"
  xmlns:x="urn:schemas-microsoft-com:office:excel">

<Styles>
  <Style ss:ID="title"><Font ss:Bold="1" ss:Size="14" ss:Color="#1A0A3D"/><Alignment ss:Horizontal="Left"/></Style>
  <Style ss:ID="hdr"><Font ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="#1A0A3D" ss:Pattern="Solid"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1"/></Borders></Style>
  <Style ss:ID="crit"><Interior ss:Color="#FFCDD2" ss:Pattern="Solid"/><Font ss:Bold="1" ss:Color="#B71C1C"/></Style>
  <Style ss:ID="high"><Interior ss:Color="#FFF9C4" ss:Pattern="Solid"/><Font ss:Bold="1" ss:Color="#F57F17"/></Style>
  <Style ss:ID="med"><Interior ss:Color="#FFF3E0" ss:Pattern="Solid"/><Font ss:Color="#E65100"/></Style>
  <Style ss:ID="low"><Interior ss:Color="#E8F5E9" ss:Pattern="Solid"/><Font ss:Color="#1B5E20"/></Style>
  <Style ss:ID="bold"><Font ss:Bold="1"/></Style>
  <Style ss:ID="wrap"><Alignment ss:WrapText="1" ss:Vertical="Top"/></Style>
  <Style ss:ID="mono"><Font ss:Name="Courier New" ss:Size="10"/></Style>
  <Style ss:ID="step"><Interior ss:Color="#F5F5F5" ss:Pattern="Solid"/><Alignment ss:WrapText="1" ss:Vertical="Top"/><Borders><Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#1A0A3D"/></Borders></Style>
  <Style ss:ID="action_hdr"><Font ss:Bold="1" ss:Color="#FFFFFF" ss:Size="12"/><Interior ss:Color="#B71C1C" ss:Pattern="Solid"/><Alignment ss:Horizontal="Center"/></Style>
  <Style ss:ID="theory"><Interior ss:Color="#F5F0FF" ss:Pattern="Solid"/><Alignment ss:WrapText="1" ss:Vertical="Top"/><Borders><Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#F59E0B"/></Borders></Style>
</Styles>

<!-- ══════════════════════════════════════════════════════════
     SHEET 1 — EXECUTIVE SUMMARY
═══════════════════════════════════════════════════════════ -->
<Worksheet ss:Name="1 - Executive Summary">
<Table ss:DefaultColumnWidth="120">
  <Column ss:Width="200"/><Column ss:Width="200"/><Column ss:Width="150"/><Column ss:Width="150"/>
  <Row ss:Height="30"><Cell ss:StyleID="title" ss:MergeAcross="3"><Data ss:Type="String">ROOT CAUSE ANALYSIS — Executive Report</Data></Cell></Row>
  <Row><Cell ss:MergeAcross="3"><Data ss:Type="String">Equipment: Compressor C-01 | Fault: ${fault.replace(/_/g,' ')} | Generated: ${now}</Data></Cell></Row>
  <Row><Cell ss:MergeAcross="3"><Data ss:Type="String">Analyst: Wassim BELAID — HES-SO Lausanne | IEC 61025 (FTA) | IEC 60812 (FMEA) | ISO 9001:2015</Data></Cell></Row>
  <Row/>

  <Row ss:Height="25"><Cell ss:StyleID="action_hdr" ss:MergeAcross="3">
    <Data ss:Type="String">⚠️ ROOT CAUSE: ${(concl.cause||'Unknown').replace(/_/g,' ').toUpperCase()} — ${root_causes[0]?.probability_pct?.toFixed(0)||0}% CONFIDENCE | URGENCY: ${(concl.urgency||'24h').toUpperCase()}</Data>
  </Cell></Row>
  <Row><Cell ss:StyleID="bold" ss:MergeAcross="3"><Data ss:Type="String">Immediate action: ${concl.immediate_action||'Investigate'}</Data></Cell></Row>
  <Row/>

  <Row><Cell ss:StyleID="hdr"><Data ss:Type="String">Parameter</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Value</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Assessment</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Standard</Data></Cell></Row>
  ${[
    ['Equipment','Compressor C-01','—','IEC 61025'],
    ['Fault Scenario',fault.replace(/_/g,' '),'Test case','—'],
    ['FTA Top Event Probability',(fta.top_event_probability||0).toExponential(2),fta.top_event_probability>0.01?'HIGH RISK':'MEDIUM','IEC 61025:2006'],
    ['FTA Single-Point Failures',fta.n_single_point_failures||0,fta.n_single_point_failures>0?'⚠️ Eliminate SPOFs':'✅ None','IEC 61025'],
    ['FTA Minimal Cut Sets',fta.n_minimal_cut_sets||0,'See Sheet 2','IEC 61025'],
    ['FMEA Failure Modes',fmea_summary.n_failure_modes||0,'—','IEC 60812'],
    ['FMEA Critical (RPN≥200)',fmea_summary.n_critical||0,fmea_summary.n_critical>0?'IMMEDIATE ACTION':'✅ None','IEC 60812'],
    ['FMEA Max RPN',fmea_summary.max_rpn||0,fmea_summary.max_rpn>=200?'CRITICAL':'OK','AIAG'],
    ['Sensors Monitored',sensor.n_sensors||0,'—','ISO 13374'],
    ['Anomalies Detected',sensor.n_anomalies||0,sensor.n_anomalies>3?'⚠️ Multiple anomalies':'Low','ISO 13374'],
    ['ML Anomaly Rate',`${(sensor.anomaly_rate||0).toFixed(1)}%`,'Isolation Forest','sklearn'],
    ['Root Cause (Top)',(concl.cause||'Unknown').replace(/_/g,' '),'Bayesian inference','—'],
    ['Top Confidence',`${root_causes[0]?.probability_pct?.toFixed(0)||0}%`,'See Sheet 5','—'],
  ].map(([a,b,c,d]) => `<Row>
    <Cell ss:StyleID="bold"><Data ss:Type="String">${a}</Data></Cell>
    <Cell><Data ss:Type="String">${b}</Data></Cell>
    <Cell><Data ss:Type="String">${c}</Data></Cell>
    <Cell ss:StyleID="mono"><Data ss:Type="String">${d}</Data></Cell>
  </Row>`).join('')}

  <Row/>
  <Row><Cell ss:StyleID="hdr" ss:MergeAcross="3"><Data ss:Type="String">IMMEDIATE ACTION PLAN — Step by Step (Top Root Cause)</Data></Cell></Row>
  ${steps.map((s, i) => `<Row ss:Height="35">
    <Cell ss:StyleID="bold"><Data ss:Type="String">Step ${i+1}</Data></Cell>
    <Cell ss:StyleID="step" ss:MergeAcross="2"><Data ss:Type="String">${s}</Data></Cell>
  </Row>`).join('')}
</Table>
</Worksheet>

<!-- ══════════════════════════════════════════════════════════
     SHEET 2 — FTA RESULTS
═══════════════════════════════════════════════════════════ -->
<Worksheet ss:Name="2 - FTA Results">
<Table ss:DefaultColumnWidth="130">
  <Column ss:Width="160"/><Column ss:Width="100"/><Column ss:Width="100"/><Column ss:Width="100"/><Column ss:Width="250"/>
  <Row ss:Height="25"><Cell ss:StyleID="title" ss:MergeAcross="4"><Data ss:Type="String">FAULT TREE ANALYSIS (FTA) — IEC 61025:2006</Data></Cell></Row>
  <Row><Cell ss:MergeAcross="4"><Data ss:Type="String">Deductive top-down analysis. Minimal Cut Sets = smallest combinations of failures causing system shutdown.</Data></Cell></Row>
  <Row/>

  <Row><Cell ss:StyleID="hdr"><Data ss:Type="String">Top Event</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Probability</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Cut Sets</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Single-Point</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Risk Level</Data></Cell></Row>
  <Row>
    <Cell ss:StyleID="bold"><Data ss:Type="String">${fta.top_event_name||'System Failure'}</Data></Cell>
    <Cell ss:StyleID="mono"><Data ss:Type="String">${(fta.top_event_probability||0).toExponential(3)}</Data></Cell>
    <Cell><Data ss:Type="Number">${fta.n_minimal_cut_sets||0}</Data></Cell>
    <Cell ss:StyleID="${fta.n_single_point_failures>0?'crit':'low'}"><Data ss:Type="Number">${fta.n_single_point_failures||0}</Data></Cell>
    <Cell ss:StyleID="${fta.top_event_probability>0.01?'crit':'high'}"><Data ss:Type="String">${fta.top_event_probability>0.01?'HIGH RISK':'MEDIUM'}</Data></Cell>
  </Row>
  <Row/>

  <!-- Theory -->
  <Row><Cell ss:StyleID="hdr" ss:MergeAcross="4"><Data ss:Type="String">HOW TO USE — Importance Measures Explained</Data></Cell></Row>
  ${[
    ['Minimal Cut Set (MCS)','Smallest set of failures causing top event. Order-1 = Single Point of Failure (SPOF). Eliminate Order-1 MCS first — they cause shutdown with ONE component failure.'],
    ['Criticality Index','I_CR = I_Birnbaum × p_i / P_top. BEST metric for maintenance prioritization. High criticality = invest in reliability improvement HERE first.'],
    ['Fussell-Vesely','Fraction of system failures contributed by this event. I_FV=1 means this event alone explains ALL system failures. Focus on highest FV for risk reduction.'],
    ['Birnbaum Importance','How much system reliability improves if this component is made perfect. Use to justify redundancy investment — high Birnbaum = redundancy pays off.'],
  ].map(([t,d]) => `<Row ss:Height="40">
    <Cell ss:StyleID="bold"><Data ss:Type="String">${t}</Data></Cell>
    <Cell ss:StyleID="theory" ss:MergeAcross="3"><Data ss:Type="String">${d}</Data></Cell>
  </Row>`).join('')}
  <Row/>

  <Row><Cell ss:StyleID="hdr" ss:MergeAcross="4"><Data ss:Type="String">MINIMAL CUT SETS — Priority List</Data></Cell></Row>
  <Row><Cell ss:StyleID="hdr"><Data ss:Type="String">MCS #</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Order</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Probability</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Risk %</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Events</Data></Cell></Row>
  ${mcs.map(m => `<Row ss:Height="30">
    <Cell><Data ss:Type="Number">${m.id}</Data></Cell>
    <Cell ss:StyleID="${m.order===1?'crit':m.order===2?'high':'med'}"><Data ss:Type="String">${m.order===1?'⚠️ ORDER 1 — SPOF':`Order ${m.order}`}</Data></Cell>
    <Cell ss:StyleID="mono"><Data ss:Type="String">${m.probability?.toExponential(3)||0}</Data></Cell>
    <Cell><Data ss:Type="String">${m.risk_pct?.toFixed(2)||0}%</Data></Cell>
    <Cell ss:StyleID="wrap"><Data ss:Type="String">${m.description||''}</Data></Cell>
  </Row>`).join('')}
  <Row/>

  <Row><Cell ss:StyleID="hdr" ss:MergeAcross="4"><Data ss:Type="String">IMPORTANCE MEASURES — Maintenance Priority Ranking</Data></Cell></Row>
  <Row><Cell ss:StyleID="hdr"><Data ss:Type="String">Rank</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Component / Event</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Probability</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Criticality Index</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Recommended Action</Data></Cell></Row>
  ${ranking.slice(0,10).map((r,i) => `<Row ss:Height="40">
    <Cell ss:StyleID="${i<2?'crit':i<4?'high':'med'}"><Data ss:Type="Number">${i+1}</Data></Cell>
    <Cell ss:StyleID="bold"><Data ss:Type="String">${r.name||''}</Data></Cell>
    <Cell ss:StyleID="mono"><Data ss:Type="String">${((r.probability||0)*100).toFixed(1)}%</Data></Cell>
    <Cell ss:StyleID="${i<2?'crit':i<4?'high':'mono'}"><Data ss:Type="String">${r.criticality?.toFixed(6)||0}</Data></Cell>
    <Cell ss:StyleID="wrap"><Data ss:Type="String">${r.corrective_action||''}</Data></Cell>
  </Row>`).join('')}
</Table>
</Worksheet>

<!-- ══════════════════════════════════════════════════════════
     SHEET 3 — FMEA TABLE
═══════════════════════════════════════════════════════════ -->
<Worksheet ss:Name="3 - FMEA Table">
<Table ss:DefaultColumnWidth="110">
  <Row ss:Height="25"><Cell ss:StyleID="title" ss:MergeAcross="9"><Data ss:Type="String">FMEA — Failure Mode and Effects Analysis (IEC 60812 / AIAG)</Data></Cell></Row>
  <Row><Cell ss:MergeAcross="9"><Data ss:Type="String">RPN = Severity × Occurrence × Detection. CRITICAL: RPN≥200 | HIGH: RPN≥125 | MEDIUM: RPN≥60 | LOW: &lt;60</Data></Cell></Row>
  <Row/>
  <Row>
    <Cell ss:StyleID="hdr"><Data ss:Type="String">ID</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Component</Data></Cell>
    <Cell ss:StyleID="hdr"><Data ss:Type="String">Failure Mode</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">System Effect</Data></Cell>
    <Cell ss:StyleID="hdr"><Data ss:Type="String">S</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">O</Data></Cell>
    <Cell ss:StyleID="hdr"><Data ss:Type="String">D</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">RPN</Data></Cell>
    <Cell ss:StyleID="hdr"><Data ss:Type="String">Risk</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Recommended Action</Data></Cell>
  </Row>
  ${fmea_all.map(fm => {
    const rs = {CRITICAL:'crit',HIGH:'high',MEDIUM:'med',LOW:'low'}[fm.risk_level]||'med'
    return `<Row ss:Height="45">
      <Cell ss:StyleID="mono"><Data ss:Type="String">${fm.fm_id||''}</Data></Cell>
      <Cell ss:StyleID="bold"><Data ss:Type="String">${fm.component||''}</Data></Cell>
      <Cell ss:StyleID="wrap"><Data ss:Type="String">${fm.failure_mode||''}</Data></Cell>
      <Cell ss:StyleID="wrap"><Data ss:Type="String">${fm.effect_system||''}</Data></Cell>
      <Cell ss:StyleID="${fm.S>=8?'crit':'bold'}"><Data ss:Type="Number">${fm.S||0}</Data></Cell>
      <Cell ss:StyleID="${fm.O>=7?'high':'bold'}"><Data ss:Type="Number">${fm.O||0}</Data></Cell>
      <Cell ss:StyleID="bold"><Data ss:Type="Number">${fm.D||0}</Data></Cell>
      <Cell ss:StyleID="${rs}"><Data ss:Type="Number">${fm.RPN||0}</Data></Cell>
      <Cell ss:StyleID="${rs}"><Data ss:Type="String">${fm.risk_level||''}</Data></Cell>
      <Cell ss:StyleID="wrap"><Data ss:Type="String">${fm.action||''}</Data></Cell>
    </Row>`
  }).join('')}
  <Row/>
  <Row><Cell ss:StyleID="hdr" ss:MergeAcross="9"><Data ss:Type="String">FMEA EXPLANATION — S × O × D Scales</Data></Cell></Row>
  ${[
    ['S — Severity (1-10)','10=hazardous without warning. 8-9=system shutdown risk. Must be reduced by REDESIGN only — cannot improve S through detection or maintenance.'],
    ['O — Occurrence (1-10)','10=almost inevitable. Reduce by: better materials, PM schedule, process control, design change. Target O≤4 for critical components.'],
    ['D — Detection (1-10)','1=almost certain detection (continuous monitoring). 10=no detection method. Add sensors and inspection protocols to reduce D.'],
    ['RPN≥200 CRITICAL','STOP — Immediate engineering review. Senior management notification. Root cause investigation report within 5 days. Cannot ship product risk.'],
    ['RPN≥125 HIGH','Action within 30 days. Engineering change request. Add to next PM cycle. Verify effectiveness after action.'],
  ].map(([t,d]) => `<Row ss:Height="45">
    <Cell ss:StyleID="bold" ss:MergeAcross="1"><Data ss:Type="String">${t}</Data></Cell>
    <Cell ss:StyleID="theory" ss:MergeAcross="7"><Data ss:Type="String">${d}</Data></Cell>
  </Row>`).join('')}
</Table>
</Worksheet>

<!-- ══════════════════════════════════════════════════════════
     SHEET 4 — SENSOR ANOMALIES
═══════════════════════════════════════════════════════════ -->
<Worksheet ss:Name="4 - Sensor Anomalies">
<Table ss:DefaultColumnWidth="130">
  <Row ss:Height="25"><Cell ss:StyleID="title" ss:MergeAcross="4"><Data ss:Type="String">MULTI-SENSOR ANOMALY DETECTION</Data></Cell></Row>
  <Row><Cell ss:MergeAcross="4"><Data ss:Type="String">Z-score statistical detection + Isolation Forest (ML). Z&gt;2σ=Warning, Z&gt;3σ=Alarm, Z&gt;3.5σ or limit breach=Critical.</Data></Cell></Row>
  <Row/>
  <Row><Cell ss:StyleID="hdr"><Data ss:Type="String">Sensors Active</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Anomalies Found</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">ML Anomaly Rate</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Method</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Standard</Data></Cell></Row>
  <Row>
    <Cell><Data ss:Type="Number">${sensor.n_sensors||0}</Data></Cell>
    <Cell ss:StyleID="${(sensor.n_anomalies||0)>3?'crit':'low'}"><Data ss:Type="Number">${sensor.n_anomalies||0}</Data></Cell>
    <Cell><Data ss:Type="String">${(sensor.anomaly_rate||0).toFixed(1)}%</Data></Cell>
    <Cell><Data ss:Type="String">Isolation Forest (sklearn) + Z-score</Data></Cell>
    <Cell><Data ss:Type="String">ISO 13374:2003</Data></Cell>
  </Row>
  <Row/>

  <Row><Cell ss:StyleID="hdr" ss:MergeAcross="4"><Data ss:Type="String">DETECTED ANOMALIES — Z-Score Analysis</Data></Cell></Row>
  <Row><Cell ss:StyleID="hdr"><Data ss:Type="String">Sensor</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Value</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Z-Score</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Probable Cause</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Recommended Action</Data></Cell></Row>
  ${anomalies.map(an => {
    const rs = {critical:'crit',alarm:'high',warning:'med'}[an.severity]||'med'
    return `<Row ss:Height="45">
      <Cell ss:StyleID="bold"><Data ss:Type="String">${an.sensor||''}</Data></Cell>
      <Cell ss:StyleID="mono"><Data ss:Type="String">${an.value||''}</Data></Cell>
      <Cell ss:StyleID="${rs}"><Data ss:Type="String">${an.zscore?.toFixed(2)||0}σ</Data></Cell>
      <Cell ss:StyleID="wrap"><Data ss:Type="String">${an.cause||''}</Data></Cell>
      <Cell ss:StyleID="wrap"><Data ss:Type="String">${an.action||''}</Data></Cell>
    </Row>`
  }).join('')}
  <Row/>

  <Row><Cell ss:StyleID="hdr" ss:MergeAcross="4"><Data ss:Type="String">TOP SENSOR CORRELATIONS — Cause-Effect Analysis</Data></Cell></Row>
  <Row><Cell ss:StyleID="hdr"><Data ss:Type="String">Sensor A</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Sensor B</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Pearson r</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Interpretation</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Causal Relationship</Data></Cell></Row>
  ${correlations.map(c => {
    const abs = Math.abs(c.pearson_r||0)
    const rs = abs>0.8?'crit':abs>0.6?'high':'med'
    return `<Row ss:Height="35">
      <Cell ss:StyleID="mono"><Data ss:Type="String">${c.sensor_a||''}</Data></Cell>
      <Cell ss:StyleID="mono"><Data ss:Type="String">${c.sensor_b||''}</Data></Cell>
      <Cell ss:StyleID="${rs}"><Data ss:Type="String">${c.pearson_r?.toFixed(4)||0}</Data></Cell>
      <Cell ss:StyleID="wrap"><Data ss:Type="String">${c.interpretation||''}</Data></Cell>
      <Cell ss:StyleID="wrap"><Data ss:Type="String">${c.cause_effect||''}</Data></Cell>
    </Row>`
  }).join('')}
  <Row/>
  <Row><Cell ss:StyleID="hdr" ss:MergeAcross="4"><Data ss:Type="String">CORRELATION INTERPRETATION GUIDE</Data></Cell></Row>
  ${[
    ['|r|>0.8 positive','Both sensors degrade together → same root cause. E.g. bearing temp + vibration rising = bearing failure.'],
    ['|r|>0.8 negative','One rises as other falls → causal chain. E.g. suction pressure drops as flow drops = filter clog.'],
    ['Lag analysis (A leads B)','A is the cause, B is the effect. E.g. vibration spike leads temperature rise by 30s = imbalance causes heating.'],
    ['|r|<0.3','Independent — different failure modes. Helps exclude causes from investigation.'],
  ].map(([t,d]) => `<Row ss:Height="40">
    <Cell ss:StyleID="bold" ss:MergeAcross="1"><Data ss:Type="String">${t}</Data></Cell>
    <Cell ss:StyleID="theory" ss:MergeAcross="2"><Data ss:Type="String">${d}</Data></Cell>
  </Row>`).join('')}
</Table>
</Worksheet>

<!-- ══════════════════════════════════════════════════════════
     SHEET 5 — ROOT CAUSE RANKING
═══════════════════════════════════════════════════════════ -->
<Worksheet ss:Name="5 - Root Cause Ranking">
<Table ss:DefaultColumnWidth="140">
  <Row ss:Height="25"><Cell ss:StyleID="title" ss:MergeAcross="5"><Data ss:Type="String">BAYESIAN ROOT CAUSE RANKING</Data></Cell></Row>
  <Row><Cell ss:MergeAcross="5"><Data ss:Type="String">P(cause | evidence) ∝ P(evidence | cause) × P(cause). Posterior normalized over all hypotheses.</Data></Cell></Row>
  <Row/>
  <Row><Cell ss:StyleID="hdr"><Data ss:Type="String">Rank</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Root Cause</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Probability</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Confidence</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Urgency</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Key Evidence</Data></Cell></Row>
  ${root_causes.map(c => {
    const cs = {high:'crit',medium:'high',low:'low'}[c.confidence]||'med'
    const us = {immediate:'crit','24h':'high',planned:'low'}[c.urgency]||'med'
    return `<Row ss:Height="40">
      <Cell ss:StyleID="${cs}"><Data ss:Type="Number">${c.rank||0}</Data></Cell>
      <Cell ss:StyleID="bold"><Data ss:Type="String">${(c.cause||'').replace(/_/g,' ')}</Data></Cell>
      <Cell ss:StyleID="${cs}"><Data ss:Type="String">${c.probability_pct?.toFixed(1)||0}%</Data></Cell>
      <Cell ss:StyleID="${cs}"><Data ss:Type="String">${(c.confidence||'').toUpperCase()}</Data></Cell>
      <Cell ss:StyleID="${us}"><Data ss:Type="String">${(c.urgency||'').toUpperCase()}</Data></Cell>
      <Cell ss:StyleID="wrap"><Data ss:Type="String">${(c.evidence||[]).slice(0,2).join(' | ')}</Data></Cell>
    </Row>`
  }).join('')}
</Table>
</Worksheet>

<!-- ══════════════════════════════════════════════════════════
     SHEET 6 — CORRECTIVE ACTION PLAN
═══════════════════════════════════════════════════════════ -->
<Worksheet ss:Name="6 - Corrective Action Plan">
<Table ss:DefaultColumnWidth="150">
  <Row ss:Height="35"><Cell ss:StyleID="action_hdr" ss:MergeAcross="4"><Data ss:Type="String">⚠️ CORRECTIVE ACTION PLAN — Step-by-Step Instructions</Data></Cell></Row>
  <Row><Cell ss:MergeAcross="4"><Data ss:Type="String">Standard: ISO 9001:2015 Clause 10.2 | IEC 61025 | IEC 60812 | Analyst: Wassim BELAID | ${now}</Data></Cell></Row>
  <Row/>
  <Row><Cell ss:StyleID="hdr"><Data ss:Type="String">Root Cause / Priority</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Actions (Step by Step)</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Probability</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Verification</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">ISO Reference</Data></Cell></Row>
  ${root_causes.map(c => {
    const us = {immediate:'crit','24h':'high',planned:'low'}[c.urgency]||'med'
    const stepsText = (c.steps||[]).map((s,i) => `${i+1}. ${s}`).join('\n')
    return `<Row ss:Height="120">
      <Cell ss:StyleID="${us}"><Data ss:Type="String">[${(c.urgency||'').toUpperCase()}] #${c.rank} — ${(c.cause||'').replace(/_/g,' ')}</Data></Cell>
      <Cell ss:StyleID="step"><Data ss:Type="String">${stepsText}</Data></Cell>
      <Cell ss:StyleID="mono"><Data ss:Type="String">${c.probability_pct?.toFixed(0)||0}%</Data></Cell>
      <Cell ss:StyleID="wrap"><Data ss:Type="String">Re-measure sensors after action. Update CMMS ticket with before/after values.</Data></Cell>
      <Cell ss:StyleID="mono"><Data ss:Type="String">${c.iso_ref||'ISO 9001'}</Data></Cell>
    </Row>`
  }).join('')}
  <Row/>
  <Row><Cell ss:StyleID="action_hdr" ss:MergeAcross="4"><Data ss:Type="String">FMEA HIGH-PRIORITY ACTIONS (RPN ≥ 125)</Data></Cell></Row>
  <Row><Cell ss:StyleID="hdr"><Data ss:Type="String">Component</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Failure Mode</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">RPN</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Action</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Responsible / Deadline</Data></Cell></Row>
  ${fmea_top.filter(f => f.RPN >= 125).map(fm => {
    const rs = {CRITICAL:'crit',HIGH:'high',MEDIUM:'med'}[fm.risk_level]||'med'
    return `<Row ss:Height="50">
      <Cell ss:StyleID="bold"><Data ss:Type="String">${fm.component||''}</Data></Cell>
      <Cell ss:StyleID="wrap"><Data ss:Type="String">${fm.failure_mode||''}</Data></Cell>
      <Cell ss:StyleID="${rs}"><Data ss:Type="Number">${fm.RPN||0}</Data></Cell>
      <Cell ss:StyleID="wrap"><Data ss:Type="String">${fm.recommended_action||''}</Data></Cell>
      <Cell><Data ss:Type="String">${fm.responsible||''} | ${typeof fm.target_date==='string'?fm.target_date:'30 days'}</Data></Cell>
    </Row>`
  }).join('')}
</Table>
</Worksheet>

<!-- ══════════════════════════════════════════════════════════
     SHEET 7 — STANDARDS & AUDIT TRAIL
═══════════════════════════════════════════════════════════ -->
<Worksheet ss:Name="7 - Standards and Audit">
<Table ss:DefaultColumnWidth="160">
  <Row ss:Height="25"><Cell ss:StyleID="title" ss:MergeAcross="2"><Data ss:Type="String">STANDARDS APPLIED &amp; AUDIT TRAIL</Data></Cell></Row>
  <Row/>
  <Row><Cell ss:StyleID="hdr"><Data ss:Type="String">Standard</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Scope</Data></Cell><Cell ss:StyleID="hdr"><Data ss:Type="String">Application</Data></Cell></Row>
  ${[
    ['IEC 61025:2006','Fault Tree Analysis','FTA gates, minimal cut sets, probability propagation'],
    ['IEC 60812:2018','FMEA Procedure','AIAG S/O/D scales, RPN calculation, corrective actions'],
    ['ISO 9001:2015','Quality Management','Clause 10.2: Corrective action process'],
    ['ISO 13374:2003','Condition Monitoring','Sensor data, anomaly detection, reporting'],
    ['ISO 10816-3:2009','Vibration — Industrial','Severity zones A/B/C/D'],
    ['IEC 60034-1:2017','Rotating Machines','Motor protection, insulation classes'],
    ['ISO 1940:2003','Balancing Quality','G2.5 grade balancing criteria'],
  ].map(([s,t,a]) => `<Row ss:Height="30">
    <Cell ss:StyleID="bold"><Data ss:Type="String">${s}</Data></Cell>
    <Cell><Data ss:Type="String">${t}</Data></Cell>
    <Cell ss:StyleID="wrap"><Data ss:Type="String">${a}</Data></Cell>
  </Row>`).join('')}
  <Row/>
  <Row><Cell ss:StyleID="hdr" ss:MergeAcross="2"><Data ss:Type="String">AUDIT TRAIL</Data></Cell></Row>
  ${[
    ['Analysis Date', now],
    ['Analyst', 'Wassim BELAID — HES-SO Lausanne'],
    ['Equipment', 'Compressor C-01'],
    ['Fault Scenario', fault.replace(/_/g,' ')],
    ['FTA Method', 'IEC 61025 — Boolean algebra, Fussell-Vesely MCS'],
    ['FMEA Method', 'IEC 60812 — AIAG scales, S×O×D RPN'],
    ['ML Method', 'Isolation Forest (sklearn 1.4)'],
    ['Statistical Method', 'Pearson/Spearman correlation + lag analysis'],
    ['Bayesian Method', 'Prior × Likelihood → Normalized posterior'],
    ['Report Generated', new Date().toISOString()],
  ].map(([k,v]) => `<Row>
    <Cell ss:StyleID="bold"><Data ss:Type="String">${k}</Data></Cell>
    <Cell ss:MergeAcross="1"><Data ss:Type="String">${v}</Data></Cell>
  </Row>`).join('')}
</Table>
</Worksheet>

</Workbook>`
}


// ── PDF / HTML Report ─────────────────────────────────────────────────────────

export async function downloadReport(data) {
  const html = buildPDFHTML(data)
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href = url
  a.download = `rca_report_${data.fault}_${new Date().toISOString().slice(0,10)}.html`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

function buildPDFHTML(data) {
  const { fault='', fta={}, fmea_summary={}, fmea_all=[], fmea_top=[],
          sensor={}, root_causes=[], top_conclusion={} } = data
  const now = new Date().toLocaleString()
  const concl = top_conclusion
  const causes = root_causes
  const anomalies = sensor.anomalies || []
  const mcs = fta.minimal_cut_sets || []
  const ranking = fta.risk_ranking || []

  const urgColor = {immediate:'#b71c1c','24h':'#e65100',planned:'#1b5e20'}[concl.urgency||'24h']||'#e65100'
  const urgBg    = {immediate:'#ffebee','24h':'#fff3e0',planned:'#e8f5e9'}[concl.urgency||'24h']||'#fff3e0'

  const badgeClass = (level) => {
    const map = {CRITICAL:'crit',HIGH:'high',MEDIUM:'med',LOW:'low',critical:'crit',high:'high',medium:'med',low:'low',immediate:'imm','24h':'h24',planned:'pln'}
    return map[level] || 'med'
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>RCA Report — ${fault.replace(/_/g,' ')} — ${now}</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;700;800&family=Inter:wght@300;400;500;600&family=DM+Mono:wght@400;500&display=swap');
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Inter',Arial,sans-serif;background:#fafafa;color:#1a1a2e;font-size:11px;line-height:1.6;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .page{max-width:1100px;margin:0 auto;padding:32px}
  h1{font-family:'Syne',sans-serif;font-size:22px;font-weight:800;color:#1a0a3d;border-bottom:4px solid #1a0a3d;padding-bottom:8px;margin-bottom:6px}
  h2{font-family:'Syne',sans-serif;font-size:15px;font-weight:700;color:#1a0a3d;border-bottom:2px solid #e0e0e0;padding-bottom:4px;margin:22px 0 10px}
  h3{font-family:'Syne',sans-serif;font-size:12px;font-weight:700;color:#333;margin:12px 0 6px}
  .header{background:linear-gradient(135deg,#1a0a3d,#4a148c);color:#fff;padding:20px 24px;border-radius:12px;margin-bottom:20px}
  .header h1{color:#fff;border-color:rgba(255,255,255,0.25);font-size:20px}
  .header p{font-size:10px;opacity:.85;margin-top:4px}
  .conclusion{background:${urgBg};border:3px solid ${urgColor};border-radius:10px;padding:14px 18px;margin:14px 0}
  .conclusion-cause{font-family:'Syne',sans-serif;font-size:18px;font-weight:800;color:${urgColor};text-transform:capitalize;margin-bottom:4px}
  .conclusion-action{font-size:11px;color:#555;margin-top:4px}
  .kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:14px 0}
  .kpi{background:#f5f0ff;border-left:5px solid #1a0a3d;padding:10px 12px;border-radius:6px}
  .kpi-v{font-family:'Syne',sans-serif;font-size:20px;font-weight:800;color:#1a0a3d}
  .kpi-l{font-size:9px;color:#666;text-transform:uppercase;letter-spacing:.05em;margin-top:2px}
  table{width:100%;border-collapse:collapse;margin:10px 0;font-size:10.5px}
  th{background:#1a0a3d;color:#fff;padding:6px 8px;text-align:left;font-size:9.5px}
  td{padding:5px 8px;border-bottom:1px solid #eee;vertical-align:top}
  tr:nth-child(even) td{background:#fafafa}
  .badge{display:inline-block;padding:2px 7px;border-radius:99px;font-size:9px;font-weight:700}
  .crit{background:#ffcdd2;color:#b71c1c}.high{background:#fff9c4;color:#f57f17}
  .med{background:#fff3e0;color:#e65100}.low{background:#e8f5e9;color:#1b5e20}
  .imm{background:#ffcdd2;color:#b71c1c}.h24{background:#fff9c4;color:#f57f17}.pln{background:#e8f5e9;color:#1b5e20}
  .step{display:flex;gap:8px;align-items:flex-start;padding:6px 10px;background:#f5f5f5;border-left:3px solid #1a0a3d;border-radius:0 4px 4px 0;margin:4px 0;font-size:10.5px}
  .step-n{font-family:'DM Mono',monospace;font-size:9px;color:#1a0a3d;font-weight:700;min-width:18px}
  .theory{background:#f5f0ff;border-left:4px solid #f59e0b;padding:8px 12px;border-radius:0 6px 6px 0;margin:5px 0;font-size:10.5px}
  .theory-t{font-family:'DM Mono',monospace;font-size:9.5px;font-weight:700;color:#333;margin-bottom:2px}
  .action-card{border:1px solid #e0e0e0;border-left:5px solid ${urgColor};border-radius:8px;padding:14px;margin:10px 0}
  .action-head{display:flex;align-items:flex-start;gap:12px;margin-bottom:8px}
  .action-rank{font-family:'Syne',sans-serif;font-size:20px;font-weight:800;color:#ccc;min-width:30px}
  .action-cause{font-family:'Syne',sans-serif;font-size:14px;font-weight:700;text-transform:capitalize;margin-bottom:4px}
  .action-sum{font-size:11px;color:#555;margin:6px 0 8px;padding-left:42px}
  .action-verify{font-size:10px;color:#0277bd;background:#e1f5fe;padding:5px 8px;border-radius:4px;margin-top:8px}
  .fmea-act{border-left:4px solid #f57f17;padding:8px 12px;background:#fffde7;border-radius:0 6px 6px 0;margin:6px 0}
  .iso-note{background:#e3f2fd;border:1px solid #90caf9;border-radius:6px;padding:8px 12px;font-size:10.5px;color:#1565c0;margin:10px 0}
  .two-col{display:grid;grid-template-columns:1fr 1fr;gap:14px}
  .theory-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:8px}
  .page-break{page-break-before:always;margin-top:20px}
  .footer{margin-top:30px;font-size:9px;color:#999;border-top:1px solid #e0e0e0;padding-top:10px;text-align:center}
  @media print{body{background:#fff}.page{padding:16px}}
</style>
</head>
<body>
<div class="page">

<div class="header">
  <h1>🔍 Root Cause Analysis Report</h1>
  <p>Equipment: Compressor C-01 &nbsp;|&nbsp; Fault: ${fault.replace(/_/g,' ')} &nbsp;|&nbsp; IEC 61025 · IEC 60812 · ISO 9001:2015</p>
  <p>Generated: ${now} &nbsp;|&nbsp; Analyst: Wassim BELAID · HES-SO Lausanne</p>
</div>

<div class="conclusion">
  <div class="conclusion-cause">⚠️ ${(concl.cause||'Unknown').replace(/_/g,' ')} — ${causes[0]?.probability_pct?.toFixed(0)||0}% confidence</div>
  <div style="font-size:10px;color:${urgColor};font-weight:700;margin-top:4px">URGENCY: ${(concl.urgency||'24h').toUpperCase()}</div>
  <div class="conclusion-action">${concl.immediate_action||''}</div>
</div>

<h2>1. Analysis Summary</h2>
<div class="kpis">
  <div class="kpi"><div class="kpi-v">${(fta.top_event_probability||0).toExponential(2)}</div><div class="kpi-l">FTA Probability</div></div>
  <div class="kpi"><div class="kpi-v">${fta.n_single_point_failures||0}</div><div class="kpi-l">Single-Point Failures</div></div>
  <div class="kpi"><div class="kpi-v">${fmea_summary.n_critical||0}</div><div class="kpi-l">FMEA Critical RPN≥200</div></div>
  <div class="kpi"><div class="kpi-v">${sensor.n_anomalies||0}</div><div class="kpi-l">Sensor Anomalies</div></div>
  <div class="kpi"><div class="kpi-v">${fmea_summary.max_rpn||0}</div><div class="kpi-l">Max RPN</div></div>
  <div class="kpi"><div class="kpi-v">${(sensor.anomaly_rate||0).toFixed(1)}%</div><div class="kpi-l">ML Anomaly Rate</div></div>
  <div class="kpi"><div class="kpi-v">${causes.length}</div><div class="kpi-l">Hypotheses Ranked</div></div>
  <div class="kpi"><div class="kpi-v">${fta.n_minimal_cut_sets||0}</div><div class="kpi-l">FTA Cut Sets</div></div>
</div>

<h2>2. FTA — Fault Tree Analysis (IEC 61025)</h2>
<div class="theory">
  <div class="theory-t">Minimal Cut Set (MCS)</div>
  Smallest set of failures causing system shutdown. Order-1 = Single Point of Failure (SPOF) — one component failure alone causes total shutdown. Eliminate Order-1 MCS first through redundancy or design change.
</div>
<table>
  <tr><th>MCS #</th><th>Order</th><th>Probability</th><th>Risk %</th><th>Events</th></tr>
  ${mcs.map(m => `<tr><td>${m.id}</td><td><span class="badge ${m.order===1?'crit':m.order===2?'high':'med'}">${m.order===1?'⚠️ SPOF':'Order '+m.order}</span></td><td style="font-family:'DM Mono',monospace">${m.probability?.toExponential(2)||0}</td><td>${m.risk_pct?.toFixed(2)||0}%</td><td>${m.description||''}</td></tr>`).join('')}
</table>

<h2>3. FMEA — Failure Modes (IEC 60812)</h2>
<table>
  <tr><th>Component</th><th>Failure Mode</th><th>S</th><th>O</th><th>D</th><th>RPN</th><th>Risk</th><th>Action</th></tr>
  ${fmea_all.map(fm => `<tr><td><strong>${fm.component||''}</strong></td><td>${fm.failure_mode||''}</td><td style="font-weight:700;color:${fm.S>=8?'#b71c1c':'#333'}">${fm.S||0}</td><td style="font-weight:700;color:${fm.O>=7?'#f57f17':'#333'}">${fm.O||0}</td><td>${fm.D||0}</td><td><span class="badge ${badgeClass(fm.risk_level)}">${fm.RPN||0}</span></td><td><span class="badge ${badgeClass(fm.risk_level)}">${fm.risk_level||''}</span></td><td style="font-size:10px">${fm.action||''}</td></tr>`).join('')}
</table>

<div class="page-break">
<h2>4. Sensor Anomalies</h2>
<table>
  <tr><th>Sensor</th><th>Value</th><th>Z-Score</th><th>Severity</th><th>Probable Cause</th><th>Action</th></tr>
  ${anomalies.map(an => `<tr><td><strong>${an.sensor||''}</strong></td><td style="font-family:'DM Mono',monospace">${an.value||''}</td><td><span class="badge ${badgeClass(an.severity)}">${an.zscore?.toFixed(2)||0}σ</span></td><td><span class="badge ${badgeClass(an.severity)}">${(an.severity||'').toUpperCase()}</span></td><td>${an.cause||''}</td><td style="font-size:10px">${an.action||''}</td></tr>`).join('')}
</table>

<h2>5. Root Cause Ranking — Bayesian Inference</h2>
<div class="theory">
  <div class="theory-t">P(cause | evidence) ∝ P(evidence | cause) × P(cause prior)</div>
  Posterior probability over all hypotheses. Sensors with anomalies increase posterior for linked failure modes. Confidence HIGH = posterior &gt;40%.
</div>
<table>
  <tr><th>Rank</th><th>Root Cause</th><th>Probability</th><th>Confidence</th><th>Urgency</th><th>Key Evidence</th></tr>
  ${causes.map(c => `<tr><td><strong>#${c.rank||0}</strong></td><td><strong>${(c.cause||'').replace(/_/g,' ')}</strong></td><td><span class="badge ${badgeClass(c.confidence)}">${c.probability_pct?.toFixed(1)||0}%</span></td><td><span class="badge ${badgeClass(c.confidence)}">${(c.confidence||'').toUpperCase()}</span></td><td><span class="badge ${badgeClass(c.urgency)}">${(c.urgency||'').toUpperCase()}</span></td><td style="font-size:10px">${(c.evidence||[]).slice(0,2).join(' | ')}</td></tr>`).join('')}
</table>

<div class="page-break">
<h2>6. ⚠️ Corrective Action Plan (ISO 9001:2015 Clause 10.2)</h2>
<div class="iso-note">📋 All actions must be recorded in CMMS with completion date, technician ID, and before/after measurements. Non-conformance closure requires sensor re-measurement verification.</div>
${causes.map(c => {
  const uc = {immediate:urgColor,'24h':'#e65100',planned:'#1b5e20'}[c.urgency]||'#e65100'
  const steps = c.steps || []
  return `
<div class="action-card" style="border-left-color:${uc}">
  <div class="action-head">
    <div class="action-rank">#${c.rank||0}</div>
    <div style="flex:1">
      <div class="action-cause">${(c.cause||'').replace(/_/g,' ')}</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <span class="badge ${badgeClass(c.urgency)}">${(c.urgency||'').toUpperCase()}</span>
        <span class="badge ${badgeClass(c.confidence)}">${c.probability_pct?.toFixed(0)||0}% probability</span>
        <span class="badge low">${c.iso_ref||'ISO 9001'}</span>
      </div>
    </div>
  </div>
  <div class="action-sum">${c.action||''}</div>
  ${steps.map((s,i) => `<div class="step"><span class="step-n">0${i+1}</span><span>${s}</span></div>`).join('')}
  <div class="action-verify">🔍 Verify: Re-measure all anomalous sensors after repair. Target: Z-score &lt; 2σ on all channels.</div>
</div>`}).join('')}

<h2>7. FMEA Critical Actions (RPN ≥ 125)</h2>
${fmea_top.filter(f=>f.RPN>=125).map(fm => `
<div class="fmea-act">
  <strong>${fm.component||''}</strong> — <span class="badge ${badgeClass(fm.risk_level)}">RPN ${fm.RPN||0} ${fm.risk_level||''}</span><br>
  <span style="font-size:10.5px">${fm.failure_mode||''}</span><br>
  → <strong>${fm.recommended_action||''}</strong><br>
  <span style="font-size:10px;color:#666">👤 ${fm.responsible||''} &nbsp;⏰ ${typeof fm.target_date==='string'?fm.target_date:'30 days'}</span>
</div>`).join('')}

<div class="footer">
  🔍 RCA System | IEC 61025 · IEC 60812 · ISO 9001:2015 · ISO 13374 | Report ID: RCA-${Date.now()}<br>
  Wassim BELAID — MSc Electrical Engineering, HES-SO Lausanne, Switzerland | ${now}
</div>
</div>
</div>
</body>
</html>`
}
