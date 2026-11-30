import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AiSettingsDialog } from './components/AiSettingsDialog'
import { CanvasControls } from './components/CanvasControls'
import { RunWorkflowDialog } from './components/RunWorkflowDialog'
import { StepPicker } from './components/StepPicker'
import { WorkflowCanvas } from './components/WorkflowCanvas'
import { WorkflowSidebar } from './components/WorkflowSidebar'
import { WorkflowToolbar } from './components/WorkflowToolbar'
import { downloadJson, runJsonWorkflow } from './json-workflow'
import { DEFAULT_AI_SETTINGS, NODE_CATALOG, NODE_HEIGHT, NODE_WIDTH } from './node-catalog'
import type { AiSettings } from './ollama'
import { createAiWorkflow, loadInitialWorkflows, parseWorkflowFile, STARTER_WORKFLOWS, STORAGE_KEY } from './workflow-storage'
import type { FlowNode, NodeRunState, PendingConnection, SurfaceTheme, WorkflowItem } from './workflow-types'

export default function App() {
  const [workflows, setWorkflows] = useState<WorkflowItem[]>(loadInitialWorkflows)
  const [currentId, setCurrentId] = useState<string>(() => loadInitialWorkflows()[0]?.id ?? STARTER_WORKFLOWS[0].id)
  const [query, setQuery] = useState('')
  const [importError, setImportError] = useState('')
  const [isImporting, setIsImporting] = useState(false)
  const workflowFileInput = useRef<HTMLInputElement>(null)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [theme, setTheme] = useState<SurfaceTheme>('titanium')
  const [zoom, setZoom] = useState(100)
  const [pan, setPan] = useState({ x: 310, y: 90 })
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [dirtyIds, setDirtyIds] = useState<Record<string, boolean>>({})
  const [saveFlash, setSaveFlash] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [pickerOpen, setPickerOpen] = useState<{ edgeId?: string } | null>(null)
  const [runningState, setRunningState] = useState<Record<string, NodeRunState>>({})
  const [jsonInput, setJsonInput] = useState('[\n  "  Ada  ",\n  null,\n  " ",\n  "Lin"\n]')
  const [textInput, setTextInput] = useState('Hi, I was charged twice for this month’s subscription. Could you help me check what happened?')
  const [isRunning, setIsRunning] = useState(false)
  const runRequest = useRef<AbortController | null>(null)
  const settingsDialog = useRef<HTMLDialogElement>(null)
  const [settingsNodeId, setSettingsNodeId] = useState<string | null>(null)
  const [jsonOutput, setJsonOutput] = useState('')
  const [copyStatus, setCopyStatus] = useState('')
  const [runError, setRunError] = useState('')
  const runDialog = useRef<HTMLDialogElement>(null)
  const [linkingFrom, setLinkingFrom] = useState<PendingConnection | null>(null)

  const stageRef = useRef<HTMLElement>(null)
  const dragNodeRef = useRef<{ id: string; startX: number; startY: number; origX: number; origY: number; moved: boolean } | null>(null)
  const panDragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null)

  const current = useMemo(
    () => workflows.find((item) => item.id === currentId) ?? workflows[0],
    [workflows, currentId]
  )

  const isDirty = Boolean(current && dirtyIds[current.id])

  const markDirty = useCallback((id: string) => {
    setDirtyIds((prev) => ({ ...prev, [id]: true }))
  }, [])

  const updateCurrentWorkflow = useCallback(
    (updater: (flow: WorkflowItem) => WorkflowItem, markAsDirty = true) => {
      setWorkflows((prev) =>
        prev.map((flow) => (flow.id === current.id ? updater(flow) : flow))
      )
      if (markAsDirty && current) {
        markDirty(current.id)
      }
    },
    [current, markDirty]
  )

  const saveAllWorkflows = useCallback(() => {
    const updated = workflows.map((flow) =>
      flow.id === current.id || dirtyIds[flow.id] ? { ...flow, updatedAt: 'Saved just now' } : flow
    )
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
    } catch {
      setSaveFlash(false)
      setSaveError('Could not save locally. Use Export to keep a copy.')
      return
    }
    setWorkflows(updated)
    setDirtyIds({})
    setSaveError('')
    setSaveFlash(true)
    window.setTimeout(() => setSaveFlash(false), 1400)
  }, [current.id, dirtyIds, workflows])

  const fitView = useCallback(
    (targetFlow?: WorkflowItem, sidebarVisible = sidebarOpen) => {
      const flow = targetFlow ?? current
      if (!flow || !stageRef.current || flow.nodes.length === 0) return
      const rect = stageRef.current.getBoundingClientRect()
      const leftInset = sidebarVisible ? 296 : 28
      const availW = Math.max(360, rect.width - leftInset - 40)
      const availH = Math.max(300, rect.height - 140)

      const minX = Math.min(...flow.nodes.map((n) => n.x))
      const maxX = Math.max(...flow.nodes.map((n) => n.x + NODE_WIDTH))
      const minY = Math.min(...flow.nodes.map((n) => n.y))
      const maxY = Math.max(...flow.nodes.map((n) => n.y + NODE_HEIGHT))

      const contentW = Math.max(1, maxX - minX)
      const contentH = Math.max(1, maxY - minY)
      const rawScale = Math.min(1.08, availW / (contentW + 80), availH / (contentH + 80))
      const clampedZoom = Math.round(Math.max(65, Math.min(115, rawScale * 100)))
      const scale = clampedZoom / 100

      const nextPanX = leftInset + (availW - contentW * scale) / 2 - minX * scale
      const nextPanY = 82 + (availH - contentH * scale) / 2 - minY * scale
      setZoom(clampedZoom)
      setPan({ x: Math.round(nextPanX), y: Math.round(nextPanY) })
    },
    [current, sidebarOpen]
  )

  useEffect(() => {
    fitView(current, sidebarOpen)
    setRunningState({})
  }, [currentId])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        saveAllWorkflows()
      }
      if (runDialog.current?.open || settingsDialog.current?.open) return
      if (event.key === 'Escape') {
        setPickerOpen(null)
        setSelectedNodeId(null)
        setLinkingFrom(null)
      }
      if ((event.key === 'Backspace' || event.key === 'Delete') && selectedNodeId) {
        const activeTag = document.activeElement?.tagName.toLowerCase()
        if (activeTag !== 'input' && activeTag !== 'textarea') {
          event.preventDefault()
          updateCurrentWorkflow((flow) => ({
            ...flow,
            nodes: flow.nodes.filter((n) => n.id !== selectedNodeId),
            edges: flow.edges.filter((e) => e.from !== selectedNodeId && e.to !== selectedNodeId),
          }))
          setSelectedNodeId(null)
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [saveAllWorkflows, selectedNodeId, updateCurrentWorkflow])

  const hasTextInput = current.nodes.some((node) => node.kind === 'text' && !node.disabled && !current.edges.some((edge) => edge.to === node.id))
  const settingsNode = current.nodes.find((node) => node.id === settingsNodeId)
  const aiSettings = settingsNode?.ai ?? DEFAULT_AI_SETTINGS

  const updateAiSettings = (patch: Partial<AiSettings>) => {
    updateCurrentWorkflow((flow) => ({
      ...flow,
      nodes: flow.nodes.map((node) =>
        node.id === settingsNodeId ? { ...node, ai: { ...aiSettings, ...patch } } : node
      ),
    }))
  }

  const runWorkflow = async () => {
    if (runRequest.current) return
    const request = new AbortController()
    runRequest.current = request
    setIsRunning(true)
    setJsonOutput('')
    setCopyStatus('')
    setRunError('')
    setRunningState({})
    try {
      const result = await runJsonWorkflow(current, hasTextInput ? textInput : jsonInput, request.signal)
      if (request.signal.aborted) return
      setJsonOutput(result.output)
      setRunningState(Object.fromEntries(result.completed.map((id) => [id, 'success'])))
    } catch (error) {
      if (!request.signal.aborted) {
        setRunError(error instanceof Error ? error.message : 'The workflow could not run.')
      }
    } finally {
      runRequest.current = null
      setIsRunning(false)
    }
  }

  const draftReply = useMemo(() => {
    if (!jsonOutput) return ''
    const result = JSON.parse(jsonOutput)
    return typeof result?.draft_reply === 'string' ? result.draft_reply.trim() : ''
  }, [jsonOutput])

  const copyDraft = async () => {
    try {
      await navigator.clipboard.writeText(draftReply)
      setCopyStatus('Draft copied.')
    } catch {
      setCopyStatus('Could not copy. You can select the draft or download the result.')
    }
  }

  const exportName = (current.name.trim() || 'workflow').replace(/[^\p{L}\p{N}_-]+/gu, '-')

  const createNewWorkflow = () => {
    const id = `wf-${Date.now()}`
    const fresh = createAiWorkflow(id, 'Untitled AI Workflow')
    const next = [fresh, ...workflows]
    setWorkflows(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
    }
    setCurrentId(id)
    setSelectedNodeId(null)
    setRunningState({})
  }

  const importWorkflow = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setImportError('')
    setIsImporting(true)
    try {
      const flow = parseWorkflowFile(await file.text())
      setWorkflows((previous) => [flow, ...previous])
      markDirty(flow.id)
      setCurrentId(flow.id)
      setSelectedNodeId(null)
      setPickerOpen(null)
      setQuery('')
    } catch (error) {
      setImportError(error instanceof Error && !(error instanceof SyntaxError) ? error.message : 'The file is not valid JSON.')
    } finally {
      setIsImporting(false)
    }
  }

  const duplicateWorkflow = (flow: WorkflowItem, event: React.MouseEvent) => {
    event.stopPropagation()
    const copyId = `wf-${Date.now()}`
    const copy: WorkflowItem = {
      ...flow,
      id: copyId,
      name: `${flow.name} Copy`,
      updatedAt: 'Saved just now',
      nodes: flow.nodes.map((n) => ({ ...n })),
      edges: flow.edges.map((e) => ({ ...e })),
    }
    const next = [copy, ...workflows]
    setWorkflows(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
    }
    setCurrentId(copyId)
  }

  const deleteWorkflow = (id: string, event: React.MouseEvent) => {
    event.stopPropagation()
    if (workflows.length <= 1) return
    const next = workflows.filter((item) => item.id !== id)
    setWorkflows(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
    }
    if (currentId === id) {
      setCurrentId(next[0].id)
    }
  }

  const addNodeToCanvas = (template: (typeof NODE_CATALOG)[number]) => {
    if (!current) return
    const newId = `node-${Date.now()}`
    if (pickerOpen?.edgeId) {
      const edge = current.edges.find((e) => e.id === pickerOpen.edgeId)
      const source = current.nodes.find((n) => n.id === edge?.from)
      const target = current.nodes.find((n) => n.id === edge?.to)
      if (edge && source && target) {
        const midX = Math.round((source.x + target.x) / 2)
        const midY = Math.round((source.y + target.y) / 2)
        const shouldShift = Math.abs(target.x - source.x) < 380
        updateCurrentWorkflow((flow) => ({
          ...flow,
          nodes: [
            ...flow.nodes.map((n) =>
              shouldShift && n.x >= target.x ? { ...n, x: n.x + 240 } : n
            ),
            {
              id: newId,
              title: template.title,
              subtitle: template.subtitle,
              kind: template.kind,
              ai: template.kind === 'ai' ? DEFAULT_AI_SETTINGS : undefined,
              x: shouldShift ? source.x + 290 : midX,
              y: midY,
            },
          ],
          edges: [
            ...flow.edges.filter((e) => e.id !== edge.id),
            { id: `e-${Date.now()}-a`, from: source.id, to: newId, label: edge.label },
            { id: `e-${Date.now()}-b`, from: newId, to: target.id },
          ],
        }))
        setSelectedNodeId(newId)
        setPickerOpen(null)
        return
      }
    }

    const anchor =
      current.nodes.find((n) => n.id === selectedNodeId) ??
      current.nodes[current.nodes.length - 1]
    const nextX = anchor ? anchor.x + 300 : 220
    const nextY = anchor ? anchor.y : 250
    updateCurrentWorkflow((flow) => ({
      ...flow,
      nodes: [
        ...flow.nodes,
        {
          id: newId,
          title: template.title,
          subtitle: template.subtitle,
          kind: template.kind,
          ai: template.kind === 'ai' ? DEFAULT_AI_SETTINGS : undefined,
          x: nextX,
          y: nextY,
        },
      ],
      edges: anchor
        ? [...flow.edges, { id: `e-${Date.now()}`, from: anchor.id, to: newId }]
        : flow.edges,
    }))
    setSelectedNodeId(newId)
    setPickerOpen(null)
  }

  const startNodeDrag = (node: FlowNode, event: React.PointerEvent) => {
    if ((event.target as HTMLElement).closest('.port-handle, .node-floating-bar, input, button')) return
    event.stopPropagation()
    setSelectedNodeId(node.id)
    dragNodeRef.current = {
      id: node.id,
      startX: event.clientX,
      startY: event.clientY,
      origX: node.x,
      origY: node.y,
      moved: false,
    }
    ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  }

  const moveNodeDrag = (event: React.PointerEvent) => {
    const drag = dragNodeRef.current
    if (!drag) return
    const scale = zoom / 100
    const dx = (event.clientX - drag.startX) / scale
    const dy = (event.clientY - drag.startY) / scale
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) drag.moved = true
    const nextX = Math.round((drag.origX + dx) / 4) * 4
    const nextY = Math.round((drag.origY + dy) / 4) * 4
    updateCurrentWorkflow(
      (flow) => ({
        ...flow,
        nodes: flow.nodes.map((n) => (n.id === drag.id ? { ...n, x: nextX, y: nextY } : n)),
      }),
      false
    )
  }

  const endNodeDrag = () => {
    if (dragNodeRef.current?.moved && current) {
      markDirty(current.id)
    }
    dragNodeRef.current = null
  }

  const startStagePan = (event: React.PointerEvent<HTMLElement>) => {
    if (
      (event.target as HTMLElement).closest(
        '.run-dialog, .glass-node, .glass-sidebar, .glass-topbar, .glass-dock, .glass-picker, .edge-insert-btn, .node-floating-bar'
      )
    ) {
      return
    }
    setSelectedNodeId(null)
    setPickerOpen(null)
    panDragRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      origX: pan.x,
      origY: pan.y,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const moveStagePointer = (event: React.PointerEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    event.currentTarget.style.setProperty('--cursor-x', `${event.clientX - rect.left}px`)
    event.currentTarget.style.setProperty('--cursor-y', `${event.clientY - rect.top}px`)

    if (linkingFrom) {
      const scale = zoom / 100
      const worldX = (event.clientX - rect.left - pan.x) / scale
      const worldY = (event.clientY - rect.top - pan.y) / scale
      setLinkingFrom((prev) => (prev ? { ...prev, x: worldX, y: worldY } : null))
      return
    }

    if (!panDragRef.current) return
    setPan({
      x: panDragRef.current.origX + (event.clientX - panDragRef.current.startX),
      y: panDragRef.current.origY + (event.clientY - panDragRef.current.startY),
    })
  }

  const endStagePointer = () => {
    panDragRef.current = null
    setLinkingFrom(null)
  }

  const completeLinkOnNode = (targetId: string, event: React.PointerEvent) => {
    event.stopPropagation()
    if (!linkingFrom || linkingFrom.nodeId === targetId) {
      setLinkingFrom(null)
      return
    }
    const fromId = linkingFrom.nodeId
    updateCurrentWorkflow((flow) => {
      const exists = flow.edges.some((e) => e.from === fromId && e.to === targetId)
      if (exists) return flow
      return {
        ...flow,
        edges: [...flow.edges, { id: `e-${Date.now()}`, from: fromId, to: targetId }],
      }
    })
    setLinkingFrom(null)
  }

  const selectedNode = current?.nodes.find((n) => n.id === selectedNodeId) ?? null
  const filteredFlows = workflows.filter(
    (flow) =>
      flow.name.toLowerCase().includes(query.toLowerCase()) ||
      flow.description.toLowerCase().includes(query.toLowerCase())
  )

  return (
    <main
      ref={stageRef}
      className={`liquid-stage theme-${theme}`}
      onPointerDown={startStagePan}
      onPointerMove={moveStagePointer}
      onPointerUp={endStagePointer}
      onWheel={(event) => {
        if (runDialog.current?.open || settingsDialog.current?.open) return
        if (event.ctrlKey || event.metaKey) {
          event.preventDefault()
          setZoom((z) => Math.max(55, Math.min(150, z - Math.sign(event.deltaY) * 8)))
        } else if (!(event.target as HTMLElement).closest('.glass-sidebar, .glass-picker')) {
          setPan((p) => ({ x: p.x - event.deltaX * 0.65, y: p.y - event.deltaY * 0.65 }))
        }
      }}
    >
      <svg className="sr-only-svg" aria-hidden="true">
        <defs>
          <linearGradient id="cable-base" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="var(--cable-start)" />
            <stop offset="50%" stopColor="var(--cable-mid)" />
            <stop offset="100%" stopColor="var(--cable-end)" />
          </linearGradient>
          <linearGradient id="cable-live" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#64D2FF" />
            <stop offset="50%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#5AC8FA" />
          </linearGradient>
        </defs>
      </svg>

      <div className="ambient-backdrop" aria-hidden="true">
        <div className="ambient-field field-a" />
        <div className="ambient-field field-b" />
        <div className="ambient-field field-c" />
      </div>

      <div
        className="canvas-grid-layer"
        style={{
          backgroundPosition: `${pan.x}px ${pan.y}px`,
          backgroundSize: `${24 * (zoom / 100)}px ${24 * (zoom / 100)}px`,
        }}
      />
      <WorkflowSidebar
        sidebarOpen={sidebarOpen}
        workflows={workflows}
        filteredFlows={filteredFlows}
        currentId={current.id}
        dirtyIds={dirtyIds}
        query={query}
        setQuery={setQuery}
        theme={theme}
        setTheme={setTheme}
        importError={importError}
        isImporting={isImporting}
        workflowFileInput={workflowFileInput}
        importWorkflow={importWorkflow}
        createNewWorkflow={createNewWorkflow}
        duplicateWorkflow={duplicateWorkflow}
        deleteWorkflow={deleteWorkflow}
        onHide={() => {
          setSidebarOpen(false)
          window.setTimeout(() => fitView(current, false), 40)
        }}
        onSelect={(id) => {
          setRunningState({})
          setSelectedNodeId(null)
          setPickerOpen(null)
          setCurrentId(id)
        }}
      />
      <WorkflowToolbar
        sidebarOpen={sidebarOpen}
        current={current}
        isDirty={isDirty}
        saveFlash={saveFlash}
        saveError={saveError}
        saveAllWorkflows={saveAllWorkflows}
        onShowSidebar={() => {
          setSidebarOpen(true)
          window.setTimeout(() => fitView(current, true), 40)
        }}
        onRename={(name) => updateCurrentWorkflow((flow) => ({ ...flow, name }))}
        onAddStep={() => setPickerOpen(pickerOpen ? null : {})}
        onRun={() => {
          setJsonOutput('')
          setCopyStatus('')
          setRunError('')
          runDialog.current?.showModal()
        }}
        onExport={() => downloadJson(
          `${exportName}.workflow.json`,
          JSON.stringify({ version: 1, workflow: current }, null, 2),
        )}
      />
      {pickerOpen && (
        <StepPicker pickerOpen={pickerOpen} addNodeToCanvas={addNodeToCanvas} onClose={() => setPickerOpen(null)} />
      )}
      <WorkflowCanvas
        current={current}
        pan={pan}
        zoom={zoom}
        runningState={runningState}
        linkingFrom={linkingFrom}
        selectedNodeId={selectedNodeId}
        setSelectedNodeId={setSelectedNodeId}
        setLinkingFrom={setLinkingFrom}
        startNodeDrag={startNodeDrag}
        moveNodeDrag={moveNodeDrag}
        endNodeDrag={endNodeDrag}
        completeLinkOnNode={completeLinkOnNode}
        updateCurrentWorkflow={updateCurrentWorkflow}
        onInsertStep={(edgeId) => setPickerOpen({ edgeId })}
        onConfigureStep={(id) => {
          setSettingsNodeId(id)
          settingsDialog.current?.showModal()
        }}
      />
      <CanvasControls zoom={zoom} setZoom={setZoom} fitView={fitView} />
      <RunWorkflowDialog
        runDialog={runDialog}
        workflowName={current.name}
        hasTextInput={hasTextInput}
        input={hasTextInput ? textInput : jsonInput}
        onInputChange={(input) => {
          const setInput = hasTextInput ? setTextInput : setJsonInput
          setInput(input)
          setJsonOutput('')
          setCopyStatus('')
          setRunError('')
        }}
        onClose={() => runRequest.current?.abort()}
        isRunning={isRunning}
        runWorkflow={runWorkflow}
        runError={runError}
        jsonOutput={jsonOutput}
        draftReply={draftReply}
        copyDraft={copyDraft}
        copyStatus={copyStatus}
        exportName={exportName}
      />
      <AiSettingsDialog settingsDialog={settingsDialog} aiSettings={aiSettings} updateAiSettings={updateAiSettings} />
    </main>
  )
}

// © 2026 maciexw2 | Discord: maciexw2 | GitHub: https://github.com/maciexw2
