import React, { useCallback } from 'react';
import ReactFlow, {
  Background,
  Controls,
  addEdge,
  applyNodeChanges,
  applyEdgeChanges,
} from 'reactflow';
import 'reactflow/dist/style.css';
import api from '../api.js';

export default function Builder({ flow, setFlow, setSelection }) {
  // --- Nodes: move/drag/select updates ---
  const onNodesChange = useCallback(
    (changes) => {
      setFlow((f) => ({
        ...f,
        nodes: applyNodeChanges(changes, f.nodes),
      }));
    },
    [setFlow]
  );

  // --- Edges: select/reconnect updates ---
  const onEdgesChange = useCallback(
    (changes) => {
      setFlow((f) => ({
        ...f,
        edges: applyEdgeChanges(changes, f.edges),
      }));
    },
    [setFlow]
  );

  // --- Connect: optimistic add, then persist to backend ---
  const onConnect = useCallback(
    (params) => {
      // 1) optimistic: show edge immediately
      setFlow((f) => ({
        ...f,
        edges: addEdge({ ...params, label: '' }, f.edges),
      }));

      // 2) persist to backend
      api
        .post(`/flows/${flow.id}/edges/`, {
          source: params.source,
          target: params.target,
          condition: '',
        })
        .then((res) => {
          // 3) replace the just-added edge (matching src+target) with server copy (has real id)
          setFlow((f) => ({
            ...f,
            edges: f.edges.map((e) =>
              e.source === String(params.source) && e.target === String(params.target)
                ? {
                    id: String(res.data.id),
                    source: String(res.data.source),
                    target: String(res.data.target),
                    label: res.data.condition || '',
                  }
                : e
            ),
          }));
        })
        .catch(() => {
          // 4) on failure, roll back optimistic edge
          setFlow((f) => ({
            ...f,
            edges: f.edges.filter(
              (e) =>
                !(
                  e.source === String(params.source) &&
                  e.target === String(params.target) &&
                  !e.id // only remove the optimistic (id-less) one if any
                )
            ),
          }));
        });
    },
    [flow.id, setFlow]
  );

  // --- Deleting nodes: optimistic remove + backend delete ---
  const onNodesDelete = useCallback(
    (deleted) => {
      if (!deleted?.length) return;

      // optimistic remove already happened via React Flow; sync backend now
      deleted.forEach((n) => {
        const id = String(n.id);
        api.delete(`/flows/${flow.id}/nodes/${id}/`).catch(() => {
          // If backend delete fails, re-add node (minimal rollback)
          setFlow((f) => ({
            ...f,
            nodes: [...f.nodes, { id, type: n.type, data: n.data, position: n.position }],
          }));
        });
      });
    },
    [flow.id, setFlow]
  );

  // --- Deleting edges: optimistic remove + backend delete ---
  const onEdgesDelete = useCallback(
    (deleted) => {
      if (!deleted?.length) return;

      deleted.forEach((e) => {
        // only try backend delete if this edge has a real id (server created)
        if (e.id) {
          api.delete(`/flows/${flow.id}/edges/${e.id}/`).catch(() => {
            // rollback: re-add the edge
            setFlow((f) => ({
              ...f,
              edges: [
                ...f.edges,
                {
                  id: String(e.id),
                  source: String(e.source),
                  target: String(e.target),
                  label: e.label || '',
                },
              ],
            }));
          });
        }
      });
    },
    [flow.id, setFlow]
  );

  // --- Selection into the right Inspector ---
  const onSelectionChange = useCallback(
    ({ nodes, edges }) => {
      setSelection(nodes?.[0] || edges?.[0] || null);
    },
    [setSelection]
  );

  // --- Map server models -> React Flow format ---
  const nodesRF = flow.nodes.map((n) => ({
    id: String(n.id),
    position: n.position,
    data: { label: n.data?.label || n.type },
    type: 'default',
  }));

  const edgesRF = flow.edges.map((e) => ({
    id: String(e.id),
    source: String(e.source),
    target: String(e.target),
    label: e.condition || e.label || '',
  }));

  return (
    <ReactFlow
      nodes={nodesRF}
      edges={edgesRF}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onNodesDelete={onNodesDelete}
      onEdgesDelete={onEdgesDelete}
      onConnect={onConnect}
      onSelectionChange={onSelectionChange}
      fitView
    >
      <Background />
      <Controls />
    </ReactFlow>
  );
}
