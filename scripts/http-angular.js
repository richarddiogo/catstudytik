// O transporte do laboratório é local. A criação do pedido e o Observable são do Angular.
import '@angular/compiler';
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
