import { forwardRef, useImperativeHandle, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'

export interface CubeHandle {
  enqueue: (moves: string[]) => void
  reset: () => void
  isBusy: () => boolean
}

interface CubeModelProps {
  onCommit?: (token: string) => void
  onSolvedChange?: (solved: boolean) => void
}

type Axis = 'x' | 'y' | 'z'

interface Cubie {
  id: number
  home: THREE.Vector3
  pos: THREE.Vector3
}

interface ActiveAnim {
  token: string
  axis: Axis
  total: number
  t: number
  dur: number
}

const HALF_PI = Math.PI / 2
const TWO_PI = Math.PI * 2

const STICKER_COLORS: Record<string, string> = {
  px: '#e03131',
  nx: '#f08c00',
  py: '#f8f9fa',
  ny: '#ffd43b',
  pz: '#2f9e44',
  nz: '#1971c2',
}

const FACE_MAP: Record<string, [Axis, number]> = {
  R: ['x', 1],
  L: ['x', -1],
  U: ['y', 1],
  D: ['y', -1],
  F: ['z', 1],
  B: ['z', -1],
}

const ROT_MAP: Record<string, Axis> = { x: 'x', y: 'y', z: 'z' }

const SLICE_MAP: Record<string, [Axis, number]> = {
  M: ['x', 1],
  E: ['y', 1],
  S: ['z', -1],
}

interface MoveDef {
  axis: Axis
  layers: number[] | null
  total: number
}

function parseMove(token: string): MoveDef | null {
  const letter = token[0]
  if (!letter) return null
  const suffix = token.slice(1)
  const turns = suffix === '2' ? 2 : 1
  const prime = suffix === "'"
  const dir = prime ? -1 : 1

  if (letter === letter.toLowerCase() && ROT_MAP[letter]) {
    return { axis: ROT_MAP[letter], layers: null, total: -HALF_PI * dir * turns }
  }
  if (letter === letter.toLowerCase() && FACE_MAP[letter.toUpperCase()]) {
    const [axis, layer] = FACE_MAP[letter.toUpperCase()]
    return { axis, layers: [layer, 0], total: -layer * HALF_PI * dir * turns }
  }
  const slice = SLICE_MAP[letter]
  if (slice) {
    const [axis, sign] = slice
    return { axis, layers: [0], total: sign * HALF_PI * dir * turns }
  }
  const mapping = FACE_MAP[letter.toUpperCase()]
  if (!mapping) return null
  const [axis, layer] = mapping
  return { axis, layers: [layer], total: -layer * HALF_PI * dir * turns }
}

function easeInOutCubic(k: number): number { //make animation faster depending on typing speed
  return 0.7 * (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2) + 0.3 * k
}

function snapAngle(a: number): number {
  let r = Math.round(a / HALF_PI) * HALF_PI
  r = ((r % TWO_PI) + TWO_PI) % TWO_PI
  return r
}

function buildCubies(): Cubie[] {
  const list: Cubie[] = []
  let id = 0
  for (let x = -1; x <= 1; x++)
    for (let y = -1; y <= 1; y++)
      for (let z = -1; z <= 1; z++) {
        if (x === 0 && y === 0 && z === 0) continue
        const v = new THREE.Vector3(x, y, z)
        list.push({ id: id++, home: v.clone(), pos: v.clone() })
      }
  return list
}

function Sticker({ axis, sign, color }: { axis: Axis; sign: number; color: string }) {
  const t = 0.035
  const offset = 0.475 + t / 2 - 0.006
  const args: [number, number, number] = [0.8, 0.8, 0.8]
  const pos: [number, number, number] = [0, 0, 0]
  const idx = axis === 'x' ? 0 : axis === 'y' ? 1 : 2
  args[idx] = t
  pos[idx] = offset * sign
  return (
    <RoundedBox args={args} radius={0.02} smoothness={4} position={pos} castShadow>
      <meshPhysicalMaterial
        color={color}
        roughness={0.28}
        metalness={0}
        clearcoat={1}
        clearcoatRoughness={0.18}
      />
    </RoundedBox>
  )
}

function CubieMesh({ home }: { home: THREE.Vector3 }) {
  const stickers = useMemo(() => {
    const out: { key: string; axis: Axis; sign: number; color: string }[] = []
    const axes: Axis[] = ['x', 'y', 'z']
    for (const axis of axes) {
      const v = Math.round(home[axis])
      if (v !== 0) {
        const key = `${v > 0 ? 'p' : 'n'}${axis}`
        out.push({ key, axis, sign: v, color: STICKER_COLORS[key] })
      }
    }
    return out
  }, [home])

  return (
    <>
      <RoundedBox args={[0.95, 0.95, 0.95]} radius={0.07} smoothness={5} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#111116"
          roughness={0.65}
          metalness={0.1}
          clearcoat={0.5}
          clearcoatRoughness={0.3}
        />
      </RoundedBox>
      {stickers.map((s) => (
        <Sticker key={s.key} axis={s.axis} sign={s.sign} color={s.color} />
      ))}
    </>
  )
}

export const CubeModel = forwardRef<CubeHandle, CubeModelProps>(function CubeModel(
  { onCommit, onSolvedChange },
  ref,
) {
  const rootRef = useRef<THREE.Group>(null!)
  const pivotRef = useRef<THREE.Group>(null!)
  const cubies = useMemo(buildCubies, [])
  const groups = useRef(new Map<number, THREE.Group>())
  const byGroup = useRef(new Map<THREE.Group, Cubie>())
  const inpQueue = useRef<string[]>([])
  let inpSpd: number = 0;
  const anim = useRef<ActiveAnim | null>(null)

  const callbacks = useRef({ onCommit, onSolvedChange })
  callbacks.current = { onCommit, onSolvedChange }

  const euler = useMemo(() => new THREE.Euler(), [])

  function checkSolved(): boolean {
    const n = new THREE.Vector3()
    const homeN = new THREE.Vector3()
    for (const c of cubies) {
      if (!c.pos.equals(c.home)) return false
      const g = groups.current.get(c.id)
      if (!g) return false
      const axes: Axis[] = ['x', 'y', 'z']
      for (const axis of axes) {
        const sign = Math.round(c.home[axis])
        if (sign === 0) continue
        homeN.set(0, 0, 0)
        homeN[axis] = sign
        n.copy(homeN).applyQuaternion(g.quaternion)
        if (Math.abs(n[axis] - sign) > 1e-3) return false
      }
    }
    return true
  }

  function snapCubie(g: THREE.Group, c: Cubie) {
    g.position.set(
      Math.round(g.position.x),
      Math.round(g.position.y),
      Math.round(g.position.z),
    )
    euler.setFromQuaternion(g.quaternion, 'XYZ')
    euler.set(snapAngle(euler.x), snapAngle(euler.y), snapAngle(euler.z))
    g.quaternion.setFromEuler(euler)
    c.pos.copy(g.position)
  }

  function finishAnim() {
    const a = anim.current
    if (!a) return
    const pivot = pivotRef.current
    pivot.rotation[a.axis] = a.total
    pivot.updateMatrixWorld()
    const kids = [...pivot.children] as THREE.Group[]
    for (const kid of kids) {
      rootRef.current.attach(kid)
      const c = byGroup.current.get(kid)
      if (c) snapCubie(kid, c)
    }
    pivot.rotation.set(0, 0, 0)
    anim.current = null
    callbacks.current.onCommit?.(a.token)
    callbacks.current.onSolvedChange?.(checkSolved())
  }

  useFrame((_, delta) => {
    if (!anim.current) {
      const token = inpQueue.current.shift()
      if (!token) return
      const def = parseMove(token)
      if (!def) {
        callbacks.current.onCommit?.(token)
        return
      }
      const pivot = pivotRef.current
      pivot.rotation.set(0, 0, 0)
      pivot.updateMatrixWorld()
      for (const c of cubies) {
        if (def.layers === null || def.layers.includes(Math.round(c.pos[def.axis]))) {
          const g = groups.current.get(c.id)
          if (g) pivot.attach(g)
        }
      }
      anim.current = {
        token,
        axis: def.axis,
        total: def.total,
        t: 0,
        dur: Math.abs(def.total) > Math.PI ? 0.34 : 0.22,
      }
    }

    const a = anim.current
    a.t = Math.min(a.dur, a.t + delta + inpSpd) // scales spin speed by amt of inputs
    const k = easeInOutCubic(a.t / a.dur)
    pivotRef.current.rotation[a.axis] = a.total * k
    if (a.t >= a.dur) finishAnim()
  })

  useImperativeHandle(ref, () => ({
    enqueue(moves: string[]) {
      if (moves.length == 1 || inpQueue.current.length <= 2) {
        inpQueue.current.push(...moves)
      }
    },
    isBusy() {
      return inpQueue.current.length > 0 || anim.current !== null
    },
    reset() {
      inpQueue.current = []
      if (anim.current) {
        const pivot = pivotRef.current
        pivot.rotation[anim.current.axis] = anim.current.total
        pivot.updateMatrixWorld()
        const kids = [...pivot.children] as THREE.Group[]
        for (const kid of kids) rootRef.current.attach(kid)
        pivot.rotation.set(0, 0, 0)
        anim.current = null
      }
      for (const c of cubies) {
        c.pos.copy(c.home)
        const g = groups.current.get(c.id)
        if (g) {
          g.position.copy(c.home)
          g.quaternion.identity()
        }
      }
      callbacks.current.onSolvedChange?.(true)
    },
  }))

  return (
    <group ref={rootRef}>
      <group ref={pivotRef} />
      {cubies.map((c) => (
        <group
          key={c.id}
          position={c.home}
          ref={(g) => {
            if (g) {
              groups.current.set(c.id, g)
              byGroup.current.set(g, c)
            } else {
              const old = groups.current.get(c.id)
              if (old) byGroup.current.delete(old)
              groups.current.delete(c.id)
            }
          }}
        >
          <CubieMesh home={c.home} />
        </group>
      ))}
    </group>
  )
})
