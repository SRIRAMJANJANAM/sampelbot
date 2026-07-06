import React, { useState } from 'react'
import api from '../api.js'

export default function Player({ flowId }){
  const [vars, setVars] = useState('{}')
  const [steps, setSteps] = useState([])

  const run = async () => {
    let payload = {}
    try { payload = JSON.parse(vars || '{}') } catch { alert('Invalid JSON'); return; }
    const res = await api.post(`/flows/${flowId}/play/`, { input: payload })
    setSteps(res.data.steps)
  }

  return (
    <div>
      <h2>Manual Play</h2>
      <label>Initial Variables (JSON)</label>
      <textarea rows="6" value={vars} onChange={e=>setVars(e.target.value)} />
      <div style={{marginTop:8}}>
        <button className="btn" onClick={run}>Run ▶</button>
      </div>
      <ol>
        {steps.map((s,i)=>(<li key={i}>{s}</li>))}
      </ol>
    </div>
  )
}