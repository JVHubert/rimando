/* Rimando: lógica do jogo e das telas.
   O jogo entrega as DUAS palavras que rimam. O desafio é encaixar as duas no ritmo:
   a primeira no 2º tempo e a segunda no 4º tempo do compasso "SUA VEZ".

   Linha do tempo (em tempos da batida, 4 por compasso):
     0-3    contagem (ouça a batida)
     4+8r   OUÇA: o par aparece              | 7+8r  o microfone abre
     8+8r   SUA VEZ: palavra 1 no tempo 2 (d=5), palavra 2 no tempo 4 (d=7)
     12+8r  o microfone fecha e o compasso é avaliado */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var NATIVO = (typeof window.Nativo !== 'undefined') ? window.Nativo : null;
  var reduzir = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var BATIDAS = [
    { id: 'calcada', n: 'A1', t: 'Calçada', d: 'boom bap\n88 por minuto' },
    { id: 'madrugada', n: 'A2', t: 'Madrugada', d: 'trap lento\n72 por minuto' },
    { id: 'domingo', n: 'A3', t: 'Domingo', d: 'samba rap\n96 por minuto' }
  ];
  var MODOS = [
    { id: 'rodada', n: '01', t: 'Rodada', d: '10 pares de rima' },
    { id: 'semparar', n: '02', t: 'Sem parar', d: 'até errar 3 vezes' }
  ];
  var RESPOSTAS = [
    { id: 'voz', n: '01', t: 'Falando', d: 'usa o microfone' },
    { id: 'toque', n: '02', t: 'Tocando', d: 'toca na tela no tempo' }
  ];

  var cfg = { batida: 'calcada', tema: 'livre', modo: 'rodada', resp: NATIVO ? 'voz' : 'toque' };
  try { var salvo = JSON.parse(localStorage.getItem('rimando-cfg') || '{}'); Object.keys(cfg).forEach(function (k) { if (salvo[k]) cfg[k] = salvo[k]; }); } catch (e) {}
  if (cfg.modo === 'corrente') cfg.modo = 'semparar';
  if (!NATIVO || cfg.resp === 'teclado') cfg.resp = 'toque';
  function guardar() { try { localStorage.setItem('rimando-cfg', JSON.stringify(cfg)); } catch (e) {} }

  /* ---------- palavras e pares ---------- */
  var DIC = PALAVRAS.DICIONARIO, TEMAS = PALAVRAS.TEMAS;
  var familias = {};
  function chaveFam(p) { return Rima.chave(p).replace(/s$/, ''); }
  DIC.forEach(function (p) { var k = chaveFam(p); (familias[k] = familias[k] || []).push(p); });

  function embaralhar(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function candidatas(tema) {
    var lista;
    if (tema === 'livre') {
      lista = [];
      Object.keys(TEMAS).forEach(function (k) { if (TEMAS[k].palavras) lista = lista.concat(TEMAS[k].palavras.split(' ')); });
      DIC.forEach(function (p) { if ((familias[chaveFam(p)] || []).length >= 8) lista.push(p); });
    } else lista = TEMAS[tema].palavras.split(' ');
    var vistos = {};
    return lista.filter(function (p) {
      if (vistos[p] || DIC.indexOf(p) < 0) return false; vistos[p] = 1;
      return (familias[chaveFam(p)] || []).length >= 3;
    });
  }
  function parDe(a) {
    var fam = (familias[chaveFam(a)] || []).filter(function (p) { return !Rima.mesma(p, a) && Rima.comparar(a, p) === 2; });
    if (!fam.length) return null;
    return [a, fam[Math.floor(Math.random() * fam.length)]];
  }
  function sortearPares(qtd, tema) {
    var base = embaralhar(candidatas(tema)), saida = [], recentes = [];
    for (var i = 0; i < base.length && saida.length < qtd; i++) {
      var k = chaveFam(base[i]);
      if (recentes.indexOf(k) >= 0) continue;
      var par = parDe(base[i]); if (!par) continue;
      saida.push(par); recentes.push(k); if (recentes.length > 5) recentes.shift();
    }
    return saida;
  }

  /* ---------- telas e listas ---------- */
  function mostrar(id) {
    ['capa', 'jogo', 'fim'].forEach(function (t) { $(t).classList.toggle('ativa', t === id); });
    if (id === 'capa') $('capa').scrollTop = 0;
  }
  function montarLista(destino, itens, chave) {
    var el = $(destino); el.innerHTML = '';
    itens.forEach(function (it) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'faixa'; b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(cfg[chave] === it.id));
      b.innerHTML = '<span class="n"><span>' + it.n + '</span></span><span class="t">' + it.t + '</span><span class="d">' + (it.d || '').replace(/\n/g, '<br>') + '</span>';
      b.addEventListener('click', function () {
        cfg[chave] = it.id; guardar();
        Array.prototype.forEach.call(el.children, function (c) { c.setAttribute('aria-checked', 'false'); });
        b.setAttribute('aria-checked', 'true');
        if (chave === 'batida') { document.documentElement.style.setProperty('--bpm', (4 * 60 / Batida.ESTILOS[it.id].bpm) + 's'); }
        if (chave === 'resp') atualizarAvisoCapa();
      });
      el.appendChild(b);
    });
  }
  function montarCapa() {
    montarLista('lista-batidas', BATIDAS, 'batida');
    var temas = Object.keys(TEMAS).map(function (k, i) { return { id: k, n: '0' + (i + 1), t: TEMAS[k].nome, d: TEMAS[k].frase }; });
    montarLista('lista-temas', temas, 'tema');
    montarLista('lista-modos', MODOS, 'modo');
    montarLista('lista-resp', NATIVO ? RESPOSTAS : [RESPOSTAS[1]], 'resp');
    document.documentElement.style.setProperty('--bpm', (4 * 60 / Batida.ESTILOS[cfg.batida].bpm) + 's');
    atualizarAvisoCapa();
  }
  function atualizarAvisoCapa() {
    $('aviso-capa').textContent = (cfg.resp === 'voz')
      ? 'O jogo vai pedir o microfone na primeira vez.'
      : 'Sem microfone: você toca na tela no tempo de cada palavra.';
  }

  /* ---------- partida ---------- */
  var P = null;

  function novaPartida() {
    var infinito = cfg.modo === 'semparar';
    P = {
      ativa: true, infinito: infinito, voz: cfg.resp === 'voz' && !!NATIVO,
      pares: sortearPares(infinito ? 60 : 10, cfg.tema),
      total: infinito ? 0 : 10,
      pontos: 0, combo: 0, melhorCombo: 0, vidas: 3, historia: [],
      rodada: null, rodadas: {}, T: 60 / Batida.ESTILOS[cfg.batida].bpm,
      encerrando: false, vies: [], toques: []
    };
    if (!infinito) P.total = P.pares.length;
  }

  function pedirPermissao(cb) {
    if (!P.voz) return cb(true);
    try {
      if (NATIVO.temPermissao()) return cb(true);
      window.aoPermissao = function (ok) { window.aoPermissao = null; cb(ok); };
      NATIVO.pedirPermissao();
    } catch (e) { cb(false); }
  }

  function jogar() {
    Batida.abrir(); // dentro do toque do jogador
    novaPartida();
    pedirPermissao(function (ok) {
      if (!ok) {
        P.voz = false; cfg.resp = 'toque';
        $('aviso-capa').textContent = 'Sem microfone, jogamos tocando na tela. Dá para liberar nas configurações do celular.';
      }
      comecar();
    });
  }

  function comecar() {
    $('hud-pontos').textContent = '0';
    $('hud-combo').hidden = true;
    $('hud-rodada').textContent = 'Prepare';
    limparPar();
    $('fala').textContent = ''; $('dica').textContent = '';
    $('estado').textContent = 'Ouça a batida'; $('estado').className = 'estado';
    $('micro').classList.remove('ligado');
    $('jogo').classList.toggle('modo-toque', !P.voz);
    $('dica').textContent = P.voz ? '' : 'toque na tela no tempo de cada palavra';
    document.documentElement.style.setProperty('--bpm', (4 * P.T) + 's');
    mostrar('jogo');
    Batida.iniciar(cfg.batida, aoTempo);
  }

  function limparPar() {
    $('pa').textContent = ' '; $('pb').textContent = ' ';
    $('par').className = 'par';
  }

  function marcarTempo(b, vez) {
    var el = document.querySelectorAll('#jogo .tempo');
    Array.prototype.forEach.call(el, function (e, i) { e.classList.toggle('on', i === b); });
    $('jogo').classList.toggle('vez', !!vez);
    if (!reduzir) {
      var forte = b === 3 || (vez && b === 1);
      $('pulso').animate([{ transform: 'scale(' + (forte ? 1.06 : 1.025) + ')' }, { transform: 'scale(1)' }], { duration: forte ? 340 : 220, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }
  }
  function reiniciarBarra() {
    var i = $('barra-i');
    i.classList.remove('corre'); void i.offsetWidth;
    i.style.setProperty('--duracao-barra', (4 * P.T) + 's');
    i.classList.add('corre');
  }

  function aoTempo(t, tAudio) {
    if (!P || !P.ativa) return;
    var b = t & 3;
    if (t < 4) { marcarTempo(b, false); if (b === 0) reiniciarBarra(); return; }
    var r = (t - 4) >> 3, d = (t - 4) & 7;
    if (P.encerrando) { marcarTempo(b, false); return; }

    if (d === 0) {                       // novo par
      if (r > 0) fecharRodada(r - 1);
      if (P.encerrando) return;
      if (!P.infinito && r >= P.total) { marcarTempo(b, false); return; } // espera a última avaliação
      abrirRodada(r);
    }
    var rod = P.rodadas[r];
    if (d === 4 && rod) {                // sua vez
      $('estado').textContent = P.voz ? 'Sua vez: diga as duas' : 'Sua vez: toque no tempo'; $('estado').className = 'estado agora';
      $('par').classList.add('vez');
      reiniciarBarra();
    }
    if (d === 3 && P.voz && rod) abrirMicrofone(r);
    if (rod && d === 5) { rod.tAlvo[0] = Batida.paraPagina(tAudio); $('par').classList.add('na-a'); $('par').classList.remove('na-b'); }
    if (rod && d === 7) { rod.tAlvo[1] = Batida.paraPagina(tAudio); $('par').classList.add('na-b'); $('par').classList.remove('na-a'); }
    if (rod && d === 6) { $('par').classList.remove('na-a'); }
    marcarTempo(b, d >= 4);
  }

  function ajustarTamanho(a, b) {
    var maior = Math.max(a.length, b.length);
    var vw = Math.min(21, 88 / (maior * 0.56));
    $('par').style.fontSize = 'max(40px, ' + vw.toFixed(1) + 'vw)';
  }

  function abrirRodada(r) {
    var par = P.pares[r % P.pares.length];
    // sem parar: se acabou a lista, sorteia mais
    if (P.infinito && r >= P.pares.length - 1) P.pares = P.pares.concat(sortearPares(30, cfg.tema));
    P.rodadas[r] = { r: r, a: par[0], b: par[1], texto: '', parcial: '', fechada: false, avaliada: false, rms: [], tAlvo: [0, 0], janela: false };
    P.rodada = r;
    $('hud-rodada').textContent = P.infinito ? ('Sem parar · ' + (r + 1) + 'º par') : ('Par ' + (r + 1) + ' de ' + P.total);
    $('pa').textContent = par[0]; $('pb').textContent = par[1];
    ajustarTamanho(par[0], par[1]);
    var el = $('par'); el.className = 'par'; void el.offsetWidth; if (!reduzir) el.classList.add('entra');
    $('estado').textContent = 'Ouça e prepare'; $('estado').className = 'estado';
    $('fala').textContent = '';
    $('dica').textContent = P.voz ? 'a 1ª no tempo 2, a 2ª no tempo 4' : 'toque no tempo 2 e no tempo 4';
    reiniciarBarra();
  }

  /* ---------- microfone ---------- */
  var mic = { ativo: false, rodada: -1 };
  function abrirMicrofone(r) {
    var rod = P.rodadas[r]; if (!rod) return;
    rod.janela = true; mic.ativo = true; mic.rodada = r;
    $('micro').classList.add('ligado');
    try { NATIVO.ouvir(); } catch (e) {}
  }
  function fecharMicrofone() {
    mic.ativo = false; $('micro').classList.remove('ligado');
    try { NATIVO.parar(); } catch (e) {}
  }
  function reabrir(rod) {
    setTimeout(function () { if (mic.ativo && !rod.fechada) { try { NATIVO.ouvir(); } catch (e) {} } }, 150);
  }
  window.aoOuvir = function (tipo, dado) {
    if (!P || !P.ativa) return;
    var rod = P.rodadas[mic.rodada]; if (!rod) return;
    if (tipo === 'nivel') {
      var v = Number(dado) || 0;
      $('micro').firstElementChild.style.transform = 'scale(' + (0.3 + Math.min(1, Math.max(0, v / 10)) * 0.9).toFixed(2) + ')';
      if (rod.janela && !rod.fechada) rod.rms.push([performance.now(), v]);
    } else if (tipo === 'parcial') {
      rod.parcial = String(dado || '');
      if (mic.ativo) $('fala').textContent = rod.parcial;
    } else if (tipo === 'final') {
      var tx = String(dado || '').trim();
      if (tx) rod.texto = tx;
      if (rod.fechada) avaliar(rod.r); else reabrir(rod);
    } else if (tipo === 'erro') {
      if (rod.fechada) avaliar(rod.r); else reabrir(rod);
    }
  };

  /* toques (modo sem microfone) */
  document.addEventListener('pointerdown', function (ev) {
    if (!P || !P.ativa || P.voz || !$('jogo').classList.contains('ativa')) return;
    if (ev.target.closest && ev.target.closest('#sair')) return;
    var rod = P.rodadas[P.rodada]; if (!rod || rod.fechada) return;
    var agora = performance.now();
    rod.toques = rod.toques || []; rod.toques.push(agora);
    if (!reduzir) $('pulso').animate([{ transform: 'scale(1.05)' }, { transform: 'scale(1)' }], { duration: 200, easing: 'cubic-bezier(.2,.8,.2,1)' });
    Batida.toque();
  });

  /* ---------- avaliação ---------- */
  function fecharRodada(r) {
    var rod = P.rodadas[r]; if (!rod || rod.fechada) return;
    rod.fechada = true;
    if (P.voz) {
      fecharMicrofone();
      setTimeout(function () { avaliar(r); }, 900); // espera o último resultado do reconhecimento
    } else avaliar(r);
  }

  function norm(s) { return Rima.limpar(s).normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function dist(a, b) {
    var m = a.length, n = b.length, d = [], i, j;
    for (i = 0; i <= m; i++) { d[i] = [i]; }
    for (j = 0; j <= n; j++) d[0][j] = j;
    for (i = 1; i <= m; i++) for (j = 1; j <= n; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[m][n];
  }
  // quantas das duas palavras foram ditas (cada palavra dita vale uma vez; aproxima erro de reconhecimento)
  function conferirPalavras(texto, a, b) {
    var toks = String(texto || '').toLowerCase().split(/[^a-záàâãéêíóôõúüç]+/).filter(Boolean).map(norm);
    var alvos = [norm(a), norm(b)], achou = [false, false], usado = [];
    var passo;
    for (passo = 0; passo < 2; passo++) {
      alvos.forEach(function (al, k) {
        if (achou[k]) return;
        toks.forEach(function (tk, i) {
          if (achou[k] || usado[i]) return;
          var ok = passo === 0 ? (tk === al || tk === al + 's' || tk + 's' === al)
                               : (al.length >= 4 && dist(tk, al) <= 1);
          if (ok) { achou[k] = true; usado[i] = true; }
        });
      });
    }
    return achou;
  }

  // picos de volume da voz (duas sílabas fortes) e quanto eles combinam com o ritmo
  function picos(rod) {
    var r = rod.rms; if (r.length < 8) return [];
    var base = r.slice(0, 6).reduce(function (s, x) { return s + x[1]; }, 0) / 6, lista = [];
    for (var i = 1; i < r.length - 1; i++) if (r[i][1] > r[i - 1][1] && r[i][1] >= r[i + 1][1] && r[i][1] >= base + 2.5) lista.push(r[i]);
    lista.sort(function (x, y) { return y[1] - x[1]; });
    var dois = [];
    lista.forEach(function (p) {
      if (dois.length < 2 && dois.every(function (q) { return Math.abs(q[0] - p[0]) >= P.T * 1000 * 1.2; })) dois.push(p);
    });
    return dois.sort(function (x, y) { return x[0] - y[0]; });
  }
  function ritmoVoz(rod) {
    var p = picos(rod);
    if (p.length < 2 || !rod.tAlvo[1]) return null; // sem dados: não pune
    var T = P.T * 1000, intervalo = p[1][0] - p[0][0];
    var vies = P.vies.length ? P.vies.slice().sort(function (x, y) { return x - y; })[P.vies.length >> 1] : 150;
    var desvio = p[1][0] - rod.tAlvo[1];
    P.vies.push(desvio);
    var okIntervalo = Math.abs(intervalo - 2 * T) <= 0.45 * T;
    var okAlvo = Math.abs(desvio - vies) <= 0.5 * T;
    return { ok: okIntervalo && okAlvo, preciso: okIntervalo && Math.abs(desvio - vies) <= 0.25 * T };
  }
  function ritmoToque(rod) {
    var T = P.T * 1000, tq = (rod.toques || []).slice(), usados = [], res = [];
    [0, 1].forEach(function (k) {
      var alvo = rod.tAlvo[k], melhor = -1, mDelta = 1e9;
      tq.forEach(function (x, i) { if (usados[i]) return; var dl = Math.abs(x - alvo); if (dl < mDelta) { mDelta = dl; melhor = i; } });
      if (melhor >= 0 && mDelta <= 0.7 * T) { usados[melhor] = true; res.push(mDelta); } else res.push(null);
    });
    return res;
  }

  function avaliar(r) {
    var rod = P.rodadas[r]; if (!rod || rod.avaliada) return;
    rod.avaliada = true;
    var q = 0, preciso = false, detalhe = '';
    var T = P.T * 1000;

    if (P.voz) {
      var texto = rod.texto || rod.parcial || '';
      var achou = conferirPalavras(texto, rod.a, rod.b), n = (achou[0] ? 1 : 0) + (achou[1] ? 1 : 0);
      var rit = n === 2 ? ritmoVoz(rod) : null;
      if (n === 2) { q = (rit && !rit.ok) ? 1 : 2; preciso = !!(rit && rit.preciso); }
      else if (n === 1) q = 1;
      detalhe = !texto ? 'não ouvi nada'
        : (n === 2 ? (rit && !rit.ok ? 'as duas, mas fora do tempo' : 'as duas palavras' + (preciso ? ', no tempo' : ''))
          : (n === 1 ? 'só uma das palavras' : 'ouvi “' + texto + '”'));
    } else {
      var d = ritmoToque(rod), bons = d.filter(function (x) { return x !== null && x <= 0.4 * T; }).length;
      var proximos = d.filter(function (x) { return x !== null; }).length;
      if (bons === 2) { q = 2; preciso = d.every(function (x) { return x <= 0.2 * T; }); }
      else if (bons === 1 || proximos === 2) q = 1;
      detalhe = bons === 2 ? (preciso ? 'os dois no tempo certinho' : 'os dois no tempo')
        : (proximos === 0 ? 'nenhum toque no tempo' : (bons === 1 ? 'um no tempo, outro fora' : 'tocou, mas fora do tempo'));
    }

    var ganho = 0, rotulo, classe;
    if (q === 2) {
      P.combo++; P.melhorCombo = Math.max(P.melhorCombo, P.combo);
      ganho = 100 + Math.min(P.combo - 1, 5) * 10 + (preciso ? 25 : 0);
      rotulo = 'No tempo'; classe = 'rimou';
    } else if (q === 1) {
      ganho = 40; rotulo = 'Quase'; classe = 'quase';
    } else {
      P.combo = 0; classe = 'nao'; rotulo = P.voz && detalhe === 'não ouvi nada' ? 'Sem voz' : 'Errou';
      if (P.infinito) P.vidas--;
    }
    P.pontos += ganho;
    P.historia.push({ a: rod.a, b: rod.b, q: q });

    carimbar(rotulo, classe);
    $('fala').textContent = rod.a + ' · ' + rod.b + ' — ' + detalhe;
    $('dica').textContent = '';
    atualizarHud();
    if (q === 2) { Batida.toque(); if (P.combo === 3 || P.combo === 5 || P.combo === 8) Batida.brilho(P.combo); }

    var acabou = P.infinito ? (P.vidas <= 0) : (r + 1 >= P.total);
    if (acabou) { P.encerrando = true; setTimeout(terminar, 2300); }
  }

  function atualizarHud() {
    $('hud-pontos').textContent = String(P.pontos);
    var c = $('hud-combo');
    if (P.combo >= 2) { c.hidden = false; c.textContent = '×' + P.combo; c.style.animation = 'none'; void c.offsetWidth; c.style.animation = ''; }
    else c.hidden = true;
    if (P.infinito) {
      var v = ''; for (var i = 0; i < 3; i++) v += i < P.vidas ? '●' : '○';
      $('hud-rodada').textContent = 'Sem parar · ' + v;
    }
  }

  function carimbar(texto, classe) {
    var c = $('carimbo');
    c.className = 'carimbo ' + classe; c.textContent = texto;
    void c.offsetWidth; c.classList.add('mostra');
  }

  /* ---------- fim ---------- */
  var RANKS = [[0, 'Aquecendo'], [250, 'Já tem swing'], [550, 'Tá no ritmo'], [850, 'Mão boa'], [1200, 'Dono da roda']];
  function rank(p) { var r = RANKS[0][1]; RANKS.forEach(function (x) { if (p >= x[0]) r = x[1]; }); return r; }

  function terminar() {
    if (!P) return;
    P.ativa = false;
    Batida.parar(true); fecharMicrofone();
    $('fim-rank').textContent = rank(P.pontos);
    $('fim-titulo').textContent = P.pontos + ' pontos';
    desenharCapa();
    $('aviso-fim').textContent = '';
    setTimeout(function () { mostrar('fim'); }, 400);
  }

  function desenharCapa() {
    var cv = $('capa-ep'), g = cv.getContext('2d'), W = cv.width, H = cv.height;
    var fonteC = '"Roboto Condensed","sans-serif-condensed","Arial Narrow","Bahnschrift",sans-serif';
    var fonteS = '"Iowan Old Style","Noto Serif",Georgia,serif';
    g.fillStyle = '#0f1216'; g.fillRect(0, 0, W, H);
    var cx = W * 0.82, cy = H * 0.9, R = W * 0.62;
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip();
    g.fillStyle = '#0b0d10'; g.fillRect(0, 0, W, H);
    for (var rr = R; rr > R * 0.35; rr -= 7) { g.beginPath(); g.arc(cx, cy, rr, 0, 7); g.strokeStyle = (rr % 14 < 7) ? '#171a1f' : '#101215'; g.lineWidth = 3; g.stroke(); }
    g.beginPath(); g.arc(cx, cy, R * 0.34, 0, 7); g.fillStyle = '#f2b441'; g.fill();
    g.beginPath(); g.arc(cx, cy, R * 0.035, 0, 7); g.fillStyle = '#0f1216'; g.fill();
    g.restore();
    g.fillStyle = '#f2b441'; g.font = '800 215px ' + fonteC; g.textBaseline = 'alphabetic';
    g.fillText('RIMANDO', 56, 262);
    g.fillStyle = '#9aa1ab'; g.font = 'italic 44px ' + fonteS;
    var hoje = new Date(), dd = ('0' + hoje.getDate()).slice(-2) + '.' + ('0' + (hoje.getMonth() + 1)).slice(-2) + '.' + hoje.getFullYear();
    g.fillText('seu EP · ' + dd + ' · ' + Batida.ESTILOS[cfg.batida].nome, 62, 340);
    var lista = P.historia.filter(function (h) { return h.q > 0; });
    if (!lista.length) lista = P.historia;
    lista = lista.slice(0, 8);
    g.font = '800 62px ' + fonteC;
    lista.forEach(function (h, i) {
      var y = 470 + i * 92;
      g.fillStyle = '#9aa1ab'; g.fillText(('0' + (i + 1)).slice(-2), 62, y);
      g.fillStyle = '#e7e5e0'; g.fillText(h.a.toUpperCase(), 160, y);
      g.fillStyle = h.q === 2 ? '#f2b441' : '#6b727c';
      g.fillText('· ' + h.b.toUpperCase(), 160 + g.measureText(h.a.toUpperCase() + ' ').width, y);
    });
    g.fillStyle = '#e7e5e0'; g.font = '800 120px ' + fonteC;
    g.fillText(String(P.pontos), 62, H - 120);
    g.fillStyle = '#9aa1ab'; g.font = 'italic 40px ' + fonteS;
    g.fillText('pontos · maior sequência ×' + P.melhorCombo, 62, H - 64);
    var img = g.getImageData(0, 0, W, H), d = img.data;
    for (var i = 0; i < d.length; i += 4 * 3) { var n = (Math.random() - 0.5) * 22; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    g.putImageData(img, 0, 0);
  }

  function salvarCapa() {
    var cv = $('capa-ep'), nome = 'rimando-ep-' + Date.now() + '.png';
    try {
      if (NATIVO && NATIVO.salvarImagem) {
        var b64 = cv.toDataURL('image/png').split(',')[1];
        var ok = NATIVO.salvarImagem(b64, nome);
        $('aviso-fim').textContent = ok ? 'Salvei na galeria, na pasta Rimando.' : 'Não consegui salvar a capa.';
      } else {
        var a = document.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = nome; a.click();
        $('aviso-fim').textContent = 'Capa baixada.';
      }
    } catch (e) { $('aviso-fim').textContent = 'Não consegui salvar a capa.'; }
  }

  function sair() {
    if (P) { P.ativa = false; }
    Batida.parar(false); fecharMicrofone(); mostrar('capa');
  }

  /* ---------- ligações ---------- */
  $('jogar').addEventListener('click', jogar);
  $('de-novo').addEventListener('click', jogar);
  $('voltar').addEventListener('click', function () { mostrar('capa'); });
  $('salvar').addEventListener('click', salvarCapa);
  $('sair').addEventListener('click', sair);
  document.addEventListener('visibilitychange', function () { if (document.hidden && P && P.ativa) sair(); });

  // Botão voltar do celular: true se o jogo tratou.
  window.__voltar = function () {
    if ($('jogo').classList.contains('ativa')) { sair(); return true; }
    if ($('fim').classList.contains('ativa')) { mostrar('capa'); return true; }
    return false;
  };

  window.__rimando = { cfg: cfg, estado: function () { return P; }, conferir: conferirPalavras };
  montarCapa();
})();
