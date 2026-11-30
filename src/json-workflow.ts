import { DEFAULT_INSTRUCTIONS, DEFAULT_MODEL, generateJson, type AiSettings } from './ollama'

type JsonGraph = {
  nodes: { id: string; title: string; kind: string; disabled?: boolean; ai?: AiSettings }[]
  edges: { from: string; to: string }[]
}

function trimStrings(value: unknown): unknown {
  if (typeof value === 'string') return value.trim()
  if (Array.isArray(value)) return value.map(trimStrings)
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, trimStrings(item)]))
  }
  return value
}

export async function runJsonWorkflow(graph: JsonGraph, input: string, signal?: AbortSignal) {
  const nodes = new Map(graph.nodes.map((node) => [node.id, node]))
  const next = new Map<string, string>()
  const incoming = new Set<string>()
  for (const { from, to } of graph.edges) {
    if (!nodes.has(from) || !nodes.has(to) || next.has(from) || incoming.has(to)) {
      throw new Error('Connect the steps into one chain without branches.')
    }
    next.set(from, to)
    incoming.add(to)
  }

  const starts = graph.nodes.filter((node) => !incoming.has(node.id))
  if (starts.length !== 1 || !['doc', 'text'].includes(starts[0].kind) || starts[0].disabled) {
    throw new Error('Start with one enabled input step and connect all steps.')
  }

  const ordered: typeof graph.nodes = []
  const visited = new Set<string>()
  let id: string | undefined = starts[0].id
  while (id !== undefined && !visited.has(id)) {
    visited.add(id)
    ordered.push(nodes.get(id)!)
    id = next.get(id)
  }
  if (id !== undefined || visited.size !== nodes.size) {
    throw new Error('Connect all steps into one chain without loops.')
  }

  let value: unknown = input
  if (starts[0].kind === 'doc') {
    try {
      value = JSON.parse(input)
    } catch {
      throw new Error('Enter valid JSON before running the workflow.')
    }
  } else if (!input.trim()) {
    throw new Error('Enter a message before running the workflow.')
  }

  const steps = ordered.slice(1).filter((node) => !node.disabled)
  const unsupported = steps.find((node) => !['transform', 'filter', 'ai'].includes(node.kind))
  if (unsupported) throw new Error(`“${unsupported.title}” is unsupported in the local runner.`)

  const completed: string[] = [starts[0].id]
  for (const node of steps) {
    signal?.throwIfAborted()
    switch (node.kind) {
      case 'transform':
        value = trimStrings(value)
        break
      case 'filter':
        if (!Array.isArray(value)) throw new Error('Remove Empty Items requires a top-level JSON array.')
        value = value.filter((item) => item !== null && item !== '')
        break
      case 'ai':
        value = await generateJson(
          node.ai ?? { model: DEFAULT_MODEL, instructions: DEFAULT_INSTRUCTIONS },
          typeof value === 'string' ? value : JSON.stringify(value),
          signal,
        )
        break
    }
    completed.push(node.id)
  }
  return { output: JSON.stringify(value, null, 2), completed }
}

export function downloadJson(filename: string, content: string) {
  const url = URL.createObjectURL(new Blob([content + '\n'], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// © 2026 maciexw2 | Discord: maciexw2 | GitHub: https://github.com/maciexw2
