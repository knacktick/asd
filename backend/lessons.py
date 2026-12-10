from __future__ import annotations

TIERS = [
    {
        "id": "beginner",
        "name": "Beginner",
        "desc": "Meet the cube, read the notation and learn the basic triggers",
        "lessons": [
            {
                "id": "b1",
                "title": "How the cube is built",
                "summary": "Centres never move, edges have two colours, corners have three",
                "steps": [
                    {
                        "title": "Three kinds of pieces",
                        "formula": "",
                        "hint": "Centres (one per face) never move - they define that face's colour. Edges have 2 colours, corners have 3. Solving means getting every piece back to its home.",
                    },
                    {
                        "title": "Give it a turn",
                        "formula": "R U R' U'",
                        "hint": "Click \"Play\" and watch: a turn only changes the position and orientation of the pieces - the centres always stay put.",
                    },
                ],
            },
            {
                "id": "b2",
                "title": "Move notation",
                "summary": "What R L U D F B, ' and 2 mean",
                "steps": [
                    {"title": "R: right face clockwise", "formula": "R", "hint": "Look straight at the right face and turn it 90° clockwise. Adding ' means counter-clockwise, adding 2 means 180°."},
                    {"title": "U: top face clockwise", "formula": "U", "hint": "Look down at the top face and turn it 90° clockwise."},
                    {"title": "F: front face clockwise", "formula": "F", "hint": "Turn the face in front of you 90° clockwise."},
                    {"title": "L / D / B", "formula": "L D B", "hint": "Left, bottom and back work the same way - always judge clockwise by looking straight at that face."},
                    {"title": "Counter-clockwise example", "formula": "R' U' F'", "hint": "A move with ' is 90° counter-clockwise (also called \"prime\")."},
                    {"title": "180° example", "formula": "R2 U2", "hint": "A move with 2 is a 180° turn - clockwise and counter-clockwise end up the same."},
                ],
            },
            {
                "id": "b3",
                "title": "Basic trigger · right hand",
                "summary": "R U R' U' - the most used trigger on the cube",
                "steps": [
                    {
                        "title": "The right-hand trigger",
                        "formula": "R U R' U'",
                        "hint": "With your right hand: lift the right face, push the top face left, drop the right face, push the top face right. Do it 6 times and the cube returns to where it started - perfect for finger practice.",
                    },
                    {
                        "title": "Six times in a row",
                        "formula": "R U R' U' R U R' U' R U R' U' R U R' U' R U R' U' R U R' U'",
                        "hint": "After playing this the cube is solved again - proof that it is a \"cycle\" trigger, heavily used in layer-by-layer solving.",
                    },
                ],
            },
            {
                "id": "b4",
                "title": "Basic trigger · left hand",
                "summary": "L' U' L U - the mirror of the right-hand trigger",
                "steps": [
                    {
                        "title": "The left-hand trigger",
                        "formula": "L' U' L U",
                        "hint": "With your left hand: lift the left face, push the top face right, drop the left face, push the top face left. It is the exact mirror of the right-hand trigger.",
                    }
                ],
            },
        ],
    },
    {
        "id": "elementary",
        "name": "Elementary",
        "desc": "Solve the whole cube with the seven-step layer-by-layer (LBL) method",
        "lessons": [
            {
                "id": "e1",
                "title": "Step 1 · Bottom cross",
                "summary": "Build the bottom cross with the side colours matching the centres",
                "steps": [
                    {
                        "title": "Goal",
                        "formula": "",
                        "hint": "Build a cross on the bottom: all four edge pieces show their bottom colour downwards, and each edge's side colour matches the centre of the face it touches. This step is done by looking, not by memorising algorithms.",
                    },
                    {
                        "title": "Flipping an edge",
                        "formula": "F R' D' R F2",
                        "hint": "If a bottom-layer edge is flipped the wrong way, use this to fix it (with the edge at the front-bottom).",
                    },
                ],
            },
            {
                "id": "e2",
                "title": "Step 2 · Bottom corners",
                "summary": "Solve the four corners of the first layer",
                "steps": [
                    {
                        "title": "Inserting a corner",
                        "formula": "R U R' U'",
                        "hint": "Put the target corner directly above its home slot, then repeat the right-hand trigger (1-5 times) until it drops in. Do the same for all four corners.",
                    }
                ],
            },
            {
                "id": "e3",
                "title": "Step 3 · Middle-layer edges",
                "summary": "Two insertion algorithms to solve the second layer",
                "steps": [
                    {
                        "title": "Insert to the right",
                        "formula": "U R U' R' U' F' U F",
                        "hint": "Line the top edge's side colour up with its centre; if the slot it belongs in is on the right, use this algorithm.",
                    },
                    {
                        "title": "Insert to the left",
                        "formula": "U' L' U L U F U' F'",
                        "hint": "The mirror case: use the left-hand version when the slot is on the left.",
                    },
                ],
            },
            {
                "id": "e4",
                "title": "Step 4 · Top cross",
                "summary": "One to three runs of F R U R' U' F' gives the cross",
                "steps": [
                    {
                        "title": "Cross algorithm",
                        "formula": "F R U R' U' F'",
                        "hint": "The top pattern goes dot → L-shape (put it top-left) → line (keep it horizontal) → cross; run the algorithm once for each case.",
                    }
                ],
            },
            {
                "id": "e5",
                "title": "Step 5 · Top face colour",
                "summary": "The Sune algorithm R U R' U R U2 R'",
                "steps": [
                    {
                        "title": "Sune",
                        "formula": "R U R' U R U2 R'",
                        "hint": "When the top shows a \"fish\", point the fish head to the front-left and run it; if it is not a fish yet, first turn it into one. Repeat until the whole top face is a single colour.",
                    },
                    {
                        "title": "Anti-Sune (mirror)",
                        "formula": "L' U' L U' L' U2 L",
                        "hint": "The left-hand Sune, for the mirrored case.",
                    },
                ],
            },
            {
                "id": "e6",
                "title": "Step 6 · Position the top corners",
                "summary": "Corner 3-cycle algorithm",
                "steps": [
                    {
                        "title": "Corner 3-cycle",
                        "formula": "R B' R F2 R' B R F2 R2",
                        "hint": "First put an already-correct corner on the right (if there is none, just run the algorithm once), then repeat until all four corners are in the right place.",
                    }
                ],
            },
            {
                "id": "e7",
                "title": "Step 7 · Position the top edges",
                "summary": "Edge 3-cycle - almost there",
                "steps": [
                    {
                        "title": "Edge 3-cycle",
                        "formula": "R U' R U R U R U' R' U' R2",
                        "hint": "Hold the finished face at the back and run the algorithm to cycle three edges; if they go the wrong way, run it once more. Congratulations - solved!",
                    }
                ],
            },
        ],
    },
]

from cube_logic import move_hint

NOTATION = [
    {"move": face + suffix, "hint": move_hint(face + suffix)}
    for face in ["R", "L", "U", "D", "F", "B"]
    for suffix in ["", "'", "2"]
]

def get_tiers():
    return TIERS

def get_notation():
    return NOTATION
