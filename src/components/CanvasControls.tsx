import { Maximize2, Minus, Plus } from 'lucide-react'
import type { Dispatch, SetStateAction } from 'react'

type Props = {
  zoom: number
  setZoom: Dispatch<SetStateAction<number>>
  fitView: () => void
}

export function CanvasControls({
  zoom,
  setZoom,
  fitView,
}: Props) {
  return (
    <div className="glass-dock glass-material">
      <button
        className="dock-btn"
        onClick={() => setZoom((z) => Math.max(55, z - 10))}
        title="Zoom out"
      >
        <Minus size={14} />
      </button>
      <span className="zoom-readout">{zoom}%</span>
      <button
        className="dock-btn"
        onClick={() => setZoom((z) => Math.min(150, z + 10))}
        title="Zoom in"
      >
        <Plus size={14} />
      </button>
      <span className="capsule-divider" />
      <button className="dock-btn" onClick={() => fitView()} title="Fit workflow in view">
        <Maximize2 size={13.5} />
      </button>
    </div>
  )
}

// © 2026 maciexw2 | Discord: maciexw2 | GitHub: https://github.com/maciexw2
