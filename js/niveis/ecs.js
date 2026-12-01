(function () {
  const B = window.BECO;
  const publicar = `def publicar(documento, kb, config):
    if not documento["aprovado"]:
        return "aguardando aprovação"

    recibo = kb.publicar(documento)
    if recibo["estado"] == "publicado":
        config.ativar(recibo["id"], recibo["versao"])
    return recibo["estado"]
`;
  const responder = `def responder(pergunta, config, kb, llm):
    base_id, versao = config.ativa()
    trechos = kb.buscar(base_id, versao, pergunta)
    if not trechos:
        return {"texto": "Sem fonte publicada.", "fontes": []}
    return llm.responder(pergunta, trechos)
`;

  const manual = { id: 'manual', versao: 2, tema: 'horário', texto: 'Abre às 22h.', aprovado: true };
  const cardapio = { id: 'cardapio', versao: 3, tema: 'prato', texto: 'O prato é sardinha.', aprovado: true };
  function carga(nome, pelo, documento, confirmado, estado, base, versao, publicacoes, oculto) {
    return {
      nome, pelo, documento, confirmado, oculto, pedido: 'Publicar ' + documento.id + ' v' + documento.versao,
      resumo: estado + ' · SQLite aponta para ' + base + ' v' + versao,
      espera: { estado, base, versao, publicacoes },
    };
  }
  function chat(nome, pelo, documento, confirmado, pergunta, texto, fontes, oculto) {
    return {
      nome, pelo, documento, confirmado, pergunta, oculto, pedido: pergunta,
      resumo: texto + (fontes.length ? ' · fonte ' + fontes.join(', ') : ''),
      espera: { texto, fontes },
    };
  }
  B.mundos.push({
    id: 'ecs', nome: 'O Vigia', assunto: 'Python no ECS, base de conhecimento e IA',
    retrato: 'assets/vigia.webp', mascote: 'mona', linguagem: 'python', arquivo: 'servico.py',
    fala: 'O serviço mantém a cozinha aberta. Para responder, o Python consulta a edição publicada do manual.',
    niveis: [
      {
        id: 'ecs-1', tipo: 'ecs', funcao: 'publicar', titulo: 'Publicar só quando estiver pronto',
        sabe: 'Você só troca a partição que o Athena lê depois que a carga termina e passa na validação.',
        aqui: 'O Gateway encaminha o POST a uma rota FastAPI. Na AWS, um serviço ECS mantém o container Python disponível. Aqui você escreve a função da rota. A base de conhecimento (KB) externa guarda o documento. O SQLite guarda qual ID e versão estão ativos.',
        missao: 'Choli enviou o manual v2. Na linha do <code>if</code>, troque <code>"pendente"</code> por <code>"publicado"</code>. Até a confirmação, Mona precisa continuar lendo a v1.',
        cola: '<code>kb.publicar(documento)</code> devolve um recibo. <code>config.ativar(id, versao)</code> grava a edição escolhida no SQLite.',
        inicial: publicar.replace('== "publicado"', '== "pendente"'), solucao: publicar,
        dicas: ['Leia o estado que a KB devolveu. Só uma publicação confirmada libera a troca.', '<code>if recibo["estado"] == "publicado":</code>'],
        visitantes: [
          carga('Choli', 'choli', manual, true, 'publicado', 'manual', 2, 1),
          carga('Mona', 'mona', manual, false, 'pendente', 'manual', 1, 1),
          carga('Fuligem', 'preto', { ...manual, aprovado: false }, true, 'aguardando aprovação', 'manual', 1, 0),
          carga('Neblina', 'cinza', cardapio, true, 'publicado', 'cardapio', 3, 1, true),
        ],
        relatorio: 'A publicação tem dois momentos: a KB confirma e o Python grava o ponteiro no SQLite. Na arquitetura do desenho, o arquivo SQLite fica no EFS para a configuração sobreviver à troca do container. No jogo, a configuração fica em memória e cada visitante começa na v1.',
      },
      {
        id: 'ecs-2', tipo: 'ecs', funcao: 'responder', chefe: true, titulo: 'Mona confere a fonte',
        sabe: 'No Athena, consultar a partição errada pode devolver um dado válido de ontem.',
        aqui: 'O Angular envia a pergunta e recebe um ID. O Python lê a versão ativa no SQLite, busca trechos na KB e envia a pergunta com esses trechos ao modelo de linguagem (LLM). Usar a busca para fundamentar a resposta é RAG. Aqui a KB e o modelo são simulados.',
        missao: 'O chat sempre busca a versão <code>1</code>. Troque esse número por <code>versao</code>. Rode e abra um visitante para ver os pedidos e o horário que voltou com a fonte.',
        cola: '<code>config.ativa()</code> lê o ID da base e a versão ativa. <code>kb.buscar(base_id, versao, pergunta)</code> devolve os trechos dessa edição.',
        inicial: responder.replace('kb.buscar(base_id, versao,', 'kb.buscar(base_id, 1,'), solucao: responder,
        dicas: ['A segunda variável da primeira linha já tem a edição que Mona pode consultar.', '<code>trechos = kb.buscar(base_id, versao, pergunta)</code>'],
        visitantes: [
          chat('Choli', 'choli', manual, true, 'Qual é o horário?', 'Abre às 22h.', ['manual v2']),
          chat('Mona', 'mona', manual, false, 'Qual é o horário?', 'Abre às 20h.', ['manual v1']),
          chat('Ferrugem', 'laranja', manual, true, 'Qual é o prato?', 'Sem fonte publicada.', []),
          chat('Neblina', 'cinza', cardapio, true, 'Qual é o prato?', 'O prato é sardinha.', ['cardapio v3'], true),
        ],
        relatorio: 'Choli recebeu 22h com a fonte v2. Durante uma publicação pendente, Mona recebeu 20h com a v1. O POST entregou o ID, o GET acompanhou o pedido e o último GET trouxe a resposta com a fonte. Em Visitantes, toque em cada gato para rever o percurso.',
      },
    ],
  });
})();
