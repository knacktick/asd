import { Button } from '@/components/ui/button'
import { Shuffle, RotateCcw } from 'lucide-react'
import { ALL_MOVES } from '@/lib/cube'

interface MovePadProps {
  onMove: (move: string) => void
  onScramble: () => void
  onReset: () => void
  disabled?: boolean
}

export function MovePad({ onMove, onScramble, onReset, disabled }: MovePadProps) {
  return (
    <div className="space-y-3 mt-auto">
      <div className="grid grid-cols-6 gap-1.5">
        {ALL_MOVES.map((m) => (
          <Button
            key={m}
            variant="outline"
            size="sm"
            disabled={disabled}
            // className="h-9 px-0 font-mono text-sm bg-slate-800/60 border-slate-700 hover:bg-slate-700 hover:text-cyan-300"
            className="h-9 px-0 font-mono text-sm"
            onClick={() => onMove(m)}
          >
            {m}
          </Button>
        ))}
      </div>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={disabled}
          className="flex-1 bg-slate-800/60 border-slate-700 hover:bg-amber-500/20 hover:text-amber-300"
          onClick={onScramble}
        >
        <Shuffle className="size-4" /> Scramble
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={disabled}
          className="flex-1 bg-slate-800/60 border-slate-700 hover:bg-rose-500/20 hover:text-rose-300"
          onClick={onReset}
        >
          <RotateCcw className="size-4" /> Reset cube
        </Button>
      </div>
      <p className="text-xs text-slate-500">Keyboard works too: R L U D F B - hold Shift for counter-clockwise.</p>
    </div>
  )
}
