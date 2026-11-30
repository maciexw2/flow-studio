import { Check, Copy, Pause, Play, Plus, Settings2, Trash2, Zap } from 'lucide-react'
import type { CSSProperties, PointerEvent } from 'react'
import { KIND_ICONS, KIND_TINTS, NODE_HEIGHT, NODE_WIDTH } from '../node-catalog'
import type { CanvasPoint, FlowNode, NodeRunState, PendingConnection, UpdateWorkflow, WorkflowItem } from '../workflow-types'

function buildCurve(x1: number, y1: number, x2: number, y2: number) {
  const dx = Math.max(64, Math.abs(x2 - x1) * 0.48)
  return `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`
}

type Props = {
  current: WorkflowItem
  pan: CanvasPoint
  zoom: number
  runningState: Record<string, NodeRunState>
  linkingFrom: PendingConnection | null
  selectedNodeId: string | null
  setSelectedNodeId: (id: string | null) => void
  setLinkingFrom: (connection: PendingConnection | null) => void
  startNodeDrag: (node: FlowNode, event: PointerEvent) => void
  moveNodeDrag: (event: PointerEvent) => void
  endNodeDrag: () => void
  completeLinkOnNode: (id: string, event: PointerEvent) => void
  updateCurrentWorkflow: UpdateWorkflow
  onInsertStep: (id: string) => void
  onConfigureStep: (id: string) => void
}

export function WorkflowCanvas({
  current,
  pan,
  zoom,
  runningState,
  linkingFrom,
  selectedNodeId,
  setSelectedNodeId,
  setLinkingFrom,
  startNodeDrag,
  moveNodeDrag,
  endNodeDrag,
  completeLinkOnNode,
  updateCurrentWorkflow,
  onInsertStep,
  onConfigureStep,
}: Props) {
  return (
    <div
      className="board-world-plane"
      style={{
        transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom / 100})`,
      }}
    >
      <svg className="world-edges" overflow="visible">
        {current?.edges.map((edge) => {
          const fromNode = current.nodes.find((n) => n.id === edge.from)
          const toNode = current.nodes.find((n) => n.id === edge.to)
          if (!fromNode || !toNode) return null
          const x1 = fromNode.x + NODE_WIDTH
          const y1 = fromNode.y + NODE_HEIGHT / 2
          const x2 = toNode.x
          const y2 = toNode.y + NODE_HEIGHT / 2
          const d = buildCurve(x1, y1, x2, y2)
          const isLiveEdge = runningState[fromNode.id] === 'success' && runningState[toNode.id] === 'success'
          const isMuted = Boolean(fromNode.disabled || toNode.disabled)
          return (
            <g key={edge.id}>
              <path d={d} className={`edge-halo ${isLiveEdge ? 'live' : ''}`} />
              <path
                d={d}
                className={`edge-core ${isLiveEdge ? 'live' : ''} ${isMuted ? 'muted' : ''}`}
              />
            </g>
          )
        })}

        {linkingFrom && (() => {
          const source = current?.nodes.find((n) => n.id === linkingFrom.nodeId)
          if (!source) return null
          const x1 = source.x + NODE_WIDTH
          const y1 = source.y + NODE_HEIGHT / 2
          return (
            <path
              d={buildCurve(x1, y1, linkingFrom.x, linkingFrom.y)}
              className="edge-core draft"
            />
          )
        })()}
      </svg>
      {current?.edges.map((edge) => {
        const fromNode = current.nodes.find((n) => n.id === edge.from)
        const toNode = current.nodes.find((n) => n.id === edge.to)
        if (!fromNode || !toNode) return null
        const midX = (fromNode.x + NODE_WIDTH + toNode.x) / 2
        const midY = (fromNode.y + toNode.y + NODE_HEIGHT) / 2
        return (
          <div
            key={`mid-${edge.id}`}
            className="edge-midpoint"
            style={{ left: `${midX}px`, top: `${midY}px` }}
          >
            {edge.label && <span className="edge-branch-tag">{edge.label}</span>}
            <button
              className="edge-insert-btn"
              onClick={(e) => {
                e.stopPropagation()
                onInsertStep(edge.id)
              }}
              title="Insert step here"
            >
              <Plus size={12} strokeWidth={2.2} />
            </button>
          </div>
        )
      })}
      {current?.nodes.map((node) => {
        const Icon = KIND_ICONS[node.kind] ?? Zap
        const tint = KIND_TINTS[node.kind] ?? '#64D2FF'
        const isSelected = selectedNodeId === node.id
        const state: NodeRunState = node.disabled
          ? 'disabled'
          : runningState[node.id] ?? 'idle'

        return (
          <div
            key={node.id}
            className={`glass-node glass-material ${isSelected ? 'selected' : ''} state-${state}`}
            style={{ left: `${node.x}px`, top: `${node.y}px` }}
            onPointerDown={(e) => startNodeDrag(node, e)}
            onPointerMove={moveNodeDrag}
            onPointerUp={endNodeDrag}
          >
            <button
              className={`port-handle in ${linkingFrom && linkingFrom.nodeId !== node.id ? 'ready' : ''}`}
              onPointerUp={(e) => completeLinkOnNode(node.id, e)}
              title="Input port"
              aria-label="Connect input"
            />

            <span className="node-glyph" style={{ '--tint': tint } as CSSProperties}>
              <Icon size={17} strokeWidth={1.8} />
            </span>

            <div className="node-copy">
              <strong>{node.title}</strong>
              <small>{node.subtitle}</small>
            </div>

            <div className="node-meta-badge">
              {state === 'success' && <span className="badge-pill success"><Check size={11} strokeWidth={2.4} /></span>}
              {node.disabled && <span className="badge-pill muted">Off</span>}
            </div>
            <button
              className="port-handle out"
              onPointerDown={(e) => {
                e.stopPropagation()
                setLinkingFrom({
                  nodeId: node.id,
                  x: node.x + NODE_WIDTH + 24,
                  y: node.y + NODE_HEIGHT / 2,
                })
              }}
              title="Drag to connect to another step"
              aria-label="Drag output connection"
            />
            {isSelected && (
              <div
                className="node-floating-bar glass-material"
                onPointerDown={(e) => e.stopPropagation()}
              >
                <input
                  value={node.title}
                  onChange={(e) =>
                    updateCurrentWorkflow((flow) => ({
                      ...flow,
                      nodes: flow.nodes.map((n) =>
                        n.id === node.id ? { ...n, title: e.target.value } : n
                      ),
                    }))
                  }
                  aria-label="Step title"
                />
                <span className="bar-sep" />
                {node.kind === 'ai' && (
                  <button aria-label="Configure AI step" title="Configure AI step" onClick={() => {
                    onConfigureStep(node.id)
                  }}>
                    <Settings2 size={13} />
                  </button>
                )}
                <button
                  onClick={() =>
                    updateCurrentWorkflow((flow) => ({
                      ...flow,
                      nodes: flow.nodes.map((n) =>
                        n.id === node.id ? { ...n, disabled: !n.disabled } : n
                      ),
                    }))
                  }
                  title={node.disabled ? 'Enable step' : 'Pause step'}
                >
                  {node.disabled ? <Play size={12.5} /> : <Pause size={12.5} />}
                </button>
                <button
                  onClick={() => {
                    const cloneId = `node-${Date.now()}`
                    updateCurrentWorkflow((flow) => ({
                      ...flow,
                      nodes: [
                        ...flow.nodes,
                        { ...node, id: cloneId, x: node.x + 36, y: node.y + 92 },
                      ],
                    }))
                    setSelectedNodeId(cloneId)
                  }}
                  title="Duplicate step"
                >
                  <Copy size={12.5} />
                </button>
                <button
                  className="danger"
                  onClick={() => {
                    updateCurrentWorkflow((flow) => ({
                      ...flow,
                      nodes: flow.nodes.filter((n) => n.id !== node.id),
                      edges: flow.edges.filter(
                        (e) => e.from !== node.id && e.to !== node.id
                      ),
                    }))
                    setSelectedNodeId(null)
                  }}
                  title="Remove step"
                >
                  <Trash2 size={12.5} />
                </button>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

// © 2026 maciexw2 | Discord: maciexw2 | GitHub: https://github.com/maciexw2
