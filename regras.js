/* Contas da cerca e da madeira, e interpretação das frases. */
(function (g) {
  const { semAcento, extensoParaNumero } = typeof module !== 'undefined' ? require('./numeros.js') : g.Numeros;

  // "1,95" "1.95" "1.234,50" "1.000" -> número (ou null)
  function numero(s) {
    s = String(s ?? '').trim().replace(/\s/g, '');
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^[1-9]\d{0,2}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    return /^(\d+(\.\d*)?|\.\d+)$/.test(s) ? Number(s) : null;
  }
  const fmt = (n, casas = 2) => n.toLocaleString('pt-BR', { maximumFractionDigits: casas });
  const reais = n => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }).replace(/ /g, ' ');
  const arr = (n, c = 6) => Math.round((n + Number.EPSILON) * 10 ** c) / 10 ** c;

  // altura em m; folgas em cm; comprimento e distância em m
  function calcularCerca({ altura, cima, baixo, fios, comprimento, distancia, fechado }) {
    const r = { erros: {} }, alt = altura * 100;
    if (!(altura > 0)) r.erros.altura = 'Diga a altura do mourão.';
    else if (altura > 5) r.erros.altura = altura >= 50 && altura <= 500 ? `A altura é em metros. Quis dizer ${fmt(altura / 100)}?` : 'Essa altura está grande demais.';
    if (cima === null) r.erros.cima = 'Diga a folga em cima.';
    if (baixo === null) r.erros.baixo = 'Diga a folga embaixo.';
    if (!(fios >= 1) || !Number.isInteger(fios) || fios > 30) r.erros.fios = 'Use de 1 a 30 fios.';
    if (!r.erros.altura && cima !== null && baixo !== null && (cima + baixo > alt || fios > 1 && cima + baixo === alt)) r.erros.cima = 'As folgas não cabem nessa altura.';
    if (!['altura', 'cima', 'baixo', 'fios'].some(k => r.erros[k])) {
      r.espaco = fios > 1 ? arr((alt - cima - baixo) / (fios - 1)) : null;
      r.medidas = Array.from({ length: fios }, (_, i) => arr(baixo + (r.espaco || 0) * i)); // do chão para cima
    }
    if (!(comprimento > 0)) r.erros.comprimento = 'Diga o comprimento da cerca.';
    if (!(distancia > 0)) r.erros.distancia = 'Diga a distância entre os mourões.';
    if (!r.erros.comprimento && !r.erros.fios) r.arame = arr(comprimento * fios * 1.1);
    if (!r.erros.comprimento && !r.erros.distancia) r.mouroes = Math.ceil(arr(comprimento / distancia)) + (fechado ? 0 : 1);
    return r;
  }
  const calcularLinha = l => ({ metros: arr(l.qtd * l.comp), valor: arr(arr(l.qtd * l.comp) * l.preco, 2) });
  function somar(linhas) {
    return linhas.reduce((t, l) => { const c = calcularLinha(l); return { metros: arr(t.metros + c.metros), valor: arr(t.valor + c.valor, 2) }; }, { metros: 0, valor: 0 });
  }

  // ---------- frases ----------
  const N = '(\\d+(?:[.,]\\d+)*)(?![\\d]|[.,]\\d)';
  function preparar(frase) {
    let t = semAcento(frase).replace(/r\s*\$/g, ' r$ ').replace(/[;!?\n]/g, ' , ');
    t = extensoParaNumero(t, true).replace(/\b(\d+) (?:virgula|ponto) (\d+)\b/g, '$1,$2');
    t = t.replace(/(\d)\s*(?:metros?|mts?|m)\b(?!\$)/g, '$1 m').replace(/(\d)\s*(?:centimetros?|cms?)\b/g, '$1 cm').replace(/\bem ?baixo\b|\bem bacho\b/g, 'embaixo');
    // "1 metro e meio", "1 metro e 95"
    t = t.replace(/\b(\d+) m e meio\b/g, '$1,5 m').replace(/\bmeio metro\b/g, '0,5 m');
    t = t.replace(/\b(\d+) m (?:e )?(\d{1,2}) cm\b(?! (?:de folga )?(?:livres? )?(?:em cima|embaixo|por cima|por baixo|de cima|de baixo))/g, (_, a, b) => `${a},${b.padStart(2, '0')} m`);
    t = t.replace(/\b(\d+) m e (\d{2})\b(?=\s*(?:[,.]|$|de altura|de mourao|de comprimento|a\b|por\b|com\b|altura|folga|mour|cada|r\$|\d))/g, '$1,$2 m');
    // "8 reais e 50 centavos", "8 e 50 o metro"
    t = t.replace(/\b(\d+) (?:reais|real) e (?:meio)\b/g, '$1,50 reais').replace(/\b(\d+) (?:reais|real) e (\d{1,2})\b(?! ?(?:m\b|cm|[a-z]+ de \d))(?: centavos)?/g, (_, a, b) => `${a},${b.padStart(2, '0')} reais`);
    t = t.replace(/\b(\d{1,2}) centavos\b/g, (_, a) => `0,${a.padStart(2, '0')} reais`);
    return ' ' + t.replace(/\s+/g, ' ').trim() + ' ';
  }

  function lerCerca(t) {
    const v = {}, curral = /\bcurral\b/.test(t); let m;
    const pega = (...rs) => { for (const r of rs) { m = t.match(r); if (m) { t = t.replace(m[0], ' | '); return m; } } return null; };
    const R = s => new RegExp(s.replace(/N/g, N));
    const metros = (x, u) => { const n = numero(x); return u === 'cm' ? arr(n / 100) : n; };
    if (/\bfechad/.test(t)) v.fechado = true; else if (/\bcerca\b/.test(t) && !/\bcurral\b/.test(t)) v.fechado = false;
    if (pega(R('\\bN (?:fios?|arames?|fiadas?)\\b'), R('\\bfios? N\\b'))) v.fios = numero(m[1]);
    if (pega(R('\\b(?:mour\\w+|postes?|estacas?)? ?(?:a |de )?cada N ?(m|cm)?\\b'), R('\\bde N ?(?:m )?em N ?(m|cm)?\\b'), R('\\bN ?(m|cm)? entre (?:os |um )?(?:mour\\w+|postes?|estacas?)'), R('\\bdistancia (?:entre (?:os )?\\w+ )?(?:de |e )?N ?(m|cm)?\\b')))
      v.distancia = m.length === 4 ? metros(m[2], m[3]) : metros(m[1], m[2]);
    if (pega(R('\\baltura (?:do mourao |do poste )?(?:acima do chao )?(?:de |e )?N ?(m|cm)?\\b'), R('\\b(?:mour\\w+|poste) (?:do mourao |do poste )?(?:acima do chao )?(?:de |e |com )?N ?(m|cm)?(?: de altura| de alto)?(?=[ ,.|])(?! (?:mour|entre|em cima|embaixo))'), R('\\bN ?(m|cm)? (?:de altura|de alto|acima do chao)\\b'))) {
      v.altura = metros(m[1], m[2]); if (v.altura >= 50 && v.altura <= 500) v.altura = arr(v.altura / 100);
    }
    // folgas: "15 em cima e 40 embaixo" ou "em cima 15 e embaixo 40"
    const cm = (x, u) => { const n = numero(x); return u === 'm' || !u && n < 1 && n > 0 ? arr(n * 100) : n; };
    const K = { cima: '(?:em|por|de|na parte de) cima', baixo: '(?:embaixo|(?:por|de|na parte de) baixo)' }, U = ' ?(cm|m)?', L = '(?: de folga| de espaco| livres?)?';
    const antes = new RegExp(`${N}${U}${L} ${K.cima}|${N}${U}${L} ${K.baixo}`), prim = t.search(new RegExp(`${K.cima}|${K.baixo}`)), a = t.match(antes);
    const numeroAntes = a && a.index < prim;
    for (const k of ['cima', 'baixo']) {
      if (numeroAntes ? pega(new RegExp(`${N}${U}${L} ${K[k]}`)) : pega(new RegExp(`${K[k]}(?: de| com| e)? ${N}${U}\\b`))) v[k] = cm(m[1], m[2]);
    }
    if (pega(R('\\bN ?m? de (?:cerca|comprimento|curral|arame farpado)\\b'), R('\\b(?:cerca|comprimento|curral|pasto|piquete|divisa)[^|\\d]{0,24}N ?(?:m\\b)?'), R('\\bN m\\b'))) v.comprimento = numero(m[1]);
    if (curral && v.distancia === undefined) v.distancia = 2.5;
    return v;
  }

  const NAO_PECA = 'm|cm|e|a|o|as|os|de|do|da|em|por|com|cada|mais|reais|real|centavos|meio|x|r|no|na|preco|valor|custa|custando';
  function lerMadeira(t) {
    const ini = [...t.matchAll(new RegExp(`\\b(\\d+) (?!(?:${NAO_PECA})\\b)([a-z]{3,})`, 'g'))];
    return ini.map((x, i) => {
      const seg = t.slice(x.index + x[0].length, ini[i + 1]?.index ?? t.length);
      let resto = seg, m, preco = null, comp = null;
      if ((m = resto.match(new RegExp(`r\\$ ?${N}`)) || resto.match(new RegExp(`${N} (?:reais|real)\\b`)))) { preco = numero(m[1]); resto = resto.replace(m[0], ' '); }
      if ((m = resto.match(new RegExp(`${N} m\\b`)) || resto.match(new RegExp(`(?:de|com) ${N}(?! cm)\\b`)))) { comp = numero(m[1]); resto = resto.replace(m[0], ' '); }
      if (preco === null && (m = resto.match(/\b(?:a|por) (\d+) e (\d{2})\b/))) { preco = numero(`${m[1]},${m[2]}`); }
      if (preco === null && (m = resto.match(new RegExp(`(?:a|por) ${N}\\b`)))) preco = numero(m[1]);
      const tipo = (seg.match(/^((?: (?:de )?(?!de |com |a |por |cada )[a-z]{3,})*)/) || [])[1] || '';
      const nome = (x[2] + tipo).replace(/ (?:reais|cada|metros?).*$/, '').trim();
      return { qtd: +x[1], nome: ACENTOS[nome] || nome, comp, preco, porPeca: /\bcada\b(?! m\b| metro)/.test(seg) };
    }).filter(l => l.qtd > 0 && (l.comp !== null || l.preco !== null));
  }
  const ACENTOS = { tabua: 'tábua', tabuas: 'tábuas', mourao: 'mourão', mouroes: 'mourões', pecas: 'peças', peca: 'peça', caibros: 'caibros', sarrafos: 'sarrafos', pranchao: 'pranchão', pranchoes: 'pranchões' };

  function interpretar(frase, aba) {
    const t = preparar(frase);
    if (!t.trim()) return { erro: 'vazio' };
    const dinheiro = /r\$|\breais\b|\breal\b/.test(t), cerca = /\b(fios?|cerca|curral|arames?|altura|embaixo|em cima)\b|mour\w+ (?:a |de )?cada/.test(t);
    const pecas = /\b(tabuas?|caibros?|sarrafos?|ripas?|vigas?|pranch\w+|pecas?|madeiras?|esteios?)\b/.test(t);
    const tipo = dinheiro || pecas ? 'madeira' : cerca ? 'cerca' : aba;
    if (tipo === 'cerca') { const v = lerCerca(t); return Object.keys(v).some(k => k !== 'fechado') || v.fechado ? { tipo, valores: v } : { erro: 'nada' }; }
    const linhas = lerMadeira(t);
    return linhas.length ? { tipo, linhas } : { erro: 'nada' };
  }

  const api = { numero, fmt, reais, calcularCerca, calcularLinha, somar, interpretar };
  if (typeof module !== 'undefined') module.exports = api; else g.Regras = api;
})(globalThis);
