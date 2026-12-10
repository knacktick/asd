import * as THREE from 'three'
import { readFileSync } from 'node:fs'

const HALF_PI = Math.PI / 2
const TWO_PI = Math.PI * 2

const FACE_MAP = { R: ['x', 1], L: ['x', -1], U: ['y', 1], D: ['y', -1], F: ['z', 1], B: ['z', -1] }
const ROT_MAP = { x: 'x', y: 'y', z: 'z' }
const SLICE_MAP = { M: ['x', 1], E: ['y', 1], S: ['z', -1] }

function parseMove(token) {
  const letter = token[0]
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

function snapAngle(a) {
  let r = Math.round(a / HALF_PI) * HALF_PI
  return ((r % TWO_PI) + TWO_PI) % TWO_PI
}

const { root, pivot, cubies } = (() => {
  const root = new THREE.Group()
  const pivot = new THREE.Group()
  root.add(pivot)
  const cubies = []
  for (let x = -1; x <= 1; x++)
    for (let y = -1; y <= 1; y++)
      for (let z = -1; z <= 1; z++) {
        if (!x && !y && !z) continue
        const g = new THREE.Group()
        g.position.set(x, y, z)
        root.add(g)
        const home = new THREE.Vector3(x, y, z)
        const stickers = []
        const map = { px: 'orange', nx: 'red', py: 'yellow', ny: 'white', pz: 'green', nz: 'blue' }
        for (const [axis, v] of [['x', x], ['y', y], ['z', z]]) {
          if (v !== 0) {
            const key = (v > 0 ? 'p' : 'n') + axis
            const normal = new THREE.Vector3()
            normal[axis] = v
            stickers.push({ normal, colour: map[key] })
          }
        }
        cubies.push({ g, home, pos: home.clone(), stickers })
      }
  root.updateMatrixWorld(true)
  return { root, pivot, cubies }
})()

const euler = new THREE.Euler()
function applyMove(token) {
  const def = parseMove(token)
  pivot.rotation.set(0, 0, 0)
  pivot.updateMatrixWorld()
  for (const c of cubies) {
    if (def.layers === null || def.layers.includes(Math.round(c.pos[def.axis]))) pivot.attach(c.g)
  }
  pivot.rotation[def.axis] = def.total
  pivot.updateMatrixWorld()
  for (const kid of [...pivot.children]) {
    root.attach(kid)
    kid.position.set(Math.round(kid.position.x), Math.round(kid.position.y), Math.round(kid.position.z))
    euler.setFromQuaternion(kid.quaternion, 'XYZ')
    euler.set(snapAngle(euler.x), snapAngle(euler.y), snapAngle(euler.z))
    kid.quaternion.setFromEuler(euler)
    const c = cubies.find((k) => k.g === kid)
    c.pos.copy(kid.position)
  }
  pivot.rotation.set(0, 0, 0)
  pivot.updateMatrixWorld(true)
}

const FACE_LETTER = { x: { 1: 'R', '-1': 'L' }, y: { 1: 'U', '-1': 'D' }, z: { 1: 'F', '-1': 'B' } }
function vecToFaces(v) {
  const out = []
  if (v.x) out.push(FACE_LETTER.x[v.x])
  if (v.y) out.push(FACE_LETTER.y[v.y])
  if (v.z) out.push(FACE_LETTER.z[v.z])
  return out.sort().join('')
}

function engineState() {
  const out = {}
  const tmp = new THREE.Vector3()
  for (const c of cubies) {
    const loc = vecToFaces(c.pos)
    const fac = {}
    for (const s of c.stickers) {
      tmp.copy(s.normal).applyQuaternion(c.g.quaternion)
      const r = new THREE.Vector3(Math.round(tmp.x), Math.round(tmp.y), Math.round(tmp.z))
      fac[vecToFaces(r)] = s.colour
    }
    out[loc] = fac
  }
  return out
}

import { execFileSync } from 'node:child_process'
const py = 'D:/job/CS HL/code/cube-trainer/.venv/Scripts/python.exe'

function genTrace() {
  const out = execFileSync(py, [
    '-c',
    `import pycuber as pc, json, sys
sys.path.insert(0, 'D:/job/CS HL/code/cube-trainer/backend')
from cube_logic import scramble, solve_stages
def dump(c):
    return {''.join(sorted(str(p.location))): {str(k): str(v.colour) for k, v in p.facings.items()} for p in c.children}
scr = scramble(20)
sol = [m for st in solve_stages(scr) for m in st['moves']]
seq = scr + sol
c = pc.Cube()
steps = []
for t in seq:
    c(pc.Formula(t))
    steps.append({'token': t, 'state': dump(c)})
print(json.dumps({'seq': seq, 'steps': steps}))`,
  ], { encoding: 'utf-8', maxBuffer: 64 * 1024 * 1024 })
  return JSON.parse(out.trim().split('\n').pop())
}

for (let round = 1; round <= 10; round++) {
  const trace = genTrace()
  for (const c of cubies) {
    c.pos.copy(c.home)
    c.g.position.copy(c.home)
    c.g.quaternion.identity()
  }
  root.updateMatrixWorld(true)

  let diverged = false
  for (let i = 0; i < trace.steps.length; i++) {
    const { token, state } = trace.steps[i]
    applyMove(token)
    const got = engineState()
    let bad = null
    for (const [loc, fac] of Object.entries(state)) {
      if (JSON.stringify(got[loc]) !== JSON.stringify(fac)) { bad = loc; break }
    }
    if (bad) {
      console.log(`Round ${round}, step ${i + 1} (${token}) diverged at position ${bad}:`)
      console.log('  prefix:  ', trace.seq.slice(Math.max(0, i - 6), i + 1).join(' '))
      console.log('  engine:  ', JSON.stringify(got[bad]))
      console.log('  pycuber:', JSON.stringify(state[bad]))
      diverged = true
      break
    }
  }
  if (!diverged) console.log(`Round ${round}: all ${trace.steps.length} steps match ✓`)
}
