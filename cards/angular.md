# A tela dos gatos

## angular-clique-botao | ponte | Choli clicou em Publicar. Como o Angular sabe qual função chamar?
O template liga o evento do botão a enviar(). Essa função chama o HttpClient, que faz o POST ao Gateway.
- Template | <button (click)="enviar()">Publicar</button>

## angular-1-corpo | armadilha | Duas gatas usam a mesma rota. Como o Python sabe qual documento cada uma escolheu?
O corpo do POST leva os dados escolhidos na tela. Confira o corpo além do método e do caminho.
- Corpo | {"titulo": "Manual do beco"}

## angular-2-recibo | desafio | Mona recebeu HTTP 202 e o ID 19. O que já aconteceu?
A API aceitou a pergunta para processamento. Assim como no início de um job do Glue, a tela guarda o ID para acompanhar o resultado.
- Recibo | {"id":"19"}

## angular-tela-resposta | boss | O GET já trouxe a resposta. Como o texto aparece ao lado do botão?
A função consultar() recebe o resultado no subscribe e guarda resposta.texto em mensagem. O template exibe o valor entre chaves duplas.
- Tela | <output>{{ mensagem }}</output>
