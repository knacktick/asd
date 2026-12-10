export interface LessonStep {
  title: string
  formula: string
  hint: string
}

export interface Lesson {
  id: string
  title: string
  summary: string
  steps: LessonStep[]
}

export interface Tier {
  id: string
  name: string
  desc: string
  lessons: Lesson[]
}

export interface SolveStep {
  move: string
  hint: string
  stage: string
}

export interface NotationItem {
  move: string
  hint: string
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, init)
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`API ${path} failed: ${res.status} ${text}`)
  }
  return (await res.json()) as T
}

export async function checkHealth(): Promise<boolean> {
  try {
    const data = await request<{ ok: boolean }>('/api/health')
    return data.ok
  } catch {
    return false
  }
}

export async function fetchScramble(length = 20): Promise<string[]> {
  const data = await request<{ moves: string[] }>('/api/scramble', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ length }),
  })
  return data.moves
}

export async function fetchSolution(moves: string[]): Promise<SolveStep[]> {
  const data = await request<{ steps: SolveStep[] }>('/api/solve', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ moves }),
  })
  return data.steps
}

export async function fetchLessons(): Promise<Tier[]> {
  const data = await request<{ tiers: Tier[] }>('/api/lessons')
  return data.tiers
}

export async function fetchNotation(): Promise<NotationItem[]> {
  const data = await request<{ moves: NotationItem[] }>('/api/notation')
  return data.moves
}
