(() => {
  const { numero, fmt, reais, calcularCerca, calcularLinha, somar, interpretar } = Regras;
  const $app = document.getElementById('app'), $aviso = document.getElementById('aviso'), el = id => document.getElementById(id);
  const CHAVE = 'cerca-e-madeira';

  // Os campos ficam guardados como texto, do jeito que a pessoa digitou.
  let S = { aba: 'cerca', cerca: { altura: '1,95', cima: '15', baixo: '40', fios: '8', comprimento: '', distancia: '4', fechado: false }, linhas: [], form: { qtd: '', comp: '', preco: '', nome: '' }, editando: null };
  try { const g = JSON.parse(localStorage.getItem(CHAVE)); if (g) S = { ...S, ...g, cerca: { ...S.cerca, ...g.cerca }, form: { ...S.form, ...g.form } }; } catch (e) { console.error(e); }
  const guardar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(S)); } catch (e) { console.error(e); avisar('Não consegui salvar no celular.', null, true); } };

  let frase = '', lido = null, instalar = null, errosForm = {}, tempo;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const I = p => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const ic = {
    cerca: I('<path d="M6 21V5l2-2 2 2v16M14 21V5l2-2 2 2v16M2 9h4M10 9h4M18 9h4M2 15h4M10 15h4M18 15h4"/>'), madeira: I('<rect x="2" y="5" width="20" height="6" rx="1"/><rect x="2" y="13" width="20" height="6" rx="1"/><path d="M6 8h6M12 16h6"/>'),
    mic: I('<rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5.5 11.5a6.500 6.500 0 0 0 13 0M12 18v3"/>'), certo: I('<path d="M5 12.500l4.500 4.500L19 7"/>'), mais: I('<path d="M12 5v14M5 12h14"/>'),
    lapis: I('<path d="M4 20l1-4L16 5l3 3L8 19z"/>'), lixo: I('<path d="M4 7h16M9 7V4h6v3M6.500 7l1 13h9l1-13"/>'), celular: I('<rect x="6" y="2.500" width="12" height="19" rx="2"/><path d="M11 18h2"/>')
  };
  function avisar(txt, desfazer, erro) {
    clearTimeout(tempo);
    $aviso.innerHTML = `<div class="${erro ? 'erro' : ''}"><span>${esc(txt)}</span>${desfazer ? '<button>Desfazer</button>' : ''}</div>`;
    if (desfazer) $aviso.querySelector('button').onclick = () => { $aviso.innerHTML = ''; desfazer(); };
    tempo = setTimeout(() => { $aviso.innerHTML = ''; }, desfazer ? 9000 : 5000);
  }

  const campo = (g, k, rot, un, val, { modo = 'decimal', ex = '', cl = '', antes } = {}) => `<div class="campo ${cl}" id="c-${k}"><label for="${k}">${rot}</label><div class="medida ${antes ? 'antes' : ''}"><input id="${k}" data-g="${g}" inputmode="${modo}" autocomplete="off" enterkeyhint="next" placeholder="${ex}" value="${esc(val)}">${un ? `<span>${un}</span>` : ''}</div><p class="ruim-txt" id="e-${k}"></p></div>`;
  const caixaFala = ex => `<form class="fala" data-form="frase"><label for="frase">${ic.mic} Fale a conta</label><textarea id="frase" enterkeyhint="done" autocomplete="off" placeholder="${ex}">${esc(frase)}</textarea><p class="dica">Toque no campo e aperte o microfone do teclado.</p><button class="bt sim">${ic.certo} Entender</button></form>`;

  // ================= cerca =================
  const lerCampos = c => ({ altura: numero(c.altura), cima: numero(c.cima), baixo: numero(c.baixo), fios: numero(c.fios), comprimento: numero(c.comprimento), distancia: numero(c.distancia), fechado: !!c.fechado });
  function telaCerca() {
    const c = S.cerca, d = numero(c.distancia);
    return `${caixaFala('Cerca de 100 metros, 8 fios, mourão a cada 4 metros')}
      <div class="campos">
        ${campo('cerca', 'comprimento', 'Comprimento da cerca', 'm', c.comprimento, { cl: 'toda', ex: '100' })}
        ${campo('cerca', 'altura', 'Altura acima do chão', 'm', c.altura)}
        ${campo('cerca', 'fios', 'Número de fios', '', c.fios, { modo: 'numeric' })}
        ${campo('cerca', 'cima', 'Folga em cima', 'cm', c.cima)}
        ${campo('cerca', 'baixo', 'Folga embaixo', 'cm', c.baixo)}
        <div class="campo toda">${campo('cerca', 'distancia', 'Distância entre mourões', 'm', c.distancia)}
          <div class="fichas"><button class="ficha" data-a="dist" data-v="2,5" aria-pressed="${d === 2.5}">Curral 2,5 m</button><button class="ficha" data-a="dist" data-v="4" aria-pressed="${d === 4}">Cerca 4 m</button></div></div>
        <div class="campo toda"><p><strong>As pontas se encontram?</strong></p><div class="fichas"><button class="ficha" data-a="fechado" data-v="" aria-pressed="${!c.fechado}">Não, é cerca aberta</button><button class="ficha" data-a="fechado" data-v="1" aria-pressed="${!!c.fechado}">Sim, curral fechado</button></div></div>
      </div>
      <section class="contas" id="contas" aria-live="polite"></section>`;
  }
  function contasCerca() {
    const v = lerCampos(S.cerca), r = calcularCerca(v);
    for (const k of ['altura', 'cima', 'baixo', 'fios', 'comprimento', 'distancia']) {
      // campo vazio não é erro, só ainda não foi preenchido
      const m = S.cerca[k].trim() && r.erros[k] || ''; el('c-' + k).classList.toggle('ruim', !!m); el('e-' + k).textContent = m;
    }
    for (const b of $app.querySelectorAll('[data-a=dist]')) b.setAttribute('aria-pressed', numero(b.dataset.v) === v.distancia);
    let h = '';
    if (r.medidas) h += `<div class="principal"><span>${r.espaco === null ? 'Um fio só' : 'Espaço entre os fios'}</span><b>${r.espaco === null ? `a ${fmt(r.medidas[0], 1)} cm` : fmt(r.espaco, 1) + ' cm'}</b>${r.espaco === null ? '<span>do chão</span>' : ''}</div>`;
    if (r.arame || r.mouroes) h += `<div class="par"><div><span>Arame</span><b>${r.arame ? fmt(r.arame, 1) + ' m' : '?'}</b><span>já com 10% a mais</span></div><div><span>Mourões</span><b>${r.mouroes ? fmt(r.mouroes) : '?'}</b><span>${v.fechado ? 'curral fechado' : 'com o da ponta'}</span></div></div>`;
    else h += '<p class="dica">Preencha o comprimento da cerca para saber o arame e os mourões.</p>';
    if (r.medidas) h += `<div class="desenho"><h2>Altura de cada fio, a partir do chão</h2>${desenho(v, r)}</div>`;
    el('contas').innerHTML = h;
  }
  function desenho(v, r) {
    const alt = v.altura * 100, n = r.medidas.length;
    // altura do desenho cresce quando os fios são muito juntos, para as medidas não se encostarem
    const H = Math.min(1400, Math.max(300, r.espaco ? 27 * alt / r.espaco : 0)), y0 = 26, chao = y0 + H, y = cm => chao - cm / alt * H, W = 380, px = 172, pw = 40;
    const fios = r.medidas.map((m, i) => { const Y = y(m); return `<path d="M96 ${Y}H292" stroke="#4A4A4A" stroke-width="3"/><path d="M118 ${Y - 5}l8 10M126 ${Y - 5}l-8 10M250 ${Y - 5}l8 10M258 ${Y - 5}l-8 10" stroke="#4A4A4A" stroke-width="2"/><text x="300" y="${Y + 7}" font-size="21" font-weight="800">${fmt(m, 1)} cm</text><text x="86" y="${Y + 6}" font-size="17" text-anchor="end">${i + 1}º fio</text>`; }).join('');
    return `<svg viewBox="0 0 ${W} ${chao + 62}" role="img" aria-label="Mourão de ${fmt(v.altura)} metros com ${n} ${n === 1 ? 'fio' : 'fios'} a ${r.medidas.map(m => fmt(m, 1)).join(', ')} centímetros do chão" fill="#26190C" font-family="Roboto, system-ui, sans-serif">
      <path d="M${px} ${chao + 50}V${y0 + 9}Q${px + pw / 2} ${y0 - 9} ${px + pw} ${y0 + 9}V${chao + 50}z" fill="#8A5A2B"/><path d="M${px + 11} ${y0 + 14}V${chao}M${px + 27} ${y0 + 24}V${chao}" stroke="#6B411A" stroke-width="2.500" fill="none"/>
      ${fios}
      <path d="M0 ${chao}Q50 ${chao - 6} 95 ${chao}T190 ${chao}T285 ${chao}T${W} ${chao}V${chao + 62}H0z" fill="#5E7F3A"/><text x="${W / 2}" y="${chao + 38}" font-size="19" font-weight="800" fill="#fff" text-anchor="middle">Chão</text>
      <text x="${px + pw / 2}" y="17" font-size="17" text-anchor="middle" font-weight="700">Topo: ${fmt(alt, 1)} cm</text></svg>`;
  }

  // ================= madeira =================
  const descLinha = l => `${fmt(l.qtd)} ${esc(l.nome || (l.qtd === 1 ? 'peça' : 'peças'))} de ${fmt(l.comp)} m`;
  function telaMadeira() {
    const f = S.form, ed = S.editando !== null, t = somar(S.linhas);
    return `${ed ? '' : caixaFala('10 tábuas de 4 metros a 8 reais')}
      <form class="bloco" data-form="linha" id="formLinha"><h2>${ed ? 'Mudar esta madeira' : 'Ou digite'}</h2><div class="campos">
        ${campo('form', 'qtd', 'Quantidade', '', f.qtd, { modo: 'numeric', ex: '10' })}${campo('form', 'comp', 'Comprimento', 'm', f.comp, { ex: '4' })}
        ${campo('form', 'preco', 'Preço por metro', 'R$', f.preco, { ex: '8,00', cl: 'toda', antes: true })}
        <div class="campo toda"><label for="nome">Que madeira é? (se quiser)</label><input id="nome" data-g="form" maxlength="40" autocomplete="off" placeholder="tábuas" value="${esc(f.nome)}"></div></div>
        <button class="bt sim">${ed ? ic.certo + ' Salvar mudança' : ic.mais + ' Colocar na lista'}</button>${ed ? '<button type="button" class="bt" data-a="cancelar">Cancelar</button>' : ''}</form>
      ${S.linhas.length ? `<section class="bloco"><h2>Lista de madeira</h2><ul class="linhas">${S.linhas.map((l, i) => { const c = calcularLinha(l); return `<li class="linha ${S.editando === i ? 'mexendo' : ''}"><div><strong>${descLinha(l)}</strong><br>${fmt(c.metros)} m, ${reais(l.preco)} por metro<div class="val">${reais(c.valor)}</div></div><div class="acoes"><button data-a="editar" data-v="${i}" aria-label="Editar ${descLinha(l)}">${ic.lapis}</button><button class="risco" data-a="apagar" data-v="${i}" aria-label="Apagar ${descLinha(l)}">${ic.lixo}</button></div></li>`; }).join('')}</ul>
        <div class="total"><span>Total: ${fmt(t.metros)} metros</span><b>${reais(t.valor)}</b></div><button class="bt risco" data-a="limpar">${ic.lixo} Começar lista nova</button></section>` : '<p class="dica">A lista está vazia. O total aparece aqui.</p>'}`;
  }
  const errosLinha = l => ({ ...(l.qtd > 0 && Number.isInteger(l.qtd) ? {} : { qtd: 'Diga quantas peças.' }), ...(l.comp > 0 ? {} : { comp: 'Diga o comprimento.' }), ...(l.preco > 0 ? {} : { preco: 'Diga o preço por metro.' }) });
  const mostrarErros = () => { for (const k of ['qtd', 'comp', 'preco']) { el('c-' + k).classList.toggle('ruim', !!errosForm[k]); el('e-' + k).textContent = errosForm[k] || ''; } };
  function salvarLinha() {
    const f = S.form, l = { qtd: numero(f.qtd), comp: numero(f.comp), preco: numero(f.preco), nome: f.nome.trim() };
    errosForm = errosLinha(l);
    const p = Object.keys(errosForm)[0]; if (p) { mostrarErros(); return el(p).focus(); }
    const ed = S.editando !== null;
    if (ed) S.linhas[S.editando] = l; else S.linhas.push(l);
    S.editando = null; S.form = { qtd: '', comp: '', preco: '', nome: '' };
    document.activeElement?.blur(); guardar(); desenhar();
    avisar(`${ed ? 'Mudou' : 'Na lista'}: ${reais(calcularLinha(l).valor)}. Total ${reais(somar(S.linhas).valor)}.`);
  }

  // ================= frase =================
  const NOMES = { comprimento: ['Comprimento', 'm'], altura: ['Altura do mourão', 'm'], fios: ['Fios', ''], cima: ['Folga em cima', 'cm'], baixo: ['Folga embaixo', 'cm'], distancia: ['Entre mourões', 'm'] };
  function entender() {
    frase = el('frase').value;
    const r = interpretar(frase, S.aba);
    if (r.erro === 'vazio') return avisar('Fale ou escreva a conta primeiro.', null, true);
    if (r.erro) return avisar(S.aba === 'cerca' ? 'Não entendi. Diga, por exemplo: cerca de 100 metros com 8 fios.' : 'Não entendi. Diga, por exemplo: 10 tábuas de 4 metros a 8 reais.', null, true);
    lido = r; history.pushState({ lido: 1 }, ''); desenhar(); scrollTo(0, 0);
  }
  function telaLido() {
    let m, ok = true;
    if (lido.tipo === 'cerca') {
      const v = lido.valores, atual = lerCampos(S.cerca), lin = (k, x) => `<div><dt>${NOMES[k][0]}</dt><dd>${fmt(x)} ${NOMES[k][1]}</dd></div>`;
      const ks = Object.keys(NOMES), novos = ks.filter(k => v[k] !== undefined), velhos = ks.filter(k => v[k] === undefined && atual[k] !== null);
      m = `<dl>${novos.map(k => lin(k, v[k])).join('')}${v.fechado !== undefined ? `<div><dt>Tipo</dt><dd>${v.fechado ? 'curral fechado' : 'cerca aberta'}</dd></div>` : ''}</dl>${velhos.length ? `<p class="dica">O resto fica como está: ${velhos.map(k => `${NOMES[k][0].toLowerCase()} ${fmt(atual[k])} ${NOMES[k][1]}`.trim()).join(', ')}.</p>` : ''}`;
    } else {
      m = lido.linhas.map(l => { const e = errosLinha(l), c = !Object.keys(e).length; ok &&= c; return `<div><strong>${fmt(l.qtd)} ${esc(l.nome)}${l.comp ? ` de ${fmt(l.comp)} m` : ''}</strong><br>${l.preco ? `${reais(l.preco)} por metro` : ''}${c ? '' : `<p class="falta">${Object.values(e).join(' ')}</p>`}${l.porPeca && l.preco ? '<p class="falta">Atenção: o preço vale por metro, não por peça.</p>' : ''}</div>`; }).join('');
      if (!ok && lido.linhas.length > 1) m += '<p class="dica">Fale de novo com o comprimento e o preço de cada uma.</p>';
    }
    return `<p class="dica">Você disse: "${esc(frase.trim())}"</p><section class="entendi"><h2>Entendi assim:</h2>${m}</section>
      ${ok ? `<button class="bt sim" data-a="usar">${ic.certo} Está certo, calcular</button>` : lido.linhas.length === 1 ? `<button class="bt sim" data-a="completar">${ic.lapis} Completar</button>` : ''}
      <button class="bt" data-a="corrigir">${ic.lapis} Corrigir a frase</button>`;
  }
  const txt = n => n === null || n === undefined ? '' : String(n).replace('.', ',');
  const sair = () => { lido = null; history.back(); }; // o popstate redesenha
  let depois = null;
  addEventListener('popstate', () => { lido = null; desenhar(); const d = depois; depois = null; if (d) d(); else scrollTo(0, 0); });

  // ================= geral =================
  function desenhar() {
    $app.innerHTML = `<header class="capa"><h1>Cerca e Madeira</h1></header>
      <nav class="abas" role="tablist"><button role="tab" data-a="aba" data-v="cerca" aria-selected="${S.aba === 'cerca'}">${ic.cerca} Cerca</button><button role="tab" data-a="aba" data-v="madeira" aria-selected="${S.aba === 'madeira'}">${ic.madeira} Madeira</button></nav>
      <main>${lido ? telaLido() : `${instalar ? `<button class="bt sim" data-a="instalar">${ic.celular} Instalar no celular</button>` : ''}${S.aba === 'cerca' ? telaCerca() : telaMadeira()}`}</main>`;
    if (!lido && S.aba === 'cerca') contasCerca();
  }
  const comLinhas = (fn, msg) => { const a = JSON.stringify(S); fn(); guardar(); desenhar(); avisar(msg, () => { S = JSON.parse(a); guardar(); desenhar(); }); };
  const rolar = id => el(id)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  const A = {
    aba: v => { S.aba = v; S.editando === null || (S.editando = null, S.form = { qtd: '', comp: '', preco: '', nome: '' }); errosForm = {}; frase = ''; guardar(); if (lido) sair(); else { desenhar(); scrollTo(0, 0); } },
    dist: v => { S.cerca.distancia = v; guardar(); el('distancia').value = v; contasCerca(); },
    fechado: v => { S.cerca.fechado = !!v; guardar(); for (const b of $app.querySelectorAll('[data-a=fechado]')) b.setAttribute('aria-pressed', b.dataset.v === v); contasCerca(); },
    editar: v => { const l = S.linhas[v]; S.editando = +v; S.form = { qtd: txt(l.qtd), comp: txt(l.comp), preco: txt(l.preco), nome: l.nome }; guardar(); desenhar(); scrollTo(0, 0); },
    cancelar: () => { S.editando = null; S.form = { qtd: '', comp: '', preco: '', nome: '' }; guardar(); desenhar(); },
    apagar: v => comLinhas(() => { S.linhas.splice(v, 1); if (S.editando !== null) { S.editando = null; S.form = { qtd: '', comp: '', preco: '', nome: '' }; } }, 'Linha apagada.'),
    limpar: () => comLinhas(() => { S.linhas = []; S.editando = null; S.form = { qtd: '', comp: '', preco: '', nome: '' }; }, 'Lista apagada.'),
    usar: () => {
      S.aba = lido.tipo;
      if (lido.tipo === 'cerca') { for (const [k, x] of Object.entries(lido.valores)) S.cerca[k] = k === 'fechado' ? x : txt(x); depois = () => rolar('contas'); }
      else { S.linhas.push(...lido.linhas.map(({ qtd, comp, preco, nome }) => ({ qtd, comp, preco, nome }))); depois = () => { $app.querySelector('.total').scrollIntoView({ block: 'center', behavior: 'smooth' }); }; }
      frase = ''; guardar(); sair();
    },
    completar: () => { const l = lido.linhas[0]; S.aba = 'madeira'; S.form = { qtd: txt(l.qtd), comp: txt(l.comp), preco: txt(l.preco), nome: l.nome }; errosForm = errosLinha(l); frase = ''; guardar(); depois = () => { mostrarErros(); rolar('formLinha'); el(Object.keys(errosForm)[0]).focus({ preventScroll: true }); }; sair(); },
    corrigir: () => { depois = () => el('frase')?.focus(); sair(); },
    instalar: async () => { const p = instalar; instalar = null; await p?.prompt(); desenhar(); }
  };
  $app.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) A[b.dataset.a](b.dataset.v); });
  $app.addEventListener('submit', e => { e.preventDefault(); e.target.dataset.form === 'frase' ? entender() : salvarLinha(); });
  $app.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.isComposing) return;
    if (e.target.id === 'frase') { e.preventDefault(); entender(); }
    else if (e.target.dataset.g === 'cerca') { e.preventDefault(); const l = [...$app.querySelectorAll('[data-g=cerca]')]; (l[l.indexOf(e.target) + 1] || e.target).focus(); if (e.target === l.at(-1)) e.target.blur(); }
  });
  $app.addEventListener('focusin', e => { if (e.target.dataset.g === 'cerca') e.target.select(); });
  $app.addEventListener('input', e => {
    const t = e.target;
    if (t.id === 'frase') { frase = t.value; return; }
    if (!t.dataset.g) return;
    S[t.dataset.g][t.id] = t.value; guardar();
    if (t.dataset.g === 'cerca') contasCerca(); else if (errosForm[t.id]) { delete errosForm[t.id]; mostrarErros(); }
  });
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalar = e; if (!lido && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) desenhar(); });
  addEventListener('appinstalled', () => { instalar = null; });
  // Guarda o aplicativo no aparelho. Com internet ruim pode falhar: tenta de novo e avisa quando ficar pronto.
  if ('serviceWorker' in navigator) {
    const sw = navigator.serviceWorker, deNovo = () => setTimeout(guardarApp, 15000);
    const guardarApp = () => sw.register('sw.js').then(r => {
      const n = r.installing;
      if (n && !r.active) n.addEventListener('statechange', () => { if (n.state === 'redundant') deNovo(); });
    }).catch(e => { console.error(e); if (!sw.controller) deNovo(); });
    if (!sw.controller) sw.ready.then(() => avisar('Pronto! Já pode usar sem internet.'));
    guardarApp();
  }
  if (history.state?.lido) history.replaceState(null, '');
  desenhar();
})();
