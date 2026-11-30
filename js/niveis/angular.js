(function () {
  const B = window.BECO;

  // As mesmas operações são usadas pelo HttpClient no plantão final.
  function publicar(http, documento) {
    return http.post('/docs/arquivos', documento);
  }
  function perguntar(http, pergunta) {
    return http.post('/agente/perguntas', { pergunta });
  }
  function consultar(http, id) {
    return http.get('/agente/perguntas/' + id);
  }
  B.telaChat = { publicar, perguntar, consultar };

  function lerResposta(pedido, rx) {
    return rx.firstValueFrom(pedido.pipe(rx.timeout({ first: 1500 })));
  }

  function visita(nome, pelo, documento, oculto) {
    return {
      nome, pelo, pedido: 'Publicar ' + documento.titulo, oculto,
      resumo: 'Enviar este documento ao Gateway e receber o recibo de publicação.',
      espera: { metodo: 'POST', rota: '/docs/arquivos', corpo: documento, recibo: { id: documento.titulo } },
      async rodar(modulo, rx) {
        let pedido;
        const http = BecoAngular.cliente((metodo, rota, corpo) => {
          pedido = { metodo, rota, corpo };
          return { status: 201, body: { id: documento.titulo } };
        });
        const recibo = await lerResposta(modulo.publicar(http, { ...documento }), rx);
        return { ...pedido, recibo };
      },
    };
  }

  function pergunta(nome, pelo, texto, id, oculto) {
    return {
      nome, pelo, pedido: 'Consultar pergunta ' + id, oculto,
      resumo: 'Criar a pergunta uma vez e consultar o ID que voltou no recibo.',
      espera: { pedidos: ['POST /agente/perguntas', 'GET /agente/perguntas/' + id], pergunta: texto, resposta: { estado: 'processando' } },
      async rodar(modulo, rx) {
        const pedidos = [];
        let perguntaEnviada;
        const http = BecoAngular.cliente((metodo, rota, corpo) => {
          pedidos.push(metodo + ' ' + rota);
          if (metodo === 'POST') {
            perguntaEnviada = corpo?.pergunta;
            return { status: 202, body: { id } };
          }
          return { status: 202, body: { estado: 'processando' } };
        });
        const recibo = await lerResposta(modulo.perguntar(http, texto), rx);
        const resposta = await lerResposta(modulo.consultar(http, recibo.id), rx);
        return { pedidos, pergunta: perguntaEnviada, resposta };
      },
    };
  }

  const cabecalho = "import type { HttpClient } from '@angular/common/http';\n\n";
  const enviar = cabecalho + `// O botão Publicar chama esta função. A tela assina o Observable.
export function publicar(http: HttpClient, documento: { titulo: string }) {
  return http.post('/docs/arquivos', documento);
}
`;
  const consultarId = cabecalho + `export function perguntar(http: HttpClient, pergunta: string) {
  return http.post<{ id: string }>('/agente/perguntas', { pergunta });
}

// A tela passa aqui o ID que recebeu do primeiro pedido.
export function consultar(http: HttpClient, id: string) {
  return http.get('/agente/perguntas/' + id);
}
`;
  B.mundos.push({
    id: 'angular', nome: 'A Vitrine', assunto: 'Angular, do botão ao Gateway',
    retrato: 'assets/analista.webp', mascote: 'choli', linguagem: 'typescript', arquivo: 'chat.service.ts',
    fala: 'Choli publica o manual do beco. Mona pergunta pelo horário.',
    niveis: [
      {
        id: 'angular-1', tipo: 'angular', titulo: 'Choli envia o manual',
        sabe: 'Num formulário de carga você escolhe um arquivo e clica em Enviar.',
        aqui: 'No Angular, o botão pertence a um componente. Ele chama o serviço do editor. O HttpClient monta o pedido e a tela dá subscribe para enviá-lo. O Gateway é o garçom que o leva à API Python.',
        missao: 'Choli clicou em Publicar. Troque o caminho <code>/rascunhos</code> por <code>/docs/arquivos</code>. O documento já vai no corpo do POST.',
        cola: '<code>http.post(caminho, documento)</code> envia os dados ao endereço escolhido.',
        inicial: enviar.replace("'/docs/arquivos'", "'/rascunhos'"), solucao: enviar,
        dicas: ['O caminho da publicação é <code>/docs/arquivos</code>.', '<code>return http.post(\'/docs/arquivos\', documento);</code>'],
        visitantes: [visita('Choli', 'choli', { titulo: 'Manual de horários' }), visita('Mona', 'mona', { titulo: 'Cardápio' }), visita('Ferrugem', 'laranja', { titulo: 'Regras da cozinha' }, true)],
        relatorio: 'O Angular enviou o conteúdo de cada gato pela mesma rota. A próxima ação da tela é ler o recibo que o Gateway trouxe da cozinha.',
      },
      {
        id: 'angular-2', tipo: 'angular', titulo: 'Mona acompanha a pergunta',
        sabe: 'Ao iniciar um job do Glue, você recebe um ID. Usa esse ID para consultar o andamento.',
        aqui: 'Mona clica em Perguntar. O POST volta com HTTP 202 e um ID. Enquanto o Python trabalha, a tela pode repetir o GET com esse ID. Esse acompanhamento se chama polling.',
        missao: 'Complete o caminho do GET com o <code>id</code> recebido. Cada gato precisa acompanhar a própria pergunta.',
        cola: '<code>\'/agente/perguntas/\' + id</code> forma, por exemplo, <code>/agente/perguntas/7</code>.',
        inicial: consultarId.replace(" + id);", ");"), solucao: consultarId,
        dicas: ['O recibo muda a cada pergunta. Use o parâmetro <code>id</code>.', '<code>return http.get(\'/agente/perguntas/\' + id);</code>'],
        visitantes: [pergunta('Choli', 'choli', 'Qual é o horário?', '7'), pergunta('Mona', 'mona', 'Qual é o cardápio?', '19'), pergunta('Neblina', 'cinza', 'Abre hoje?', '42', true)],
        relatorio: 'Um POST abre o trabalho. Cada GET consulta o mesmo trabalho. A tela pode exibir “Processando” até o Python devolver a resposta pronta.',
      },
    ],
  });
})();
