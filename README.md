# Beco 404

Jogo de navegador pra quem já trabalha com dados (SQL, Python, Glue, S3) e quer aprender a parte de aplicação: Lambda em Python, API Gateway e a base do Angular (TypeScript e RxJS).

Você é a plantonista nova de um beco onde cada gato que chega na porta é uma requisição. Você escreve o código, aperta **Rodar** e vê quem entra e quem fica do lado de fora. O código é de verdade e roda no próprio navegador.

## Como jogar

Precisa de internet (o Python, o TypeScript e o editor vêm de CDN). Na raiz do repo:

```sh
python3 -m http.server 8795
```

Abra <http://localhost:8795>. Também funciona publicado no GitHub Pages, porque é só HTML, CSS e JavaScript, sem build.

O progresso fica no `localStorage` do navegador.

## Os turnos

| Turno | Assunto | O que ela escreve | Fases |
| --- | --- | --- | --- |
| 1. O Dorminhoco | AWS Lambda em Python | `handler(event, context)` de verdade, no formato de evento 2.0 do HTTP API, rodando com Pyodide | 7 |
| 2. O Porteiro | API Gateway | Tabela de rotas, CORS e authorizer em JSON, passada por um simulador | 4 |
| 3. O Desconfiado | TypeScript e RxJS | Funções e Observables de verdade, com o RxJS oficial | 5 |
| 4. A Vitrine | Angular (componentes, HttpClient) | em obra | |
| 5. O Vigia | ECS Fargate | em obra | |

O código inicial de cada fase já vem quase pronto, com os pontos a mexer marcados como `TODO`. Cada fase tem cinco partes:

- **Você já sabe / Aqui no beco:** a ponte entre uma coisa de dados e a coisa nova (`WHERE` vira query string, partição vira caminho, action do Spark vira `subscribe`).
- **Cola:** a sintaxe que a fase pede. Fica recolhida; abrir não custa estrela.
- **Visitantes:** os casos de teste. Cada um é um gato com um pedido e uma resposta esperada. Alguns são surpresa e só aparecem depois de rodar.
- **Relatório do plantão:** aparece ao passar. Diz onde a comparação com dados quebra e como é na AWS de verdade.
- **</> Por dentro:** raio-X da cena. Mostra as tags HTML do beco lidas da página, e o JavaScript que mexe nelas enquanto os gatos andam. Passar o mouse numa linha acende a tag na cena. Tem um **passo a passo** (a cena para a cada mudança e espera o clique em "Próximo passo") e um console onde ela digita JavaScript de verdade (`placa.textContent = "miau"`) e vê a tag mudar. Serve pra explicar o que é frontend antes do turno de Angular.

Quando o código quebra, a linha errada fica vermelha no editor com um recado em português logo abaixo, já dizendo o conserto e, quando dá, mostrando a linha corrigida (faltou aspas, faltou vírgula, nome digitado errado, recuo). O recado some quando ela mexe no código. A mensagem original da máquina aparece em letra pequena no painel, pra ela ir se acostumando a ler.

Nas fases de Python tem um **depurador** embaixo do editor. Enquanto o gato espera na porta, a linha que está rodando acende no editor, uma de cada vez, e o painel mostra três coisas: o que **entrou** (o `event` inteiro em JSON, com um comentário em cada chave e destaque nas que o código lê, mais o `context`), o que está **rodando** (a linha e as variáveis com o valor daquele momento) e o que **saiu** (o `return` do handler e o que o gateway entrega pro gato). No primeiro gato ele mostra também o cold start: o arquivo sendo lido de cima a baixo antes do handler ser chamado. Marcando "parar em cada linha" a cena só anda no clique. Depois da cena, clicar num visitante mostra a execução dele, com um botão pra rever linha por linha.

A velocidade dos gatos na cena é escolhida ao lado do botão Rodar: lenta, normal ou rápida.

## Cartas (flashcards)

No topo tem dois modos: **Jogo** e **Cartas**. As cartas são 39 perguntas tiradas das fases (14 de Lambda, 11 de API Gateway, 14 de TypeScript e RxJS). Ela responde de cabeça, vira a carta e marca **Errei**, **Quase** ou **Sabia**. Cada rodada tem até 10 cartas, começando pelas que ela menos sabe; a que errou volta no fim da mesma rodada. Cada carta guarda uma memória de 0 a 3, e o baralho mostra quantas estão firmes (2 ou mais). Dá pra filtrar por turno e por "só fases que eu já passei", e a resposta tem um atalho pra abrir a fase no jogo. No teclado: espaço vira, 1, 2 e 3 dão a nota. O endereço `#cartas` abre direto nelas.

## Parabéns com o jacaré

Quando ela passa de uma fase, o modal de vitória abre com o jacaré dançando e a música da figurinha, debaixo de um "Você acertou!". O mesmo aparece ao fechar uma rodada de cartas sem nenhum "Errei". A figurinha é uma imagem animada (`assets/festa/jacare.webp`) e o som é um áudio à parte (`assets/festa/jacare.mp3`, já gravado mais baixo), que toca uma vez. O botão **Desligar o som** fica embaixo da figurinha e a escolha é lembrada no navegador; com o som ligado, aparece também "ouvir de novo" quando a música acaba.

## Quando não passa: o gatinho explodindo

Se a rodada termina com algum visitante errado, ou o código nem roda, a figurinha do gatinho explodindo (`assets/festa/gatinho.webp`) aparece por cima da cena com "Ainda não" e quantos visitantes ficaram de fora. Não é um modal: some sozinha em 3 segundos, um clique fecha antes, e nada fica travado. O som é um miado seguido de uma explosão, os dois sintetizados por código (`assets/festa/gatinho.mp3`), porque o som original da figurinha não foi capturado; ele respeita a mesma escolha de som do jacaré, e o botão **Desligar o som** fica ao lado da figurinha. Nas cartas, o gatinho aparece (sem som) ao fechar uma rodada com mais "Errei" que "Sabia".

## No celular

Em tela estreita a fase vira uma tela só, sem rolar a página: a cena fica em cima e as abas escolhem o que aparece embaixo (Missão, Código, Visitantes, Por dentro). O editor é a aba **Código**, com o botão Rodar largo. O depurador vira um carrossel de três cartões que acompanha a execução: entrou, rodando, saiu. As cartas também viram uma tela só: os quatro baralhos numa linha, a carta ocupando o meio e os botões presos embaixo.

Estrelas: 3 com no máximo 1 dica e 5 tentativas, 2 se pediu a segunda dica ou passou de 5 tentativas, 1 se viu a solução. **Reiniciar** zera a fase pra tentar as 3 de novo.

## Pra quem ensina

- `?livre` na URL destranca todas as fases e mostra o botão **Ver solução**.
- No console do navegador, `await BECO.testarTudo()` roda a solução de cada fase (tem que passar em tudo) e o código inicial (tem que falhar em alguma coisa).
- O turno 2 é um simulador simplificado. Os nomes `cors.allowOrigins`, `allowMethods` e `allowHeaders` são os da AWS; o formato `{"lambda": "...", "auth": "jwt"}` é só do jogo.
- O turno 3 roda o TypeScript sem conferir tipos (a fase 1 avisa disso).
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
