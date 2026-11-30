# A cozinha e o manual

## ecs-1-servico | ponte | Qual é o papel do ECS se a rota já está escrita em FastAPI?
FastAPI associa o método e o caminho a uma função Python. O serviço ECS mantém a quantidade desejada de tarefas executando a aplicação empacotada em container. Na arquitetura do beco, o Gateway encaminha o pedido a esse serviço.
- Comparação | Na Lambda, a AWS invoca o handler por evento. No ECS, o servidor HTTP no container recebe o pedido.

## ecs-1-versao | armadilha | Choli enviou a v2 e a KB ainda está indexando. Qual versão fica ativa?
A v1 continua ativa até o provedor confirmar a publicação da v2. O Python guarda o ID e a versão ativa no SQLite. No desenho, o arquivo do banco fica no EFS e sobrevive à substituição do container.
- Consulta | SELECT id, versao FROM config

## ecs-2-papeis | desafio | Mona perguntou o horário. O que a base de conhecimento faz e o que o LLM recebe?
A KB localiza os trechos da edição ativa do manual. O Python envia a pergunta e esses trechos ao modelo de linguagem. A resposta pode citar a edição usada. Esse uso de busca e geração se chama RAG.
- Fonte | manual v2

## ecs-2-sem-fonte | boss | O manual fala de horário. Mona pergunta o prato do dia. O que a tela deve mostrar?
Se a busca não encontrar um trecho sobre o prato, a API informa que falta uma fonte publicada. Assim a aluna vê de onde veio cada resposta do chat.
- Resposta | {"texto":"Sem fonte publicada.","fontes":[]}
