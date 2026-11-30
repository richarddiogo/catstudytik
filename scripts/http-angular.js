// O transporte do laboratório é local. A criação do pedido e o Observable são do Angular.
import '@angular/compiler';
import { Component, createComponent, ErrorHandler } from '@angular/core';
import { createApplication } from '@angular/platform-browser';
import { HttpClient, HttpErrorResponse, HttpResponse } from '@angular/common/http';
import { defer, of } from 'rxjs';

export function cliente(enviar) {
  return new HttpClient({
    handle: (req) => defer(() => {
      const { status, body } = enviar(req.method, req.urlWithParams, req.body);
      if (status >= 400) throw new HttpErrorResponse({ status, error: body, url: req.url });
      return of(new HttpResponse({ status, body, url: req.url }));
    }),
  });
}


// O mesmo componente recebe tanto o clique da aluna quanto o clique de cada visitante.
let ultimoModelo;
let componente;
function componenteDoModelo(modelo) {
  if (modelo === ultimoModelo) return componente;
  class Tela {
    mensagem = 'Aguardando clique';

    enviar() {
      this.acao = 'enviar()';
      this.http.post('/docs/arquivos', this.documento).subscribe(recibo => {
        this.mensagem = 'Publicado · ' + recibo.titulo;
      });
    }
    consultar() {
      this.acao = 'consultar()';
      this.http.get('/agente/perguntas/' + this.id).subscribe(resposta => {
        this.mensagem = resposta.texto;
      });
    }
    rascunho() {
      this.acao = 'rascunho()';
      this.mensagem = 'Rascunho salvo';
    }
  }
  Component({ standalone: true, template: modelo })(Tela);
  componente = Tela;
  ultimoModelo = modelo;
  return Tela;
}

export async function montarBotao(host, modelo, visitante) {
  let erroDoClique;
  const app = await createApplication({ providers: [
    { provide: ErrorHandler, useValue: { handleError: erro => { erroDoClique = erro; } } },
  ] });
  const pedidos = [];
  const http = cliente((metodo, rota, corpo) => {
    pedidos.push({ metodo, rota, corpo });
    if (metodo === 'POST' && rota === '/docs/arquivos') return { status: 201, body: { titulo: corpo.titulo } };
    if (metodo === 'GET' && rota === '/agente/perguntas/' + visitante.id) return { status: 200, body: { texto: visitante.texto } };
    return { status: 404, body: {} };
  });
  let ref;
  const destruir = () => {
    ref?.destroy();
    app.destroy();
  };
  function atualizar() {
    ref.changeDetectorRef.detectChanges();
    if (erroDoClique) throw erroDoClique;
  }
  try {
    ref = createComponent(componenteDoModelo(modelo), { environmentInjector: app.injector, hostElement: host });
    Object.assign(ref.instance, { http, documento: { titulo: visitante.titulo }, id: visitante.id });
    atualizar();
    return { pedidos, atualizar, destruir, get acao() { return ref.instance.acao; } };
  } catch (erro) {
    destruir();
    throw erro;
  }
}
