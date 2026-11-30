import { Braces, Clock3, Database, FileText, Filter, FolderGit, Globe2, Mail, MessageSquare, Network, Sparkles, ShieldCheck, Webhook } from 'lucide-react'
import { DEFAULT_INSTRUCTIONS, DEFAULT_MODEL } from './ollama'
import type { NodeKind } from './workflow-types'

export const NODE_WIDTH = 228
export const NODE_HEIGHT = 72

export const NODE_CATALOG: Array<{
  kind: NodeKind
  title: string
  subtitle: string
  category: 'Trigger' | 'Logic' | 'Action' | 'Data'
  tint: string
}> = [
  { kind: 'text', title: 'Text Input', subtitle: 'Paste a message when running', category: 'Trigger', tint: '#FF9F0A' },
  { kind: 'ai', title: 'AI Prompt', subtitle: 'Generate structured JSON locally', category: 'Action', tint: '#BF5AF2' },
  { kind: 'doc', title: 'JSON Input', subtitle: 'Paste data in the Run panel', category: 'Trigger', tint: '#FF9F0A' },
  { kind: 'transform', title: 'Trim Strings', subtitle: 'Remove surrounding whitespace', category: 'Data', tint: '#64D2FF' },
  { kind: 'filter', title: 'Remove Empty Items', subtitle: 'Drop nulls and empty strings', category: 'Logic', tint: '#5E5CE6' },
]

export const DEFAULT_AI_SETTINGS = { model: DEFAULT_MODEL, instructions: DEFAULT_INSTRUCTIONS }

export const KIND_ICONS: Record<NodeKind, typeof Webhook> = {
  webhook: Webhook,
  cron: Clock3,
  github: FolderGit,
  http: Globe2,
  filter: Filter,
  branch: Network,
  transform: Braces,
  postgres: Database,
  slack: MessageSquare,
  mail: Mail,
  shield: ShieldCheck,
  doc: FileText,
  text: MessageSquare,
  ai: Sparkles,
}

export const KIND_TINTS: Partial<Record<NodeKind, string>> = Object.fromEntries(
  NODE_CATALOG.map((item) => [item.kind, item.tint])
) as Partial<Record<NodeKind, string>>

// © 2026 maciexw2 | Discord: maciexw2 | GitHub: https://github.com/maciexw2
