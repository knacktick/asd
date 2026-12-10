import { useEffect, useState } from 'react'
import { ScrollArea } from '@/components/ui/scroll-area'
import { fetchNotation, type NotationItem } from '@/lib/api'
import { ALL_MOVES, moveHint } from '@/lib/cube'

const FACE_COLORS: Record<string, string> = {
  R: '#e03131',
  L: '#f08c00',
  U: '#f8f9fa',
  D: '#ffd43b',
  F: '#2f9e44',
  B: '#1971c2',
}

interface NotationPanelProps {
  backendOk: boolean
  onPlay: (moves: string[], label: string) => void
}

export function NotationPanel({ backendOk, onPlay }: NotationPanelProps) {
  const [items, setItems] = useState<NotationItem[]>([])

  useEffect(() => {
    if (!backendOk) {
      setItems(ALL_MOVES.map((m) => ({ move: m, hint: moveHint(m) })))
      return
    }
    fetchNotation()
      .then(setItems)
      .catch(() => setItems(ALL_MOVES.map((m) => ({ move: m, hint: moveHint(m) }))))
  }, [backendOk])

  return (
    <div className="flex h-full flex-col">
      <p className="text-sm text-slate-400">
        The letters name the six faces: <span className="font-mono text-amber-300">'</span> means 90°
        counter-clockwise and <span className="font-mono text-amber-300">2</span> means 180°. Always
        judge clockwise by{' '}
        <span className="text-slate-200">looking straight at the face you are turning</span>. Click a
        card to try the move on the cube.
      </p>
      <ScrollArea className="mt-3 min-h-0 flex-1 -mr-3 pr-3">
        <div className="grid grid-cols-1 gap-1.5">
          {items.map((it) => (
            <button
              key={it.move}
              onClick={() => onPlay([it.move], `Move ${it.move}`)}
              className="flex items-center gap-3 rounded-lg border border-slate-800 bg-slate-900/40 px-3 py-2 text-left transition-colors hover:border-cyan-500/40 hover:bg-cyan-500/5"
            >
              <span
                className="size-3.5 rounded-sm border border-black/40"
                style={{ backgroundColor: FACE_COLORS[it.move[0]] }}
              />
              <span className="w-8 font-mono text-base font-semibold text-amber-300">{it.move}</span>
              <span className="flex-1 text-xs text-slate-400">{it.hint}</span>
            </button>
          ))}
        </div>
      </ScrollArea>
    </div>
  )
}
