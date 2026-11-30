"""Cozinha do beco. Cada visitante ganha uma API de teste e um SQLite isolado."""
import json
import sqlite3


class Config:
    def __init__(self):
        self.db = sqlite3.connect(":memory:")
        self.db.execute("CREATE TABLE config (id TEXT, versao INTEGER)")
        self.db.execute("INSERT INTO config VALUES ('manual', 1)")

    def ativar(self, base_id, versao):
        with self.db:
            self.db.execute("UPDATE config SET id = ?, versao = ?", (base_id, versao))

    def ativa(self):
        return self.db.execute("SELECT id, versao FROM config").fetchone()


class BaseDeConhecimento:
    def __init__(self, confirmado, caminho):
        self.confirmado = confirmado
        self.caminho = caminho
        self.documentos = {("manual", 1): {"tema": "horário", "texto": "Abre às 20h."}}
        self.publicacoes = 0

    def publicar(self, documento):
        self.publicacoes += 1
        estado = "publicado" if self.confirmado else "pendente"
        chave = (documento["id"], documento["versao"])
        if self.confirmado:
            self.documentos[chave] = documento.copy()
        self.caminho.append(f"KB externa · recibo {estado} · {chave[0]} v{chave[1]}")
        return {"estado": estado, "id": chave[0], "versao": chave[1]}

    def buscar(self, base_id, versao, pergunta):
        self.caminho.append(f"KB externa · busca em {base_id} v{versao}")
        doc = self.documentos.get((base_id, versao))
        if doc and doc["tema"] in pergunta.lower():
            return [{"texto": doc["texto"], "fonte": f"{base_id} v{versao}"}]
        return []


class ModeloLocal:
    def __init__(self, caminho):
        self.caminho = caminho

    def responder(self, pergunta, trechos):
        self.caminho.append(f"LLM simulado · {pergunta} · {len(trechos)} trecho(s)")
        return {"texto": trechos[0]["texto"], "fontes": [item["fonte"] for item in trechos]}


# Contratos completos das duas missões. A fase substitui uma função pelo código do editor.
def publicar(documento, kb, config):
    if not documento["aprovado"]:
        return "aguardando aprovação"
    recibo = kb.publicar(documento)
    if recibo["estado"] == "publicado":
        config.ativar(recibo["id"], recibo["versao"])
    return recibo["estado"]


def responder(pergunta, config, kb, llm):
    base_id, versao = config.ativa()
    trechos = kb.buscar(base_id, versao, pergunta)
    if not trechos:
        return {"texto": "Sem fonte publicada.", "fontes": []}
    return llm.responder(pergunta, trechos)


class Plantao:
    def __init__(self, confirmado, funcoes):
        self.caminho = []
        self.config = Config()
        self.kb = BaseDeConhecimento(confirmado, self.caminho)
        self.llm = ModeloLocal(self.caminho)
        self.funcoes = funcoes
        self.fila = {}

    def receber(self, metodo, rota, corpo):
        self.caminho.append(f"Angular → Gateway → Python · {metodo} {rota}")
        if (metodo, rota) == ("POST", "/docs/arquivos"):
            estado = self.funcoes["publicar"](corpo, self.kb, self.config)
            base, versao = self.config.ativa()
            self.caminho.append(f"SQLite · base ativa {base} v{versao}")
            status = {"publicado": 201, "pendente": 202, "aguardando aprovação": 409}[estado]
            return status, {"estado": estado}
        if (metodo, rota) == ("POST", "/agente/perguntas"):
            chave = str(len(self.fila) + 1)
            self.fila[chave] = {"pergunta": corpo["pergunta"], "resposta": None}
            return 202, {"id": chave}
        if metodo == "GET" and rota.startswith("/agente/perguntas/"):
            item = self.fila.get(rota.removeprefix("/agente/perguntas/"))
            if item:
                if item["resposta"] is None:
                    return 202, {"estado": "processando"}
                return 200, item["resposta"]
        return 404, {"erro": "Rota ou pergunta desconhecida."}

    def requisicao(self, metodo, rota, corpo_json):
        status, corpo = self.receber(metodo, rota, json.loads(corpo_json))
        self.caminho.append(f"Gateway → Angular · HTTP {status}")
        return json.dumps({"status": status, "body": corpo}, ensure_ascii=False)

    def fotografia(self):
        base, versao = self.config.ativa()
        return json.dumps({"base": base, "versao": versao,
                           "publicacoes": self.kb.publicacoes, "caminho": self.caminho})

    def fechar(self):
        self.config.db.close()

    def processar(self, chave):
        item = self.fila[chave]
        base, versao = self.config.ativa()
        self.caminho.append(f"Python lê no SQLite · {base} v{versao}")
        item["resposta"] = self.funcoes["responder"](item["pergunta"], self.config, self.kb, self.llm)


def compilar_plantao(codigo, funcao):
    funcoes = {"publicar": publicar, "responder": responder}
    # Escopo próprio para cada submissão. A função pedida precisa vir do editor.
    del funcoes[funcao]
    exec(compile(codigo, "servico.py", "exec"), funcoes)
    if not callable(funcoes.get(funcao)):
        raise ValueError(f"Inclua a função {funcao} no código.")
    return funcoes


def abrir_plantao(confirmado, funcoes):
    return Plantao(confirmado, funcoes)
