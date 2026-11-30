# A tela dos gatos

## angular-1-garcom | ponte | Choli clicou em Publicar. Quem leva o documento até o Python?
O componente chama o serviço Angular. O HttpClient envia o POST ao Gateway, que faz o papel do garçom e encaminha o pedido à rota Python.
- Pedido | POST /docs/arquivos

## angular-1-corpo | armadilha | Duas gatas usam a mesma rota. Como o Python sabe qual documento cada uma escolheu?
O corpo do POST leva os dados escolhidos na tela. Confira o corpo além do método e do caminho.
- Corpo | {"titulo": "Manual do beco"}

## angular-2-recibo | desafio | Mona recebeu HTTP 202 e o ID 19. O que já aconteceu?
A API aceitou a pergunta para processamento. Assim como no início de um job do Glue, a tela guarda o ID para acompanhar o resultado.
- Recibo | {"id":"19"}

## angular-2-polling | boss | O GET ainda diz “processando”. Qual pedido a tela repete?
Ela consulta o mesmo ID após um intervalo. Quando o GET traz a resposta pronta, a tela mostra o texto e as fontes e encerra as consultas.
- Consulta | GET /agente/perguntas/19
