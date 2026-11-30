import { Check, Download, PanelLeftOpen, Play, Plus, Save } from 'lucide-react'
import type { WorkflowItem } from '../workflow-types'

type Props = {
  sidebarOpen: boolean
  current: WorkflowItem
  isDirty: boolean
  saveFlash: boolean
  saveError: string
  saveAllWorkflows: () => void
  onShowSidebar: () => void
  onRename: (name: string) => void
  onAddStep: () => void
  onRun: () => void
  onExport: () => void
}

export function WorkflowToolbar({
  sidebarOpen,
  current,
  isDirty,
  saveFlash,
  saveError,
  saveAllWorkflows,
  onShowSidebar,
  onRename,
  onAddStep,
  onRun,
  onExport,
}: Props) {
  return (
    <header className={`glass-topbar ${sidebarOpen ? 'with-sidebar' : ''}`}>
      <div className="glass-capsule glass-material title-capsule">
        {!sidebarOpen && (
          <button
            className="glass-icon-btn"
            onClick={onShowSidebar}
            title="Show saved workflows"
          >
            <PanelLeftOpen size={15} />
          </button>
        )}
        <input
          className="workflow-title-input"
          value={current.name}
          onChange={(event) => onRename(event.target.value)}
          aria-label="Workflow name"
        />
      </div>

      <div className="glass-capsule glass-material actions-capsule">
        <span className={`save-state-pill ${isDirty ? 'dirty' : ''} ${saveFlash ? 'saved' : ''}`}>
          {saveError ? (
            <span role="alert" title={saveError}>Save failed</span>
          ) : saveFlash ? (
            <>
              <Check size={12} /> Saved
            </>
          ) : isDirty ? (
            <>
              <i className="unsaved-dot" /> Unsaved
            </>
          ) : (
            <>
              {current.updatedAt === 'Draft' ? 'Draft' : 'Local'}
            </>
          )}
        </span>

        <button
          className="capsule-btn"
          onClick={onAddStep}
        >
          <Plus size={14} />
          <span>Add Step</span>
        </button>

        <button className="capsule-btn" onClick={onExport}>
          <Download size={13.5} />
          <span>Export</span>
        </button>

        <button className="capsule-btn" onClick={saveAllWorkflows}>
          <Save size={13.5} />
          <span>Save</span>
        </button>

        <button className="capsule-btn primary-glass" onClick={onRun}>
          <Play size={13.5} />
          <span>Run</span>
        </button>
      </div>
    </header>
  )
}

// © 2026 maciexw2 | Discord: maciexw2 | GitHub: https://github.com/maciexw2
