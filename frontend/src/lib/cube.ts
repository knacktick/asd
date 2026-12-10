export const FACE_INFO: Record<string, { name: string; view: string }> = {
  R: { name: 'Right face', view: 'as seen from the right' },
  L: { name: 'Left face', view: 'as seen from the left' },
  U: { name: 'Top face', view: 'as seen from above' },
  D: { name: 'Bottom face', view: 'as seen from below' },
  F: { name: 'Front face', view: 'as seen from the front' },
  B: { name: 'Back face', view: 'as seen from behind' },
}

export const ALL_MOVES: string[] = ['R', 'L', 'U', 'D', 'F', 'B'].flatMap((f) => [
  f,
  `${f}'`,
  `${f}2`,
])

const ROT_INFO: Record<string, string> = {
  x: 'Rotate the whole cube in the R direction',
  y: 'Rotate the whole cube in the U direction',
  z: 'Rotate the whole cube in the F direction',
}

const SLICE_INFO: Record<string, [string, string]> = {
  M: ['Middle slice between L and R', 'L'],
  E: ['Middle slice between U and D', 'D'],
  S: ['Middle slice between F and B', 'F'],
}

export function moveHint(token: string): string {
  const letter = token[0] ?? ''
  const suffix = token.slice(1)
  if (letter === letter.toLowerCase() && ROT_INFO[letter]) {
    const base = ROT_INFO[letter]
    if (suffix === '2') return `${base} 180°`
    if (suffix === "'") return `${base} 90° (counter-clockwise)`
    return `${base} 90°`
  }
  if (SLICE_INFO[letter]) {
    const [desc, refFace] = SLICE_INFO[letter]
    if (suffix === '2') return `${desc}, 180° (either direction)`
    if (suffix === "'") return `${desc}, 90° in the ${refFace}' direction (counter-clockwise)`
    return `${desc}, 90° in the ${refFace} direction`
  }
  if (letter === letter.toLowerCase() && FACE_INFO[letter.toUpperCase()]) {
    const info = FACE_INFO[letter.toUpperCase()]
    if (suffix === '2') return `Wide move: ${info.name.toLowerCase()} and the middle slice, 180° (either direction)`
    if (suffix === "'")
      return `Wide move: ${info.name.toLowerCase()} and the middle slice, 90° counter-clockwise (${info.view})`
    return `Wide move: ${info.name.toLowerCase()} and the middle slice, 90° clockwise (${info.view})`
  }
  const info = FACE_INFO[letter.toUpperCase()]
  if (!info) return token
  if (suffix === '2') return `${info.name}, 180° (either direction)`
  if (suffix === "'") return `${info.name}, 90° counter-clockwise (${info.view})`
  return `${info.name}, 90° clockwise (${info.view})`
}

export function parseFormula(formula: string): string[] {
  return formula.trim().split(/\s+/).filter(Boolean)
}

export function localScramble(length = 20): string[] {
  const faces = ['R', 'L', 'U', 'D', 'F', 'B']
  const suffixes = ['', '', "'", '2']
  const moves: string[] = []
  let last = ''
  while (moves.length < length) {
    const face = faces[Math.floor(Math.random() * faces.length)]
    if (face === last) continue
    moves.push(face + suffixes[Math.floor(Math.random() * suffixes.length)])
    last = face
  }
  return moves
}
