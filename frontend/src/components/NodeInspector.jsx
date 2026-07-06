import React from 'react'
import api from '../api.js'

export default function NodeInspector({ selection, flow, setFlow }){
  if(!selection) return <div><h1>Inspector</h1><div>Select a node or edge.</div></div>
  const isNode = !!flow.nodes.find(n => String(n.id) === String(selection.id))
  if(isNode){
    const node = flow.nodes.find(n => String(n.id) === String(selection.id))
    const update = (patch) => {
      api.put(`/flows/${flow.id}/nodes/${node.id}/`, patch).then(res => {
        setFlow(f => ({...f, nodes: f.nodes.map(n => n.id===node.id? res.data : n)}))
      })
    }
    return (
      <div>
        <h1>Node: {node.type}</h1>
        <label>Label</label>
        <input defaultValue={node.data.label || ''} onBlur={(e)=>update({ data: {...node.data, label: e.target.value } })} />
        {node.type === 'send_message' && (<>
          <label>Message</label>
          <textarea rows="3" defaultValue={node.data.message || ''} onBlur={(e)=>update({ data: {...node.data, message: e.target.value } })} />
        </>)}
        {node.type === 'request_input' && (<>
          <label>Prompt</label>
          <textarea rows="3" defaultValue={node.data.prompt || ''} onBlur={(e)=>update({ data: {...node.data, prompt: e.target.value } })} />
          <label>Variable name</label>
          <input defaultValue={node.data.var || 'name'} onBlur={(e)=>update({ data: {...node.data, var: e.target.value } })} />
        </>)}
        {node.type === 'choice' && (<>
          <label>Options (comma separated)</label>
          <input defaultValue={(node.data.options||[]).join(',')} onBlur={(e)=>update({ data: {...node.data, options: e.target.value.split(',').map(s=>s.trim()).filter(Boolean) } })} />
        </>)}
        {node.type === 'json_api' && (<>
          <label>URL</label>
          <input defaultValue={node.data.url || ''} onBlur={(e)=>update({ data: {...node.data, url: e.target.value } })} />
          <label>Method</label>
          <select defaultValue={node.data.method || 'GET'} onChange={(e)=>update({ data: {...node.data, method: e.target.value } })}>
            <option>GET</option><option>POST</option>
          </select>
          <label>Payload (JSON)</label>
          <textarea rows="4" defaultValue={JSON.stringify(node.data.payload||{}, null, 2)} onBlur={(e)=>{
            try{ const val = JSON.parse(e.target.value || '{}')
              update({ data: {...node.data, payload: val } })
            }catch{ alert('Invalid JSON') }
          }} />
        </>)}
        {node.type === 'script' && (<>
          <label>JavaScript (returns {`{}`})</label>
          <textarea rows="6" defaultValue={node.data.script || 'return { ok: true }'} onBlur={(e)=>update({ data: {...node.data, script: e.target.value } })} />
        </>)}
      </div>
    )
  } else {
    const edge = flow.edges.find(e => String(e.id) === String(selection.id))
    const update = (patch) => {
      api.put(`/flows/${flow.id}/edges/${edge.id}/`, patch).then(res => {
        setFlow(f => ({...f, edges: f.edges.map(n => n.id===edge.id? res.data : n)}))
      })
    }
    return (
      <div>
        <h1>Edge</h1>
        <label>Condition (e.g., "input.option == 'Clock-In'")</label>
        <input defaultValue={edge.condition || ''} onBlur={(e)=>update({ condition: e.target.value })} />
      </div>
    )
  }
}