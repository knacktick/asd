from __future__ import annotations

import sys
from pathlib import Path
from typing import List

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

sys.path.insert(0, str(Path(__file__).resolve().parent))

from cube_logic import move_hint, scramble as gen_scramble, solve_stages
from lessons import get_notation, get_tiers

app = FastAPI(title="Cube Trainer API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

class SolveRequest(BaseModel):
    moves: List[str] = Field(default_factory=list)

class ScrambleRequest(BaseModel):
    length: int = Field(default=20, ge=5, le=40)

@app.get("/api/health")
def health():
    return {"ok": True}

@app.post("/api/scramble")
def scramble(req: ScrambleRequest):
    moves = gen_scramble(req.length)
    return {"moves": moves, "text": " ".join(moves)}

@app.post("/api/solve")
def solve(req: SolveRequest):
    try:
        stages = solve_stages(req.moves)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    steps = [
        {"move": m, "hint": move_hint(m), "stage": s["name"]}
        for s in stages
        for m in s["moves"]
    ]
    return {
        "stages": stages,
        "steps": steps,
        "count": len(steps),
    }

@app.get("/api/lessons")
def lessons():
    return {"tiers": get_tiers()}

@app.get("/api/notation")
def notation():
    return {"moves": get_notation()}

DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"
if DIST.is_dir():
    app.mount("/", StaticFiles(directory=str(DIST), html=True), name="static")
