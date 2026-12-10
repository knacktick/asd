# -*- mode: python ; coding: utf-8 -*-
"""PyInstaller build spec for Cube Trainer.

Build (onedir, windowed):
    .venv\\Scripts\\pyinstaller cube-trainer.spec --noconfirm

Output:
    release/CubeTrainer/CubeTrainer.exe

Notes
-----
* onedir (COLLECT) is used instead of onefile on purpose: onefile unpacks to a
  temporary folder on every launch, which pushes cold start past the 3 s
  success criterion.
* frontend/dist must be rebuilt first (npm run build); it is copied as data.
* pycuber loads oll_algos.csv / pll_algos.csv relative to its package, so its
  data files must be collected explicitly.
"""

from PyInstaller.utils.hooks import collect_data_files, collect_submodules

datas = [
    ("frontend/dist", "frontend/dist"),
]
datas += collect_data_files("pycuber")

hiddenimports = [
    "cube_logic",   # imported after a runtime sys.path change in backend/api.py
    "lessons",
] + collect_submodules("uvicorn")

a = Analysis(
    ["main.py"],
    pathex=["backend"],
    binaries=[],
    datas=datas,
    hiddenimports=hiddenimports,
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=["pytest", "IPython", "notebook"],
    noarchive=False,
)

pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    [],
    exclude_binaries=True,
    name="CubeTrainer",
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=False,
    console=False,
    disable_windowed_traceback=False,
)

coll = COLLECT(
    exe,
    a.binaries,
    a.datas,
    strip=False,
    upx=False,
    name="CubeTrainer",
)
