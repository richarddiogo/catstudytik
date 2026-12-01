# Beco 404

Jogo de navegador pra quem já trabalha com dados (SQL, Python, Glue, S3) e quer aprender a parte de aplicação: Lambda em Python, API Gateway, Angular e uma API Python no ECS que publica e consulta documentos.

Você é a plantonista nova de um beco onde cada gato que chega na porta é uma requisição. Você escreve o código, aperta **Rodar** e vê quem entra e quem fica do lado de fora. O editor usa o código que você digitou para calcular cada resposta. As fases de Lambda e ECS simulam os comandos de Python usados na trilha.

## Como jogar

[Jogar no GitHub Pages](https://richarddiogo.github.io/catstudytik/). Para rodar localmente, use Node 24, Python 3 e curl. Na primeira instalação, o npm prepara os motores, as fontes, o editor e as cartas.

```sh
npm ci
python3 -m http.server 8803 --bind 127.0.0.1
```

Abra <http://127.0.0.1:8803/>. Depois do preparo, o jogo carrega tudo do mesmo servidor. O GitHub Pages serve esses mesmos arquivos.

O progresso e o rascunho ficam no `localStorage` do navegador. O botão **Continuar** abre a próxima fase pendente no mesmo aparelho.

## Os turnos

| Turno | Assunto | O que ela escreve | Fases |
| --- | --- | --- | --- |
| 1. O Dorminhoco | AWS Lambda em Python | `handler(event, context)` com evento 2.0 do HTTP API, depurador e resposta HTTP | 7 |
| 2. O Porteiro | API Gateway | Tabela de rotas, CORS e authorizer em JSON, passada por um simulador | 4 |
| 3. A Vitrine | Angular | Liga o clique à função, envia um documento por POST, consulta pelo ID com GET e mostra o texto no template | 4 |
| 4. O Vigia | FastAPI no ECS, KB e LLM | Funções Python que ativam uma versão no SQLite e respondem com trechos da base publicada | 2 |

Nas fases de template, a prévia compila o HTML do editor com Angular. Clique no botão para ver a função chamada, o pedido HTTP e o resultado na tela. Os visitantes clicam no mesmo componente ao testar a solução. Na Vitrine, o HttpClient do Angular e o RxJS executam o código do editor com um transporte local. No Vigia, esse cliente envia os pedidos ao simulador do Gateway e das rotas FastAPI. O jogo simula o código do serviço e mantém a configuração de cada visitante em memória. A KB e o LLM são simulados com documentos conhecidos para a aluna conferir cada fonte. O cenário cobre aprovação, publicação pendente, consulta por ID e pergunta sem evidência. Cada visitante começa com uma base isolada.

O código inicial de cada fase já vem quase pronto, com os pontos a mexer marcados como `TODO`. Cada fase tem cinco partes:

- **Você já sabe / Aqui no beco:** a ponte entre uma coisa de dados e a coisa nova (`WHERE` vira query string, partição vira caminho, action do Spark vira `subscribe`).
- **Cola:** a sintaxe que a fase pede. Fica recolhida; abrir não custa estrela.
- **Visitantes:** os casos de teste. Cada um é um gato com um pedido e uma resposta esperada. Alguns são surpresa e só aparecem depois de rodar.
- **Relatório do plantão:** aparece ao passar. Diz onde a comparação com dados quebra e como é na AWS de verdade.
- **</> Por dentro:** raio-X da cena. Mostra as tags HTML do beco lidas da página, e o JavaScript que mexe nelas enquanto os gatos andam. Passar o mouse numa linha acende a tag na cena. Tem um **passo a passo** (a cena para a cada mudança e espera o clique em "Próximo passo") e um console onde ela digita JavaScript de verdade (`placa.textContent = "miau"`) e vê a tag mudar. Serve pra explicar o que é frontend antes do turno de Angular.

Quando o código quebra, a linha errada fica vermelha no editor com um recado em português logo abaixo, já dizendo o conserto e, quando dá, mostrando a linha corrigida (faltou aspas, faltou vírgula, nome digitado errado, recuo). O recado some quando ela mexe no código. A mensagem original da máquina aparece em letra pequena no painel, pra ela ir se acostumando a ler.

Nas fases de Python tem um **depurador** embaixo do editor. Enquanto o gato espera na porta, a linha que está rodando acende no editor, uma de cada vez, e o painel mostra três coisas: a **Entrada do Gateway** (o `event` com o pedido e o `context` da Lambda), o **Backend Python** (a linha em execução e os valores das variáveis) e a **Resposta do Gateway** (status e corpo HTTP enviados ao gato, seguidos do retorno original do Python). No primeiro gato ele mostra também o cold start: o arquivo sendo lido de cima a baixo antes do handler ser chamado. Marcando "parar em cada linha" a cena só anda no clique. Depois da cena, clicar num visitante mostra a execução dele, com um botão pra rever linha por linha.

Na assinatura do handler, toque em `event` ou `context` para abrir o balão de valores. Antes de rodar, dá para consultar o pedido previsto. Durante a rodada, o balão acompanha o gato da vez. Depois, escolha outro gato em **Visitantes** para rever a chamada dele.

A velocidade dos gatos na cena é escolhida ao lado do botão Rodar: lenta, normal ou rápida.

## Cartas (flashcards)

No topo tem dois modos: **Jogo** e **Cartas**. São 33 perguntas no percurso principal (14 de Lambda, 11 de Gateway, 4 de Angular e 4 de ECS e IA). Os dois últimos conjuntos vêm de `cards/angular.md` e `cards/ecs.md`. `python3 scripts/cartas_aplicacao.py` valida os Markdown e gera o JSON e sua versão para o navegador em `vendor/`. Ela responde de cabeça, vira a carta e marca **Errei**, **Quase** ou **Sabia**. Cada rodada tem até 10 cartas, começando pelas que ela menos sabe; a que errou volta no fim da mesma rodada. Cada carta guarda uma memória de 0 a 3, e o baralho mostra quantas estão firmes (2 ou mais). Dá pra filtrar por turno e por "só fases que eu já passei", e a resposta tem um atalho pra abrir a fase no jogo. No teclado: espaço vira, 1, 2 e 3 dão a nota. O endereço `#cartas` abre direto nelas.

## Execução dos exercícios

No endereço normal do jogo, **Rodar** inicia a caminhada do primeiro visitante e calcula a resposta a partir do código do editor. O simulador em JavaScript lê a sintaxe dos exercícios, incluindo funções, dicionários, filtros, laços e o módulo JSON. O depurador acompanha os valores e as linhas desse código. As 17 fases funcionam sem baixar Python ou WebAssembly.

Para experimentar bibliotecas e recursos de Python além dos exemplos, use o parâmetro opcional `?python=completo`. Só nesse modo **Rodar** em Lambda ou ECS carrega Pyodide do próprio site. O ECS então usa SQLite em memória. Ambos os modos usam os mesmos rascunhos e o mesmo progresso. Uma falha de carregamento permite repetir a rodada e preserva as tentativas.

## Parabéns com o jacaré

Quando ela passa de uma fase, o modal de vitória abre com o jacaré dançando e a música da figurinha, debaixo de um "Você acertou!". O mesmo aparece ao fechar uma rodada de cartas sem nenhum "Errei". A figurinha é uma imagem animada (`assets/festa/jacare.webp`) e o som é um áudio à parte (`assets/festa/jacare.mp3`, já gravado mais baixo), que toca uma vez. O botão **Desligar o som** fica embaixo da figurinha e a escolha é lembrada no navegador; com o som ligado, aparece também "ouvir de novo" quando a música acaba.

## Quando não passa: o gatinho explodindo

Se a rodada termina com algum visitante errado, ou o código nem roda, a figurinha do gatinho explodindo (`assets/festa/gatinho.webp`) aparece por cima da cena com "Ainda não" e quantos visitantes ficaram de fora. Não é um modal: some sozinha em 3 segundos, um clique fecha antes, e nada fica travado. O som é o da própria figurinha (`assets/festa/gatinho.mp3`): o grito do gato e a explosão, cortados pra começar junto com a imagem e gravados mais baixo; ele respeita a mesma escolha de som do jacaré, e o botão **Desligar o som** fica ao lado da figurinha. Nas cartas, o gatinho aparece (sem som) ao fechar uma rodada com mais "Errei" que "Sabia".

## No celular

Em tela estreita a fase vira uma tela só, sem rolar a página: a cena fica em cima e as abas escolhem o que aparece embaixo (Missão, Código, Visitantes, Por dentro). O editor é a aba **Código**, com o botão Rodar largo. O depurador vira um carrossel de três cartões que acompanha a execução: Entrada do Gateway, Backend Python e Resposta do Gateway. As cartas também viram uma tela só: os filtros de baralho em duas linhas, a carta ocupando o meio e os botões presos embaixo.

A primeira dica aparece acima do código após 2 erros. Após 3, aparece a segunda, quando a fase tiver duas. Após 4, fica disponível **Ver solução**. Quem quiser ajuda antes pode usar **Dica**. Falhas no carregamento do motor não contam como erros.

As dicas automáticas são gratuitas. Pedir duas dicas ou passar de cinco tentativas reduz a pontuação. Ver a solução vale uma estrela. **Reiniciar** zera as tentativas e as dicas e preserva o recorde.

## Como testar antes de publicar

Com o servidor local aberto, rode `npx playwright install chromium` e `npm test`. Para usar o Chrome já instalado, rode `BECO_CHROME_CHANNEL=chrome npm test`. A variável `BECO_URL` permite testar a distribuição ou o endereço público.

O teste começa com um perfil vazio, roda todos os códigos iniciais e soluções e conclui as fases pelo editor em duas larguras de tela. Confere retomada depois de recarregar, dicas após erros, recuperação de download, estrelas, cartas e as fontes da conversa final. O GitHub Actions roda esse mesmo teste nos arquivos de distribuição antes de cada publicação.

## Pra quem ensina

- `?livre` na URL destranca todas as fases e mostra o botão **Ver solução**.
- No console do navegador, `await BECO.testarTudo()` roda a solução de cada fase (tem que passar em tudo) e o código inicial (tem que falhar em alguma coisa).
- O turno 2 é um simulador simplificado. Os nomes `cors.allowOrigins`, `allowMethods` e `allowHeaders` são os da AWS; o formato `{"lambda": "...", "auth": "jwt"}` é só do jogo.
- As cinco fases e as 14 cartas antigas de TypeScript/RxJS continuam disponíveis em [revisão complementar](https://richarddiogo.github.io/catstudytik/?revisao=rxjs&livre). Os recordes e rascunhos usam os mesmos IDs.
- Nas fases de serviço Angular, o jogo transpila TypeScript sem conferir os tipos.
- O depurador só existe no turno 1. O `context` é uma imitação com os campos mais comuns (`function_name`, `memory_limit_in_mb`, `aws_request_id`, `get_remaining_time_in_millis()`).

## Estrutura

```
index.html
css/estilo.css
js/runners.js        executa Python, o simulador de gateway e TypeScript
js/cena.js           o beco e os gatos em pixel art, desenhados por código
js/main.js           mapa, tela da fase, cartas, estrelas e progresso
js/cartas.js         as perguntas e respostas dos flashcards
js/niveis/*.js       um arquivo por turno, com todas as fases
assets/              retratos dos gatos de cada turno
legado/              o painel de cards antigo (não é usado pelo jogo)
```

Pra criar uma fase, copie um objeto dentro de `js/niveis/` e preencha `sabe`, `aqui`, `missao`, `inicial`, `solucao`, `dicas`, `visitantes` e `relatorio`. Depois rode `await BECO.testarTudo()`.

Pra criar uma carta, acrescente um objeto em `js/cartas.js` com `id`, `b` (o id do turno), `fase`, `p` (pergunta) e `r` (resposta); `pc` e `rc` são blocos de código opcionais. O `testarTudo()` também confere se toda carta aponta pra uma fase que existe.
