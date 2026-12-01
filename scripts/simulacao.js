// Simulação dos exemplos do Beco. Percorre a sintaxe permitida sem usar eval ou APIs da página.
import { parser } from '@lezer/python';

const dict = (entries) => Object.assign(Object.create(null), Object.fromEntries(entries));
// Somente objetos dos serviços e do contexto expõem atributos. Os dicionários usam [chave].
const services = new WeakSet();
export function objetoDeServico(obj) {
  services.add(obj);
  return obj;
}
const record = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const truth = (x) => (Array.isArray(x) ? x.length > 0 : record(x) ? Object.keys(x).length > 0 : Boolean(x));
// Limita também valores que compartilham listas ou que a aluna tornou circulares.
function serialize(value) {
  let remaining = 64000;
  return JSON.stringify(value, (_, item) => {
    remaining -= typeof item === 'string' ? item.length + 1 : 1;
    if (remaining < 0) fail('O resultado ficou grande demais para a fase.');
    if (typeof item === 'function') fail('TypeError: função não vira JSON');
    return item;
  });
}
function display(x) {
  if (x === null) return 'None';
  if (typeof x === 'boolean') return x ? 'True' : 'False';
  if (typeof x === 'function') return '<função>';
  if (typeof x !== 'object') return String(x);
  try {
    return serialize(x);
  } catch {
    return '<objeto>';
  }
}
const pyString = (s) =>
  s.slice(1, -1).replace(/\\([\\'"nrt])/g, (_, c) => ({ n: '\n', r: '\r', t: '\t' })[c] ?? c);
const punctuation = new Set(['(', ')', '[', ']', '{', '}', ',', ':', 'Comment']);
function semantic(node) {
  return node.children.filter((child) => !punctuation.has(child.type));
}
function fail(message) {
  throw new Error(message);
}
function tree(code) {
  if (code.length > 32000) fail('O exemplo excedeu o tamanho da fase.');
  const lines = code.split('\n');
  const starts = [0];
  for (const line of lines) starts.push(starts.at(-1) + line.length + 1);
  function lineAt(index) {
    let lo = 0,
      hi = lines.length;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (starts[mid] <= index) lo = mid;
      else hi = mid;
    }
    return lo + 1;
  }
  function read(n, depth) {
    if (n.type.isError) fail('SyntaxError: confira a sintaxe (linha ' + lineAt(n.from) + ')');
    if (depth > 80) fail('O exemplo excedeu o limite de aninhamento.');
    const children = [];
    for (let c = n.firstChild; c; c = c.nextSibling) children.push(read(c, depth + 1));
    return {
      type: n.name,
      text: code.slice(n.from, n.to),
      from: n.from,
      to: n.to,
      line: lineAt(n.from),
      last: lineAt(Math.max(n.from, n.to - 1)),
      children,
    };
  }
  return read(parser.parse(code).topNode, 0);
}

export function compilar(code) {
  const root = tree(code);
  let steps,
    output,
    budget,
    at = 1;
  const globals = new Map();
  const frames = [];
  function reset() {
    steps = [];
    output = '';
    budget = 10000;
  }
  function tick(node) {
    at = node.line;
    if (--budget < 0) fail('Limite de passos da simulação atingido.');
  }
  function trace(t, node, env, more = {}) {
    if (steps.length >= 400) return;
    const f = frames.at(-1) || '<module>';
    const vars =
      f === '<module>' ? [] : [...env].filter(([name]) => name !== 'event' && name !== 'context');
    steps.push({
      t,
      n: node.line,
      ate:
        node.type.endsWith('Statement') && !node.children.some((c) => c.type === 'Body')
          ? node.last
          : node.line,
      f,
      v: vars.map(([k, v]) => [k, display(v).slice(0, 90)]),
      ...more,
    });
  }
  const json = objetoDeServico(
    dict([
      ['dumps', serialize],
      [
        'loads',
        (x) => {
          if (typeof x !== 'string') fail('TypeError: the JSON object must be str');
          try {
            return JSON.parse(x);
          } catch {
            fail('JSONDecodeError: Expecting value');
          }
        },
      ],
    ]),
  );
  function print(...args) {
    output = (output + args.map(display).join(' ') + '\n').slice(0, 8192);
    return null;
  }
  const builtins = new Map(
    Object.entries({
      print,
      str: display,
      int: (x) => {
        if (!['string', 'number', 'boolean'].includes(typeof x))
          fail('TypeError: int() exige um texto ou número');
        if ((typeof x === 'string' && !/^[+-]?\d+$/.test(x.trim())) || !Number.isFinite(Number(x)))
          fail('ValueError: invalid literal for int()');
        return Math.trunc(Number(x));
      },
      len: (x) =>
        typeof x === 'string' || Array.isArray(x)
          ? x.length
          : record(x)
            ? Object.keys(x).length
            : fail('TypeError: valor sem tamanho'),
      max: (...args) => Math.max(...(Array.isArray(args[0]) ? args[0] : args)),
    }),
  );
  function get(env, key) {
    for (const scope of [env, globals, builtins]) if (scope.has(key)) return scope.get(key);
    fail("NameError: name '" + key + "' is not defined");
  }
  function attr(obj, key) {
    if (services.has(obj) && Object.hasOwn(obj, key)) return obj[key];
    if (record(obj) && !services.has(obj) && key === 'get')
      return (k, fallback = null) => (Object.hasOwn(obj, k) ? obj[k] : fallback);
    if (Array.isArray(obj) && key === 'append')
      return (v) => {
        if (obj.length >= 1000) fail('Limite da lista atingido.');
        obj.push(v);
        return null;
      };
    fail("AttributeError: object has no attribute '" + key + "'");
  }
  function index(obj, k) {
    if (Array.isArray(obj) || typeof obj === 'string') {
      if (!Number.isInteger(k))
        fail(
          typeof obj === 'string'
            ? 'TypeError: string indices must be integers'
            : 'TypeError: list indices must be integers',
        );
      if (k < 0) k += obj.length;
      if (k < 0 || k >= obj.length) fail('IndexError: invalid index');
      return obj[k];
    }
    if (record(obj) && !services.has(obj) && Object.hasOwn(obj, k)) return obj[k];
    fail("KeyError: '" + k + "'");
  }
  function collect(parts, env) {
    const [value, , name, , seq, condition, filter] = parts;
    const values = expr(seq, env);
    if (
      !Array.isArray(values) ||
      name.type !== 'VariableName' ||
      (condition && condition.type !== 'if') ||
      parts.length > 7
    )
      fail('Compreensão fora da simulação desta fase.');
    const local = new Map(env);
    const result = [];
    for (const item of values) {
      local.set(name.text, item);
      if (!filter || truth(expr(filter, local))) result.push(expr(value, local));
    }
    return result;
  }
  function binary(op, a, b) {
    if (op === 'is' || op === 'is not') return (a === b) === (op === 'is');
    if (['==', '!='].includes(op)) {
      const same =
        a === b || (typeof a === 'object' && typeof b === 'object' && serialize(a) === serialize(b));
      return (op === '==') === same;
    }
    if (op === '+' && typeof a === typeof b && ['number', 'string'].includes(typeof a)) {
      if (typeof a === 'string' && a.length + b.length > 32000) fail('Texto grande demais para esta fase.');
      return a + b;
    }
    if (typeof a === 'number' && typeof b === 'number') {
      if (op === '-') return a - b;
      if (op === '*') return a * b;
      if (op === '/') {
        if (b === 0) fail('ZeroDivisionError: division by zero');
        return a / b;
      }
    }
    if (op === '<') return a < b;
    if (op === '>') return a > b;
    if (op === '<=') return a <= b;
    if (op === '>=') return a >= b;
    fail('Operação fora da simulação desta fase: ' + op);
  }
  // Na árvore do Lezer, "not a or b" envolve a expressão inteira.
  function logical(n, env, negateLeft) {
    const parts = n.children;
    const op = parts
      .slice(1, -1)
      .map((c) => c.text)
      .join(' ');
    if (op === 'or' || op === 'and') {
      const a = truthValue(parts[0], env, negateLeft);
      return (op === 'or' ? truth(a) : !truth(a)) ? a : expr(parts.at(-1), env);
    }
    const v = binary(op, expr(parts[0], env), expr(parts.at(-1), env));
    return negateLeft ? !truth(v) : v;
  }
  function truthValue(n, env, negate) {
    if (n.type === 'BinaryExpression') return logical(n, env, negate);
    const v = expr(n, env);
    return negate ? !truth(v) : v;
  }
  function expr(n, env) {
    tick(n);
    const c = n.children,
      p = semantic(n);
    switch (n.type) {
      case 'Number':
        return Number(n.text.replaceAll('_', ''));
      case 'String':
        return pyString(n.text);
      case 'Boolean':
        return n.text === 'True';
      case 'None':
        return null;
      case 'VariableName':
        return get(env, n.text);
      case 'ParenthesizedExpression':
        return expr(p[0], env);
      case 'ArrayExpression':
        return p.map((x) => expr(x, env));
      case 'DictionaryExpression': {
        const values = [];
        for (let i = 0; i < p.length; i += 2) {
          if (!p[i + 1]) fail('Item de dicionário fora da simulação.');
          values.push([expr(p[i], env), expr(p[i + 1], env)]);
        }
        return dict(values);
      }
      case 'ArrayComprehensionExpression':
        return collect(p, env);
      case 'MemberExpression': {
        const obj = expr(c[0], env);
        return c[1].type === '.' ? attr(obj, c[2].text) : index(obj, expr(c[2], env));
      }
      case 'CallExpression': {
        const fn = expr(c[0], env);
        if (typeof fn !== 'function') fail('TypeError: valor não é uma função');
        const args = semantic(c[1]);
        return fn(
          ...(args.some((a) => a.type === 'for') ? [collect(args, env)] : args.map((a) => expr(a, env))),
        );
      }
      case 'BinaryExpression':
        return logical(n, env, false);
      case 'UnaryExpression':
        if (c[0].type === 'not') return truthValue(c[1], env, true);
        if (c[0].text === '-') return -expr(c[1], env);
        break;
      case 'ConditionalExpression':
        return expr(truth(expr(c[2], env)) ? c[0] : c[4], env);
      case 'FormatString': {
        let s = n.text.slice(1);
        for (const repl of [...c].reverse()) {
          if (repl.type !== 'FormatReplacement') continue;
          s =
            s.slice(0, repl.from - n.from - 1) +
            display(expr(semantic(repl)[0], env)) +
            s.slice(repl.to - n.from - 1);
        }
        return s.slice(1, -1);
      }
    }
    fail('Este recurso fica fora dos exemplos da fase (' + n.type + ').');
  }
  function block(n, env) {
    for (const stmt of semantic(n)) {
      const result = statement(stmt, env);
      if (result) return result;
    }
  }
  function statement(n, env) {
    tick(n);
    trace('l', n, env);
    const p = semantic(n);
    switch (n.type) {
      case 'ImportStatement':
        if (p.length !== 2 || p[1].text !== 'json') fail('Só o módulo json faz parte desta simulação.');
        env.set('json', json);
        break;
      case 'FunctionDefinition': {
        const [, name, params, body] = p;
        if (body?.type !== 'Body' || p.length !== 4)
          fail('Assinatura de função fora dos exemplos da fase.');
        const args = semantic(params);
        if (args.some((a) => a.type !== 'VariableName')) fail('Parâmetro fora da simulação.');
        env.set(name.text, (...values) => {
          if (frames.length >= 40) fail('Limite de chamadas da fase atingido.');
          if (values.length !== args.length)
            fail('TypeError: número incorreto de argumentos para ' + name.text);
          const locals = new Map(args.map((a, i) => [a.text, values[i]]));
          frames.push(name.text);
          trace('c', n, locals);
          try {
            return block(body, locals)?.value ?? null;
          } finally {
            frames.pop();
          }
        });
        break;
      }
      case 'ReturnStatement': {
        const value = p[1] ? expr(p[1], env) : null;
        trace('r', n, env, { r: display(value).slice(0, 160) });
        return { value };
      }
      case 'ExpressionStatement':
        expr(p[0], env);
        break;
      case 'AssignStatement': {
        const op = p.findIndex((c) => c.type === 'AssignOp');
        if (
          op < 1 ||
          p[op].text !== '=' ||
          p.length !== op + 2 ||
          p.slice(0, op).some((c) => c.type !== 'VariableName')
        )
          fail('Atribuição fora dos exemplos da fase.');
        const value = expr(p[op + 1], env);
        if (op > 1 && (!Array.isArray(value) || value.length !== op))
          fail('ValueError: número de valores diferente do esperado');
        p.slice(0, op).forEach((v, i) => env.set(v.text, op === 1 ? value : value[i]));
        break;
      }
      case 'IfStatement':
        for (let i = 0; i < p.length; ) {
          if (p[i].type === 'else') return block(p[i + 1], env);
          if (truth(expr(p[i + 1], env))) return block(p[i + 2], env);
          i += 3;
        }
        break;
      case 'ForStatement': {
        const values = expr(p[3], env);
        if (!Array.isArray(values)) fail('O for da fase percorre uma lista.');
        for (const v of values) {
          tick(n);
          env.set(p[1].text, v);
          const result = block(p[4], env);
          if (result) return result;
        }
        break;
      }
      case 'TryStatement':
        if (p.length !== 5 || p[3].text !== 'json.JSONDecodeError')
          fail('O exemplo trata json.JSONDecodeError.');
        try {
          return block(p[1], env);
        } catch (e) {
          if (!e.message.startsWith('JSONDecodeError:')) throw e;
          return block(p[4], env);
        }
      case 'PassStatement':
        break;
      default:
        fail('Comando fora dos exemplos da fase: ' + n.type);
    }
  }
  function diagnostic(e) {
    return e.message + ' (linha ' + at + ')';
  }
  reset();
  try {
    block(root, globals);
  } catch (e) {
    throw new Error(diagnostic(e));
  }
  const carga = steps;
  return {
    carga,
    tem: (name) => typeof globals.get(name) === 'function',
    chamar(name, ...args) {
      reset();
      try {
        const fn = get(globals, name);
        // A Lambda só pode devolver dados JSON. A cópia preserva o resultado deste visitante.
        const retorno = JSON.parse(serialize(fn(...args)));
        return { ok: true, retorno, saida: output, rastro: steps };
      } catch (e) {
        const erro = diagnostic(e);
        const last = steps.at(-1);
        if (last) steps.push({ ...last, t: 'x', e: e.message.split(':')[0] });
        return { ok: false, erro, saida: output, rastro: steps };
      }
    },
  };
}

// Cada visitante recebe os documentos da fase e uma configuração em memória.
export function plantaoSimulado(confirmado, funcoes) {
  const caminho = [];
  let base = 'manual',
    versao = 1,
    publicacoes = 0;
  const documentos = new Map([['manual v1', { tema: 'horário', texto: 'Abre às 20h.' }]]);
  const perguntas = new Map();
  const config = {
    ativar(id, v) {
      base = id;
      versao = v;
      return null;
    },
    ativa() {
      return [base, versao];
    },
  };
  const kb = {
    publicar(doc) {
      publicacoes++;
      const chave = doc.id + ' v' + doc.versao;
      const estado = confirmado ? 'publicado' : 'pendente';
      if (confirmado) documentos.set(chave, doc);
      caminho.push('KB externa · recibo ' + estado + ' · ' + chave);
      return { estado, id: doc.id, versao: doc.versao };
    },
    buscar(id, v, pergunta) {
      const chave = id + ' v' + v;
      const doc = documentos.get(chave);
      caminho.push('KB externa · busca em ' + chave);
      return doc && pergunta.toLowerCase().includes(doc.tema) ? [{ texto: doc.texto, fonte: chave }] : [];
    },
  };
  const llm = {
    responder(pergunta, trechos) {
      caminho.push('LLM simulado · ' + pergunta + ' · ' + trechos.length + ' trecho(s)');
      return { texto: trechos[0].texto, fontes: trechos.map((t) => t.fonte) };
    },
  };
  [config, kb, llm].forEach(objetoDeServico);
  function chamar(nome, ...args) {
    const r = funcoes[nome].chamar(nome, ...args);
    if (!r.ok) throw new Error(r.erro);
    return r.retorno;
  }
  function receber(metodo, rota, dados) {
    if (metodo === 'POST' && rota === '/docs/arquivos') {
      const estado = chamar('publicar', dados, kb, config);
      caminho.push('SQLite simulado · base ativa ' + base + ' v' + versao);
      const status = new Map([
        ['publicado', 201],
        ['pendente', 202],
        ['aguardando aprovação', 409],
      ]).get(estado);
      if (!status) throw new Error('Estado de publicação desconhecido: ' + estado);
      return { status, body: { estado } };
    }
    if (metodo === 'POST' && rota === '/agente/perguntas') {
      const id = String(perguntas.size + 1);
      perguntas.set(id, { pergunta: dados.pergunta, resposta: null });
      return { status: 202, body: { id } };
    }
    if (metodo === 'GET' && rota.startsWith('/agente/perguntas/')) {
      const item = perguntas.get(rota.slice('/agente/perguntas/'.length));
      if (item)
        return item.resposta === null
          ? { status: 202, body: { estado: 'processando' } }
          : { status: 200, body: item.resposta };
    }
    return { status: 404, body: { erro: 'Rota ou pergunta desconhecida.' } };
  }
  return {
    requisicao(metodo, rota, corpo) {
      caminho.push('Angular → Gateway → Python · ' + metodo + ' ' + rota);
      const result = receber(metodo, rota, JSON.parse(corpo));
      caminho.push('Gateway → Angular · HTTP ' + result.status);
      return JSON.stringify(result);
    },
    processar(id) {
      const item = perguntas.get(id);
      caminho.push('Python lê no SQLite simulado · ' + base + ' v' + versao);
      item.resposta = chamar('responder', item.pergunta, config, kb, llm);
    },
    fotografia() {
      return JSON.stringify({ base, versao, publicacoes, caminho });
    },
  };
}
