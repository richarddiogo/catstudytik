// Anotação da assinatura da Lambda. O conteúdo vem da mesma chamada exibida no depurador.
(function () {
  window.BECO.anotarArgumentos = function (editor, cm) {
    const balao = document.createElement('div');
    balao.className = 'args-balao';
    balao.innerHTML = '<div class="args-linha"><button type="button" data-arg="event">event</button>' +
      '<button type="button" data-arg="context">context</button><span class="args-resumo"></span></div>' +
      '<div class="args-detalhe" id="args-valor" hidden><strong></strong><div class="args-campos"></div>' +
      '<details><summary></summary><pre tabindex="0"></pre></details></div>';
    const botoes = [...balao.querySelectorAll('button')];
    const resumo = balao.querySelector('.args-resumo');
    const detalhe = balao.querySelector('.args-detalhe');
    const titulo = detalhe.querySelector('strong');
    const campos = detalhe.querySelector('.args-campos');
    const completo = detalhe.querySelector('details');
    const valor = detalhe.querySelector('pre');
    let dados;
    let aberto = null;
    let ultimo = 'event';
    let linha;
    let assinatura;
    let widget;
    let marcas = [];
    completo.addEventListener('toggle', () => widget?.changed());

    function campo(chave, conteudo) {
      const nome = document.createElement('span');
      nome.textContent = chave;
      const item = document.createElement('code');
      item.textContent = conteudo;
      campos.append(nome, item);
    }

    function pintar() {
      if (!dados) return;
      const evento = dados.event;
      const contexto = dados.context;
      const origem = dados.executado ? dados.nome : 'Prévia · ' + dados.nome;
      const caminho = evento && evento.requestContext.http.method + ' ' + evento.rawPath +
        (evento.rawQueryString ? '?' + evento.rawQueryString : '');
      resumo.textContent = dados.carga ? 'Iniciando a Lambda…' : origem + (ultimo === 'event' ? ' · ' + caminho + (contexto && !aberto ? ' · ' + contexto.memory_limit_in_mb + ' MB' : '') :
        contexto ? ' · ' + contexto.function_name + ' · ' + contexto.memory_limit_in_mb + ' MB' : '');
      botoes.forEach(b => {
        b.setAttribute('aria-controls', detalhe.id);
        b.setAttribute('aria-expanded', String(aberto === b.dataset.arg));
        b.setAttribute('aria-label', 'Ver o valor de ' + b.dataset.arg);
      });
      detalhe.hidden = !aberto;
      if (aberto) {
        const pedido = aberto === 'event';
        const objeto = pedido ? evento : contexto;
        titulo.textContent = pedido ? 'Pedido recebido do Gateway' : 'Dados desta execução da Lambda';
        if (!dados.executado && pedido && !dados.carga) titulo.textContent = 'Pedido que o Gateway vai enviar';
        campos.replaceChildren();
        if (objeto && pedido) {
          campo('Método', evento.requestContext.http.method);
          campo('Caminho', evento.rawPath);
          if (evento.rawQueryString) campo('Consulta', evento.rawQueryString);
          if (evento.pathParameters) campo('Parâmetros', JSON.stringify(evento.pathParameters));
          if (evento.body !== undefined) campo('Corpo', evento.body);
        } else if (objeto) {
          campo('Função', contexto.function_name);
          campo('Memória', contexto.memory_limit_in_mb + ' MB');
          campo('Tempo restante', contexto['get_remaining_time_in_millis()'] + ' ms');
        } else {
          campos.textContent = dados.carga ? 'Os argumentos chegam quando o handler é chamado.' :
            'Ao rodar, aparecem o nome da função, a memória e o ID desta execução.';
        }
        completo.hidden = !objeto;
        completo.querySelector('summary').textContent = 'Ver ' + aberto + ' completo';
        valor.textContent = objeto ? JSON.stringify(objeto, null, 2) : '';
        valor.scrollTop = 0;
      }
      if (widget) widget.changed();
    }

    function abrir(parametro) {
      if (aberto !== parametro) completo.open = false;
      ultimo = parametro;
      aberto = parametro;
      pintar();
    }

    balao.addEventListener('click', e => {
      const botao = e.target.closest('[data-arg]');
      if (!botao) return;
      if (aberto !== botao.dataset.arg) return abrir(botao.dataset.arg);
      aberto = null;
      completo.open = false;
      pintar();
    });
    (cm ? editor : balao).addEventListener('keydown', e => {
      if (e.key !== 'Escape' || !aberto) return;
      botoes.find(b => b.dataset.arg === aberto).focus();
      aberto = null;
      completo.open = false;
      pintar();
    });

    function posicionar() {
      let n = 0;
      while (n < cm.lineCount() && !/^\s*def\s+handler\s*\(/.test(cm.getLine(n))) n++;
      const alvo = cm.getLineHandle(n);
      const texto = alvo && cm.getLine(n);
      if (alvo === linha && texto === assinatura) return;
      linha = alvo;
      assinatura = texto;
      cm.operation(() => {
        marcas.forEach(m => m.clear());
        marcas = [];
        if (widget) widget.clear();
        widget = null;
        if (!linha) return;
        for (const m of texto.split(')')[0].matchAll(/\b(event|context)\b/g)) {
          marcas.push(cm.markText({ line: n, ch: m.index }, { line: n, ch: m.index + m[0].length }, {
            className: 'arg-token arg-' + m[0], title: 'Ver o valor de ' + m[0],
          }));
        }
        widget = cm.addLineWidget(linha, balao, { noHScroll: true });
      });
    }

    if (cm) {
      posicionar();
      cm.on('changes', posicionar);
      const sobreArgumento = e => {
        const token = e.target.closest('.arg-token');
        if (token) abrir(token.classList.contains('arg-event') ? 'event' : 'context');
      };
      editor.addEventListener('click', sobreArgumento);
      editor.addEventListener('pointerover', e => {
        if (e.pointerType === 'mouse') sobreArgumento(e);
      });
    } else {
      editor.before(balao);
    }

    return (novo) => {
      if (dados && dados.event === novo.event && dados.context === novo.context &&
          dados.carga === novo.carga && dados.nome === novo.nome) return;
      dados = novo;
      pintar();
    };
  };
})();
