import { useEffect, useRef, useState } from 'react'
import { Wand2, Play, StepForward, CheckCircle2, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { cn } from '@/lib/utils'
import { fetchSolution, type SolveStep } from '@/lib/api'

interface SolvePanelProps {
  history: string[]
  backendOk: boolean
  onPlay: (moves: string[], label: string) => void
}

export function SolvePanel({ history, backendOk, onPlay }: SolvePanelProps) {
  const [steps, setSteps] = useState<SolveStep[] | null>(null)
  const [ptr, setPtr] = useState(0)
  const [active, setActive] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const prevCount = useRef(history.length)

  useEffect(() => {
    if (history.length === prevCount.current) return
    prevCount.current = history.length
    if (!active || !steps) return
    const n = ptr + 1
    setPtr(n)
    if (n >= steps.length) setActive(false)
  }, [history.length, active, steps, ptr])

  useEffect(() => {
    if (history.length === 0) {
      setSteps(null)
      setPtr(0)
      setActive(false)
      setError(null)
    }
  }, [history.length])

  async function handleSolve() {
    if (history.length === 0) {
      setSteps([])
      return
    }
    setLoading(true)
    setError(null)
    try {
      const s = await fetchSolution(history)
      setSteps(s)
      setPtr(0)
      setActive(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Solve failed')
    } finally {
      setLoading(false)
    }
  }

  function playAll() {
    if (!steps) return
    onPlay(steps.slice(ptr).map((s) => s.move), 'Solution playback')
    setActive(true)
  }

  function playOne() {
    if (!steps || ptr >= steps.length) return
    onPlay([steps[ptr].move], 'Solution playback')
    setActive(true)
  }

  return (
    <div className="flex h-full flex-col">
      <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-3 text-sm text-slate-300">
        The cube is <span className="font-mono text-cyan-300">{history.length}</span> moves away from solved.
        Scramble it or turn it a few times, then let the solver generate the solution.
      </div>

      <Button
        className="mt-3 bg-cyan-600 hover:bg-cyan-500 text-white"
        disabled={!backendOk || loading}
        onClick={handleSolve}
      >
        {loading ? <Loader2 className="size-4 animate-spin" /> : <Wand2 className="size-4" />}
        Generate solution
      </Button>

      {!backendOk && (
        <p className="mt-2 rounded-md bg-amber-500/10 p-2.5 text-xs text-amber-300">
          Backend offline - cannot solve. Start the Python backend (port 8765).
        </p>
      )}
      {error && <p className="mt-2 rounded-md bg-rose-500/10 p-2.5 text-xs text-rose-300">{error}</p>}

      {steps && steps.length === 0 && (
        <p className="mt-3 flex items-center gap-2 rounded-md bg-emerald-500/10 p-3 text-sm text-emerald-300">
          <CheckCircle2 className="size-4" /> The cube is already solved!
        </p>
      )}

      {steps && steps.length > 0 && (
        <>
          <div className="mt-3 flex items-center justify-between">
            <span className="text-sm text-slate-300">
              <span className="font-mono text-cyan-300">{steps.length}</span> moves total,{' '}
              <span className="font-mono text-cyan-300">{ptr}</span> done
            </span>
            <div className="flex gap-1.5">
              <Button
                size="sm"
                variant="outline"
                className="h-7 border-slate-700 bg-slate-800/60 hover:bg-slate-700"
                disabled={ptr >= steps.length}
                onClick={playOne}
              >
                <StepForward className="size-3.5" /> Step
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-7 border-cyan-500/40 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20"
                disabled={ptr >= steps.length}
                onClick={playAll}
              >
                <Play className="size-3.5" /> Play all
              </Button>
            </div>
          </div>

          <ScrollArea className="mt-2 min-h-0 flex-1 -mr-3 pr-3">
            <div className="space-y-1">
              {steps.map((s, i) => (
                <div key={i}>
                  {(i === 0 || steps[i - 1].stage !== s.stage) && (
                    <div className="mt-2 mb-1 text-xs font-medium text-violet-300">{s.stage}</div>
                  )}
                  <div
                    className={cn(
                      'flex items-center gap-2.5 rounded-md border px-2.5 py-1.5 text-xs',
                      i < ptr
                        ? 'border-emerald-500/20 bg-emerald-500/5 text-slate-500'
                        : i === ptr
                          ? 'border-cyan-500/40 bg-cyan-500/10 text-slate-200'
                          : 'border-slate-800 bg-slate-900/30 text-slate-400',
                    )}
                  >
                    <span className="w-5 text-right font-mono text-slate-600">{i + 1}</span>
                    <span className="w-8 font-mono text-sm font-semibold text-amber-300">{s.move}</span>
                    <span className="flex-1">{s.hint}</span>
                    {i < ptr && <CheckCircle2 className="size-3.5 text-emerald-500" />}
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </>
      )}
    </div>
  )
}
