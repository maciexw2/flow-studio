import { DEFAULT_AI_SETTINGS, KIND_ICONS, NODE_CATALOG } from './node-catalog'
import type { WorkflowItem } from './workflow-types'

export const STORAGE_KEY = 'justflow-liquid-glass-v1'

export function parseWorkflowFile(text: string): WorkflowItem {
  const file = JSON.parse(text)
  const flow = file?.workflow
  if (file?.version !== 1 || typeof flow?.name !== 'string' || typeof flow.description !== 'string' ||
      !Array.isArray(flow.nodes) || !Array.isArray(flow.edges)) {
    throw new Error('Choose a version 1 Flow Studio workflow export.')
  }
  const ids = new Set<string>()
  for (const node of flow.nodes) {
    if (typeof node?.id !== 'string' || !node.id || ids.has(node.id) || typeof node.title !== 'string' ||
        typeof node.subtitle !== 'string' || !Object.prototype.hasOwnProperty.call(KIND_ICONS, node.kind) ||
        !Number.isFinite(node.x) || !Number.isFinite(node.y) ||
        (node.disabled !== undefined && typeof node.disabled !== 'boolean') ||
        (node.ai !== undefined && (typeof node.ai?.model !== 'string' || typeof node.ai?.instructions !== 'string'))) {
      throw new Error('This export contains an invalid step.')
    }
    ids.add(node.id)
  }
  const edgeIds = new Set<string>()
  for (const edge of flow.edges) {
    if (typeof edge?.id !== 'string' || edgeIds.has(edge.id) || !ids.has(edge.from) || !ids.has(edge.to) ||
        (edge.label !== undefined && typeof edge.label !== 'string')) {
      throw new Error('This export contains an invalid connection.')
    }
    edgeIds.add(edge.id)
  }
  return {
    id: crypto.randomUUID(), name: flow.name, description: flow.description, active: false,
    updatedAt: 'Imported', nodes: flow.nodes, edges: flow.edges,
  }
}

export function createAiWorkflow(id: string, name: string): WorkflowItem {
  return {
    id,
    name,
    description: 'Classify a support message and draft a reply',
    active: false,
    updatedAt: 'Draft',
    nodes: (['text', 'transform', 'ai'] as const).map((kind) => NODE_CATALOG.find((item) => item.kind === kind)!).map(({ kind, title, subtitle }, index) => ({
      id: `${id}-${kind}`, kind, title, subtitle, x: 110 + index * 310, y: 250,
      ai: kind === 'ai' ? DEFAULT_AI_SETTINGS : undefined,
    })),
    edges: [
      { id: `${id}-trim`, from: `${id}-text`, to: `${id}-transform` },
      { id: `${id}-prompt`, from: `${id}-transform`, to: `${id}-ai` },
    ],
  }
}

export const STARTER_WORKFLOWS = [createAiWorkflow('wf-ai-support-triage', 'AI Support Triage')]

export function loadInitialWorkflows(): WorkflowItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return STARTER_WORKFLOWS
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed) && parsed.length > 0 && Array.isArray(parsed[0].nodes)) {
      return parsed.some((flow: WorkflowItem) => flow.id === STARTER_WORKFLOWS[0].id || flow.nodes?.some((node) => node.kind === 'ai'))
        ? parsed
        : [...STARTER_WORKFLOWS, ...parsed]
    }
    return STARTER_WORKFLOWS
  } catch {
    return STARTER_WORKFLOWS
  }
}

// © 2026 maciexw2 | Discord: maciexw2 | GitHub: https://github.com/maciexw2
