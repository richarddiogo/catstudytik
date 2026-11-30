/* Flashcards de revisão. Cada carta reforça uma ideia de uma fase do jogo.
   b = baralho (id do turno), fase = fase que ensina isso, p = pergunta, r = resposta,
   pc / rc = código que acompanha a pergunta / a resposta. p e r aceitam HTML simples. */
(function () {
  const B = (window.BECO = window.BECO || {});
  const c = String.raw;

  B.cartas = [
    // ---------- Turno 1: Lambda em Python ----------
    {
      id: 'l-handler', b: 'lambda', fase: 'lambda-1',
      p: 'Todo handler de Lambda recebe dois pacotes. Quais são, e o que vem em cada um?',
      pc: c`def handler(event, context):`,
      r: '<code>event</code> é o pedido: quem chamou e com o quê. <code>context</code> são dados da execução: nome da função, memória, tempo que ainda resta. Os dois chegam prontos, quem monta é a AWS.',
    },
    {
      id: 'l-resposta', b: 'lambda', fase: 'lambda-1',
      p: 'O que o handler precisa devolver pro API Gateway transformar em resposta HTTP?',
      r: 'Um dict com <code>statusCode</code> (número) e <code>body</code> (texto). <code>headers</code> é opcional.',
      rc: c`return {"statusCode": 200, "body": "miau"}`,
    },
    {
      id: 'l-aspas', b: 'lambda', fase: 'lambda-1',
      p: 'O que acontece quando esta linha roda?',
      pc: c`return {"statusCode": 200, "body": miau}`,
      r: '<code>NameError</code>. Sem aspas, <code>miau</code> é lido como nome de variável, e essa variável não existe. O handler quebra e o gato leva <code>500</code>. Texto vai sempre entre aspas: <code>"miau"</code>.',
    },
    {
      id: 'l-cold', b: 'lambda', fase: 'lambda-1',
      p: 'O que é cold start, e que parte do arquivo roda nele?',
      r: 'É a primeira chamada depois de a Lambda ficar parada: a AWS sobe o ambiente e o Python lê o arquivo inteiro uma vez (imports, variáveis de fora, os <code>def</code>). Nos pedidos seguintes só o <code>handler</code> roda. Por isso o que é caro de criar fica fora do handler.',
    },
    {
      id: 'l-query', b: 'lambda', fase: 'lambda-2',
      p: 'O gato pediu <code>GET /oi?nome=Fuligem</code>. Onde esse nome chega dentro do handler?',
      r: 'Em <code>event["queryStringParameters"]</code>, que já vem como dict: <code>{"nome": "Fuligem"}</code>.',
      rc: c`nome = event["queryStringParameters"]["nome"]`,
    },
    {
      id: 'l-get', b: 'lambda', fase: 'lambda-2',
      p: 'Agora o gato pediu só <code>GET /oi</code>, sem <code>?</code>. O que esta linha faz?',
      pc: c`nome = event["queryStringParameters"]["nome"]`,
      r: 'Quebra com <code>KeyError</code>. Sem <code>?</code> na URL a chave <code>queryStringParameters</code> nem existe no evento. Quando a chave pode faltar, use <code>.get()</code>.',
      rc: c`params = event.get("queryStringParameters") or {}
nome = params.get("nome", "estranho")`,
    },
    {
      id: 'l-where', b: 'lambda', fase: 'lambda-3',
      p: 'Como esta consulta do Athena fica numa API?',
      pc: c`SELECT * FROM gatos WHERE cor = 'preto'`,
      r: '<code>GET /gatos?cor=preto</code>. O <code>WHERE</code> virou query string, e o resultado volta como JSON no <code>body</code>.',
    },
    {
      id: 'l-body', b: 'lambda', fase: 'lambda-3',
      p: 'O que está errado neste retorno?',
      pc: c`return {"statusCode": 200, "body": [{"id": 1, "nome": "Fuligem"}]}`,
      r: '<code>body</code> tem que ser texto, e aqui foi uma lista. Passe por <code>json.dumps</code> e avise o tipo no cabeçalho.',
      rc: c`return {
    "statusCode": 200,
    "headers": {"content-type": "application/json"},
    "body": json.dumps(lista),
}`,
    },
    {
      id: 'l-path', b: 'lambda', fase: 'lambda-4',
      p: 'Query string ou pedaço do caminho: quando usar cada um?',
      r: 'Query string filtra uma coleção: <code>/gatos?cor=preto</code>. Caminho aponta pra <b>um</b> item: <code>/gatos/2</code>. O pedaço variável chega em <code>event["pathParameters"]["id"]</code>, sempre como texto, igual valor de partição no S3. Pra comparar com número: <code>int(...)</code>.',
    },
    {
      id: 'l-404', b: 'lambda', fase: 'lambda-4',
      p: 'Pediram <code>/gatos/99</code> e esse gato não existe. Qual status? E se <code>/gatos?cor=roxo</code> não achar nenhum?',
      r: 'O item que não existe é <code>404</code>. A lista filtrada que veio vazia é <code>200</code> com <code>[]</code>: a pergunta foi respondida, só não tinha ninguém.',
    },
    {
      id: 'l-json', b: 'lambda', fase: 'lambda-5',
      p: '<code>json.loads</code> e <code>json.dumps</code>: qual serve pra ler o que chega e qual pra montar o que sai?',
      r: '<code>json.loads(texto)</code>: texto vira dict. É pra ler o <code>event["body"]</code>, que chega sempre como texto. <code>json.dumps(dict)</code>: dict vira texto. É pra montar o <code>body</code> da resposta.',
    },
    {
      id: 'l-201', b: 'lambda', fase: 'lambda-5',
      p: 'O <code>POST /gatos</code> criou um gato novo. Qual status devolver?',
      r: '<code>201</code>. O <code>200</code> diz "deu certo". O <code>201</code> diz "deu certo e eu criei uma coisa nova". É o <code>INSERT</code> da API.',
    },
    {
      id: 'l-400', b: 'lambda', fase: 'lambda-6',
      p: '<code>400</code> ou <code>500</code>: de quem é a culpa em cada um?',
      r: '<code>400</code>: você pediu errado (corpo que não é JSON, campo obrigatório faltando). <code>500</code>: eu quebrei. Se o seu código explode com dado ruim do visitante, ele responde 500 e mente sobre a culpa. Por isso a validação fica na porta, com <code>try/except</code> e <code>.get()</code>.',
    },
    {
      id: 'l-rotas', b: 'lambda', fase: 'lambda-7',
      p: 'Uma Lambda só atende várias rotas. Como ela descobre qual rota chegou?',
      r: 'O API Gateway avisa em <code>event["routeKey"]</code>, por exemplo <code>"GET /gatos/{id}"</code>. Rota que ninguém configurou chega como <code>"$default"</code>. Dá pra guardar as funções num dict e buscar por essa chave.',
      rc: c`ROTAS = {"GET /gatos": listar, "POST /gatos": criar}
funcao = ROTAS.get(event["routeKey"])`,
    },

    // ---------- Turno 2: API Gateway ----------
    {
      id: 'g-chave', b: 'gateway', fase: 'gateway-1',
      p: 'Do que é feita a chave de uma rota no API Gateway (HTTP API)?',
      r: 'Do método, um espaço e o caminho: <code>"GET /gatos"</code>. O mesmo caminho com outro método é outra rota: <code>"POST /gatos"</code> pode ir pra outra Lambda.',
    },
    {
      id: 'g-trigger', b: 'gateway', fase: 'gateway-1',
      p: 'No Glue Workflow, o trigger decide qual job roda. Quem faz esse papel numa API?',
      r: 'A rota. O API Gateway olha o método e o caminho do pedido e decide qual Lambda acorda.',
    },
    {
      id: 'g-semrota', b: 'gateway', fase: 'gateway-1',
      p: 'Só existe a rota <code>"GET /gatos"</code>. Chega um <code>DELETE /gatos</code>. O que acontece?',
      r: 'O próprio gateway responde <code>404</code>. Nenhuma Lambda acorda, então nenhum código seu roda.',
    },
    {
      id: 'g-variavel', b: 'gateway', fase: 'gateway-2',
      p: 'Como escrever uma rota só que atenda <code>/gatos/1</code>, <code>/gatos/2</code> e <code>/gatos/99</code>?',
      r: 'Com o pedaço variável entre chaves: <code>"GET /gatos/{id}"</code>. O valor chega pra Lambda em <code>pathParameters</code>. É a partição <code>id=2</code> do S3, só que na URL.',
    },
    {
      id: 'g-especifica', b: 'gateway', fase: 'gateway-2',
      p: 'Existem <code>"GET /gatos/{id}"</code> e <code>"GET /gatos/novos"</code>. Chega <code>GET /gatos/novos</code>. Qual rota ganha?',
      r: 'A mais específica: <code>"GET /gatos/novos"</code>. Caminho fixo vence caminho variável.',
    },
    {
      id: 'g-default', b: 'gateway', fase: 'gateway-2',
      p: 'Pra que serve a rota <code>"$default"</code>?',
      r: 'Ela pega tudo que não casou com nenhuma outra rota. Sem ela, o que sobra leva o <code>404</code> seco do gateway. Com ela, você manda pra uma Lambda que responde do seu jeito.',
    },
    {
      id: 'g-cors-quem', b: 'gateway', fase: 'gateway-3',
      p: 'No CORS, quem barra o pedido: a API, a Lambda ou o navegador?',
      r: 'O navegador. A API só responde "essa origem pode" ou não responde. Se não pode, o navegador esconde a resposta do JavaScript da página. Quem chama de fora do navegador (terminal, outra Lambda) nem passa por isso.',
    },
    {
      id: 'g-cors-listas', b: 'gateway', fase: 'gateway-3',
      p: 'Quais são as três listas do CORS, e que pergunta cada uma responde?',
      r: '<code>allowOrigins</code>: quem pode (de que site). <code>allowMethods</code>: fazendo o quê (GET, POST…). <code>allowHeaders</code>: mandando quais cabeçalhos. <code>"*"</code> quer dizer "qualquer um", e em origem isso libera o site pirata também.',
    },
    {
      id: 'g-options', b: 'gateway', fase: 'gateway-3',
      p: 'O navegador às vezes manda um pedido <code>OPTIONS</code> sozinho, antes do seu. Por quê?',
      r: 'É a pergunta antes ("preflight"). Quando o pedido vai com JSON no corpo, com <code>authorization</code> ou com método tipo <code>DELETE</code>, o navegador pergunta primeiro se a API deixa. Se o método ou o cabeçalho não estiver nas listas do CORS, o pedido de verdade nem sai.',
    },
    {
      id: 'g-401', b: 'gateway', fase: 'gateway-4',
      p: 'A rota tem authorizer e o visitante veio sem token. O que acontece, e a Lambda roda?',
      r: 'O gateway devolve <code>401</code> na hora. A Lambda nem acorda. O token viaja no cabeçalho <code>authorization</code>.',
      rc: c`"POST /gatos": {"lambda": "criar-gato", "auth": "jwt"}`,
    },
    {
      id: 'g-iam', b: 'gateway', fase: 'gateway-4',
      p: 'No Glue, quem deixava o job ler o bucket era a role do IAM. Numa API, quem confere se o visitante pode entrar numa rota?',
      r: 'O authorizer ligado àquela rota. Rota sem authorizer é pública. A regra prática do jogo: ler é público, criar e apagar exigem crachá.',
    },

  ];
  if (!B.mundos.some(mundo => mundo.id === 'rxjs')) return;
  B.cartas.push(
    // Revisão complementar de TypeScript e RxJS.
    {
      id: 't-interface', b: 'rxjs', fase: 'rxjs-1',
      p: 'No Glue Catalog a tabela tem colunas e tipos. O que faz esse papel no TypeScript?',
      pc: c`id bigint, nome string, cor string`,
      r: 'A <code>interface</code>. A diferença boa: o editor confere enquanto você digita, antes de rodar.',
      rc: c`interface Gato {
  id: number;
  nome: string;
  cor: string;
}`,
    },
    {
      id: 't-lista', b: 'rxjs', fase: 'rxjs-1',
      p: 'Como se escreve o tipo "lista de Gato"? E o que falta pra uma função ser usada fora do arquivo?',
      r: '<code>Gato[]</code>. E a função precisa de <code>export</code> na frente.',
      rc: c`export function nomes(gatos: Gato[]): string[] { ... }`,
    },
    {
      id: 't-tipos', b: 'rxjs', fase: 'rxjs-1',
      p: 'O TypeScript confere os tipos enquanto o programa roda?',
      r: 'Não. Os tipos somem quando o código vira JavaScript. A conferência acontece antes, no editor e no build. Se a API mandar um dado fora do formato, a interface não segura.',
    },
    {
      id: 't-map', b: 'rxjs', fase: 'rxjs-1',
      p: 'O que esta linha devolve?',
      pc: c`gatos.map((g) => g.nome)`,
      r: 'Uma lista nova só com os nomes, na mesma ordem. <code>map</code> transforma cada item e não mexe na lista original. É o <code>select("nome")</code> do PySpark.',
    },
    {
      id: 't-cadeia', b: 'rxjs', fase: 'rxjs-2',
      p: 'Como fica esta cadeia do PySpark numa lista do TypeScript?',
      pc: c`df.filter(col("cor") == "preto").select("nome").orderBy("nome")`,
      r: 'Quase igual: <code>filter</code>, <code>map</code> e <code>sort</code>.',
      rc: c`gatos
  .filter((g) => g.cor === 'preto')
  .map((g) => g.nome)
  .sort((a, b) => a.localeCompare(b))`,
    },
    {
      id: 't-igual', b: 'rxjs', fase: 'rxjs-2',
      p: '<code>==</code> ou <code>===</code> pra comparar em TypeScript?',
      r: '<code>===</code>. Ele compara valor e tipo sem converter nada. O <code>==</code> converte antes de comparar, e aí <code>1 == "1"</code> dá verdadeiro.',
    },
    {
      id: 'r-preguica', b: 'rxjs', fase: 'rxjs-3',
      p: 'Você escreveu isto e nada aconteceu. Por quê?',
      pc: c`gatos$.pipe(filter(...), map(...));`,
      r: '<code>pipe</code> só monta o plano. Quem dispara é o <code>.subscribe()</code>. É a mesma coisa do Spark: <code>filter</code> e <code>select</code> não rodam nada até chegar uma action como <code>.collect()</code>.',
    },
    {
      id: 'r-pipe', b: 'rxjs', fase: 'rxjs-3',
      p: 'Num Observable, onde vão o <code>filter</code> e o <code>map</code>?',
      r: 'Dentro do <code>pipe(...)</code>, separados por vírgula. Funcionam como os das listas, só que um item de cada vez, conforme vão chegando.',
      rc: c`gatos$.pipe(
  filter((g) => g.cor === 'preto'),
  map((g) => g.nome),
)`,
    },
    {
      id: 'r-quem-assina', b: 'rxjs', fase: 'rxjs-3',
      p: 'Por que a função que monta o Observable não deve dar <code>subscribe</code> lá dentro?',
      r: 'Porque quem assina é quem vai usar. Devolvendo o Observable, quem chamou decide quando disparar, pode juntar com outros e pode cancelar. No Angular, muitas vezes quem assina é o próprio template.',
    },
    {
      id: 'r-dolar', b: 'rxjs', fase: 'rxjs-3',
      p: 'Por que o nome <code>gatos$</code> termina com <code>$</code>?',
      r: 'É só convenção: avisa que a variável guarda um Observable (um fluxo de valores que chegam com o tempo), não a lista em si.',
    },
    {
      id: 'r-reduce', b: 'rxjs', fase: 'rxjs-4',
      p: 'Qual operador faz este <code>GROUP BY</code> num Observable, e quando ele emite?',
      pc: c`SELECT cor, COUNT(*) FROM gatos GROUP BY cor`,
      r: '<code>reduce</code>. Ele vai acumulando e emite <b>uma vez só</b>, quando a fonte termina. Se a fonte nunca termina, ele nunca emite.',
      rc: c`reduce((conta, g) => {
  conta[g.cor] = (conta[g.cor] || 0) + 1;
  return conta;
}, {} as Record<string, number>)`,
    },
    {
      id: 'r-record', b: 'rxjs', fase: 'rxjs-4',
      p: 'O que quer dizer o tipo <code>Record&lt;string, number&gt;</code>?',
      r: 'Um objeto em que toda chave é texto e todo valor é número. Tipo <code>{ preto: 2, cinza: 1 }</code>. É o dict do Python com os tipos declarados.',
    },
    {
      id: 'r-switchmap', b: 'rxjs', fase: 'rxjs-5',
      p: 'A pessoa digitou <code>fu</code> e depois <code>fer</code>. A resposta de <code>fu</code> chegou por último e apareceu na tela. Qual operador evita isso?',
      r: '<code>switchMap</code>. A cada termo novo ele troca pra chamada nova e larga a antiga. O <code>mergeMap</code> deixa as duas correrem, e ganha a que chegar por último.',
    },
    {
      id: 'r-distinct', b: 'rxjs', fase: 'rxjs-5',
      p: 'Pra que serve o <code>distinctUntilChanged()</code>?',
      r: 'Ele ignora um valor igual ao anterior. Se a busca recebe <code>fer</code> duas vezes seguidas, a segunda não vira outra chamada pra API.',
    },
  );
})();
