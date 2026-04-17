import { useState, useMemo, useCallback } from 'react'
import { RCA_DATA, FAULTS, DEFAULT_FAULT } from './data/rca_data.js'
import Sidebar from './components/Sidebar.jsx'
import Header from './components/Header.jsx'
import { TabFTA } from './components/Tabs.jsx'
import { TabFMEA } from './components/Tabs.jsx'
import { TabSensors } from './components/Tabs.jsx'
import { TabRootCauses } from './components/Tabs.jsx'
import { TabActions } from './components/Tabs.jsx'
import { downloadExcel, downloadReport } from './utils/reports.js'
import './App.css'

const TABS = [
  { id: 'fta',     label: 'FTA',         icon: '🌳', subtitle: 'Fault Tree' },
  { id: 'fmea',    label: 'FMEA',        icon: '📋', subtitle: 'Risk Priority' },
  { id: 'sensors', label: 'Sensors',     icon: '📡', subtitle: 'Anomaly Detection' },
  { id: 'causes',  label: 'Root Causes', icon: '🧮', subtitle: 'Bayesian RCA' },
  { id: 'actions', label: 'Actions',     icon: '⚡', subtitle: 'Corrective Plan' },
]

export default function App() {
  const [fault, setFault]     = useState(DEFAULT_FAULT)
  const [tab, setTab]         = useState('fta')
  const [sideOpen, setSide]   = useState(true)
  const [downloading, setDl]  = useState(false)

  const data = useMemo(() => RCA_DATA[fault] || RCA_DATA[DEFAULT_FAULT], [fault])

  const concl   = data.top_conclusion || {}
  const urgency = concl.urgency || '24h'
  const urgColor = { immediate: 'var(--red)', '24h': 'var(--orange)', planned: 'var(--green)' }[urgency] || 'var(--orange)'

  const handleDownloadExcel = useCallback(async () => {
    setDl(true)
    try { await downloadExcel(data) } finally { setTimeout(() => setDl(false), 1500) }
  }, [data])

  const handleDownloadPDF = useCallback(async () => {
    setDl(true)
    try { await downloadReport(data) } finally { setTimeout(() => setDl(false), 1500) }
  }, [data])

  return (
    <div className="app-shell">
      <Sidebar
        open={sideOpen}
        fault={fault}
        setFault={setFault}
        faults={FAULTS}
        data={data}
        urgColor={urgColor}
        concl={concl}
        onDownloadExcel={handleDownloadExcel}
        onDownloadPDF={handleDownloadPDF}
        downloading={downloading}
      />

      <div className={`app-main ${sideOpen ? '' : 'sidebar-collapsed'}`}>
        <Header
          data={data}
          fault={fault}
          concl={concl}
          urgColor={urgColor}
          urgency={urgency}
          onToggleSidebar={() => setSide(v => !v)}
        />

        {/* Tab Bar */}
        <div className="tab-bar">
          {TABS.map(t => (
            <button
              key={t.id}
              className={`tab-btn ${tab === t.id ? 'active' : ''}`}
              onClick={() => setTab(t.id)}
            >
              <span className="tab-icon">{t.icon}</span>
              <span className="tab-label">{t.label}</span>
              <span className="tab-sub">{t.subtitle}</span>
              {tab === t.id && <span className="tab-indicator" />}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="tab-content fade-up" key={tab + fault}>
          {tab === 'fta'     && <TabFTA     data={data} />}
          {tab === 'fmea'    && <TabFMEA    data={data} />}
          {tab === 'sensors' && <TabSensors data={data} />}
          {tab === 'causes'  && <TabRootCauses data={data} urgColor={urgColor} />}
          {tab === 'actions' && <TabActions data={data} urgColor={urgColor} />}
        </div>
      </div>
    </div>
  )
}
