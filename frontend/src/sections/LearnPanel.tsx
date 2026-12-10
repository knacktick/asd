import { useState } from 'react'
import { Play, ChevronRight, Lightbulb, GraduationCap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { cn } from '@/lib/utils'
import { parseFormula } from '@/lib/cube'
import type { Tier } from '@/lib/api'

interface LearnPanelProps {
  tiers: Tier[]
  backendOk: boolean
  onPlay: (moves: string[], label: string) => void
}

export function LearnPanel({ tiers, backendOk, onPlay }: LearnPanelProps) {
  const [tierId, setTierId] = useState('beginner')
  const [lessonId, setLessonId] = useState<string | null>(null)

  const tier = tiers.find((t) => t.id === tierId)
  const lesson = tier?.lessons.find((l) => l.id === lessonId) ?? null

  return (
    <div className="flex h-full flex-col">
      <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-800/60 p-1">
        {tiers.map((t) => (
          <button
            key={t.id}
            onClick={() => {
              setTierId(t.id)
              setLessonId(null)
            }}
            className={cn(
              'rounded-md px-2 py-1.5 text-sm transition-colors',
              t.id === tierId
                ? 'bg-cyan-500/20 text-cyan-300 font-medium'
                : 'text-slate-400 hover:text-slate-200',
            )}
          >
            {t.name}
          </button>
        ))}
      </div>
      {tier && <p className="mt-2 text-xs text-slate-500">{tier.desc}</p>}

      <ScrollArea className="mt-3 min-h-0 flex-1 -mr-3 pr-3">
        {!backendOk && (
          <p className="rounded-md bg-amber-500/10 p-3 text-xs text-amber-300">
            Backend offline - lessons cannot load. Start the Python backend (port 8765) first.
          </p>
        )}

        <div className="space-y-1.5">
          {tier?.lessons.map((l) => (
            <button
              key={l.id}
              onClick={() => setLessonId(lessonId === l.id ? null : l.id)}
              className={cn(
                'w-full rounded-lg border p-3 text-left transition-colors',
                lessonId === l.id
                  ? 'border-cyan-500/40 bg-cyan-500/10'
                  : 'border-slate-800 bg-slate-900/40 hover:border-slate-700',
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-200">{l.title}</span>
                <ChevronRight
                  className={cn(
                    'size-4 text-slate-500 transition-transform',
                    lessonId === l.id && 'rotate-90 text-cyan-400',
                  )}
                />
              </div>
              <p className="mt-0.5 text-xs text-slate-500">{l.summary}</p>
            </button>
          ))}
        </div>

        {lesson && (
          <div className="mt-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-medium text-cyan-300">
              <GraduationCap className="size-4" /> {lesson.title}
            </div>
            {lesson.steps.map((s, i) => {
              const moves = parseFormula(s.formula)
              return (
                <div key={i} className="rounded-lg border border-slate-800 bg-slate-900/40 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-200">
                      {i + 1}. {s.title}
                    </span>
                    {moves.length > 0 && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 border-cyan-500/40 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20"
                        onClick={() => onPlay(moves, s.title)}
                      >
                        <Play className="size-3.5" /> Play
                      </Button>
                    )}
                  </div>
                  {moves.length > 0 && (
                    <p className="mt-1.5 font-mono text-xs text-amber-300/90 break-all">{s.formula}</p>
                  )}
                  <p className="mt-1.5 flex gap-1.5 text-xs leading-relaxed text-slate-400">
                    <Lightbulb className="mt-0.5 size-3.5 shrink-0 text-amber-400" />
                    {s.hint}
                  </p>
                </div>
              )
            })}
          </div>
        )}
      </ScrollArea>
    </div>
  )
}
