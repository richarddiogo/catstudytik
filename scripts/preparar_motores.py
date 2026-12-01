"""Prepara as dependências estáticas da mesma origem servida para a aluna."""
import hashlib
import json
from pathlib import Path
from shutil import copyfile
import subprocess

ROOT = Path(__file__).resolve().parents[1]
MOD = ROOT / "node_modules"
OUT = ROOT / "vendor"


def copiar(pacote, arquivos):
    for nome in arquivos:
        destino = OUT / pacote / nome
        destino.parent.mkdir(parents=True, exist_ok=True)
        copyfile(MOD / pacote / nome, destino)


copiar("pyodide", ["pyodide.js", "pyodide.asm.js", "pyodide.asm.wasm",
                   "pyodide-lock.json", "python_stdlib.zip"])
copyfile(ROOT / "scripts/licencas/pyodide-LICENSE", OUT / "pyodide/LICENSE")
for pacote in ("common", "lr", "highlight", "python"):
    copiar("@lezer/" + pacote, ["LICENSE"])
for angular in ("common", "core", "compiler", "platform-browser"):
    copiar("@angular/" + angular, ["LICENSE"])
copiar("tslib", ["LICENSE.txt", "CopyrightNotice.txt"])
copiar("typescript", ["lib/typescript.js", "LICENSE.txt"])
copiar("rxjs", ["dist/bundles/rxjs.umd.min.js", "LICENSE.txt"])
copiar("codemirror", ["lib/codemirror.js", "lib/codemirror.css", "mode/python/python.js",
                      "mode/javascript/javascript.js", "mode/xml/xml.js", "LICENSE"])
for fonte, pesos in [("press-start-2p", [400]), ("jetbrains-mono", [400, 600])]:
    copiar("@fontsource/" + fonte, ["LICENSE"] + [
        f"files/{fonte}-latin-{peso}-normal.woff2" for peso in pesos
    ])

# O SQLite é uma extensão opcional do Python no navegador. Só o build acessa a CDN.
lock = json.loads((MOD / "pyodide/pyodide-lock.json").read_text())
sqlite = lock["packages"]["sqlite3"]
arquivo = OUT / "pyodide" / sqlite["file_name"]
if not arquivo.exists() or hashlib.sha256(arquivo.read_bytes()).hexdigest() != sqlite["sha256"]:
    url = f"https://cdn.jsdelivr.net/pyodide/v{lock['info']['version']}/full/{arquivo.name}"
    dados = subprocess.check_output(["curl", "-fsSL", "--retry", "3", "--max-time", "60", url])
    if hashlib.sha256(dados).hexdigest() != sqlite["sha256"]:
        raise ValueError("Checksum do módulo SQLite diverge do lockfile do Pyodide.")
    arquivo.write_bytes(dados)
