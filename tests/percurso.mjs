import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const url = process.env.BECO_URL || 'http://127.0.0.1:8803/';
const capturas = process.env.BECO_CAPTURAS;
const browser = await chromium.launch({ channel: process.env.BECO_CHROME_CHANNEL || undefined });

async function foto(page, nome) {
  if (!capturas) return;
  await mkdir(capturas, { recursive: true });
  await page.screenshot({ path: capturas + '/' + nome + '.png' });
}

async function editar(page, codigo) {
  await page.locator('#editor .CodeMirror textarea').focus();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.insertText(codigo);
}

async function abaCodigo(page, celular) {
  if (celular) await page.locator('[data-aba="codigo"]').click();
}

async function testarPercurso(celular) {
  const nome = celular ? 'celular' : 'desktop';
  const contexto = await browser.newContext({ viewport: celular ? { width: 390, height: 844 } : { width: 1440, height: 900 }, hasTouch: celular });
  const page = await contexto.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push(e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
  page.on('response', r => { if (r.status() >= 400) erros.push(r.status() + ' ' + r.url()); });
  await contexto.route('**/*', route => {
    const alvo = new URL(route.request().url());
    if (/\.(?:wasm|py|whl|zip)$|\/vendor\/pyodide\//.test(alvo.pathname)) {
      erros.push('A trilha pediu Python: ' + alvo.pathname);
      return route.abort();
    }
    if (/^https?:$/.test(alvo.protocol) && alvo.origin !== new URL(url).origin) {
      erros.push('Dependência externa: ' + alvo.href);
      return route.abort();
    }
    return route.continue();
  });
  try {
    await page.goto(url);
    await page.locator('.no').first().waitFor();
    const fases = await page.evaluate(() => BECO.mundos.flatMap(m => m.niveis.map(n => ({
      id: n.id, solucao: n.solucao, visitantes: n.visitantes.length,
    }))));
    assert.deepEqual(fases.slice(-6).map(n => n.id), ['angular-clique', 'angular-1', 'angular-2', 'angular-tela', 'ecs-1', 'ecs-2']);
    assert.ok(!fases.some(n => n.id.startsWith('rxjs-')));
    assert.equal(await page.locator('.no:not(:disabled)').count(), 1);
    if (!celular) {
      await testarSaidaDoFelix(page);
      const testes = await page.evaluate(() => BECO.testarTudo());
      assert.equal(testes.length, fases.length);
      assert.deepEqual(testes.filter(t => !t.solucaoPassa || !t.inicialFalha || t.problema), []);
      const cartas = await page.evaluate(() => BECO.cartas);
      assert.ok(cartas.some(c => c.b === 'angular') && cartas.some(c => c.b === 'ecs'));
      console.log(fases.length + ' códigos iniciais e soluções conferidos. ' + cartas.length + ' cartas válidas.');
    }
    await page.locator('.no').first().click();
    await page.locator('[data-aba="visitantes"]').click();
    assert.deepEqual(await page.locator('.vis-nome').allTextContents(), ['Choli', 'Mona', 'Félix', 'Fuligem', 'Ferrugem', 'Surpresa']);
    await abaCodigo(page, celular);
    const balao = page.locator('.args-balao');
    await balao.locator('[data-arg="event"]').click();
    assert.match(await balao.locator('.args-campos').innerText(), /GET[\s\S]*\/cardapio/);
    await balao.locator('summary').click();
    assert.equal(JSON.parse(await balao.locator('pre').innerText()).rawPath, '/cardapio');
    await balao.locator('[data-arg="context"]').click();
    assert.match(await balao.locator('.args-campos').innerText(), /Ao rodar/);
    await balao.locator('[data-arg="context"]').click();
    await page.selectOption('#velocidade', 'rapido');
    for (const [i, fase] of fases.entries()) {
      assert.equal(await page.evaluate(() => JSON.parse(render_game_to_text()).fase), fase.id);
      await abaCodigo(page, celular);
      if (fase.id === 'angular-clique' || fase.id === 'angular-tela') {
        const previa = page.locator('#previa-angular');
        const botao = previa.getByRole('button');
        await botao.click();
        const inicial = await previa.locator('output').innerText();
        assert.equal(inicial, fase.id === 'angular-clique' ? 'Rascunho salvo' : '7');
        await editar(page, fase.solucao);
        await botao.waitFor();
        assert.equal(await previa.locator('.previa-rede').innerText(), 'Nenhum pedido enviado');
        await botao.click();
        const rede = await previa.locator('.previa-rede').innerText();
        assert.equal(rede, fase.id === 'angular-clique' ? 'enviar() → POST /docs/arquivos' : 'consultar() → GET /agente/perguntas/7');
        assert.equal(await previa.locator('output').innerText(), fase.id === 'angular-clique' ? 'Publicado · Manual' : 'O beco abre às 22h.');
        if (fase.id === 'angular-clique') await foto(page, nome + '-clique');
      } else {
        await editar(page, fase.solucao);
      }
      await page.click('#rodar');
      if (i === 0) {
        await page.waitForFunction(() => document.querySelector('.args-resumo')?.textContent.startsWith('Choli ·'));
        assert.equal(await page.locator('#dep-parar').isChecked(), false);
      }
      await page.locator('.modal .caixa-relatorio').waitFor({ timeout: 120000 });
      assert.equal(await page.locator('#placar').textContent(), fase.visitantes + '/' + fase.visitantes, nome + ' ' + fase.id);
      if (i === 0) {
        await page.click('#m-ficar');
        await page.locator('[data-aba="visitantes"]').click();
        await page.locator('.vis-linha').first().click();
        await abaCodigo(page, celular);
        assert.match(await page.locator('#depurador').innerText(), /HTTP 200/);
        await page.locator('#editor .arg-context').first().click();
        assert.match(await balao.locator('.args-campos').innerText(), /beco-404[\s\S]*128 MB/);
        await foto(page, nome + '-context');
        await balao.locator('summary').click();
        const ctx = JSON.parse(await balao.locator('pre').innerText());
        assert.equal(ctx.function_name, 'beco-404');
        assert.match(ctx.aws_request_id, /000001$/);
        await page.locator('[data-aba="visitantes"]').click();
        await page.locator('.vis-linha').nth(1).click();
        await abaCodigo(page, celular);
        assert.match(JSON.parse(await balao.locator('pre').innerText()).aws_request_id, /000002$/);
        await balao.locator('[data-arg="event"]').click();
        assert.match(await balao.locator('.args-campos').innerText(), /GET[\s\S]*\/pedido/);
        await foto(page, nome + '-event');
        await balao.locator('summary').click();
        assert.equal(JSON.parse(await balao.locator('pre').innerText()).rawPath, '/pedido');
        await page.locator('[data-aba="visitantes"]').click();
        await page.locator('.vis-linha').filter({ hasText: 'Félix' }).click();
        await abaCodigo(page, celular);
        assert.match(await page.locator('#dep-saiu').innerText(), /HTTP 200[\s\S]*miau/);
        assert.equal(JSON.parse(await balao.locator('pre').innerText()).rawPath, '/lembranca');
        // Sai, recarrega e avança pelo mapa como alguém que voltou no dia seguinte.
        await page.click('#voltar');
        await page.reload();
        assert.equal(await page.locator('.no.feito').count(), 1);
        await page.click('#continuar');
      } else if (i < fases.length - 1) {
        await page.click('#m-prox');
      } else {
        await page.click('#m-ficar');
        await page.locator('[data-aba="visitantes"]').click();
        for (const [gato, texto, fonte] of [[0,'22h','manual v2'],[1,'20h','manual v1'],[2,'Sem fonte publicada.',''],[3,'sardinha','cardapio v3']]) {
          await page.locator('.vis-linha').nth(gato).click();
          const detalhe = await page.locator('.vis-detalhe').innerText();
          const recebido = await page.locator('.vis-detalhe .vis-espera').last().innerText();
          assert.ok(recebido.includes('Recebeu') && recebido.includes(texto) && recebido.includes(fonte));
          assert.ok(await page.locator('.visitante.aberto').evaluate(el => el.scrollHeight <= el.clientHeight + 1), 'O cartão precisa permitir ler o percurso inteiro.');
          assert.match(detalhe, /POST \/docs\/arquivos[\s\S]*POST \/agente\/perguntas[\s\S]*HTTP 202[\s\S]*GET \/agente\/perguntas\/1[\s\S]*SQLite[\s\S]*KB externa[\s\S]*GET \/agente\/perguntas\/1[\s\S]*HTTP 200/);
          if (gato === 0) await foto(page, nome + '-fonte');
        }
        await page.click('#voltar');
      }
      console.log(nome + ' ✓ ' + fase.id);
    }
    await page.reload();
    assert.equal(await page.locator('.no.feito').count(), fases.length);
    await page.click('[data-modo="cartas"]');
    await page.click('[data-b="ecs"]');
    let lidas = 0;
    while (await page.locator('#c-virar').count()) {
      await page.click('#c-virar');
      await page.click(lidas === 0 ? '[data-n="errei"]' : '[data-n="sabia"]');
      lidas++;
      assert.ok(lidas <= 5);
    }
    assert.equal(lidas, 5);
    await page.click('#c-jogo');
    assert.equal(await page.locator('.no.feito').count(), fases.length);
    assert.deepEqual(erros, []);
  } finally {
    await contexto.close();
  }
}

async function testarSaidaDoFelix(page) {
  const destinos = await page.evaluate(async () => {
    const cena = new BECO.Cena(document.createElement('canvas'), document.createElement('div'));
    cancelAnimationFrame(cena.raf);
    cena.esperar = async () => true;
    let destino;
    cena.animar = async (_ms, passo) => {
      passo(1);
      const gato = cena.gato;
      if (gato.y < 0) destino = 'céu';
      else if (gato.viradoEsq && gato.x < 0) destino = 'volta';
      else if (gato.alfa === 0) destino = 'porta';
    };
    const casos = [
      ['felix', 200, true], ['felix', 200, false], ['felix', 404, false],
      ['felix', 201, false], ['felix', null, false], ['choli', 200, true],
    ];
    const vistos = [];
    for (const [pelo, status, ok] of casos) {
      destino = null;
      const resposta = status === null ? undefined : { status };
      await cena.tocar([{ pelo, pedido: 'GET /' }], [{ resposta, ok, rotulo: String(status ?? 500) }], {});
      vistos.push(destino);
    }
    return vistos;
  });
  assert.deepEqual(destinos, ['céu', 'céu', 'volta', 'volta', 'volta', 'porta']);
}

async function testarSimulacao() {
  const jogo = await browser.newPage();
  const python = await browser.newPage();
  try {
    const pedidos = [];
    await jogo.route(/\/pyodide\/|\.wasm(?:\?|$)/, route => {
      pedidos.push(route.request().url());
      return route.abort();
    });
    const completo = new URL(url);
    completo.searchParams.set('python', 'completo');
    await Promise.all([jogo.goto(url), python.goto(completo.href)]);
    // O interpretador completo é a referência para os resultados que a simulação ensina.
    const exercicios = async page => page.evaluate(async () => {
      const rodadas = [];
      for (const m of BECO.mundos) {
        for (const n of m.niveis.filter(n => n.tipo === 'python' || n.tipo === 'ecs')) {
          const codigos = [n.inicial, n.solucao];
          if (n.id === 'lambda-1') {
            codigos.push(n.inicial.replace('{"statusCode": 0, "body": "?"}', '{"statusCode": 404, "body": "volta"}'));
            codigos.push('def handler(event, context):\n    print(event["rawPath"])\n    return {"statusCode": 200, "body": "mi" + "au"}');
          }
          for (const codigo of codigos) {
            const rodada = await BECO.rodar(codigo, n);
            if (rodada.erroGeral) throw new Error(n.id + ': ' + rodada.erroGeral);
            rodadas.push(rodada.resultados.map(v => {
              let body = v.resposta?.body;
              if (typeof body === 'string') { try { body = JSON.parse(body); } catch {} }
              return {ok:v.ok, status:v.rotulo, body, saida:v.saida, recebido:v.recebido};
            }));
          }
        }
      }
      return rodadas;
    });
    const [simulado, referencia] = await Promise.all([exercicios(jogo), exercicios(python)]);
    assert.deepEqual(simulado, referencia);
    assert.deepEqual(pedidos, []);
    assert.equal(simulado[2][2].status, '404');
    assert.deepEqual(simulado[3][2], {ok:true, status:'200', body:'miau', saida:'/lembranca\n', recebido:undefined});
    console.log('Simulação confere com Python nas nove fases e nas edições livres de status, texto e print.');
  } finally {
    await Promise.all([jogo.close(), python.close()]);
  }
}

async function testarReacoes() {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  try {
    await page.addInitScript(() => {
      const tocar = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        window.audioDaReacao = this;
        return tocar.call(this);
      };
    });
    await page.goto(url);
    await page.locator('.no').first().click();
    await abaCodigo(page, true);
    await page.selectOption('#velocidade', 'rapido');
    const codigos = await page.evaluate(() => {
      const fase = BECO.mundos[0].niveis[0];
      return { erro: 'def handler(event, context)', acerto: fase.solucao };
    });
    const frases = { vader: 'Você está sendo puxado pelo lado negro da Força!', yoda: 'Você está no caminho certo, Padawan.' };
    const casos = [
      [0.799999, false, 'vader'],
      [0.899999, true, 'yoda'],
      [0.8, false, 'gatinho'],
      [0.9, true, 'jacare'],
    ];
    for (const [sorte, ganhou, id] of casos) {
      await page.evaluate(valor => { Math.random = () => valor; }, sorte);
      await abaCodigo(page, true);
      await editar(page, ganhou ? codigos.acerto : codigos.erro);
      await page.click('#rodar');
      const aviso = page.locator((ganhou ? '.modal .festa' : '.derrota') + '[data-reacao="' + id + '"]');
      await aviso.waitFor({ timeout: 60000 });
      await page.waitForFunction(() => {
        const img = document.querySelector('[data-reacao] img');
        return img?.complete && img.naturalWidth > 0;
      });
      if (frases[id]) assert.ok((await aviso.innerText()).includes(frases[id]));
      await page.waitForFunction(id => window.audioDaReacao?.src.includes('/' + id + '.mp3') && window.audioDaReacao.readyState >= 2, id);
      await aviso.evaluate(el => Promise.all(el.getAnimations({subtree:true}).filter(a => a.effect.getTiming().iterations === 1).map(a => a.finished)));
      await foto(page, 'reacao-' + id);
      const som = aviso.locator(ganhou ? '#festa-som' : '.derrota-som');
      await som.click();
      assert.equal(await som.getAttribute('aria-pressed'), 'false');
      assert.equal(await page.evaluate(() => audioDaReacao.paused), true);
      await som.click();
      assert.equal(await som.getAttribute('aria-pressed'), 'true');
      if (ganhou) await page.click('#m-ficar');
      else await aviso.click();
      await aviso.waitFor({ state: 'detached' });
      assert.equal(await page.evaluate(() => audioDaReacao.paused), true);
    }
    await page.click('#ir-cartas');
    for (const [sorte, nota, id] of [[0.899999,'sabia','yoda'], [0.799999,'errei','vader'], [0.9,'sabia','jacare'], [0.8,'errei','gatinho']]) {
      await page.evaluate(valor => { Math.random = () => valor; }, sorte);
      await page.click('[data-b="ecs"]');
      if (await page.locator('#c-todas').count()) await page.click('#c-todas');
      while (await page.locator('#c-virar').count()) {
        await page.click('#c-virar');
        await page.click('[data-n="' + nota + '"]');
      }
      assert.equal(await page.locator('.mesa-fim .festa').getAttribute('data-reacao'), id);
    }
    console.log('Vader, Yoda, gatinho e jacaré conferidos nas fases e nas cartas, incluindo os limites de 90% na vitória e 80% na derrota e o áudio.');
  } finally {
    await page.close();
  }
}

async function testarRecuperacao() {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  try {
    let liberarCarga;
    const cargaPendente = new Promise(resolve => { liberarCarga = resolve; });
    let requisicoes = 0;
    await page.route('**/vendor/pyodide/pyodide.js', async route => {
      requisicoes++;
      if (requisicoes === 1) {
        await cargaPendente;
        await route.abort();
      } else {
        await route.continue();
      }
    });
    const completo = new URL(url);
    completo.searchParams.set('python', 'completo');
    await page.goto(completo.href, { waitUntil: 'domcontentloaded' });
    await page.locator('.no').first().click();
    await abaCodigo(page, true);
    await page.selectOption('#velocidade', 'rapido');
    assert.equal(requisicoes, 0, 'A visita ao mapa e à fase deve dispensar o Pyodide');
    await page.click('#rodar');
    await page.locator('.balao-pedido:not(.oculto)').waitFor();
    assert.equal(await page.locator('.balao-pedido').innerText(), 'GET /cardapio');
    assert.equal(await page.locator('#rodar-texto').innerText(), 'Preparando…');
    assert.equal(await page.locator('.palco-aviso').count(), 0);
    assert.equal(requisicoes, 1);
    await foto(page, 'celular-primeira-visita');
    liberarCarga();
    await page.locator('.aviso-botao').waitFor();
    assert.equal(await page.evaluate(() => JSON.parse(render_game_to_text()).tentativas), 0);
    await page.click('.aviso-botao');
    await page.waitForFunction(() => JSON.parse(render_game_to_text()).falhas === 1, null, { timeout: 60000 });
    await abaCodigo(page, true);
    await editar(page, 'def handler(event, context)\n    return 1');
    for (let n = 2; n <= 4; n++) {
      await abaCodigo(page, true);
      await page.click('#rodar');
      await page.waitForFunction(n => JSON.parse(render_game_to_text()).falhas === n, n);
      assert.match(await page.locator('#dica-editor').innerText(), new RegExp('Dica ' + Math.min(2, n - 1)));
    }
    await foto(page, 'celular-dica');
    page.once('dialog', d => d.accept());
    await abaCodigo(page, true);
    await page.click('#solucao');
    await page.click('#rodar');
    await page.locator('.modal').waitFor({ timeout: 60000 });
    assert.equal(await page.locator('.modal-estrelas .cheia').count(), 1);
    await page.click('#m-ficar');
    await abaCodigo(page, true);
    page.once('dialog', d => d.accept());
    await page.click('#reiniciar');
    assert.equal(await page.evaluate(() => JSON.parse(render_game_to_text()).falhas), 0);
    await editar(page, '# rascunho para amanhã');
    await page.reload();
    await page.locator('.no.feito').first().click();
    await abaCodigo(page, true);
    assert.equal(await page.locator('#editor .CodeMirror').evaluate(el => el.CodeMirror.getValue()), '# rascunho para amanhã');
    console.log('Recuperação do download, dicas, solução, reinício e rascunho conferidos.');
  } finally {
    await page.close();
  }
}

async function testarDepurador() {
  const page = await browser.newPage();
  const excecoes = [];
  page.on('pageerror', e => excecoes.push(e.message));
  try {
    await page.goto(url);
    await page.locator('.no').first().click();
    await page.click('[data-aba="dentro"]');
    await page.locator('#console').fill('placa.textContent = "Mona"');
    await page.locator('#console').press('Enter');
    assert.equal(await page.locator('#sobre .placa').textContent(), 'Mona');
    await page.click('[data-aba="missao"]');
    await page.selectOption('#velocidade', 'rapido');
    await page.check('#dep-parar');
    await page.click('#rodar');
    await page.locator('#dep-prox:enabled').waitFor({ timeout: 60000 });
    await page.click('#dep-prox');
    await page.uncheck('#dep-parar');
    await page.waitForFunction(() => JSON.parse(render_game_to_text()).falhas === 1);
    await page.click('[data-aba="visitantes"]');
    await page.locator('.vis-linha').nth(1).click();
    assert.match(await page.locator('#depurador').innerText(), /Mona/);
    await page.click('#ir-cartas');
    await page.click('#c-virar');
    await page.click('[data-n="sabia"]');
    await page.click('[data-modo="jogo"]');
    assert.equal(await page.locator('.no:not(:disabled)').count(), 1);
    assert.deepEqual(excecoes, []);
    console.log('Console do beco, depurador passo a passo, troca de gato e revisão conferidos.');
  } finally {
    await page.close();
  }
}

async function testarRevisaoAnterior() {
  const page = await browser.newPage();
  try {
    await page.goto(url);
    await page.evaluate(() => {
      const feito = { estrelas: 3, tentativas: 1, dicas: 0, codigo: '// rascunho antigo' };
      localStorage.setItem('beco404:v1', JSON.stringify({ niveis: { 'rxjs-5': feito, 'angular-2': feito } }));
    });
    await page.reload();
    assert.ok(await page.locator('.no[title="Choli envia o manual"]').isEnabled());
    assert.ok(await page.locator('.no[title="Publicar só quando estiver pronto"]').isEnabled());
    const revisao = new URL(url);
    revisao.searchParams.set('revisao', 'rxjs');
    await page.goto(revisao.href);
    const problemas = await page.evaluate(async () => {
      const mundo = BECO.mundos.find(m => m.id === 'rxjs');
      if (mundo?.niveis.length !== 5 || BECO.cartas.filter(c => c.b === 'rxjs').length !== 14) return ['Revisão incompleta'];
      return (await BECO.testarTudo()).filter(t => !t.solucaoPassa || !t.inicialFalha || t.problema);
    });
    assert.deepEqual(problemas, []);
    assert.match(await page.evaluate(() => localStorage.getItem('beco404:v1')), /rascunho antigo/);
  } finally {
    await page.close();
  }
}


try {
  const resultados = await Promise.allSettled([testarPercurso(false), testarPercurso(true), testarSimulacao(), testarReacoes(), testarRecuperacao(), testarDepurador(), testarRevisaoAnterior()]);
  for (const r of resultados) if (r.status === 'rejected') console.error(r.reason);
  assert.ok(resultados.every(r => r.status === 'fulfilled'), 'Algum percurso falhou.');
} finally {
  await browser.close();
}
