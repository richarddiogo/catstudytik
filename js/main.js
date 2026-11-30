/* Telas do jogo: mapa dos turnos, fase com editor, estrelas e progresso (localStorage). */
(function () {
  const B = window.BECO;
  const CHAVE = 'beco404:v1';
  const ERROS_PARA_DICAS = [2, 3];
  const ERROS_PARA_SOLUCAO = 4;
  const LIVRE = /[?&]livre\b/.test(location.search);
  const $ = (s, raiz) => (raiz || document).querySelector(s);

  const PATENTES = [
    [0, 'Recém-chegada'],
    [8, 'Plantonista'],
    [20, 'Dona do turno'],
    [34, 'Chefe do beco'],
    [48, 'Lenda do Beco 404'],
  ];

  // ---------- estado ----------
  let estado = { niveis: {}, rapido: false, versaoTrilha: 2 };
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE));
    if (salvo && salvo.niveis) {
      estado = salvo;
      if (!estado.versaoTrilha) {
        estado.versaoTrilha = 2;
        estado.liberadosAnteriores = [];
        if (salvo.niveis['rxjs-5']?.estrelas) estado.liberadosAnteriores.push('angular-1');
        if (salvo.niveis['angular-2']?.estrelas) estado.liberadosAnteriores.push('ecs-1');
        salvar();
      }
    }
  } catch (e) {}
  function salvar() {
    try {
      localStorage.setItem(CHAVE, JSON.stringify(estado));
    } catch (e) {}
  }
  function dados(id) {
    if (!estado.niveis[id]) estado.niveis[id] = { estrelas: 0, tentativas: 0, falhas: 0, dicas: 0, dicasPedidas: 0, solucaoVista: false };
    const d = estado.niveis[id];
    d.falhas ??= d.estrelas ? 0 : d.tentativas;
    d.dicasPedidas ??= d.dicas;
    return d;
  }
  function feito(nivel) {
    return dados(nivel.id).estrelas > 0;
  }
  function liberado(mi, ni) {
    const nivel = B.mundos[mi].niveis[ni];
    if (LIVRE || feito(nivel) || estado.liberadosAnteriores?.includes(nivel.id)) return true;
    if (ni > 0) return feito(B.mundos[mi].niveis[ni - 1]);
    if (mi === 0) return true;
    return B.mundos[mi - 1].niveis.every(feito);
  }
  function totalEstrelas() {
    let t = 0;
    B.mundos.forEach((m) => m.niveis.forEach((n) => (t += dados(n.id).estrelas)));
    return t;
  }
  function maxEstrelas() {
    return B.mundos.reduce((s, m) => s + m.niveis.length * 3, 0);
  }
  function patente(total) {
    let nome = PATENTES[0][1];
    let proxima = null;
    PATENTES.forEach((p, i) => {
      if (total >= p[0]) {
        nome = p[1];
        proxima = PATENTES[i + 1] || null;
      }
    });
    return { nome, proxima };
  }
  function estrelasHtml(n, de) {
    let h = '';
    for (let i = 0; i < (de || 3); i++) h += '<span class="estrela' + (i < n ? ' cheia' : '') + '">★</span>';
    return h;
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  const icones = {};
  function iconeGato(pelo) {
    if (!icones[pelo]) icones[pelo] = B.sprite('anda1', pelo).toDataURL();
    return icones[pelo];
  }

  // ---------- topo: a marca, a troca de modo (jogo ou cartas) e a patente ----------
  const ICONE_CARTAS =
    '<svg class="ic" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="3.5" y="6.5" width="10" height="14" rx="2" transform="rotate(-10 8.5 13.5)" fill="none" stroke="currentColor" stroke-width="2"/>' +
    '<rect x="10" y="3.5" width="10" height="14" rx="2" transform="rotate(8 15 10.5)" fill="#14111f" stroke="currentColor" stroke-width="2"/></svg>';
  function topoHtml(modo) {
    const total = totalEstrelas();
    const pat = patente(total);
    const botao = (id, icone, texto, dica) =>
      '<button class="modo' + (modo === id ? ' ativo' : '') + '" data-modo="' + id + '" title="' + dica + '"' + (modo === id ? ' aria-current="page"' : '') + '>' + icone + '<span>' + texto + '</span></button>';
    return (
      '<header class="topo"><div class="marca"><span class="logo">BECO 404</span><span class="marca-sub">plantão noturno de APIs</span></div>' +
      '<nav class="modos" aria-label="Modo">' +
      botao('jogo', '<img class="ic ic-gato" src="' + iconeGato('laranja') + '" alt="">', 'Jogo', 'O beco: escrever código e rodar') +
      botao('cartas', ICONE_CARTAS, 'Cartas', 'Flashcards pra revisar o que as fases ensinam') + '</nav>' +
      '<div class="patente"><div class="patente-nome">' + pat.nome + '</div><div class="patente-estrelas"><span class="estrela cheia">★</span> ' + total + ' / ' + maxEstrelas() +
      (pat.proxima ? ' <span class="patente-prox">· ' + pat.proxima[1] + ' com ' + pat.proxima[0] + '</span>' : '') + '</div></div></header>'
    );
  }
  function ligarModos() {
    $('#app').querySelectorAll('.modo').forEach((b) => b.addEventListener('click', () => (b.dataset.modo === 'cartas' ? mostrarCartas() : mostrarMapa())));
  }
  function endereco(hash) {
    try {
      history.replaceState(null, '', location.pathname + location.search + hash);
    } catch (e) {}
  }

  /* ---------- festa: o jacaré dançando (com som) quando ela acerta ----------
     A figurinha é uma imagem animada, que sempre se mexe. O som é um áudio à parte,
     que toca uma vez, mais baixo, e pode ser desligado (a escolha fica guardada). */
  const FESTA_IMG = 'assets/festa/jacare.webp';
  const FESTA_SOM = 'assets/festa/jacare.mp3';
  const ICONE_SOM =
    '<svg class="ic" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>';
  const ICONE_MUDO =
    '<svg class="ic" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M17 9l5 6M22 9l-5 6"/></svg>';
  let festaSom = null;
  const festa = { tocando: false, barrado: false, livre: false };
  function audioFesta() {
    if (!festaSom) {
      festaSom = new Audio();
      festaSom.preload = 'auto';
      festaSom.src = FESTA_SOM;
      festaSom.volume = 0.7; // o arquivo já foi gravado mais baixo; isto abaixa mais um pouco
      festaSom.addEventListener('ended', () => {
        festa.tocando = false;
        pintarSomFesta();
      });
    }
    return festaSom;
  }
  // O navegador só deixa tocar som fora de um clique se o áudio já tiver sido tocado dentro de um.
  // Por isso o Rodar e a nota da carta "destravam" o áudio (toca e pausa na hora, sem sair som).
  function destravarFesta() {
    if (festa.livre || estado.somDesligado) return;
    festa.livre = true;
    new Image().src = FESTA_IMG; // já vai baixando a figurinha
    [audioFesta(), audioBum()].forEach((a) => {
      const p = a.play();
      a.pause();
      if (p && p.catch) p.catch(() => {});
    });
  }
  function festaHtml(texto) {
    return (
      '<div class="festa"><div class="festa-palco"><img class="festa-img" src="' + FESTA_IMG + '" alt="Jacaré dançando" width="168" height="168"></div>' +
      '<div class="festa-texto">' + texto + '</div>' +
      '<div class="festa-som"><button class="btn btn-fantasma" id="festa-som" type="button"></button><button class="chip oculto" id="festa-de-novo" type="button"></button></div></div>'
    );
  }
  function pintarSomFesta() {
    const b = $('#festa-som');
    if (!b) return;
    const desligado = !!estado.somDesligado;
    b.innerHTML = (desligado ? ICONE_MUDO : ICONE_SOM) + '<span>' + (desligado ? 'Som desligado · ligar' : 'Desligar o som') + '</span>';
    b.classList.toggle('desligado', desligado);
    b.setAttribute('aria-pressed', String(!desligado));
    const n = $('#festa-de-novo');
    n.classList.toggle('oculto', desligado || festa.tocando);
    n.textContent = festa.barrado ? '▶ tocar o som' : '↻ ouvir de novo';
  }
  function tocarSomFesta() {
    const a = audioFesta();
    festa.barrado = false;
    festa.tocando = true;
    try {
      a.currentTime = 0;
    } catch (e) {}
    const p = a.play();
    if (p && p.catch)
      p.catch(() => {
        // o navegador barrou o som: o jacaré dança calado e aparece o botão de tocar
        festa.tocando = false;
        festa.barrado = true;
        pintarSomFesta();
      });
    pintarSomFesta();
  }
  function comecarFesta() {
    $('#festa-som').addEventListener('click', () => {
      estado.somDesligado = !estado.somDesligado;
      salvar();
      if (estado.somDesligado) pararFesta();
      else tocarSomFesta();
      pintarSomFesta();
    });
    $('#festa-de-novo').addEventListener('click', tocarSomFesta);
    if (estado.somDesligado) pintarSomFesta();
    else tocarSomFesta();
  }
  function pararFesta() {
    festa.tocando = false;
    if (festaSom) festaSom.pause(); // áudio não mora na página: se ninguém pausar, ele segue tocando
    if (bumSom) bumSom.pause();
  }

  /* ---------- aviso por cima da cena: "baixando o Python" e "não deu pra baixar" ----------
     Fica na própria cena, e não no painel, porque no celular o painel some atrás da aba Código
     e a pessoa ficava olhando um beco vazio sem saber por quê. */
  function esconderAviso() {
    document.querySelectorAll('.palco-aviso').forEach((a) => a.remove());
  }
  function mostrarAviso(o) {
    const palco = $('#palco');
    if (!palco) return;
    esconderAviso();
    const a = document.createElement('div');
    a.className = 'palco-aviso' + (o.falha ? ' falha' : '');
    a.innerHTML =
      (o.falha ? '' : '<div class="aviso-pontos"><i></i><i></i><i></i></div>') +
      '<div class="aviso-titulo">' + esc(o.titulo) + '</div><div class="aviso-texto">' + esc(o.texto) + '</div>' +
      (o.botao ? '<button class="btn btn-rodar aviso-botao" type="button">' + esc(o.botao) + '</button>' : '');
    palco.appendChild(a);
    const b = $('.aviso-botao', a);
    if (b) b.addEventListener('click', rodar);
  }
  const NOME_MOTOR = { python: 'o Python', ts: 'o TypeScript', angular: 'o Angular', template: 'o Angular', ecs: 'o laboratório Python' };

  /* ---------- quando não passa: o gatinho explodindo ----------
     Aparece por cima da cena, sem travar nada, e some sozinho depois de uma volta da
     figurinha (3 s). Um clique fecha antes. Errar é o normal aqui, então não é um modal. */
  const PERDEU_IMG = 'assets/festa/gatinho.webp';
  const PERDEU_SOM = 'assets/festa/gatinho.mp3?v=3'; // o som da própria figurinha: o grito do gato e, aos 1,9 s, a explosão (junto com o clarão)
  let gatinho = null; // a figurinha baixada uma vez; cada aparição ganha um endereço novo e recomeça do início
  let derrotaRelogio = null;
  let bumSom = null;
  function audioBum() {
    if (!bumSom) {
      bumSom = new Audio();
      bumSom.preload = 'auto';
      bumSom.src = PERDEU_SOM;
      bumSom.volume = 0.7;
    }
    return bumSom;
  }
  function baixarGatinho() {
    if (!gatinho)
      gatinho = fetch(PERDEU_IMG)
        .then((r) => (r.ok ? r.blob() : null))
        .catch(() => null);
    return gatinho;
  }
  function esconderDerrota() {
    clearTimeout(derrotaRelogio);
    if (bumSom) bumSom.pause();
    document.querySelectorAll('.derrota').forEach((d) => d.remove());
  }
  async function mostrarDerrota(titulo, detalhe) {
    const sessao = atual;
    const blob = await baixarGatinho();
    const palco = $('#palco');
    if (!palco || atual !== sessao || atual.rodando) return;
    esconderDerrota();
    const url = blob ? URL.createObjectURL(blob) : PERDEU_IMG;
    const d = document.createElement('div');
    d.className = 'derrota';
    d.title = 'clique pra fechar';
    d.innerHTML =
      '<img src="' + url + '" alt="Gatinho explodindo"><div class="derrota-lado"><div class="derrota-titulo">' + esc(titulo) + '</div><div class="derrota-detalhe">' + esc(detalhe) + '</div>' +
      '<button class="btn btn-fantasma derrota-som" type="button"></button></div>';
    palco.appendChild(d);
    const sair = () => {
      clearTimeout(derrotaRelogio);
      d.classList.add('saindo');
      setTimeout(() => {
        d.remove();
        if (blob) URL.revokeObjectURL(url);
      }, 220);
    };
    // o som: mesma escolha do jacaré (ligado ou desligado), com o botão ao lado da figurinha
    const botao = d.querySelector('.derrota-som');
    const pintar = () => {
      botao.innerHTML = (estado.somDesligado ? ICONE_MUDO : ICONE_SOM) + '<span>' + (estado.somDesligado ? 'Som desligado · ligar' : 'Desligar o som') + '</span>';
      botao.classList.toggle('desligado', !!estado.somDesligado);
    };
    botao.addEventListener('click', (e) => {
      e.stopPropagation(); // não fecha o aviso
      estado.somDesligado = !estado.somDesligado;
      salvar();
      if (estado.somDesligado) audioBum().pause();
      pintar();
      clearTimeout(derrotaRelogio);
      derrotaRelogio = setTimeout(sair, 2500);
    });
    pintar();
    if (!estado.somDesligado) {
      const a = audioBum();
      try {
        a.currentTime = 0;
      } catch (e) {}
      const p = a.play();
      if (p && p.catch) p.catch(() => {});
    }
    d.addEventListener('click', sair);
    derrotaRelogio = setTimeout(sair, 3000); // uma volta inteira da figurinha
  }

  // ---------- cartas (flashcards) ----------
  const TAM_RODADA = 10;
  let mesa = null; // { baralho, fila, i, virada, placar, repetidas }

  // memória de cada carta: 0 (nova ou errou) até 3. Sobe quando ela sabia, cai quando errou.
  function memoria(id) {
    return (estado.cartas && estado.cartas[id]) || 0;
  }
  function faseDaCarta(c) {
    for (let mi = 0; mi < B.mundos.length; mi++) {
      const ni = B.mundos[mi].niveis.findIndex((n) => n.id === c.fase);
      if (ni >= 0) return { mi, ni, mundo: B.mundos[mi], nivel: B.mundos[mi].niveis[ni] };
    }
    return null;
  }
  function soPassei() {
    if (estado.cartasSoPassei !== undefined) return estado.cartasSoPassei;
    return !LIVRE && B.mundos.some((m) => m.niveis.some(feito));
  }
  function cartasDe(baralho, filtrar) {
    return B.cartas.filter((c) => {
      if (baralho !== 'tudo' && c.b !== baralho) return false;
      if (!filtrar) return true;
      const f = faseDaCarta(c);
      return f && feito(f.nivel);
    });
  }
  function embaralhar(lista) {
    const a = lista.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function novaRodada(baralho) {
    // primeiro as que ela menos sabe; entre iguais, sorteio
    const lista = embaralhar(cartasDe(baralho, soPassei())).sort((a, b) => memoria(a.id) - memoria(b.id));
    mesa = { baralho, fila: lista.slice(0, TAM_RODADA), i: 0, virada: false, placar: { errei: 0, quase: 0, sabia: 0 }, repetidas: {} };
  }

  function mostrarCartas(baralho) {
    if (atual) sairDaFase();
    pararFesta();
    document.body.className = 'nas-cartas';
    novaRodada(baralho || (mesa && mesa.baralho) || 'tudo');
    $('#app').innerHTML = topoHtml('cartas') + '<main class="cartas-tela"><div id="cartas-topo"></div><div id="mesa"></div></main>';
    ligarModos();
    endereco('#cartas');
    pintarBaralhos();
    pintarMesa();
    window.scrollTo(0, 0);
  }

  function pintarBaralhos() {
    const CURTOS = { lambda: 'Lambda', gateway: 'Gateway', rxjs: 'TS e RxJS', angular: 'Angular', ecs: 'ECS e IA' }; // nome que cabe no celular
    const baralhos = [{ id: 'tudo', nome: 'Tudo', curto: 'Tudo' }].concat(B.mundos.map((m) => ({ id: m.id, nome: m.assunto.split(/[:,]/)[0], curto: CURTOS[m.id] || m.nome })));
    const h = baralhos
      .map((b) => {
        const todas = cartasDe(b.id, false);
        const firmes = todas.filter((c) => memoria(c.id) >= 2).length;
        return (
          '<button class="baralho' + (mesa.baralho === b.id ? ' ativo' : '') + '" data-b="' + b.id + '" title="' + esc(b.nome) + ': ' + firmes + ' de ' + todas.length + ' cartas firmes">' +
          '<span class="baralho-nome"><span class="so-largo">' + esc(b.nome) + '</span><span class="so-estreito">' + esc(b.curto) + '</span></span>' +
          '<span class="baralho-conta">' + firmes + ' de ' + todas.length + '<span class="so-largo"> firmes</span></span><span class="barra"><i style="width:' + Math.round((firmes / Math.max(1, todas.length)) * 100) + '%"></i></span></button>'
        );
      })
      .join('');
    $('#cartas-topo').innerHTML =
      '<section class="intro"><h1>Cartas do plantão</h1><p>Uma pergunta por carta, tirada das fases do jogo. Responda de cabeça, vire a carta e diga com honestidade se sabia. As que você errar voltam primeiro.</p></section>' +
      '<div class="baralhos">' + h + '</div>' +
      '<label class="cartas-filtro"><input type="checkbox" id="so-passei"' + (soPassei() ? ' checked' : '') + '> só das fases que eu já passei</label>';
    $('#cartas-topo').querySelectorAll('.baralho').forEach((b) =>
      b.addEventListener('click', () => {
        novaRodada(b.dataset.b);
        pintarBaralhos();
        pintarMesa();
      })
    );
    $('#so-passei').addEventListener('change', (e) => {
      estado.cartasSoPassei = e.target.checked;
      salvar();
      novaRodada(mesa.baralho);
      pintarMesa();
    });
  }

  function pintarMesa() {
    const el = $('#mesa');
    if (!el) return;
    pararFesta();
    if (!mesa.fila.length) {
      el.innerHTML =
        '<div class="caixa mesa-vazia"><p>Nenhuma carta aqui ainda: você não passou de nenhuma fase deste baralho.</p>' +
        '<div class="mesa-botoes"><button class="btn btn-rodar" id="c-todas">Mostrar todas mesmo assim</button><button class="btn btn-fantasma" id="c-jogo">Ir jogar</button></div></div>';
      $('#c-todas').addEventListener('click', () => {
        estado.cartasSoPassei = false;
        salvar();
        novaRodada(mesa.baralho);
        pintarBaralhos();
        pintarMesa();
      });
      $('#c-jogo').addEventListener('click', mostrarMapa);
      return;
    }
    if (mesa.i >= mesa.fila.length) {
      const p = mesa.placar;
      const frase = !p.errei && !p.quase ? 'Sabia todas. O beco está em boas mãos.' : p.errei > p.sabia ? 'Mais erro que acerto. Normal na primeira volta: as erradas voltam primeiro.' : 'Boa rodada. As que ficaram no quase e no errei voltam primeiro.';
      const semErro = !p.errei && p.sabia > 0;
      const foiMal = p.errei > p.sabia;
      el.innerHTML =
        '<div class="caixa mesa-fim">' + (semErro ? festaHtml('RODADA SEM ERRO!') : '') +
        (foiMal ? '<div class="festa"><div class="festa-palco perdeu"><img class="festa-img" src="' + PERDEU_IMG + '" alt="Gatinho explodindo" width="168" height="168"></div><div class="festa-texto perdeu">ESSA EXPLODIU</div></div>' : '') + '<div class="rotulo">RODADA FECHADA</div><div class="mesa-placar"><span class="nota-sabia">' + p.sabia + ' sabia</span><span class="nota-quase">' + p.quase + ' quase</span><span class="nota-errei">' + p.errei + ' errei</span></div>' +
        '<p>' + frase + '</p><div class="mesa-botoes"><button class="btn btn-rodar" id="c-mais">Mais uma rodada</button><button class="btn btn-fantasma" id="c-jogo">Voltar pro jogo</button></div></div>';
      $('#c-mais').addEventListener('click', () => {
        novaRodada(mesa.baralho);
        pintarMesa();
      });
      $('#c-jogo').addEventListener('click', mostrarMapa);
      if (semErro) comecarFesta();
      return;
    }
    const c = mesa.fila[mesa.i];
    const f = faseDaCarta(c);
    const m = memoria(c.id);
    const pre = (codigo) => (codigo ? '<pre class="carta-codigo">' + esc(codigo) + '</pre>' : '');
    let h =
      '<div class="mesa-conta"><span>carta ' + (mesa.i + 1) + ' de ' + mesa.fila.length + '</span><span class="barra"><i style="width:' + Math.round((mesa.i / mesa.fila.length) * 100) + '%"></i></span></div>' +
      '<div class="carta' + (mesa.virada ? ' virada' : '') + '" id="carta" tabindex="0" role="button" aria-label="' + (mesa.virada ? 'Resposta' : 'Pergunta. Toque pra ver a resposta') + '">' +
      '<div class="carta-cabeca"><span class="carta-baralho">' + esc(f.mundo.nome) + ' · fase ' + (f.ni + 1) + '</span>' +
      '<span class="carta-memoria" title="Memória desta carta: sobe quando você sabia, zera quando errou">' + [1, 2, 3].map((k) => '<i class="' + (k <= m ? 'cheio' : '') + '"></i>').join('') + '</span></div>';
    if (!mesa.virada) {
      h += '<div class="rotulo">PERGUNTA</div><div class="carta-texto">' + c.p + '</div>' + pre(c.pc) + '<div class="carta-dica">toque na carta pra ver a resposta</div>';
    } else {
      h += '<div class="carta-lembra">' + c.p + '</div><div class="rotulo">RESPOSTA</div><div class="carta-texto">' + c.r + '</div>' + pre(c.rc) +
        '<button class="carta-fase" id="c-fase"' + (liberado(f.mi, f.ni) ? '' : ' disabled') + '>' + (liberado(f.mi, f.ni) ? '▶ abrir no jogo: ' + esc(f.nivel.titulo) : 'fase ainda trancada: ' + esc(f.nivel.titulo)) + '</button>';
    }
    h += '</div>';
    if (!mesa.virada) h += '<div class="mesa-botoes"><button class="btn btn-rodar btn-largo" id="c-virar">Ver resposta <kbd>espaço</kbd></button></div>';
    else
      h +=
        '<div class="mesa-botoes notas"><button class="btn nota nota-errei" data-n="errei">Errei <kbd>1</kbd></button><button class="btn nota nota-quase" data-n="quase">Quase <kbd>2</kbd></button><button class="btn nota nota-sabia" data-n="sabia">Sabia <kbd>3</kbd></button></div>';
    el.innerHTML = h;
    $('#carta').addEventListener('click', virarCarta);
    if ($('#c-virar')) $('#c-virar').addEventListener('click', virarCarta);
    el.querySelectorAll('.nota').forEach((b) => b.addEventListener('click', () => notaCarta(b.dataset.n)));
    if ($('#c-fase')) $('#c-fase').addEventListener('click', () => abrirNivel(f.mi, f.ni));
  }

  function virarCarta() {
    if (!mesa || mesa.virada || mesa.i >= mesa.fila.length) return;
    mesa.virada = true;
    pintarMesa();
  }
  function notaCarta(nota) {
    if (!mesa || !mesa.virada) return;
    destravarFesta();
    const c = mesa.fila[mesa.i];
    const m = memoria(c.id);
    estado.cartas = estado.cartas || {};
    estado.cartas[c.id] = nota === 'sabia' ? Math.min(3, m + 1) : nota === 'quase' ? Math.min(m, 1) : 0;
    salvar();
    mesa.placar[nota]++;
    // carta errada volta uma vez no fim da mesma rodada
    if (nota === 'errei' && !mesa.repetidas[c.id]) {
      mesa.repetidas[c.id] = true;
      mesa.fila.push(c);
    }
    mesa.i++;
    mesa.virada = false;
    pintarBaralhos();
    pintarMesa();
  }

  // ---------- mapa ----------
  function mostrarMapa() {
    if (atual) sairDaFase();
    pararFesta();
    const comProgresso = Object.values(estado.niveis).some(d => d.estrelas || d.tentativas || d.codigo);
    let continuar;
    const mundos = B.mundos
      .map((m, mi) => {
        const aberto = liberado(mi, 0);
        const feitos = m.niveis.filter(feito).length;
        const fases = m.niveis
          .map((n, ni) => {
            const lib = liberado(mi, ni);
            const d = dados(n.id);
            if (comProgresso && lib && !feito(n) && !continuar) continuar = { mi, ni, titulo: n.titulo };
            return (
              '<button class="no' + (lib ? '' : ' trancado') + (d.estrelas ? ' feito' : '') + (n.chefe ? ' chefe' : '') + '" ' + (lib ? '' : 'disabled ') +
              'data-m="' + mi + '" data-n="' + ni + '" title="' + esc(n.titulo) + '">' +
              '<span class="no-num">' + (n.chefe ? 'CHEFE' : ni + 1) + '</span>' +
              '<span class="no-titulo">' + esc(n.titulo) + '</span>' +
              '<span class="no-estrelas">' + (lib ? estrelasHtml(d.estrelas) : 'trancada') + '</span></button>'
            );
          })
          .join('');
        return (
          '<section class="mundo' + (aberto ? '' : ' fechado') + '">' +
          '<div class="mundo-cabeca"><img class="retrato" src="' + m.retrato + '" alt="">' +
          '<div><div class="mundo-turno">TURNO ' + (mi + 1) + ' · ' + feitos + '/' + m.niveis.length + '</div>' +
          '<h2>' + esc(m.nome) + '</h2><div class="mundo-assunto">' + esc(m.assunto) + '</div>' +
          '<p class="mundo-fala">' + esc(m.fala) + '</p></div></div>' +
          '<div class="trilha">' + fases + '</div></section>'
        );
      })
      .join('');
    $('#app').innerHTML =
      topoHtml('jogo') +
      '<main class="mapa"><section class="intro"><h1>Cada gato na porta é uma requisição.</h1>' +
      (continuar ? '<button class="btn btn-rodar" id="continuar">Continuar · ' + esc(continuar.titulo) + ' →</button>' : '<p>Abra uma fase, mude o trecho indicado e aperte <b>Rodar</b>. Cada gato na fila testa uma resposta do seu código.</p>') +
      '<p class="intro-regra">Se errar duas vezes, a primeira dica aparece sozinha.</p></section>' +
      mundos + '</main>';
    document.body.className = 'no-mapa';
    ligarModos();
    endereco('');
    if (continuar) $('#continuar').addEventListener('click', () => abrirNivel(continuar.mi, continuar.ni));
    $('#app').querySelectorAll('.no:not([disabled])').forEach((b) => b.addEventListener('click', () => abrirNivel(+b.dataset.m, +b.dataset.n)));
    window.scrollTo(0, 0);
  }

  // ---------- fase ----------
  let passoAPasso = false; // aba "Por dentro": a cena para a cada mudança e espera um clique
  let atual = null; // { mi, ni, mundo, nivel, editor, cena, resultados, mostrados, revelado, rodando, aba, aberto }

  function criarEditor(el, mundo, valor, nivel) {
    const recuo = mundo.linguagem === 'python' ? 4 : 2;
    if (window.CodeMirror) {
      const modo = nivel.tipo === 'template' ? { name: 'xml', htmlMode: true } : mundo.linguagem === 'python' ? 'python' : mundo.linguagem === 'json' ? { name: 'javascript', json: true } : 'text/typescript';
      const cm = window.CodeMirror(el, {
        value: valor,
        mode: modo,
        theme: 'beco',
        lineNumbers: true,
        indentUnit: recuo,
        tabSize: recuo,
        indentWithTabs: false,
        lineWrapping: false,
        extraKeys: {
          'Ctrl-Enter': () => rodar(),
          'Cmd-Enter': () => rodar(),
          Tab: (c) => (c.somethingSelected() ? c.indentSelection('add') : c.replaceSelection(' '.repeat(recuo), 'end')),
          'Shift-Tab': (c) => c.indentSelection('subtract'),
        },
      });
      // erro na própria linha: fundo vermelho e um recado logo abaixo, que some quando ela mexe no código
      let marca = null;
      const desmarcar = () => {
        if (!marca) return;
        cm.removeLineClass(marca.linha, 'background', 'linha-erro');
        cm.removeLineClass(marca.linha, 'gutter', 'calha-erro');
        marca.recado.clear();
        marca = null;
      };
      const marcar = (n, texto, depois) => {
        desmarcar();
        const i = Math.max(0, Math.min(cm.lineCount() - 1, n - 1));
        const linha = cm.getLineHandle(i);
        const no = document.createElement('div');
        no.className = 'recado-erro';
        no.textContent = '▲ ' + texto;
        if (depois) {
          const t = document.createElement('div');
          t.className = 'recado-tente';
          t.textContent = 'Tente assim:  ' + depois;
          no.appendChild(t);
        }
        cm.addLineClass(linha, 'background', 'linha-erro');
        cm.addLineClass(linha, 'gutter', 'calha-erro');
        marca = { linha, recado: cm.addLineWidget(linha, no, { coverGutter: false, noHScroll: true }) };
        cm.scrollIntoView({ line: i, ch: 0 }, 60);
      };
      // depurador: a linha (ou o comando de várias linhas) que está rodando agora
      let agora = [];
      const desapontar = () => {
        agora.forEach((h) => {
          cm.removeLineClass(h, 'background', 'linha-agora');
          cm.removeLineClass(h, 'background', 'linha-agora-erro');
          cm.removeLineClass(h, 'gutter', 'calha-agora');
        });
        agora = [];
      };
      const apontar = (ini, fim, erro) => {
        desapontar();
        for (let n = ini; n <= (fim || ini); n++) {
          if (n < 1 || n > cm.lineCount()) continue;
          const h = cm.getLineHandle(n - 1);
          cm.addLineClass(h, 'background', erro ? 'linha-agora-erro' : 'linha-agora');
          cm.addLineClass(h, 'gutter', 'calha-agora');
          agora.push(h);
        }
        cm.scrollIntoView({ line: Math.max(0, ini - 1), ch: 0 }, 50);
      };
      cm.on('change', () => {
        desmarcar();
        guardarCodigo();
      });
      setTimeout(() => cm.refresh(), 0);
      const argumentos = nivel.tipo === 'python' ? B.anotarArgumentos(el, cm) : null;
      return { argumentos, ler: () => cm.getValue(), escrever: (v) => cm.setValue(v), focar: () => cm.focus(), marcar, desmarcar, apontar, desapontar, ajustar: () => cm.refresh() };
    }
    const ta = document.createElement('textarea');
    ta.className = 'editor-simples';
    ta.spellcheck = false;
    ta.value = valor;
    ta.addEventListener('input', () => guardarCodigo());
    el.appendChild(ta);
    const argumentos = nivel.tipo === 'python' ? B.anotarArgumentos(el, null) : null;
    return { argumentos, ler: () => ta.value, escrever: (v) => (ta.value = v), focar: () => ta.focus(), marcar: () => {}, desmarcar: () => {}, apontar: () => {}, desapontar: () => {}, ajustar: () => {} };
  }

  let relogio = null;
  function guardarCodigo() {
    atual?.previa?.atualizar();
    clearTimeout(relogio);
    relogio = setTimeout(salvarRascunho, 400);
  }
  function salvarRascunho() {
    if (!atual || !atual.editor) return;
    clearTimeout(relogio);
    dados(atual.nivel.id).codigo = atual.editor.ler();
    salvar();
  }
  window.addEventListener('pagehide', salvarRascunho);

  function previaAngular(editor, nivel) {
    const painel = $('#previa-angular');
    if (!painel) return;
    const suporte = painel.querySelector('.previa-controle');
    const rede = painel.querySelector('.previa-rede');
    let tela;
    let timer;
    let versao = 0;
    function descartar() {
      versao++;
      clearTimeout(timer);
      tela?.destruir();
      tela = null;
    }
    async function montar(vez, codigo) {
      const host = document.createElement('div');
      try {
        await B.aquecer(nivel.tipo);
        if (vez !== versao) return;
        const nova = await BecoAngular.montarBotao(host, codigo, nivel.visitantes[0]);
        if (vez !== versao) return nova.destruir();
        tela = nova;
        suporte.replaceChildren(host);
        rede.textContent = 'Nenhum pedido enviado';
      } catch (erro) {
        if (vez === versao) rede.textContent = 'Confira o template · ' + erro.message;
      }
    }
    function atualizar() {
      descartar();
      suporte.replaceChildren();
      rede.textContent = 'Preparando a prévia…';
      const vez = versao;
      timer = setTimeout(() => montar(vez, editor.ler()), 180);
    }
    painel.addEventListener('click', e => {
      if (!tela || !e.target.closest('button')) return;
      try {
        tela.atualizar();
        const pedido = tela.pedidos.at(-1);
        const caminho = pedido ? pedido.metodo + ' ' + pedido.rota : 'Nenhum pedido enviado';
        rede.textContent = tela.acao ? tela.acao + ' → ' + caminho : caminho;
      } catch (erro) {
        rede.textContent = 'Confira a função do botão · ' + erro.message;
      }
    });
    atualizar();
    return { atualizar, descartar };
  }

  function sairDaFase() {
    if (!atual) return;
    salvarRascunho();
    atual.previa?.descartar();
    atual.cena.limpar();
    soltarLinha();
    cancelAnimationFrame(atual.cena.raf);
    atual = null;
  }

  function abrirNivel(mi, ni) {
    if (atual) sairDaFase();
    pararFesta();
    const mundo = B.mundos[mi];
    const nivel = mundo.niveis[ni];
    const d = dados(nivel.id);
    document.body.className = 'na-fase';
    $('#app').innerHTML =
      '<header class="topo topo-fase"><button class="btn btn-fantasma" id="voltar">← Mapa</button>' +
      '<div class="fase-titulo"><span class="fase-turno">TURNO ' + (mi + 1) + ' · ' + esc(mundo.nome) + '</span>' +
      '<h1>' + (nivel.chefe ? '<span class="selo-chefe">CHEFE</span> ' : 'Fase ' + (ni + 1) + ': ') + esc(nivel.titulo) + '</h1></div>' +
      '<div class="fase-recorde" id="recorde"></div>' +
      '<button class="btn btn-fantasma btn-icone" id="ir-cartas" title="Flashcards deste turno" aria-label="Flashcards deste turno">' + ICONE_CARTAS + '</button></header>' +
      '<div class="fase"><section class="col-esq">' +
      '<div class="palco" id="palco"><canvas id="cena"></canvas><div class="sobre" id="sobre"><div class="placa">BECO 404</div></div></div>' +
      '<div class="abas"><button class="aba" data-aba="missao">Missão</button><button class="aba aba-codigo" data-aba="codigo">Código</button><button class="aba" data-aba="visitantes">Visitantes <span id="placar"></span></button>' +
      '<button class="aba aba-dentro" data-aba="dentro" title="Mostra as tags HTML da cena e o JavaScript mexendo nelas">&lt;/&gt; Por dentro</button></div>' +
      '<div class="painel" id="painel"></div></section>' +
      '<section class="col-dir"><div class="barra-editor"><span class="arquivo">' + esc(nivel.arquivo || mundo.arquivo) + '</span><span class="espaco"></span>' +
      '<button class="btn btn-fantasma" id="dica">Dica</button><button class="btn btn-fantasma" id="reiniciar">Reiniciar</button>' +
      '<button class="btn btn-fantasma oculto" id="solucao">Ver solução</button>' +
      '<label class="rapido" title="Velocidade dos gatos na cena">velocidade <select id="velocidade"><option value="lento">lenta</option><option value="normal">normal</option><option value="rapido">rápida</option></select></label>' +
      '<button class="btn btn-rodar" id="rodar">▶ Rodar <span class="atalho"><kbd>Ctrl</kbd>+<kbd>Enter</kbd></span></button></div>' +
      '<div id="dica-editor" class="dica-editor" role="status" aria-live="polite"></div>' +
      '<div id="editor"></div>' +
      (nivel.tipo === 'template' ? '<div id="previa-angular"><span class="rotulo">PRÉVIA · CHOLI</span><div class="previa-controle"></div><span class="previa-rede" role="status"></span></div>' : '') +
      (nivel.tipo === 'python' ? htmlDepurador() : '') + '</section></div>';

    atual = { mi, ni, mundo, nivel, resultados: null, mostrados: 0, revelado: false, rodando: false, aba: 'missao', aberto: -1, erroGeral: null, logJs: [], htmlAntes: [] };
    atual.cena = new B.Cena($('#cena'), $('#sobre'));
    const sessaoCena = atual;
    atual.cena.aoMexer = (js, nota) => {
      if (atual !== sessaoCena) return;
      atual.logJs.push({ js, nota });
      if (atual.logJs.length > 12) atual.logJs.shift();
      if (atual.aba === 'dentro') painelDentro();
    };
    atual.cena.passoAPasso = passoAPasso;
    atual.cena.aoPausar = (pausada) => {
      if (atual === sessaoCena) marcarPausa(pausada);
    };
    atual.cena.definirMundo(mundo.mascote);
    atual.editor = criarEditor($('#editor'), mundo, d.codigo !== undefined ? d.codigo : nivel.inicial, nivel);
    atual.previa = previaAngular(atual.editor, nivel);
    ligarDepurador();

    $('#voltar').addEventListener('click', mostrarMapa);
    $('#ir-cartas').addEventListener('click', () => mostrarCartas(mundo.id));
    $('#rodar').addEventListener('click', rodar);
    $('#dica').addEventListener('click', pedirDica);
    $('#reiniciar').addEventListener('click', reiniciar);
    $('#solucao').addEventListener('click', verSolucao);
    $('#velocidade').value = velocidade();
    $('#velocidade').addEventListener('change', (e) => {
      estado.velocidade = e.target.value;
      salvar();
    });
    $('#app').querySelectorAll('.aba').forEach((a) => a.addEventListener('click', () => trocarAba(a.dataset.aba)));
    atualizarBarra();
    atualizarDica();
    trocarAba('missao');
    B.aquecer(nivel.tipo).catch(() => {});
    window.scrollTo(0, 0);
  }

  function atualizarBarra() {
    const d = dados(atual.nivel.id);
    $('#recorde').innerHTML = d.estrelas ? 'seu recorde ' + estrelasHtml(d.estrelas) : 'tentativas: ' + d.tentativas;
    const visiveis = dicasVisiveis(d, atual.nivel);
    $('#dica').textContent = visiveis >= atual.nivel.dicas.length ? 'Ver dicas' : visiveis ? 'Mais uma dica' : 'Dica';
    $('#solucao').classList.toggle('oculto', !(LIVRE || d.solucaoVista || d.falhas >= ERROS_PARA_SOLUCAO));
    const vis = atual.nivel.visitantes;
    const ok = atual.resultados ? atual.resultados.slice(0, atual.mostrados).filter((r) => r.ok).length : 0;
    $('#placar').textContent = atual.resultados ? ok + '/' + vis.length : '(' + vis.length + ')';
  }

  const RITMOS = { lento: 3.2, normal: 1.8, rapido: 0.3 };
  function velocidade() {
    return RITMOS[estado.velocidade] ? estado.velocidade : estado.rapido ? 'rapido' : 'normal';
  }

  function trocarAba(aba) {
    if (aba !== 'dentro' && atual.aba === 'dentro') atual.cena.avancar(); // não deixa a cena presa numa pausa
    atual.aba = aba;
    $('#app').querySelectorAll('.aba').forEach((a) => a.classList.toggle('ativa', a.dataset.aba === aba));
    $('#palco').classList.toggle('raio-x', aba === 'dentro');
    atual.cena.raioX = aba === 'dentro';
    // no celular o editor é uma aba: a cena fica em cima e embaixo aparece o painel OU o código
    $('.fase').classList.toggle('ver-codigo', aba === 'codigo');
    if (aba === 'missao') painelMissao();
    else if (aba === 'dentro') painelDentro();
    else if (aba === 'codigo') atual.editor.ajustar();
    else painelVisitantes();
  }
  const telaPequena = window.matchMedia('(max-width: 880px)');
  telaPequena.addEventListener('change', () => {
    if (!atual) return;
    if (!telaPequena.matches && atual.aba === 'codigo') trocarAba('missao'); // tela grande não tem aba Código
    atual.editor.ajustar();
  });

  /* Aba "Por dentro": as tags HTML da cena lidas da página de verdade, e o JavaScript
     que a cena acabou de rodar. Serve pra explicar o que é frontend. */
  function linhasHtml() {
    const tag = (el) => {
      if (!el) return '(você apagou esta tag: use o botão Desfazer)';
      const classe = el.className ? ' class="' + el.className + '"' : '';
      const estilo = el.getAttribute('style') ? ' style="' + el.getAttribute('style') + '"' : '';
      return '<div' + classe + estilo + '>' + el.textContent + '</div>';
    };
    const sobre = $('#sobre');
    return [
      { t: '<div class="palco">', alvo: '#palco' },
      { t: '  <canvas id="cena" width="256" height="120"></canvas>', alvo: '#cena', nota: 'o beco e os gatos são pixels pintados aqui dentro pelo JavaScript' },
      { t: '  <div class="sobre">', alvo: '#sobre' },
      { t: '    ' + tag($('.placa', sobre)), alvo: '.placa' },
      { t: '    ' + tag($('.balao-pedido', sobre)), alvo: '.balao-pedido' },
      { t: '    ' + tag($('.balao-porta', sobre)), alvo: '.balao-porta' },
      { t: '  </div>' },
      { t: '</div>' },
    ];
  }
  function pintarHtml(t) {
    return esc(t)
      .replace(/(&lt;\/?)([a-z]+)/g, '$1<span class="h-tag">$2</span>')
      .replace(/([a-z]+)=(&quot;.*?&quot;)/g, '<span class="h-atr">$1</span>=<span class="h-val">$2</span>');
  }
  const EXEMPLOS_CONSOLE = [
    'placa.textContent = "BECO DA ANA"',
    'placa.style.color = "hotpink"',
    'balaoPedido.textContent = "GET /sardinha"',
    'balaoPedido.classList.remove("oculto")',
    'balaoPorta.className = "balao balao-porta ok"',
    'placa.textContent',
  ];

  // O painel é montado uma vez; depois só o HTML ao vivo e o log são trocados,
  // senão o que ela estiver digitando no console sumiria a cada quadro.
  function painelDentro() {
    if (!$('#dentro-html')) montarDentro();
    atualizarDentro();
  }

  function montarDentro() {
    $('#painel').innerHTML =
      '<div class="caixa caixa-aqui"><div class="rotulo">A CENA É UMA PÁGINA WEB</div><p><b>HTML</b> diz o que existe na tela (as tags). <b>CSS</b> diz como cada tag aparece. <b>JavaScript</b> muda as tags com a página aberta. Passe o mouse numa linha do HTML pra ver a tag acender lá em cima.</p></div>' +
      '<div class="caixa passo-caixa"><label class="passo-liga"><input type="checkbox" id="passo"' + (passoAPasso ? ' checked' : '') + '> <b>passo a passo</b></label>' +
      '<span class="passo-texto">a cena para a cada mudança e espera você</span><span class="espaco"></span>' +
      '<button class="btn btn-passo" id="proximo" disabled>Próximo passo ▶</button></div>' +
      '<div class="caixa"><div class="rotulo">HTML: AS TAGS DA CENA, AGORA</div><div class="codigo" id="dentro-html"></div></div>' +
      '<div class="caixa"><div class="rotulo">JAVASCRIPT: O QUE A CENA ACABOU DE RODAR <span class="rotulo-nota">só leitura</span></div><div class="codigo" id="dentro-js"></div></div>' +
      '<div class="caixa caixa-console"><div class="rotulo">SUA VEZ: MEXA NA PÁGINA COM JAVASCRIPT</div>' +
      '<p>Digite uma linha e aperte <kbd>Enter</kbd>. Ela roda de verdade e a tag muda lá em cima. Você tem quatro variáveis, uma pra cada tag: <code>placa</code>, <code>balaoPedido</code>, <code>balaoPorta</code> e <code>palco</code>.</p>' +
      '<div class="console-linha"><span class="console-seta">&gt;</span><input id="console" type="text" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder=\'placa.textContent = "miau"\'></div>' +
      '<div class="console-exemplos">' + EXEMPLOS_CONSOLE.map((e) => '<button class="chip" type="button">' + esc(e) + '</button>').join('') + '</div>' +
      '<button class="btn btn-fantasma" id="restaurar" type="button">↺ Desfazer o que eu mexi</button></div>' +
      '<div class="caixa caixa-dica"><div class="rotulo">E NO ANGULAR?</div><p>Você não escreve <code>textContent = ...</code> na mão. Escreve a tag com um buraco, <code>&lt;div class="balao"&gt;{{ pedido }}&lt;/div&gt;</code>, muda a variável <code>pedido</code> no TypeScript e o Angular atualiza a tag sozinho.</p></div>';

    $('#passo').addEventListener('change', (e) => {
      passoAPasso = e.target.checked;
      atual.cena.passoAPasso = passoAPasso;
      if (!passoAPasso) atual.cena.avancar();
    });
    $('#proximo').addEventListener('click', () => atual.cena.avancar());
    marcarPausa(atual.cena.pausada());
    const entrada = $('#console');
    entrada.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || !entrada.value.trim()) return;
      executarConsole(entrada.value.trim());
      entrada.select();
    });
    $('#painel').querySelectorAll('.chip').forEach((c) =>
      c.addEventListener('click', () => {
        entrada.value = c.textContent;
        entrada.focus();
      })
    );
    $('#restaurar').addEventListener('click', () => {
      const { mi, ni } = atual;
      dados(atual.nivel.id).codigo = atual.editor.ler();
      salvar();
      abrirNivel(mi, ni);
      trocarAba('dentro');
    });
  }

  function atualizarDentro() {
    const linhas = linhasHtml();
    const antes = atual.htmlAntes;
    $('#dentro-html').innerHTML = linhas
      .map((l, i) => {
        const mudou = antes.length && antes[i] !== l.t;
        return '<div class="linha' + (mudou ? ' mudou' : '') + (l.alvo ? ' aponta' : '') + '"' + (l.alvo ? ' data-alvo="' + l.alvo + '"' : '') + '>' + pintarHtml(l.t) + (l.nota ? '  <span class="h-com">&lt;!-- ' + l.nota + ' --&gt;</span>' : '') + '</div>';
      })
      .join('');
    atual.htmlAntes = linhas.map((l) => l.t);
    $('#dentro-js').innerHTML = atual.logJs.length
      ? atual.logJs
          .map((l, i) => '<div class="linha' + (i === atual.logJs.length - 1 ? ' mudou' : '') + (l.seu ? ' seu' : '') + (l.erro ? ' deu-erro' : '') + '">' + (l.seu ? '<span class="console-seta">&gt; </span>' : '') + esc(l.js) + (l.nota ? '  <span class="h-com">// ' + esc(l.nota) + '</span>' : '') + '</div>')
          .join('')
      : '<div class="linha"><span class="h-com">// aperte Rodar: as linhas que a cena executa aparecem aqui</span></div>';
    $('#dentro-html').querySelectorAll('.aponta').forEach((el) => {
      const alvo = $(el.dataset.alvo, $('#palco').parentNode);
      el.addEventListener('mouseenter', () => alvo && alvo.classList.add('destaque'));
      el.addEventListener('mouseleave', () => alvo && alvo.classList.remove('destaque'));
    });
  }

  function marcarPausa(pausada) {
    const b = $('#proximo');
    if (!b) return;
    b.disabled = !pausada;
    b.classList.toggle('chamando', pausada);
  }

  // Roda uma linha de JavaScript digitada por ela, com as tags da cena como variáveis.
  function executarConsole(codigo) {
    const sobre = $('#sobre');
    const tags = { palco: $('#palco'), placa: $('.placa', sobre), balaoPedido: $('.balao-pedido', sobre), balaoPorta: $('.balao-porta', sobre) };
    const nomes = Object.keys(tags);
    const valores = nomes.map((k) => tags[k]);
    let nota;
    let erro = false;
    try {
      let f;
      try {
        f = new Function(...nomes, 'return (' + codigo + '\n)');
      } catch (e) {
        f = new Function(...nomes, codigo);
      }
      const r = f(...valores);
      nota = r === undefined ? 'rodou' : r instanceof Element ? 'devolveu a tag <' + r.tagName.toLowerCase() + '>' : 'devolveu ' + (typeof r === 'string' ? JSON.stringify(r) : String(r));
    } catch (e) {
      erro = true;
      const info = B.explicarErro(e.message, codigo + '\n' + nomes.join(' '));
      nota = 'erro: ' + (info.pt || e.message);
    }
    atual.logJs.push({ js: codigo, nota, seu: true, erro });
    if (atual.logJs.length > 12) atual.logJs.shift();
    atualizarDentro();
  }

  /* ---------- depurador (só nas fases de Python) ----------
     Enquanto o gato espera na porta, a cena anda pelo código linha por linha e mostra
     a entrada do Gateway, a execução no backend Python e a resposta do Gateway. */
  let pararNaLinha = false; // "parar em cada linha": só anda quando ela clica
  let seguirLinha = null;

  const NOTAS_EVENT = {
    version: 'formato do evento (HTTP API usa o 2.0)',
    routeKey: 'a rota do gateway que casou',
    rawPath: 'o caminho que o gato pediu',
    rawQueryString: 'o que veio depois do ?, ainda como texto',
    queryStringParameters: 'o mesmo, já separado em dict',
    pathParameters: 'os pedaços {entre chaves} da rota',
    headers: 'cabeçalhos do pedido',
    requestContext: 'dados que o gateway acrescenta',
    'requestContext.http.method': 'GET, POST, DELETE…',
    body: 'o corpo: chega sempre como texto',
    isBase64Encoded: 'true só quando o corpo é arquivo binário',
  };
  const AUSENTES = {
    queryStringParameters: 'este pedido veio sem nada depois do ?',
    pathParameters: 'a rota deste pedido não tem {pedaço}',
    body: 'este pedido veio sem corpo',
  };

  function htmlDepurador() {
    return (
      '<div class="depurador" id="depurador"><div class="dep-barra"><button class="dep-dobra" id="dep-dobra" title="Recolher ou abrir o depurador">▾</button>' +
      '<span class="rotulo">DEPURADOR</span><span class="dep-quem" id="dep-quem"></span><span class="espaco"></span>' +
      '<label class="passo-liga" title="A cena para em cada linha e só continua quando você clica"><input type="checkbox" id="dep-parar"> parar em cada linha</label>' +
      '<button class="btn btn-passo" id="dep-prox" disabled>Próxima linha ▶</button></div>' +
      '<div class="dep-cols"><div class="dep-col"><div class="rotulo">1 · ENTRADA DO GATEWAY</div><div class="dep-corpo" id="dep-entrou"></div></div>' +
      '<div class="dep-col"><div class="rotulo">2 · BACKEND PYTHON</div><div class="dep-corpo" id="dep-agora"></div></div>' +
      '<div class="dep-col"><div class="rotulo">3 · RESPOSTA DO GATEWAY</div><div class="dep-corpo" id="dep-saiu"></div></div></div></div>'
    );
  }

  function dobrarDepurador() {
    $('#depurador').classList.toggle('fechado', !!estado.depFechado);
    $('#dep-dobra').textContent = estado.depFechado ? '▸' : '▾';
    atual.editor.ajustar();
  }

  function ligarDepurador() {
    if (!$('#depurador')) return;
    $('#dep-parar').checked = pararNaLinha;
    $('#dep-parar').addEventListener('change', (e) => {
      pararNaLinha = e.target.checked;
      if (!pararNaLinha) soltarLinha();
    });
    $('#dep-prox').addEventListener('click', soltarLinha);
    $('#dep-dobra').addEventListener('click', () => {
      estado.depFechado = !estado.depFechado;
      salvar();
      dobrarDepurador();
    });
    atual.dep = null;
    atual.depVez = 0;
    dobrarDepurador();
    pintarDepurador();
  }

  function soltarLinha() {
    const f = seguirLinha;
    seguirLinha = null;
    const b = $('#dep-prox');
    if (b) {
      b.disabled = true;
      b.classList.remove('chamando');
    }
    if (f) f();
  }
  function esperarLinha() {
    return new Promise((ok) => {
      seguirLinha = ok;
      const b = $('#dep-prox');
      b.disabled = false;
      b.classList.add('chamando');
    });
  }

  function limparDepurador() {
    soltarLinha();
    atual.editor.desapontar();
    if (!$('#depurador')) return;
    atual.dep = null;
    atual.depVez++;
    pintarDepurador();
  }

  // Anda pelos passos gravados: acende a linha no editor e atualiza o painel.
  async function depurar(dep, ritmo, vivo) {
    if (!$('#depurador')) return;
    atual.dep = dep;
    dep.k = -1;
    const n = dep.passos.length;
    if (!n) return pintarDepurador();
    // fase com muito passo anda mais ligeiro, pra um gato só não segurar a fila
    const ms = Math.max(70, Math.min(430 * ritmo, (2800 * ritmo) / n));
    for (let k = 0; k < n; k++) {
      if (!vivo()) return;
      dep.k = k;
      const p = dep.passos[k];
      atual.editor.apontar(p.n, p.ate, p.t === 'x');
      pintarDepurador();
      // no celular as colunas acompanham o pedido no carrossel
      if (!dep.carga) mostrarColuna(k === 0 ? 0 : k === n - 1 ? 2 : 1);
      if (pararNaLinha) await esperarLinha();
      else await new Promise((ok) => setTimeout(ok, k === n - 1 ? ms * 1.5 : ms));
    }
  }

  function mostrarColuna(qual) {
    const trilho = $('.dep-cols');
    if (!trilho || !telaPequena.matches || trilho.dataset.col === String(qual)) return;
    trilho.dataset.col = qual; // só rola quando muda de coluna, pra não brigar com o dedo dela
    const col = trilho.children[qual];
    trilho.scrollTo({ left: col.offsetLeft - trilho.offsetLeft - 10, behavior: 'smooth' });
  }

  // Depois da cena: mostra, parado, o que entrou e saiu pra um visitante.
  function mostrarExec(i) {
    if (!$('#depurador')) return;
    atual.depVez++;
    soltarLinha();
    const exec = atual.resultados[i].exec;
    atual.dep = { i, passos: exec.rastro, k: exec.rastro.length - 1, parado: true };
    pintarDepurador();
  }

  async function repassar(i) {
    if (!atual || atual.rodando || !atual.resultados) return;
    const sessao = atual;
    soltarLinha();
    const vez = ++atual.depVez;
    const vivo = () => atual === sessao && atual.depVez === vez && !atual.rodando;
    await depurar({ i, passos: atual.resultados[i].exec.rastro }, RITMOS[velocidade()], vivo);
    if (!vivo()) return;
    atual.editor.desapontar();
    atual.dep.parado = true;
    pintarDepurador();
  }

  // O event em JSON, linha por linha, com um comentário nas chaves que importam.
  function linhasEvent(event, codigo) {
    const semComentario = codigo.replace(/#.*$/gm, '');
    // "lê" = colchete ou .get com a chave: event["body"], .get("body"). Um "body": dentro do return não conta.
    const usa = (k) => new RegExp('(\\[|\\.get\\(\\s*)["\']' + k.replace(/[^\w-]/g, '\\$&') + '["\']').test(semComentario);
    const saida = [];
    const anda = (v, caminho, recuo, chave, ultimo) => {
      const antes = ' '.repeat(recuo) + (chave !== null ? JSON.stringify(chave) + ': ' : '');
      const virgula = ultimo ? '' : ',';
      const item = { nota: NOTAS_EVENT[caminho], usa: chave !== null && usa(chave) };
      if (v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length) {
        const chaves = Object.keys(v);
        saida.push(Object.assign(item, { t: antes + '{' }));
        chaves.forEach((k, j) => anda(v[k], caminho ? caminho + '.' + k : k, recuo + 2, k, j === chaves.length - 1));
        saida.push({ t: ' '.repeat(recuo) + '}' + virgula });
      } else saida.push(Object.assign(item, { t: antes + JSON.stringify(v) + virgula }));
    };
    anda(event, '', 0, null, true);
    // chave que o código procura e este pedido não trouxe: é daí que vem o KeyError
    Object.keys(AUSENTES).forEach((k) => {
      if (!(k in event) && usa(k)) saida.push({ t: '', nota: 'sem "' + k + '": ' + AUSENTES[k] + ', então a chave nem existe', falta: true });
    });
    return saida;
  }

  function htmlEntrou(dep) {
    if (dep.carga) return '<p class="dep-vazio">A Lambda está iniciando (<b>cold start</b>). O <code>handler</code> ainda não recebeu o <code>event</code>.</p>';
    const exec = atual.resultados[dep.i].exec;
    const codigo = atual.codigoRodado || '';
    const linhas = linhasEvent(exec.event, codigo);
    let h = '<div class="dep-mini">O Gateway envia o pedido do gato ao Python como <code>event</code>.</div><div class="codigo">';
    h += linhas.map((l) => '<div class="linha' + (l.usa ? ' usa' : '') + (l.falta ? ' falta' : '') + '">' + esc(l.t) + (l.nota ? (l.t ? '  ' : '') + '<span class="h-com"># ' + esc(l.nota) + '</span>' : '') + '</div>').join('');
    h += '</div>';
    if (linhas.some((l) => l.usa)) h += '<div class="dep-legenda"><span class="dep-amostra"></span> chaves que o seu código lê</div>';
    h += '<div class="dep-mini">A Lambda fornece <code>context</code> com dados da execução.</div><div class="codigo">';
    const ctx = exec.context || {};
    h += Object.keys(ctx).map((k) => '<div class="linha">context.' + esc(k) + (k.endsWith('()') ? '  → ' : ' = ') + esc(JSON.stringify(ctx[k])) + '</div>').join('');
    return h + '</div>';
  }

  function htmlAgora(dep) {
    const p = dep.passos[dep.k];
    if (!p) return '<p class="dep-vazio">…</p>';
    const fonte = (atual.codigoRodado || '').split('\n');
    const trecho = (fonte[p.n - 1] || '').trim();
    let titulo;
    let texto = '';
    if (dep.carga) {
      titulo = 'Cold start · linha ' + p.n;
      texto = 'Antes do primeiro pedido o Python lê o arquivo inteiro, de cima pra baixo, uma vez só. Cria as variáveis de fora e as funções. O handler ainda não rodou.';
    } else if (p.t === 'c') {
      titulo = p.f === 'handler' ? 'A Lambda chamou handler(event, context)' : 'Entrou em ' + p.f + '()';
      texto = p.f === 'handler' ? 'O Python recebe o event do Gateway e o context da Lambda.' : 'Os valores passados viram as variáveis daqui de dentro.';
    } else if (p.t === 'l') {
      titulo = 'Linha ' + p.n + (p.f !== 'handler' ? ' · dentro de ' + p.f + '()' : '');
    } else if (p.t === 'x') {
      titulo = 'Linha ' + p.n + ' deu ' + p.e;
      texto = dep.passos[dep.k + 1] ? 'Tem um except esperando esse erro: o código pula pra lá.' : 'Ninguém tratou esse erro. O handler para aqui, sem devolver nada.';
    } else {
      titulo = p.f === 'handler' ? 'O handler terminou' : p.f + '() devolveu';
      texto = p.f === 'handler' ? 'O Gateway usa o retorno do Python para montar a resposta HTTP.' : '';
    }
    let h = '<div class="dep-titulo' + (p.t === 'x' ? ' erro' : '') + '">' + esc(titulo) + '</div>';
    if (trecho && p.t !== 'c') h += '<pre class="dep-trecho">' + esc(trecho) + (p.ate > p.n ? '  …' : '') + '</pre>';
    if (texto) h += '<p class="dep-texto">' + esc(texto) + '</p>';
    if (p.t === 'r' && p.f !== 'handler') h += '<pre class="dep-trecho">' + esc(p.r) + '</pre>';
    if (!dep.carga) {
      const antes = {};
      const ant = dep.passos[dep.k - 1];
      if (ant && ant.f === p.f) ant.v.forEach((x) => (antes[x[0]] = x[1]));
      h += '<div class="dep-mini">variáveis' + (p.f !== 'handler' ? ' de ' + esc(p.f) + '()' : '') + '</div>';
      h += p.v.length
        ? p.v.map((x) => '<div class="dep-var' + (ant && ant.f === p.f && antes[x[0]] !== x[1] ? ' mudou' : '') + '"><b>' + esc(x[0]) + '</b> = ' + esc(x[1]) + '</div>').join('')
        : '<div class="dep-var vazio">Nenhuma criada ainda. Veja event e context na Entrada do Gateway.</div>';
    }
    return h + '<div class="dep-conta">passo ' + (dep.k + 1) + ' de ' + dep.passos.length + '</div>';
  }

  function htmlSaiu(dep) {
    if (dep.carga) return '<p class="dep-vazio">O backend ainda está iniciando. A resposta HTTP aparece depois que o pedido for processado.</p>';
    if (dep.k < dep.passos.length - 1) return '<p class="dep-vazio">O Gateway está aguardando o backend Python…</p>';
    const res = atual.resultados[dep.i];
    const exec = res.exec;
    if (!exec.temRetorno) {
      const linha = res.erro?.linha ? ' na linha ' + res.erro.linha : '';
      return '<div class="dep-http falha">HTTP 500</div><div class="dep-mini">Corpo enviado ao gato no simulador</div>' +
        '<pre class="dep-trecho">{"message": "Internal Server Error"}</pre>' +
        '<p class="dep-texto">O backend Python falhou' + esc(linha) + '. Veja o erro na aba Visitantes.</p>';
    }

    const r = res.resposta;
    let h = '';
    if (r.problema) {
      h += '<div class="dep-titulo erro">Retorno inválido</div><p class="dep-texto">' + esc(r.problema) + '</p>';
    } else {
      const corpo = r.body == null || r.body === '' ? '(corpo vazio)' : r.body;
      h += '<div class="dep-http ' + (res.ok ? 'ok' : 'falha') + '">HTTP ' + esc(r.status) + '</div>' +
        '<div class="dep-mini">Corpo enviado ao gato</div><pre class="dep-trecho">' + esc(corpo) + '</pre>';
      if (r.inferido) h += '<p class="dep-texto">Sem <code>statusCode</code>, o Gateway usa 200 e envia o retorno como JSON.</p>';
    }
    h += '<div class="dep-veredito ' + (res.ok ? 'ok' : 'falha') + '">' +
      (res.ok ? '✓ era o que o gato esperava' : '✗ veja o motivo na aba Visitantes') + '</div>';
    h += '<div class="dep-mini">Retorno do Python para o Gateway</div><pre class="dep-trecho">' +
      (exec.retorno === null ? 'None' : esc(JSON.stringify(exec.retorno, null, 2))) + '</pre>';
    if (exec.retorno === null) h += '<p class="dep-texto">O Python devolve <code>None</code> quando a função termina sem <code>return</code>.</p>';
    return h;
  }

  function argumentosDoVisitante() {
    const dep = atual.dep;
    if (dep && dep.carga) return { carga: true };
    const i = dep ? dep.i : Math.max(0, atual.aberto);
    const visitante = atual.nivel.visitantes[i];
    const vis = !dep && visitante.oculto && !atual.revelado ? atual.nivel.visitantes.find(v => !v.oculto) : visitante;
    const exec = dep && atual.resultados[dep.i].exec;
    return { nome: vis.nome, event: exec ? exec.event : vis.event, context: exec?.context, executado: !!exec };
  }

  function pintarDepurador() {
    if (!$('#depurador')) return;
    const dep = atual.dep;
    atual.editor.argumentos(argumentosDoVisitante());
    if (!dep) {
      $('#dep-quem').textContent = 'aperte Rodar';
      $('#dep-entrou').innerHTML = '<p class="dep-vazio">Aqui vai aparecer o <code>event</code> que o Gateway envia ao Python, junto com o <code>context</code> da Lambda.</p>';
      $('#dep-agora').innerHTML = '<p class="dep-vazio">Acompanhe a linha que o Python está executando e os valores das variáveis.</p>';
      $('#dep-saiu').innerHTML = '<p class="dep-vazio">Veja o status HTTP e o corpo que o Gateway envia ao gato. Abaixo aparece o retorno original do Python.</p>';
      atual.depEntrou = null;
      return;
    }
    const vis = dep.carga ? null : atual.nivel.visitantes[dep.i];
    $('#dep-quem').innerHTML = dep.carga
      ? '<span class="dep-nome">cold start · antes do primeiro gato</span>'
      : '<span class="dep-nome">gato ' + (dep.i + 1) + ' de ' + atual.nivel.visitantes.length + ' · <b>' + esc(vis.nome) + '</b> · <code>' + esc(vis.pedido) + '</code></span>' +
        (dep.parado && !atual.rodando ? ' <button class="chip" id="dep-de-novo" type="button">↻ ver linha por linha</button>' : '');
    const deNovo = $('#dep-de-novo');
    if (deNovo) deNovo.addEventListener('click', () => repassar(dep.i));
    // a coluna 1 só é refeita quando muda o gato, pra não perder a rolagem a cada linha
    const chave = dep.carga ? 'carga' : dep.i;
    if (atual.depEntrou !== chave) {
      const caixa = $('#dep-entrou');
      caixa.innerHTML = htmlEntrou(dep);
      caixa.scrollTop = 0;
      // já rola até a primeira chave que o código lê, que é o que interessa nesse pedido
      const lida = $('.linha.usa, .linha.falta', caixa);
      if (lida) caixa.scrollTop = Math.max(0, lida.getBoundingClientRect().top - caixa.getBoundingClientRect().top - 70);
      atual.depEntrou = chave;
    }
    $('#dep-agora').innerHTML = htmlAgora(dep);
    $('#dep-saiu').innerHTML = htmlSaiu(dep);
  }

  function painelMissao() {
    const n = atual.nivel;
    const d = dados(n.id);
    let dicas = '';
    const visiveis = dicasVisiveis(d, n);
    for (let i = 0; i < visiveis; i++) dicas += '<div class="caixa caixa-dica"><div class="rotulo">DICA ' + (i + 1) + '</div><p>' + n.dicas[i] + '</p></div>';
    $('#painel').innerHTML =
      '<div class="caixa caixa-missao"><div class="rotulo">O QUE FAZER</div><p>' + n.missao + '</p></div>' +
      '<div class="ponte"><div class="caixa caixa-sabe"><div class="rotulo">VOCÊ JÁ SABE</div><p>' + n.sabe + '</p></div>' +
      '<div class="caixa caixa-aqui"><div class="rotulo">AQUI NO BECO</div><p>' + n.aqui + '</p></div></div>' +
      (n.cola ? '<details class="caixa caixa-cola"' + (atual.colaAberta ? ' open' : '') + '><summary class="rotulo">COLA <span>clique pra abrir, não custa estrela</span></summary><p>' + n.cola + '</p></details>' : '') + dicas;
    const cola = $('#painel').querySelector('.caixa-cola');
    if (cola) cola.addEventListener('toggle', () => (atual.colaAberta = cola.open));
  }

  function resumoEspera(v) {
    const n = atual.nivel;
    const e = v.espera;
    if (n.tipo === 'python') return e.status + (e.texto !== undefined ? ' "' + e.texto + '"' : e.json !== undefined ? ' + JSON' : e.chave ? ' + {"' + e.chave + '": ...}' : '');
    if (n.tipo === 'gateway') return e.cors ? 'barrado (CORS)' : e.destino ? '→ ' + e.destino : String(e.status);
    return v.resumo || JSON.stringify(e);
  }

  function painelVisitantes() {
    const n = atual.nivel;
    let h = '';
    if (atual.quebra && atual.quebra.pt) {
      const q = atual.quebra;
      h += '<div class="caixa caixa-erro"><div class="rotulo">' + 'ANÁLISE DO ERRO' + (q.linha ? ' · LINHA ' + q.linha : '') + '</div>' +
        '<p class="erro-pt">' + esc(q.pt.charAt(0).toUpperCase() + q.pt.slice(1)) + '</p>' +
        (q.depois ? '<div class="erro-troca"><div><span>você escreveu</span><code class="antes">' + esc(q.antes) + '</code></div><div><span>tente assim</span><code class="depois">' + esc(q.depois) + '</code></div></div>' : '') +
        '<p class="erro-bruto">O que a máquina disse: <code>' + esc(q.bruto) + '</code></p></div>';
    } else if (atual.falhaCarga) h += '<div class="caixa caixa-erro"><div class="rotulo">' + esc(atual.falhaCarga.titulo.toUpperCase()) + '</div><p>' + esc(atual.falhaCarga.texto) + '</p></div>';
    else if (atual.erroGeral) h += '<div class="caixa caixa-erro"><div class="rotulo">NÃO RODOU</div><pre>' + esc(atual.erroGeral) + '</pre></div>';
    if (atual.carregando) h += '<div class="caixa caixa-dica"><p>' + esc(atual.carregando) + '</p></div>';
    n.visitantes.forEach((v, i) => {
      const escondido = v.oculto && !atual.revelado;
      const res = atual.resultados && i < atual.mostrados ? atual.resultados[i] : null;
      const marca = res ? (res.ok ? '<span class="marca-ok">✓ certo</span>' : '<span class="marca-falha">✗ errado</span>') : '<span class="marca-nada">·</span>';
      h += '<div class="visitante' + (res ? (res.ok ? ' ok' : ' falha') : '') + (atual.aberto === i ? ' aberto' : '') + '" data-i="' + i + '">';
      h += '<div class="vis-linha"><img class="vis-gato" src="' + iconeGato(escondido ? 'preto' : v.pelo) + '" alt="">';
      if (escondido) h += '<span class="vis-nome">Surpresa</span><code class="vis-pedido">??? aparece quando você rodar</code>';
      else h += '<span class="vis-nome">' + esc(v.nome) + '</span><code class="vis-pedido">' + esc(v.pedido) + '</code>';
      h += '<span class="vis-marca">' + marca + '</span></div>';
      if (atual.aberto === i && !escondido) {
        h += '<div class="vis-detalhe"><div class="vis-espera">Espera: <code>' + esc(resumoEspera(v)) + '</code></div>';
        if (n.tipo === 'python' && res && res.erro && res.erro === atual.quebra) h += '<pre class="vis-erro">O código quebrou antes de responder, então este gato levou um 500.' + (res.erro.linha ? ' O recado está na linha ' + res.erro.linha + ' do editor.' : '') + '</pre>';
        else if (res && res.detalhe) h += '<pre class="vis-erro">' + esc(res.detalhe) + '</pre>';
        if (res && res.recebido) h += '<div class="vis-espera">Recebeu <code>' + esc(res.recebido) + '</code></div>';
        if (res && res.percurso) h += '<div class="rotulo">CAMINHO DO PEDIDO</div><pre>' + esc(res.percurso.join('\n')) + '</pre>';
        if (res && res.saida) h += '<div class="rotulo">SEUS PRINTS</div><pre>' + esc(res.saida) + '</pre>';
        if (n.tipo === 'python') {
          if (v.espera.json !== undefined) h += '<div class="rotulo">CORPO ESPERADO</div><pre>' + esc(JSON.stringify(v.espera.json)) + '</pre>';
          h += '<div class="rotulo">EVENTO QUE ELE TROUXE</div><pre>' + esc(JSON.stringify(v.event, null, 2)) + '</pre>';
        }
        h += '</div>';
      }
      h += '</div>';
    });
    $('#painel').innerHTML = h;
    $('#painel').querySelectorAll('.visitante').forEach((el) =>
      el.querySelector('.vis-linha').addEventListener('click', () => {
        const i = +el.dataset.i;
        atual.aberto = atual.aberto === i ? -1 : i;
        painelVisitantes();
        if (atual.aberto === i && !atual.rodando && atual.resultados && atual.resultados[i] && atual.resultados[i].exec) mostrarExec(i);
        else if (!atual.rodando) pintarDepurador();
      })
    );
  }

  function dicasVisiveis(d, nivel) {
    const automaticas = ERROS_PARA_DICAS.filter((limite) => d.falhas >= limite).length;
    return Math.min(nivel.dicas.length, Math.max(d.dicas, automaticas));
  }

  function atualizarDica() {
    const { nivel } = atual;
    const visiveis = dicasVisiveis(dados(nivel.id), nivel);
    $('#dica-editor').innerHTML = visiveis
      ? '<strong>Dica ' + visiveis + '</strong><p>' + nivel.dicas[visiveis - 1] + '</p>'
      : '';
  }

  function pedirDica() {
    const { nivel } = atual;
    const d = dados(nivel.id);
    const visiveis = dicasVisiveis(d, nivel);
    if (visiveis < nivel.dicas.length) {
      d.dicas = visiveis + 1;
      d.dicasPedidas++;
      salvar();
      atualizarBarra();
      atualizarDica();
      if (atual.aba === 'missao') painelMissao();
      return;
    }
    trocarAba('missao');
    const p = $('#painel');
    p.scrollTop = p.scrollHeight;
  }

  function reiniciar() {
    if (!window.confirm('Voltar o código pro começo e zerar tentativas e dicas desta fase? (Seu recorde de estrelas fica.)')) return;
    const d = dados(atual.nivel.id);
    d.tentativas = 0;
    d.falhas = 0;
    d.dicas = 0;
    d.dicasPedidas = 0;
    d.solucaoVista = false;
    d.codigo = atual.nivel.inicial;
    salvar();
    atual.editor.escrever(atual.nivel.inicial);
    atual.resultados = null;
    atual.aberto = -1;
    atual.revelado = false;
    atual.erroGeral = null;
    atual.quebra = null;
    atual.editor.desmarcar();
    atual.mostrados = 0;
    atual.cena.limpar();
    limparDepurador();
    esconderDerrota();
    esconderAviso();
    atual.falhaCarga = null;
    atual.carregando = null;
    atual.rodada = null;
    atual.rodando = false;
    $('#rodar').disabled = false;
    atualizarBarra();
    atualizarDica();
    trocarAba(atual.aba === 'codigo' ? 'codigo' : 'missao');
  }

  function verSolucao() {
    const d = dados(atual.nivel.id);
    if (!d.solucaoVista && !window.confirm('Ver a solução deixa esta fase valendo 1 estrela (até você reiniciar). Ver mesmo assim?')) return;
    d.solucaoVista = true;
    salvar();
    atual.editor.escrever(atual.nivel.solucao);
    atualizarBarra();
  }

  async function rodar() {
    if (!atual || atual.rodando) return;
    destravarFesta();
    const sessao = atual;
    const nivel = atual.nivel;
    const d = dados(nivel.id);
    const codigo = atual.editor.ler();
    const rodada = Symbol();
    atual.rodada = rodada;
    const emCurso = () => atual === sessao && sessao.rodada === rodada;
    atual.rodando = true;
    d.codigo = codigo;
    salvar();
    $('#rodar').disabled = true;
    atual.erroGeral = null;
    atual.quebra = null;
    atual.editor.desmarcar();
    atual.resultados = null;
    atual.mostrados = 0;
    atual.aberto = -1;
    atual.cena.limpar();
    limparDepurador();
    esconderDerrota();
    baixarGatinho();
    atual.falhaCarga = null;
    atual.codigoRodado = codigo;
    atual.carregando = nivel.tipo === 'python' ? 'Acordando o Python… (na primeira vez demora uns segundos, igual cold start)' : NOME_MOTOR[nivel.tipo] ? 'Preparando ' + NOME_MOTOR[nivel.tipo] + '…' : null;
    atual.logJs = [];
    if (atual.aba === 'dentro') painelDentro();
    else if (atual.aba !== 'codigo') trocarAba('visitantes'); // no celular, quem rodou da aba Código fica nela
    atualizarBarra();

    esconderAviso();
    const motor = NOME_MOTOR[nivel.tipo];
    // só mostra "baixando" se demorar: com o motor já carregado a resposta vem em milissegundos
    const avisoRelogio = motor
      ? setTimeout(() => {
          if (emCurso() && atual.carregando)
            mostrarAviso({ titulo: 'Acordando ' + motor + '…', texto: 'Na primeira vez ele é baixado inteiro, e é grande. Em internet de celular pode levar até um minuto. Os gatos entram assim que terminar.' });
        }, 400)
      : null;
    let r;
    let limiteCarga;
    try {
      // quem demora demais é a internet, não o código: depois de 90 s solta o botão (o download continua por trás)
      r = await Promise.race([
        B.rodar(codigo, nivel),
        new Promise((_, falha) => {
          limiteCarga = setTimeout(() => falha(Object.assign(new Error('demorou'), { demorou: true })), 90000);
        }),
      ]);
    } catch (e) {
      // exceção aqui é sempre o motor que não carregou: erro no código dela volta como erroGeral, sem exceção
      r = { erroGeral: e.message || String(e), resultados: [], falhaCarga: true, demorou: !!e.demorou };
    } finally {
      clearTimeout(avisoRelogio);
      clearTimeout(limiteCarga);
    }
    if (!emCurso()) return;
    atual.carregando = null;
    esconderAviso();
    if (r.falhaCarga) {
      // não foi culpa dela: não gasta tentativa, não explode gatinho, e explica o que houve
      const nome = motor || 'o simulador';
      const titulo = r.demorou ? nome.replace(/^o /, 'O ') + ' está demorando' : 'Não consegui baixar ' + nome;
      const texto = r.demorou
        ? 'A internet está lenta. Ele continua baixando por trás: espere um pouco e tente de novo.'
        : 'Não é erro no seu código. A internet deste aparelho não deixou baixar ' + nome + '. Confira a conexão (ou troque de Wi-Fi para dados) e tente de novo.';
      mostrarAviso({ titulo, texto, botao: 'Tentar de novo', falha: true });
      atual.falhaCarga = { titulo, texto };
      atual.rodando = false;
      $('#rodar').disabled = false;
      if (atual.aba === 'visitantes') painelVisitantes();
      atualizarBarra();
      return;
    }
    atual.falhaCarga = null;
    // o primeiro erro de código (com linha) vai pro editor e pro topo do painel
    const comErro = r.erroInfo || (r.resultados.find((x) => x.erro) || {}).erro || null;
    if (comErro) {
      atual.quebra = comErro;
      if (comErro.linha && comErro.pt) atual.editor.marcar(comErro.linha, comErro.pt.charAt(0).toUpperCase() + comErro.pt.slice(1), comErro.depois);
    }
    if (r.erroGeral) {
      atual.erroGeral = r.erroGeral;
      atual.cena.lampada = 'falha';
      // na aba Código o recado já aparece na linha; sem linha, a explicação está em Visitantes
      if (!(atual.aba === 'codigo' && comErro && comErro.linha && comErro.pt)) trocarAba('visitantes');
    } else {
      atual.revelado = true;
      atual.resultados = r.resultados;
      if (comErro && atual.aba === 'dentro') trocarAba('visitantes');
      if (atual.aba === 'visitantes') painelVisitantes();
      const fila = nivel.visitantes.map((v) => ({
        pelo: v.pelo,
        pedido: v.pedido,
        entra: nivel.tipo === 'python' ? v.espera.status < 400 : nivel.tipo === 'gateway' ? !!v.espera.destino : true,
      }));
      const depura = nivel.tipo === 'python';
      const ritmo = RITMOS[velocidade()];
      const ainda = (vivo) => () => vivo() && emCurso() && atual.resultados === r.resultados;
      await atual.cena.tocar(fila, r.resultados, {
        ritmo,
        aoAcordar: depura ? (vivo) => depurar({ i: -1, carga: true, passos: r.rastroCarga || [] }, ritmo, ainda(vivo)) : null,
        aoExecutar: depura ? (i, vivo) => depurar({ i, passos: r.resultados[i].exec.rastro }, ritmo, ainda(vivo)) : null,
        aoResolver: (i) => {
          if (!emCurso()) return;
          atual.mostrados = i + 1;
          if (atual.aba === 'visitantes') painelVisitantes();
          atualizarBarra();
        },
      });
      if (!emCurso()) return;
      atual.editor.desapontar();
      atual.mostrados = r.resultados.length;
      const primeiraFalha = r.resultados.findIndex((x) => !x.ok);
      atual.aberto = primeiraFalha;
      if (depura) mostrarExec(primeiraFalha < 0 ? r.resultados.length - 1 : primeiraFalha);
    }
    atual.rodando = false;
    d.tentativas++;
    const fora = r.resultados.filter((x) => !x.ok).length;
    if (r.erroGeral || fora) {
      const antes = dicasVisiveis(d, nivel);
      d.falhas++;
      salvar();
      const novaDica = dicasVisiveis(d, nivel) > antes;
      if (novaDica) atualizarDica();
      if (telaPequena.matches && (novaDica || d.falhas === ERROS_PARA_SOLUCAO)) trocarAba('codigo');
      if (r.erroGeral) mostrarDerrota('NÃO RODOU', 'o código quebrou antes de chegar na porta');
      else mostrarDerrota('AINDA NÃO', fora === r.resultados.length ? 'nenhum visitante saiu como devia' : fora + ' de ' + r.resultados.length + (fora === 1 ? ' visitante não saiu como devia' : ' visitantes não saíram como deviam'));
    } else {
      vitoria();
    }
    $('#rodar').disabled = false;
    if (atual.aba === 'visitantes') painelVisitantes();
    pintarDepurador(); // agora que a cena acabou, aparece o botão de rever um gato linha por linha
    atualizarBarra();
  }

  function vitoria() {
    const { mi, ni, mundo, nivel } = atual;
    const d = dados(nivel.id);
    let n = 3;
    const motivos = [];
    if (d.dicasPedidas > 1) {
      n--;
      motivos.push('pediu ' + d.dicasPedidas + ' dicas');
    }
    if (d.tentativas > 5) {
      n--;
      motivos.push(d.tentativas + ' tentativas');
    }
    if (d.solucaoVista) {
      n = 1;
      motivos.length = 0;
      motivos.push('viu a solução');
    }
    const antes = patente(totalEstrelas()).nome;
    d.estrelas = Math.max(d.estrelas, n);
    salvar();
    const depois = patente(totalEstrelas()).nome;
    const temProxima = ni + 1 < mundo.niveis.length;
    const fimDoTurno = !temProxima;
    const proxMundo = B.mundos[mi + 1];

    const m = document.createElement('div');
    m.className = 'modal';
    m.innerHTML =
      '<div class="modal-caixa">' + festaHtml('VOCÊ ACERTOU!') + '<div class="modal-estrelas">' + estrelasHtml(n) + '</div>' +
      '<h2>' + (fimDoTurno ? 'Turno encerrado' : 'Porta limpa') + '</h2>' +
      '<p class="modal-sub">' + (motivos.length ? motivos.join(', ') + '. Dá pra buscar as 3 estrelas com <b>Reiniciar</b>.' : 'Resolvido em ' + d.tentativas + (d.tentativas === 1 ? ' tentativa.' : ' tentativas.')) + '</p>' +
      (depois !== antes ? '<p class="modal-patente">Nova patente: <b>' + depois + '</b></p>' : '') +
      '<div class="caixa caixa-relatorio"><div class="rotulo">RELATÓRIO DO PLANTÃO</div><p>' + nivel.relatorio + '</p></div>' +
      (fimDoTurno ? '<div class="modal-colecao"><img class="retrato" src="' + mundo.retrato + '" alt=""><p><b>' + esc(mundo.nome) + '</b> agora te respeita.' + (proxMundo ? ' O turno de <b>' + esc(proxMundo.nome) + '</b> está aberto.' : ' Você concluiu a trilha do Beco 404!') + '</p></div>' : '') +
      '<div class="modal-botoes"><button class="btn btn-fantasma" id="m-ficar">Ficar aqui</button><button class="btn btn-fantasma" id="m-mapa">Mapa</button>' +
      (temProxima ? '<button class="btn btn-rodar" id="m-prox">Próxima fase →</button>' : proxMundo ? '<button class="btn btn-rodar" id="m-prox">Próximo turno →</button>' : '') + '</div></div>';
    document.body.appendChild(m);
    comecarFesta();
    const fechar = () => {
      pararFesta();
      m.remove();
    };
    $('#m-ficar', m).addEventListener('click', fechar);
    $('#m-mapa', m).addEventListener('click', () => {
      fechar();
      mostrarMapa();
    });
    const prox = $('#m-prox', m);
    if (prox)
      prox.addEventListener('click', () => {
        fechar();
        if (temProxima) abrirNivel(mi, ni + 1);
        else abrirNivel(mi + 1, 0);
      });
  }

  document.addEventListener('keydown', (e) => {
    if (atual && (e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      rodar();
    }
    // cartas: espaço vira, 1 / 2 / 3 dão a nota
    if (!atual && mesa && document.body.className === 'nas-cartas' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const noBotao = e.target.closest && e.target.closest('button, input, select, a');
      if ((e.key === ' ' || e.key === 'Enter') && !mesa.virada && !noBotao) {
        e.preventDefault();
        virarCarta();
      } else if (mesa.virada && { 1: 1, 2: 1, 3: 1 }[e.key]) notaCarta({ 1: 'errei', 2: 'quase', 3: 'sabia' }[e.key]);
    }
  });

  /* Conferência das fases: roda a solução (tem que passar em tudo) e o código inicial
     (tem que falhar em alguma coisa). No console: await BECO.testarTudo() */
  B.testarTudo = async function () {
    const saida = [];
    for (const m of B.mundos) {
      for (const n of m.niveis) {
        const s = await B.rodar(n.solucao, n);
        const i = await B.rodar(n.inicial, n);
        const falhas = s.resultados.map((r, k) => (r.ok ? null : n.visitantes[k].nome + ': ' + r.detalhe)).filter(Boolean);
        saida.push({
          id: n.id,
          solucaoPassa: !s.erroGeral && s.resultados.length === n.visitantes.length && falhas.length === 0,
          inicialFalha: !!i.erroGeral || i.resultados.some((r) => !r.ok),
          problema: s.erroGeral || falhas.join(' | ') || null,
        });
      }
    }
    // toda carta tem que apontar pra um baralho e uma fase que existem, sem id repetido
    const vistos = {};
    B.cartas.forEach((c) => {
      const f = faseDaCarta(c);
      const problema = vistos[c.id] ? 'id repetido' : !f ? 'fase ' + c.fase + ' não existe' : f.mundo.id !== c.b ? 'baralho ' + c.b + ' não é o da fase' : !c.p || !c.r ? 'sem pergunta ou resposta' : null;
      vistos[c.id] = true;
      if (problema) saida.push({ id: 'carta ' + c.id, solucaoPassa: false, inicialFalha: true, problema });
    });
    return saida;
  };
  window.render_game_to_text = () => {
    if (!atual) return JSON.stringify({ tela: location.hash === '#cartas' ? 'cartas' : 'mapa' });
    const d = dados(atual.nivel.id);
    return JSON.stringify({
      fase: atual.nivel.id, aba: atual.aba, rodando: atual.rodando,
      tentativas: d.tentativas, falhas: d.falhas, dicas: dicasVisiveis(d, atual.nivel),
      solucaoDisponivel: !$('#solucao').classList.contains('oculto'),
    });
  };
  B.abrirNivel = abrirNivel;
  B.mostrarMapa = mostrarMapa;
  B.mostrarCartas = mostrarCartas;

  if (location.hash.indexOf('#cartas') === 0) mostrarCartas();
  else mostrarMapa();
})();
