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

  const clique = '<button (click)="enviar()">Publicar</button>\n<output>{{ mensagem }}</output>\n';
  const respostaNaTela = '<button (click)="consultar()">Ver resposta</button>\n<output>{{ mensagem }}</output>\n';

  function visitanteDaTela(nome, pelo, id, titulo, texto, consulta) {
    const pedido = consulta
      ? { metodo: 'GET', rota: '/agente/perguntas/' + id, corpo: null }
      : { metodo: 'POST', rota: '/docs/arquivos', corpo: { titulo } };
    const mensagem = consulta ? texto : 'Publicado · ' + titulo;
    return { nome, pelo, id, titulo, texto, pedido: consulta ? 'Ver resposta ' + id : 'Publicar ' + titulo,
      espera: { pedido, texto: mensagem }, resumo: pedido.metodo + ' ' + pedido.rota + ' e “' + mensagem + '”' };
  }
  function visitantesDaTela(consulta) {
    return [
      visitanteDaTela('Choli', 'choli', '7', 'Manual', 'O beco abre às 22h.', consulta),
      visitanteDaTela('Mona', 'mona', '19', 'Cardápio', 'Hoje tem sardinha.', consulta),
      visitanteDaTela('Desconfiado', 'preto', '42', 'Plantão', 'O plantão é da Mona.', consulta),
    ];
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
        id: 'angular-clique', tipo: 'template', arquivo: 'publicar.component.html', titulo: 'O clique da Choli',
        sabe: 'Escolher um arquivo e apertar Publicar são duas ações. É o clique que inicia o envio.',
        aqui: 'No template Angular, <code>(click)</code> liga o botão a uma função do componente. Aqui <code>rascunho()</code> guarda a escolha na tela. <code>enviar()</code> faz o POST e mostra o recibo.',
        missao: 'Clique em <b>Publicar</b> na prévia. Troque <code>rascunho()</code> por <code>enviar()</code> no editor e clique de novo. Depois use <b>Rodar</b> para testar os gatos.',
        cola: 'O método ligado ao botão chama o cliente HTTP. <pre>enviar() {\n  this.http.post(\'/docs/arquivos\', this.documento)\n    .subscribe(recibo =&gt; this.mensagem = \'Publicado · \' + recibo.titulo);\n}</pre>',
        inicial: clique.replace('enviar()', 'rascunho()'), solucao: clique,
        dicas: ['O texto entre as aspas de <code>(click)</code> escolhe a função.', '<code>&lt;button (click)="enviar()"&gt;Publicar&lt;/button&gt;</code>'],
        visitantes: visitantesDaTela(false),
        relatorio: 'Cada gato clicou uma vez. O Angular chamou enviar(), o POST levou o documento ao Gateway e o recibo apareceu ao lado do botão.',
      },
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
      {
        id: 'angular-tela', tipo: 'template', arquivo: 'pergunta.component.html', titulo: 'A resposta aparece na tela',
        sabe: 'O ID identifica o job. Para mostrar o resultado, você lê o campo que o job devolveu.',
        aqui: 'Ao clicar em Ver resposta, <code>consultar()</code> chama o GET com o ID. Quando o pedido volta, <code>subscribe</code> recebe o resultado e guarda o texto em <code>mensagem</code>. As chaves duplas mostram esse valor na página.',
        missao: 'Mona quer ler a resposta. Troque <code>{{ id }}</code> por <code>{{ mensagem }}</code>, clique em <b>Ver resposta</b> e confira o que chega pelo GET.',
        cola: 'A função do botão atualiza a tela quando a API responde. <pre>consultar() {\n  this.http.get(\'/agente/perguntas/\' + this.id)\n    .subscribe(resposta =&gt; this.mensagem = resposta.texto);\n}</pre>',
        inicial: respostaNaTela.replace('{{ mensagem }}', '{{ id }}'), solucao: respostaNaTela,
        dicas: ['O GET já buscou a pergunta certa. Escolha o campo que o template exibe.', '<code>&lt;output&gt;{{ mensagem }}&lt;/output&gt;</code>'],
        visitantes: visitantesDaTela(true),
        relatorio: 'O clique chamou a função, a função consultou a API e o template mostrou o texto devolvido para cada gato.',
      },
    ],
  });
})();
