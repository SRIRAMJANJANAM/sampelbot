import React, { useEffect, useState } from 'react'
import Builder from './components/Builder.jsx'
import NodeInspector from './components/NodeInspector.jsx'
import Player from './components/Player.jsx'
import api from './api.js'

export default function App(){
  const [flow, setFlow] = useState(null)
  const [selection, setSelection] = useState(null)
  const [playSteps, setPlaySteps] = useState([])

  useEffect(() => {
    api.get('/flows/default/').then(res => {
      setFlow(res.data)
    }).catch(async () => {
      const res = await api.post('/flows/', { name: 'default' })
      setFlow(res.data)
    })
  }, [])

  const saveFlow = async (payload) => {
    const res = await api.put(`/flows/${flow.id}/`, payload)
    setFlow(res.data)
  }

  const onPlay = async () => {
    const res = await api.post(`/flows/${flow.id}/play/`, { input: {} })
    setPlaySteps(res.data.steps)
  }

  if(!flow) return <div style={{padding:20}}>Loading...</div>

  return (
    <div className="app">
      <div className="sidebar">
        <h1>Nodes</h1>
        <div className="stack">
          {['start','send_message','request_input','choice','json_api','script'].map(t => (
            <button key={t} className="btn secondary" onClick={() => {
              api.post(`/flows/${flow.id}/nodes/`, { type: t, data: { label: t }, position: {x:120, y:80} }).then(res => {
                setFlow(f => ({...f, nodes: [...f.nodes, res.data]}))
              })
            }}>{t}</button>
          ))}
        </div>
        <div className="hr" />
        <button className="btn" onClick={() => saveFlow(flow)}>Save</button>
        <button className="btn secondary" style={{marginLeft:8}} onClick={onPlay}>Play ▶</button>
        <div className="hr" />
        <h2>Steps (Play)</h2>
        <ol>
          {playSteps.map((s,i)=>(<li key={i}>{s}</li>))}
        </ol>
      </div>

      <div className="canvas">
        <Builder flow={flow} setFlow={setFlow} setSelection={setSelection} />
      </div>

      <div className="panel">
        <NodeInspector selection={selection} flow={flow} setFlow={setFlow} />
        <div className="hr" />
        <Player flowId={flow.id} />
      </div>
    </div>
  )
}