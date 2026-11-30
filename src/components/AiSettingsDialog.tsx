import { X } from 'lucide-react'
import type { RefObject } from 'react'
import type { AiSettings } from '../ollama'

type Props = {
  settingsDialog: RefObject<HTMLDialogElement | null>
  aiSettings: AiSettings
  updateAiSettings: (patch: Partial<AiSettings>) => void
}

export function AiSettingsDialog({
  settingsDialog,
  aiSettings,
  updateAiSettings,
}: Props) {
  return (
    <dialog ref={settingsDialog} className="run-dialog" aria-labelledby="ai-settings-title">
      <div className="run-heading">
        <h2 id="ai-settings-title">Configure AI step</h2>
        <button className="glass-icon-btn" aria-label="Close settings" onClick={() => settingsDialog.current?.close()}><X size={16} /></button>
      </div>
      <label htmlFor="ai-model">Ollama model</label>
      <input id="ai-model" className="ai-model-input" value={aiSettings.model} spellCheck={false}
        onChange={(event) => updateAiSettings({ model: event.target.value })} />
      <label htmlFor="ai-instructions">Instructions for JSON output</label>
      <textarea id="ai-instructions" value={aiSettings.instructions}
        onChange={(event) => updateAiSettings({ instructions: event.target.value })} />
      <button className="capsule-btn primary-glass" onClick={() => settingsDialog.current?.close()}>Done</button>
    </dialog>
  )
}

// © 2026 maciexw2 | Discord: maciexw2 | GitHub: https://github.com/maciexw2
