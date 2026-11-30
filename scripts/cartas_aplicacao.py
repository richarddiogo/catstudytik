"""Reutiliza o contrato Markdown do primeiro baralho para os turnos de aplicação."""
import json
from html import escape
from pathlib import Path
import sys

RAIZ = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(RAIZ / "legado"))
from baralho import carregar_markdown


def gerar(destino):
    cartas = []
    for turno in ("angular", "ecs"):
        baralho = carregar_markdown(RAIZ / "cards" / f"{turno}.md", turno)
        for card in baralho["cards"]:
            cartas.append({
                "id": card["id"], "b": turno, "fase": "-".join(card["id"].split("-")[:2]),
                "p": escape(card["titulo"]), "r": escape(card["texto"]),
                "rc": "\n".join(ex["conteudo"] for ex in card["exemplos"]),
            })
    destino.mkdir(exist_ok=True)
    dados = json.dumps(cartas, ensure_ascii=False, indent=2)
    (destino / "cartas-aplicacao.json").write_text(dados + "\n", encoding="utf-8")
    (destino / "cartas-aplicacao.js").write_text(f"window.BECO.cartas.push(...{dados});\n", encoding="utf-8")


if __name__ == "__main__":
    gerar(RAIZ / "vendor")
