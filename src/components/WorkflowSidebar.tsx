import { Copy, MessageSquare, PanelLeftClose, Plus, Search, Trash2, Upload, X } from 'lucide-react'
import type { ChangeEvent, MouseEvent, RefObject } from 'react'
import type { SurfaceTheme, WorkflowItem } from '../workflow-types'

type Props = {
  sidebarOpen: boolean
  workflows: WorkflowItem[]
  filteredFlows: WorkflowItem[]
  currentId: string
  dirtyIds: Record<string, boolean>
  query: string
  setQuery: (query: string) => void
  theme: SurfaceTheme
  setTheme: (theme: SurfaceTheme) => void
  importError: string
  isImporting: boolean
  workflowFileInput: RefObject<HTMLInputElement | null>
  importWorkflow: (event: ChangeEvent<HTMLInputElement>) => void
  createNewWorkflow: () => void
  duplicateWorkflow: (flow: WorkflowItem, event: MouseEvent) => void
  deleteWorkflow: (id: string, event: MouseEvent) => void
  onHide: () => void
  onSelect: (id: string) => void
}

export function WorkflowSidebar({
  sidebarOpen,
  workflows,
  filteredFlows,
  currentId,
  dirtyIds,
  query,
  setQuery,
  theme,
  setTheme,
  importError,
  isImporting,
  workflowFileInput,
  importWorkflow,
  createNewWorkflow,
  duplicateWorkflow,
  deleteWorkflow,
  onHide,
  onSelect,
}: Props) {
  return (
    <aside className={`glass-sidebar glass-material ${sidebarOpen ? 'open' : 'closed'}`}>
      <div className="sidebar-header">
        <div className="brand-lockup">
          <span className="brand-droplet">
            <img src={`${import.meta.env.BASE_URL}justflow-logo.png`} width={32} height={32} alt="" />
          </span>
          <div>
            <strong>Flow Studio</strong>
            <span>{workflows.length} workflows</span>
          </div>
        </div>
        <button
          className="glass-icon-btn"
          onClick={onHide}
          title="Hide sidebar"
        >
          <PanelLeftClose size={15} />
        </button>
      </div>

      <div className="sidebar-controls">
        <label className="glass-search">
          <Search size={13.5} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter workflows…"
          />
          {query && (
            <button onClick={() => setQuery('')} aria-label="Clear filter">
              <X size={12} />
            </button>
          )}
        </label>
        <button className="glass-new-btn" onClick={createNewWorkflow} title="Create new workflow">
          <Plus size={15} strokeWidth={2} />
          <span>New</span>
        </button>
      </div>

      <button className="capsule-btn self-start mb-2" onClick={() => workflowFileInput.current?.click()} disabled={isImporting}>
        <Upload size={13} /> {isImporting ? 'Importing…' : 'Import workflow'}
      </button>
      <input ref={workflowFileInput} type="file" accept=".json,application/json" hidden onChange={importWorkflow} />
      {importError && <p role="alert" className="run-error">{importError}</p>}
      <div className="workflow-scroll-list">
        {filteredFlows.map((flow) => {
          const selected = flow.id === currentId
          const dirty = Boolean(dirtyIds[flow.id])
          return (
            <div
              key={flow.id}
              role="button"
              tabIndex={0}
              className={`workflow-row ${selected ? 'selected' : ''}`}
              onClick={() => onSelect(flow.id)}
              onKeyDown={(e) => {
                if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault()
                  onSelect(flow.id)
                }
              }}
            >
              <div className="workflow-row-top">
                <strong>{flow.name}</strong>
                {dirty && <span className="dirty-tag">Edited</span>}
              </div>
              <p>{flow.description}</p>
              <div className="workflow-row-meta">
                <span>{flow.nodes.length} steps</span>
                <span>·</span>
                <span>{flow.updatedAt}</span>
                <div className="row-hover-actions">
                  <button
                    onClick={(e) => duplicateWorkflow(flow, e)}
                    title="Duplicate workflow"
                    aria-label="Duplicate workflow"
                  >
                    <Copy size={12} />
                  </button>
                  {workflows.length > 1 && (
                    <button
                      onClick={(e) => deleteWorkflow(flow.id, e)}
                      title="Delete workflow"
                      aria-label="Delete workflow"
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          )
        })}
        {filteredFlows.length === 0 && (
          <div className="sidebar-empty">No matching workflows</div>
        )}
      </div>

      <div className="sidebar-footer">
        <span className="footer-caption">Finish</span>
        <div className="finish-segmented" role="group" aria-label="Backdrop finish">
          {(['titanium', 'obsidian', 'pearl'] as SurfaceTheme[]).map((item) => (
            <button
              key={item}
              className={theme === item ? 'active' : ''}
              onClick={() => setTheme(item)}
            >
              {item[0].toUpperCase() + item.slice(1)}
            </button>
          ))}
        </div>
      </div>
      <div className="project-footer">
        <a href="https://github.com/maciexw2" target="_blank" rel="noopener noreferrer">© 2026 maciexw2</a>
        <a className="capsule-btn" href="https://discord.gg/VdFFgnTJJ" target="_blank" rel="noopener noreferrer">
          <MessageSquare size={13} /> Support
        </a>
      </div>
    </aside>
  )
}

// © 2026 maciexw2 | Discord: maciexw2 | GitHub: https://github.com/maciexw2
