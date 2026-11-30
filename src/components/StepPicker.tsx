import { X } from 'lucide-react'
import type { CSSProperties } from 'react'
import { KIND_ICONS, NODE_CATALOG } from '../node-catalog'

type Props = {
  pickerOpen: { edgeId?: string }
  addNodeToCanvas: (template: (typeof NODE_CATALOG)[number]) => void
  onClose: () => void
}

export function StepPicker({
  pickerOpen,
  addNodeToCanvas,
  onClose,
}: Props) {
  return (
    <div className="glass-picker glass-material" onPointerDown={(e) => e.stopPropagation()}>
      <div className="picker-head">
        <span>{pickerOpen.edgeId ? 'Insert Step on Connection' : 'Add Step to Canvas'}</span>
        <button className="glass-icon-btn" onClick={() => onClose()}>
          <X size={13} />
        </button>
      </div>
      <div className="picker-grid">
        {NODE_CATALOG.map((item) => {
          const Icon = KIND_ICONS[item.kind]
          return (
            <button
              key={item.kind}
              className="picker-tile"
              onClick={() => addNodeToCanvas(item)}
            >
              <span
                className="node-glyph"
                style={{ '--tint': item.tint } as CSSProperties}
              >
                <Icon size={15} strokeWidth={1.8} />
              </span>
              <div>
                <strong>{item.title}</strong>
                <small>{item.category}</small>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

// © 2026 maciexw2 | Discord: maciexw2 | GitHub: https://github.com/maciexw2
