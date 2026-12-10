import { useCallback, useEffect, useRef, useState } from 'react'
import { GraduationCap, Wand2, BookOpen, PartyPopper, MousePointer2 } from 'lucide-react'
import { CubeScene } from '@/components/CubeScene'
import { MovePad } from '@/components/MovePad'
import { LearnPanel } from '@/sections/LearnPanel'
import { SolvePanel } from '@/sections/SolvePanel'
import { NotationPanel } from '@/sections/NotationPanel'
import { checkHealth, fetchLessons, fetchScramble, fetchSolution, type Tier } from '@/lib/api'
import { localScramble, moveHint } from '@/lib/cube'
import { cn } from '@/lib/utils'
import type { CubeHandle } from '@/components/CubeModel'

type Tab = 'learn' | 'solve' | 'notation'

const TABS: { id: Tab; name: string; icon: typeof GraduationCap }[] = [
  { id: 'learn', name: 'Learn', icon: GraduationCap },
  { id: 'solve', name: 'Solve', icon: Wand2 },
  { id: 'notation', name: 'Notation', icon: BookOpen },
]

export default function Home() {
  const cubeRef = useRef<CubeHandle | null>(null)
  const [tab, setTab] = useState<Tab>('learn')
  const [history, setHistory] = useState<string[]>([])
  const [lastMove, setLastMove] = useState<string | null>(null)
  const [solved, setSolved] = useState(true)
  const [tiers, setTiers] = useState<Tier[]>([])
  const [backendOk, setBackendOk] = useState(false)
  const [progInfo, setProgInfo] = useState<{ label: string; total: number; done: number } | null>(null)
  const historyRef = useRef<string[]>([])
  const solvedRef = useRef(true)

  useEffect(() => {
    checkHealth().then((ok) => {
      setBackendOk(ok)
      if (ok) fetchLessons().then(setTiers).catch(() => {})
    })
  }, [])

  const play = useCallback((moves: string[], label: string) => {
    if (moves.length === 0) return
    cubeRef.current?.enqueue(moves)
    setProgInfo({ label, total: moves.length, done: 0 })
  }, [])

  const handleCommit = useCallback((token: string) => {
    setHistory((h) => {
      const next = [...h, token]
      historyRef.current = next
      return next
    })
    setLastMove(token)
    setProgInfo((info) => {
      if (!info) return info
      const done = info.done + 1
      return done >= info.total ? null : { ...info, done }
    })
  }, [])

  const handleMove = useCallback(
    (move: string) => {
      setProgInfo(null)
      cubeRef.current?.enqueue([move])
    },
    [],
  )

  const handleScramble = useCallback(async () => {
    let moves: string[]
    if (backendOk) {
      moves = await fetchScramble(20).catch(() => localScramble(20))
    } else {
      moves = localScramble(20)
    }
    play(moves, 'Random scramble')
  }, [backendOk, play])

  const handleReset = useCallback(() => {
    cubeRef.current?.reset()
    setHistory([])
    historyRef.current = []
    setLastMove(null)
    setProgInfo(null)
  }, [])

  const handleSolvedChange = useCallback((s: boolean) => {
    solvedRef.current = s
    setSolved(s)
  }, [])

  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has('selftest')) return
    const w = window as unknown as { __selftest?: unknown }
    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
    ;(async () => {
      try {
        await sleep(2000)
        const scr = await fetchScramble(20)
        play(scr, 'Self-test scramble')
        while (cubeRef.current?.isBusy()) await sleep(300)
        await sleep(500)
        const afterScramble = historyRef.current.length
        const steps = await fetchSolution(historyRef.current)
        play(steps.map((s) => s.move), 'Self-test solution')
        while (cubeRef.current?.isBusy()) await sleep(300)
        await sleep(500)
        w.__selftest = {
          ok: solvedRef.current === true,
          scrambleSteps: afterScramble,
          solutionSteps: steps.length,
        }
      } catch (e) {
        w.__selftest = { ok: false, error: String(e) }
      }
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const target = e.target as HTMLElement
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return
      const face = e.key.toUpperCase()
      if (!['R', 'L', 'U', 'D', 'F', 'B'].includes(face)) return
      handleMove(face + (e.shiftKey ? "'" : ''))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [handleMove])

  return (
    <div className="flex h-screen flex-col bg-[#0b0e14] text-slate-200">
      <header className="flex h-14 shrink-0 items-center gap-6 border-b border-slate-800 px-5">
        <div className="flex items-center gap-2.5">
          <div className="grid size-8 grid-cols-3 gap-0.5">
            {['#e03131', '#ffd43b', '#2f9e44', '#f8f9fa', '#1971c2', '#f08c00', '#2f9e44', '#e03131', '#ffd43b'].map(
              (c, i) => (
                <span key={i} className="rounded-[2px]" style={{ backgroundColor: c }} />
              ),
            )}
          </div>
          <h1 className="text-base font-semibold tracking-wide">Cube Trainer</h1>
        </div>
        <nav className="flex gap-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 text-sm transition-colors',
                tab === t.id
                  ? 'bg-cyan-500/15 text-cyan-300'
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200',
              )}
            >
              <t.icon className="size-4" />
              {t.name}
            </button>
          ))}
        </nav>
        <div className="ml-auto text-xs text-slate-500">
          {backendOk ? 'Backend connected' : 'Backend offline (some features limited)'}
        </div>
      </header>

      <main className="flex min-h-0 flex-1 overflow-x-auto">
        <aside className="w-[340px] min-w-[340px] shrink-0 overflow-hidden border-r border-slate-800 p-4">
          {tab === 'learn' && <LearnPanel tiers={tiers} backendOk={backendOk} onPlay={play} />}
          {tab === 'solve' && <SolvePanel history={history} backendOk={backendOk} onPlay={play} />}
          {tab === 'notation' && <NotationPanel backendOk={backendOk} onPlay={play} />}
        </aside>

        <section className="relative min-w-[460px] flex-1">
          <CubeScene cubeRef={cubeRef} onCommit={handleCommit} onSolvedChange={handleSolvedChange} />
          <div className="pointer-events-none absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 bg-slate-900/70 px-3 py-1 text-xs text-slate-400">
            <MousePointer2 className="size-3" /> Drag to orbit · scroll to zoom
          </div>
          {solved && history.length > 0 && (
            <div className="absolute left-1/2 top-6 flex -translate-x-1/2 items-center gap-2 bg-emerald-500/15 px-4 py-2 text-sm text-emerald-300">
              <PartyPopper className="size-4" /> Nice work - the cube is solved!
            </div>
          )}
        </section>

        <aside className="flex w-80 shrink-0 flex-col gap-3 overflow-y-auto border-l border-slate-800 p-4">
          <div className="border border-slate-800 bg-slate-900/40 p-3">
            <div className="text-xs text-slate-500">Current state</div>
            <div className="mt-1 text-sm">
              {solved ? (
                <span className="text-emerald-300">Solved ✓</span>
              ) : (
                <span>
                  Moves made: <span className="font-mono text-cyan-300">{history.length}</span>
                </span>
              )}
            </div>
            {progInfo && (
              <div className="mt-1.5 text-xs text-slate-400">
                Playing "{progInfo.label}"
                <span className="font-mono text-cyan-300">
                  {' '}
                  {progInfo.done}/{progInfo.total}
                </span>
              </div>
            )}
          </div>

          <div className="border border-slate-800 bg-slate-900/40 p-3">
            <div className="text-xs text-slate-500">Last move</div>
            {lastMove ? (
              <div className="mt-1">
                <span className="font-mono text-xl font-semibold text-amber-300">{lastMove}</span>
                <p className="mt-1 text-sm text-slate-300">{moveHint(lastMove)}</p>
              </div>
            ) : (
              <p className="mt-1 text-sm text-slate-500">No moves yet - try the buttons below.</p>
            )}
          </div>

          <div className="border border-slate-800 bg-slate-900/40 mt-auto p-3">
            <div className="mb-2 text-xs text-slate-500">Move pad</div>
            <MovePad onMove={handleMove} onScramble={handleScramble} onReset={handleReset} />
          </div>
        </aside>
      </main>
    </div>
  )
}
