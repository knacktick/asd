import * as THREE from 'three'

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
      cubies.push({ g, home: new THREE.Vector3(x, y, z), pos: new THREE.Vector3(x, y, z) })
    }
root.updateMatrixWorld(true)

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
  pivot.updateMatrixWorld()
}

function isSolved() {
  const n = new THREE.Vector3()
  const homeN = new THREE.Vector3()
  for (const c of cubies) {
    if (!c.pos.equals(c.home)) return false
    for (const axis of ['x', 'y', 'z']) {
      const sign = Math.round(c.home[axis])
      if (sign === 0) continue
      homeN.set(0, 0, 0)
      homeN[axis] = sign
      n.copy(homeN).applyQuaternion(c.g.quaternion)
      if (Math.abs(n[axis] - sign) > 1e-3) return false
    }
  }
  return true
}

const tokens = [
  'R', "R'", 'R2', 'L', "L'", 'U', "U'", 'D', "D'", 'F', "F'", 'B', "B'",
  'x', "x'", 'y', "y'", 'z', "z'",
  'r', "r'", 'l', "l'", 'u', "u'", 'd', "d'", 'f', "f'", 'b', "b'",
  'M', "M'", 'M2', 'E', "E'", 'S', "S'",
]
let pass = 0
for (const t of tokens) {
  if (!parseMove(t)) { console.log(`FAIL: cannot parse ${t}`); continue }
  for (let i = 0; i < 4; i++) applyMove(t)
  if (isSolved()) pass++
  else console.log(`FAIL: ${t} x4 does not return to start`)
}
console.log(`Test 1: ${pass}/${tokens.length} passed`)

let pass2 = 0
const pairs = ['R', 'L', 'U', 'D', 'F', 'B', 'x', 'y', 'z', 'r', 'l', 'u', 'd', 'f', 'b', 'M', 'E', 'S']
for (const t of pairs) {
  applyMove(t)
  applyMove(t[0] + "'")
  if (isSolved()) pass2++
  else console.log(`FAIL: ${t} + ${t}' does not return to start`)
}
console.log(`Test 2: ${pass2}/${pairs.length} passed`)

import { execFileSync } from 'node:child_process'
const py = 'D:/job/CS HL/code/cube-trainer/.venv/Scripts/python.exe'
let pass3 = 0
for (let round = 1; round <= 5; round++) {
  const out = execFileSync(py, [
    '-c',
    `import sys, json; sys.path.insert(0, 'D:/job/CS HL/code/cube-trainer/backend')
from cube_logic import scramble, solve_stages
s = scramble(20)
stages = solve_stages(s)
print(json.dumps({'scramble': s, 'solution': [m for st in stages for m in st['moves']]}))`,
  ], { encoding: 'utf-8' })
  const { scramble: scr, solution: sol } = JSON.parse(out.trim().split('\n').pop())
  const bad = [...scr, ...sol].filter((t) => !parseMove(t))
  if (bad.length) console.log(`Round ${round}: unparseable moves: ${bad.join(' ')}`)
  for (const t of [...scr, ...sol]) applyMove(t)
  if (isSolved()) {
    pass3++
    console.log(`Round ${round}: solved after ${scr.length}+${sol.length} moves ✓`)
  } else {
    const badPos = cubies.filter((c) => !c.pos.equals(c.home)).length
    console.log(`Round ${round}: not solved ✗  ${badPos} cubies out of place`)
    for (const c of cubies) {
      c.pos.copy(c.home)
      c.g.position.copy(c.home)
      c.g.quaternion.identity()
    }
    root.updateMatrixWorld(true)
  }
}
console.log(`Test 3: ${pass3}/5 passed`)
