import type { AiSettings } from './ollama'

export type NodeKind = 'webhook' | 'cron' | 'github' | 'http' | 'filter' | 'branch' | 'transform' | 'postgres' | 'slack' | 'mail' | 'shield' | 'doc' | 'text' | 'ai'
export type NodeRunState = 'idle' | 'success' | 'disabled'
export type SurfaceTheme = 'titanium' | 'obsidian' | 'pearl'

export type FlowNode = {
  id: string
  title: string
  subtitle: string
  kind: NodeKind
  x: number
  y: number
  disabled?: boolean
  ai?: AiSettings
}

export type FlowEdge = {
  id: string
  from: string
  to: string
  label?: string
}

export type WorkflowItem = {
  id: string
  name: string
  description: string
  active: boolean
  updatedAt: string
  nodes: FlowNode[]
  edges: FlowEdge[]
}

export type CanvasPoint = { x: number; y: number }
export type PendingConnection = CanvasPoint & { nodeId: string }
export type UpdateWorkflow = (updater: (flow: WorkflowItem) => WorkflowItem, markAsDirty?: boolean) => void

// © 2026 maciexw2 | Discord: maciexw2 | GitHub: https://github.com/maciexw2
