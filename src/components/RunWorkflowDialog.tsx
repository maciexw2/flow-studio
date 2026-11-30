import { Copy, Download, Play, X } from 'lucide-react'
import type { RefObject } from 'react'
import { downloadJson } from '../json-workflow'

type Props = {
  runDialog: RefObject<HTMLDialogElement | null>
  workflowName: string
  hasTextInput: boolean
  input: string
  onInputChange: (input: string) => void
  onClose: () => void
  isRunning: boolean
  runWorkflow: () => void
  runError: string
  jsonOutput: string
  draftReply: string
  copyDraft: () => void
  copyStatus: string
  exportName: string
}

export function RunWorkflowDialog({
  runDialog,
  workflowName,
  hasTextInput,
  input,
  onInputChange,
  onClose,
  isRunning,
  runWorkflow,
  runError,
  jsonOutput,
  draftReply,
  copyDraft,
  copyStatus,
  exportName,
}: Props) {
  return (
    <dialog ref={runDialog} className="run-dialog" aria-labelledby="run-title" onClose={onClose}>
      <div className="run-heading">
        <h2 id="run-title">Run {workflowName || 'workflow'}</h2>
        <button className="glass-icon-btn" aria-label="Close" onClick={() => runDialog.current?.close()}><X size={16} /></button>
      </div>
      <label htmlFor="workflow-input">{hasTextInput ? 'Message' : 'Input JSON'}</label>
      <textarea id="workflow-input" value={input} disabled={isRunning} onChange={(event) => onInputChange(event.target.value)} />
      <button className="capsule-btn primary-glass" onClick={runWorkflow} disabled={isRunning}>
        <Play size={14} /> {isRunning ? 'Running…' : 'Run locally'}
      </button>
      {isRunning && <p role="status" className="run-error">Processing input locally…</p>}
      {runError && <p role="alert" className="run-error">{runError}</p>}
      {jsonOutput && (
        <>
          {draftReply && (
            <>
              <label htmlFor="draft-reply">Draft reply for review</label>
              <textarea id="draft-reply" readOnly value={draftReply} />
              <button className="capsule-btn" onClick={copyDraft}><Copy size={14} /> Copy draft</button>
              {copyStatus && <p role="status" className="run-error">{copyStatus}</p>}
            </>
          )}
          <label htmlFor="json-output">Output JSON</label>
          <textarea id="json-output" readOnly value={jsonOutput} />
          <button className="capsule-btn" onClick={() => downloadJson(`${exportName}.result.json`, jsonOutput)}>
            <Download size={14} /> Download result
          </button>
        </>
      )}
    </dialog>
  )
}

// © 2026 maciexw2 | Discord: maciexw2 | GitHub: https://github.com/maciexw2
