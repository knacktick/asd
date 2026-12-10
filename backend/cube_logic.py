from __future__ import annotations

import contextlib
import io
import random
from typing import Dict, List

import pycuber as pc
from pycuber.solver.cfop import CrossSolver, F2LSolver, OLLSolver, PLLSolver

FACES = ["R", "L", "U", "D", "F", "B"]

# Face name and viewing direction used to build the move hints
FACE_INFO = {
    "R": ("Right face", "as seen from the right"),
    "L": ("Left face", "as seen from the left"),
    "U": ("Top face", "as seen from above"),
    "D": ("Bottom face", "as seen from below"),
    "F": ("Front face", "as seen from the front"),
    "B": ("Back face", "as seen from behind"),
}

# Whole-cube rotation (x/y/z) hints: the direction matches R/U/F
ROT_INFO = {
    "x": "Rotate the whole cube in the R direction",
    "y": "Rotate the whole cube in the U direction",
    "z": "Rotate the whole cube in the F direction",
}

ROT_CYCLES = {
    "y": ["F", "L", "B", "R"],
    "x": ["F", "U", "B", "D"],
    "z": ["U", "R", "D", "L"],
}


def _apply_rot(mapping: Dict[str, str], token: str) -> Dict[str, str]:
    face = token[0].lower()
    suffix = token[1:]
    cycle = ROT_CYCLES[face]
    times = 3 if suffix == "'" else 2 if suffix == "2" else 1
    for _ in range(times):
        mapping = {**mapping, **{cycle[(i + 1) % 4]: mapping[cycle[i]] for i in range(4)}}
    return mapping


def _rotation_table() -> Dict[tuple, List[str]]:
    identity = {f: f for f in "ULFRBD"}
    start = tuple(sorted(identity.items()))
    table = {start: []}
    queue = [identity]
    while queue:
        cur = queue.pop(0)
        cur_key = tuple(sorted(cur.items()))
        for tok in ["x", "y", "z"]:
            nxt = _apply_rot(cur, tok)
            key = tuple(sorted(nxt.items()))
            if key not in table:
                table[key] = table[cur_key] + [tok]
                queue.append(nxt)
    return table


_ROT_TABLE = _rotation_table()


def _compensating_rotation(cube: pc.Cube) -> List[str]:
    home = {face: str(pc.Cube()[face].colour) for face in "ULFRBD"}
    current = {face: str(cube[face].colour) for face in "ULFRBD"}
    mapping = {
        face: next(f for f, colour in home.items() if colour == current[face])
        for face in "ULFRBD"
    }
    inverse = tuple(sorted((v, k) for k, v in mapping.items()))
    return list(_ROT_TABLE[inverse])


def parse_move(token: str):
    token = token.strip()
    face = token[0].upper()
    suffix = token[1:] if len(token) > 1 else ""
    return face, suffix


# Middle-slice turns: (description, reference face)
SLICE_INFO = {
    "M": ("Middle slice between L and R", "L"),
    "E": ("Middle slice between U and D", "D"),
    "S": ("Middle slice between F and B", "F"),
}


def move_hint(token: str) -> str:
    """Build an English hint for a single move."""
    token = token.strip()
    if not token:
        return token
    letter, suffix = token[0], token[1:]
    # Whole-cube rotation x/y/z
    if letter.islower() and letter in ROT_INFO:
        base = ROT_INFO[letter]
        if suffix == "2":
            return f"{base} 180°"
        if suffix == "'":
            return f"{base} 90° (counter-clockwise)"
        return f"{base} 90°"
    # Middle-slice turns M/E/S
    if letter in SLICE_INFO:
        desc, ref = SLICE_INFO[letter]
        if suffix == "2":
            return f"{desc}, 180° (either direction)"
        if suffix == "'":
            return f"{desc}, 90° in the {ref}' direction (counter-clockwise)"
        return f"{desc}, 90° in the {ref} direction"
    # Wide turns r/l/u/d/f/b: outer face + middle slice together
    if letter.islower() and letter.upper() in FACE_INFO:
        name, view = FACE_INFO[letter.upper()]
        if suffix == "2":
            return f"Wide move: {name.lower()} and the middle slice, 180° (either direction)"
        if suffix == "'":
            return f"Wide move: {name.lower()} and the middle slice, 90° counter-clockwise ({view})"
        return f"Wide move: {name.lower()} and the middle slice, 90° clockwise ({view})"
    # Standard face turn
    face, suffix = parse_move(token)
    name, view = FACE_INFO[face]
    if suffix == "2":
        return f"{name}, 180° (either direction)"
    if suffix == "'":
        return f"{name}, 90° counter-clockwise ({view})"
    return f"{name}, 90° clockwise ({view})"


def apply_moves(moves: List[str]) -> pc.Cube:
    cube = pc.Cube()
    if moves:
        cube(pc.Formula(" ".join(moves)))
    return cube


def solve_stages(history: List[str]) -> List[Dict]:
    cube = apply_moves(history)

    def _is_solved(c: pc.Cube) -> bool:
        return all(
            len({sq.colour for row in c.get_face(f) for sq in row}) == 1
            for f in "ULFRBD"
        )

    if _is_solved(cube):
        return []

    with contextlib.redirect_stdout(io.StringIO()):
        stages: List[Dict] = []

        cross = CrossSolver(cube).solve()
        if str(cross):
            stages.append({"name": "Cross (bottom cross)", "moves": str(cross).split()})

        for pair, formula in F2LSolver(cube).solve():
            if str(formula):
                stages.append({"name": f"F2L pair insertion ({pair})", "moves": str(formula).split()})

        oll = OLLSolver(cube).solve()
        if str(oll):
            stages.append({"name": "OLL (orient last layer)", "moves": str(oll).split()})

        pll = PLLSolver(cube).solve()
        if str(pll):
            stages.append({"name": "PLL (permute last layer)", "moves": str(pll).split()})

    comp = _compensating_rotation(cube)
    if comp:
        stages.append({"name": "Cube orientation reset", "moves": comp})

    check = apply_moves(history + [m for s in stages for m in s["moves"]])
    if str(check) != str(pc.Cube()):
        raise ValueError("Solver could not restore this state")
    return stages


def scramble(length: int = 20) -> List[str]:
    moves: List[str] = []
    last_face = ""
    while len(moves) < length:
        face = random.choice(FACES)
        if face == last_face:
            continue
        suffix = random.choice(["", "", "'", "2"])
        moves.append(face + suffix)
        last_face = face
    return moves
