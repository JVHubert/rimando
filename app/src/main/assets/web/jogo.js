/* Rimando: lógica do jogo e das telas.
   Uma cartela de 4 linhas = 4 compassos de 4 tempos.
   A bola quica de tempo em tempo; no 4º tempo de cada linha você diz (ou toca) a palavra daquela linha.
   Linhas 1 e 2 rimam entre si, linhas 3 e 4 também (AABB). */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var NATIVO = (typeof window.Nativo !== 'undefined') ? window.Nativo : null;
  var reduzir = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var BATIDAS = [
    { id: 'calcada', n: 'A1', t: 'Calçada', d: 'boom bap\n88 BPM' },
    { id: 'madrugada', n: 'A2', t: 'Madrugada', d: 'trap lento\n72 BPM' },
    { id: 'domingo', n: 'A3', t: 'Domingo', d: 'samba rap\n96 BPM' }
  ];
  var MODOS = [
    { id: 'rodada', n: '01', t: 'Rodada', d: '5 cartelas, 20 rimas' },
    { id: 'semparar', n: '02', t: 'Sem parar', d: 'até errar 3 cartelas' }
  ];
  var RESPOSTAS = [
    { id: 'voz', n: '01', t: 'Falando', d: 'usa o microfone' },
    { id: 'toque', n: '02', t: 'Tocando', d: 'toque no 4º tempo' }
  ];
  var CARTELAS_RODADA = 5;

  var cfg = { batida: 'calcada', tema: 'livre', modo: 'rodada', resp: NATIVO ? 'voz' : 'toque' };
  try { var salvo = JSON.parse(localStorage.getItem('rimando-cfg') || '{}'); Object.keys(cfg).forEach(function (k) { if (salvo[k]) cfg[k] = salvo[k]; }); } catch (e) {}
  if (!PALAVRAS.TEMAS[cfg.tema]) cfg.tema = 'livre';
  if (cfg.modo !== 'rodada' && cfg.modo !== 'semparar') cfg.modo = 'rodada';
  if (!NATIVO || cfg.resp !== 'voz') cfg.resp = NATIVO ? cfg.resp : 'toque';
  if (cfg.resp !== 'voz' && cfg.resp !== 'toque') cfg.resp = 'toque';
  function guardar() { try { localStorage.setItem('rimando-cfg', JSON.stringify(cfg)); } catch (e) {} }

  /* ---------- cartelas ---------- */
  var FAM = PALAVRAS.FAMILIAS, TEMAS = PALAVRAS.TEMAS;
  function embaralhar(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function som(f) { return Rima.chave(f.palavras[0]).replace(/s$/, ''); }
  function familiasDoTema(tema) { return tema === 'livre' ? FAM.slice() : FAM.filter(function (f) { return f.t === tema; }); }

  function sortearCartelas(qtd, tema) {
    var fams = familiasDoTema(tema), saida = [], fila = [], recentes = [];
    while (saida.length < qtd) {
      if (fila.length < 2) fila = fila.concat(embaralhar(fams));
      var a = fila.shift(), b = null;
      for (var i = 0; i < fila.length; i++) { if (som(fila[i]) !== som(a)) { b = fila.splice(i, 1)[0]; break; } }
      if (!b) { fila = fila.concat(embaralhar(fams)); continue; }
      var pa = embaralhar(a.palavras).slice(0, 2), pb = embaralhar(b.palavras).slice(0, 2);
      saida.push([pa[0], pa[1], pb[0], pb[1]]);
      recentes.push(a, b);
    }
    return saida;
  }

  /* ---------- prévia da batida na capa ---------- */
  var previaAtiva = false, previaTimer = null;
  function pararPrevia() {
    if (!previaAtiva) return;
    previaAtiva = false;
    clearTimeout(previaTimer);
    Batida.parar(false);
    atualizarBotaoPrevia();
  }
  function atualizarBotaoPrevia() {
    var b = $('previa-batida');
    b.setAttribute('aria-pressed', String(previaAtiva));
    b.querySelector('.previa-label').textContent = previaAtiva ? 'Parar' : 'Ouvir';
    $('capa').classList.toggle('tocando-previa', previaAtiva);
  }
  function alternarPrevia() {
    if (previaAtiva) { pararPrevia(); return; }
    Batida.abrir();
    previaAtiva = true;
    atualizarBotaoPrevia();
    Batida.iniciar(cfg.batida, function (t) {
      if (previaAtiva && t >= 15) pararPrevia();
    });
    previaTimer = setTimeout(pararPrevia, 15000);
  }

  /* ---------- telas e listas ---------- */
  function mostrar(id) {
    ['capa', 'jogo', 'fim'].forEach(function (t) { $(t).classList.toggle('ativa', t === id); });
    if (id === 'capa') $('capa').scrollTop = 0;
  }

  function montarLista(destino, itens, chave, classeItem, formato) {
    var el = $(destino); el.innerHTML = '';
    itens.forEach(function (it) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = classeItem; b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(cfg[chave] === it.id));
      if (formato === 'chip') {
        b.textContent = it.t;
      } else if (formato === 'seg') {
        b.innerHTML = '<span class="t">' + it.t + '</span><span class="d">' + (it.d || '') + '</span>';
      } else {
        b.innerHTML = '<span class="n">' + it.n + '</span><span class="t">' + it.t + '</span><span class="d">' + (it.d || '').replace(/\n/g, '<br>') + '</span>';
      }
      b.addEventListener('click', function () {
        cfg[chave] = it.id; guardar();
        Array.prototype.forEach.call(el.children, function (c) { c.setAttribute('aria-checked', 'false'); });
        b.setAttribute('aria-checked', 'true');
        if (chave === 'batida') {
          document.documentElement.style.setProperty('--bpm', (4 * 60 / Batida.ESTILOS[it.id].bpm) + 's');
          if (previaAtiva) { pararPrevia(); alternarPrevia(); }
        }
        if (chave === 'tema') $('tema-desc').textContent = TEMAS[it.id].frase;
        if (chave === 'resp') atualizarAvisoCapa();
        atualizarResumoCapa();
      });
      el.appendChild(b);
    });
  }

  function atualizarResumoCapa() {
    var est = Batida.ESTILOS[cfg.batida];
    var tema = TEMAS[cfg.tema].nome;
    var modo = cfg.modo === 'rodada' ? '5 cartelas' : 'Sem parar';
    var resp = cfg.resp === 'voz' ? 'Voz' : 'Toque';
    $('resumo-capa').innerHTML =
      '<span class="resumo-tag"><strong>' + est.nome + '</strong> ' + est.bpm + ' BPM</span>' +
      '<span class="resumo-tag"><strong>' + tema + '</strong></span>' +
      '<span class="resumo-tag">' + modo + '</span>' +
      '<span class="resumo-tag">' + resp + '</span>';
  }

  function montarCapa() {
    montarLista('lista-batidas', BATIDAS, 'batida', 'faixa', 'faixa');
    var temas = Object.keys(TEMAS).map(function (k, i) { return { id: k, n: '0' + (i + 1), t: TEMAS[k].nome, d: TEMAS[k].frase }; });
    montarLista('lista-temas', temas, 'tema', 'chip', 'chip');
    $('tema-desc').textContent = TEMAS[cfg.tema].frase;
    montarLista('lista-modos', MODOS, 'modo', 'seg', 'seg');
    montarLista('lista-resp', NATIVO ? RESPOSTAS : [RESPOSTAS[1]], 'resp', 'seg', 'seg');
    document.documentElement.style.setProperty('--bpm', (4 * 60 / Batida.ESTILOS[cfg.batida].bpm) + 's');
    atualizarAvisoCapa();
    atualizarResumoCapa();
  }

  function atualizarAvisoCapa() {
    $('aviso-capa').textContent = (cfg.resp === 'voz')
      ? 'O jogo vai pedir o microfone na primeira vez.'
      : 'Sem microfone: você toca na tela no 4º tempo de cada linha.';
  }

  /* ---------- grade e HUD ---------- */
  var celulas = [], linhas = [];
  function montarGrade() {
    var g = $('grade'); g.querySelectorAll('.linha').forEach(function (l) { l.remove(); });
    celulas = []; linhas = [];
    for (var r = 0; r < 4; r++) {
      var l = document.createElement('div'); l.className = 'linha ' + (r < 2 ? 'par-a' : 'par-b');
      var cs = [];
      for (var c = 0; c < 4; c++) {
        var d = document.createElement('div');
        d.className = c === 3 ? 'cel palavra-cel' : 'cel';
        if (c === 3) d.innerHTML = '<span></span>';
        else d.setAttribute('data-tempo', String(c + 1));
        l.appendChild(d); cs.push(d);
      }
      g.appendChild(l); linhas.push(l); celulas.push(cs);
    }
  }

  function preencherGrade(palavras) {
    var largura = celulas[0][3].clientWidth || 140;
    palavras.forEach(function (w, r) {
      var s = celulas[r][3].firstChild; s.textContent = w;
      var px = Math.min(25, (largura - 18) / Math.max(4, w.length * 0.56));
      s.style.fontSize = px.toFixed(1) + 'px';
      linhas[r].className = 'linha ' + (r < 2 ? 'par-a' : 'par-b');
    });
    if (!reduzir) $('grade').animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }

  function acenderCelula(r, c) {
    $('grade').classList.toggle('em-curso', r >= 0);
    celulas.forEach(function (cs, i) {
      cs.forEach(function (d, j) {
        d.classList.toggle('on', i === r && j === c);
        d.classList.toggle('passou', i === r && j < c && j < 3);
      });
    });
    linhas.forEach(function (l, i) {
      l.classList.toggle('ativa-linha', i === r);
      l.classList.toggle('agora', i === r && c === 3);
    });
  }

  function atualizarContagem(b, ativa) {
    var el = $('contagem');
    el.classList.toggle('visivel', ativa);
    Array.prototype.forEach.call(el.children, function (pip, i) {
      pip.classList.toggle('on', ativa && i <= b);
    });
  }

  function atualizarPipsHud(k) {
    var el = $('hud-pips'); el.innerHTML = '';
    if (P.infinito) {
      for (var i = 0; i < 3; i++) {
        var v = document.createElement('span');
        v.className = 'hud-vida' + (i < P.vidas ? '' : ' perdida');
        el.appendChild(v);
      }
      return;
    }
    for (var j = 0; j < P.total; j++) {
      var p = document.createElement('span');
      p.className = 'hud-pip' + (j < k ? ' feita' : (j === k ? ' atual' : ''));
      el.appendChild(p);
    }
  }

  /* bola */
  function posicao(r, c) {
    var g = $('grade').getBoundingClientRect();
    if (r < 0) { var d0 = celulas[0][0].getBoundingClientRect(); return { x: d0.left - g.left + d0.width / 2, y: d0.top - g.top - 22 }; }
    var d = celulas[r][c].getBoundingClientRect();
    return { x: d.left - g.left + d.width / 2, y: d.top - g.top - 8 };
  }
  var bolaAt = { r: -1, c: 0 };
  function moverBola(r, c, ms) {
    var de = posicao(bolaAt.r, bolaAt.c), para = posicao(r, c), b = $('bola');
    bolaAt = { r: r, c: c };
    var alto = Math.min(de.y, para.y) - 32;
    if (reduzir || !ms) { b.style.transform = 'translate(' + para.x + 'px,' + para.y + 'px)'; return; }
    b.animate([
      { transform: 'translate(' + de.x + 'px,' + de.y + 'px)', easing: 'cubic-bezier(.33,.66,.6,1)' },
      { offset: 0.5, transform: 'translate(' + ((de.x + para.x) / 2) + 'px,' + alto + 'px)', easing: 'cubic-bezier(.4,0,.67,.34)' },
      { transform: 'translate(' + para.x + 'px,' + para.y + 'px)' }
    ], { duration: ms, fill: 'forwards' });
    b.style.transform = 'translate(' + para.x + 'px,' + para.y + 'px)';
  }
  function pousarBola() {
    if (reduzir) return;
    $('bola').firstElementChild.animate([{ transform: 'scale(1.32,.72)' }, { transform: 'scale(1)' }], { duration: 150, easing: 'ease-out' });
  }

  /* ---------- partida ---------- */
  var P = null;

  function novaPartida() {
    var infinito = cfg.modo === 'semparar';
    P = {
      ativa: true, infinito: infinito, voz: cfg.resp === 'voz' && !!NATIVO,
      cartelas: sortearCartelas(infinito ? 30 : CARTELAS_RODADA, cfg.tema),
      total: infinito ? 0 : CARTELAS_RODADA,
      pontos: 0, combo: 0, melhorCombo: 0, vidas: 3, historia: [], cartela: null, rodadas: {},
      T: 60 / Batida.ESTILOS[cfg.batida].bpm, encerrando: false, vies: []
    };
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
    pararPrevia();
    Batida.abrir();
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
    atualizarPipsHud(0);
    $('fala').textContent = '';
    $('estado').textContent = 'Leia as rimas'; $('estado').className = 'estado';
    $('dica-jogo').textContent = P.voz ? 'Fale a palavra no 4º tempo' : 'Toque na tela no 4º tempo';
    $('micro').classList.remove('ligado');
    atualizarContagem(0, false);
    document.documentElement.style.setProperty('--bpm', (4 * P.T) + 's');
    mostrar('jogo'); $('jogo').scrollTop = 0;
    preencherGrade(P.cartelas[0]);
    bolaAt = { r: -1, c: 0 }; moverBola(-1, 0, 0);
    Batida.iniciar(cfg.batida, aoTempo);
  }

  function aoTempo(t, tAudio) {
    if (!P || !P.ativa) return;
    var k = Math.floor(t / 20), dentro = t % 20, comp = dentro >> 2, b = dentro & 3;
    var ms = P.T * 1000;
    if (P.encerrando) return;

    if (dentro === 0) {
      if (k > 0) fecharCartela(k - 1);
      if (P.encerrando) return;
      if (!P.infinito && k >= P.total) return;
      abrirCartela(k);
    }
    var rod = P.rodadas[k]; if (!rod) return;
    pulsar(b === 3 && comp > 0);

    if (comp === 0) {
      acenderCelula(-1, -1);
      atualizarContagem(b, true);
      if (b === 3) { moverBola(0, 0, ms); if (P.voz) abrirMicrofone(k); }
      else { pousarBola(); moverBola(-1, 0, 0); quicarNoLugar(ms); }
      $('estado').textContent = b === 3 ? 'Vai!' : 'Leia as rimas';
      $('estado').className = 'estado' + (b === 3 ? ' agora' : '');
      return;
    }
    atualizarContagem(0, false);
    var r = comp - 1;
    pousarBola();
    acenderCelula(r, b);
    if (b === 3) {
      rod.alvo[r] = Batida.paraPagina(tAudio);
      $('estado').textContent = rod.palavras[r]; $('estado').className = 'estado agora';
      if (!P.voz) setTimeout(function () { julgarToque(rod, r); }, ms * 0.62);
    } else {
      $('estado').textContent = 'Linha ' + (r + 1); $('estado').className = 'estado';
    }
    if (b < 3) moverBola(r, b + 1, ms);
    else if (r < 3) moverBola(r + 1, 0, ms);
    else moverBola(-1, 0, ms);
  }

  function quicarNoLugar(ms) {
    if (reduzir) return;
    var p = posicao(-1, 0);
    $('bola').animate([
      { transform: 'translate(' + p.x + 'px,' + p.y + 'px)', easing: 'cubic-bezier(.33,.66,.6,1)' },
      { offset: 0.5, transform: 'translate(' + p.x + 'px,' + (p.y - 26) + 'px)', easing: 'cubic-bezier(.4,0,.67,.34)' },
      { transform: 'translate(' + p.x + 'px,' + p.y + 'px)' }
    ], { duration: ms, fill: 'forwards' });
  }
  function pulsar(forte) {
    if (reduzir) return;
    $('pulso').animate([{ transform: 'scale(' + (forte ? 1.045 : 1.018) + ')' }, { transform: 'scale(1)' }], { duration: forte ? 300 : 180, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }

  function abrirCartela(k) {
    if (P.infinito && k >= P.cartelas.length - 1) P.cartelas = P.cartelas.concat(sortearCartelas(20, cfg.tema));
    var pal = P.cartelas[k];
    P.rodadas[k] = { k: k, palavras: pal, textos: [], parcial: '', ouviu: [false, false, false, false], alvo: [0, 0, 0, 0],
      toques: [], tq: [null, null, null, null], rms: [], fechada: false, avaliada: false };
    P.cartela = k;
    $('hud-rodada').textContent = P.infinito ? ('Sem parar · ' + P.vidas + (P.vidas === 1 ? ' vida' : ' vidas')) : ('Cartela ' + (k + 1) + ' de ' + P.total);
    atualizarPipsHud(k);
    if (k > 0) preencherGrade(pal);
    $('fala').textContent = '';
  }

  /* ---------- microfone ---------- */
  var mic = { ativo: false, k: -1 };
  function abrirMicrofone(k) {
    mic.ativo = true; mic.k = k;
    $('micro').classList.add('ligado');
    try { NATIVO.ouvir(); } catch (e) {}
  }
  function fecharMicrofone() {
    mic.ativo = false; $('micro').classList.remove('ligado');
    try { NATIVO.parar(); } catch (e) {}
  }
  function reabrir(rod) {
    setTimeout(function () { if (mic.ativo && !rod.fechada) { try { NATIVO.ouvir(); } catch (e) {} } }, 120);
  }
  function textoTodo(rod) { return rod.textos.join(' ') + ' ' + rod.parcial; }
  function atualizarOuvidas(rod) {
    var achou = conferir(textoTodo(rod), rod.palavras);
    achou.forEach(function (ok, i) {
      if (ok && !rod.ouviu[i]) { rod.ouviu[i] = true; if (rod.k === P.cartela) linhas[i].classList.add('ouviu'); }
    });
  }
  window.aoOuvir = function (tipo, dado) {
    if (!P || !P.ativa) return;
    var rod = P.rodadas[mic.k]; if (!rod) return;
    if (tipo === 'nivel') {
      var v = Number(dado) || 0;
      $('micro').querySelector('i').style.transform = 'scale(' + (0.35 + Math.min(1, Math.max(0, v / 10)) * 0.85).toFixed(2) + ')';
      if (!rod.fechada) rod.rms.push([performance.now(), v]);
    } else if (tipo === 'parcial') {
      rod.parcial = String(dado || '');
      if (mic.ativo) $('fala').textContent = textoTodo(rod).trim().split(/\s+/).slice(-6).join(' ');
      atualizarOuvidas(rod);
    } else if (tipo === 'final') {
      var tx = String(dado || '').trim();
      if (tx) rod.textos.push(tx);
      rod.parcial = '';
      atualizarOuvidas(rod);
      if (rod.fechada) avaliar(rod.k); else reabrir(rod);
    } else if (tipo === 'erro') {
      rod.parcial = '';
      if (rod.fechada) avaliar(rod.k); else reabrir(rod);
    }
  };

  function norm(s) { return Rima.limpar(s).normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function dist(a, b) {
    var m = a.length, n = b.length, d = [], i, j;
    for (i = 0; i <= m; i++) d[i] = [i];
    for (j = 0; j <= n; j++) d[0][j] = j;
    for (i = 1; i <= m; i++) for (j = 1; j <= n; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[m][n];
  }
  function conferir(texto, palavras) {
    var toks = String(texto || '').toLowerCase().split(/[^a-záàâãéêíóôõúüç]+/).filter(Boolean).map(norm);
    var alvos = palavras.map(norm), achou = alvos.map(function () { return false; }), usado = [];
    for (var passo = 0; passo < 2; passo++) {
      alvos.forEach(function (al, k) {
        if (achou[k]) return;
        for (var i = 0; i < toks.length; i++) {
          if (usado[i]) continue;
          var tk = toks[i];
          var ok = passo === 0 ? (tk === al || tk === al + 's' || tk + 's' === al) : (al.length >= 4 && dist(tk, al) <= 1);
          if (ok) { achou[k] = true; usado[i] = true; break; }
        }
      });
    }
    return achou;
  }

  /* ---------- toques ---------- */
  function criarOnda(x, y) {
    if (reduzir || !x || !y) return;
    var o = document.createElement('span');
    o.className = 'onda-toque';
    o.style.left = x + 'px';
    o.style.top = y + 'px';
    $('ondas-toque').appendChild(o);
    setTimeout(function () { o.remove(); }, 600);
  }
  document.addEventListener('pointerdown', function (ev) {
    if (!P || !P.ativa || P.voz || !$('jogo').classList.contains('ativa')) return;
    if (ev.target.closest && ev.target.closest('#sair')) return;
    var rod = P.rodadas[P.cartela]; if (!rod || rod.fechada) return;
    rod.toques.push(performance.now());
    criarOnda(ev.clientX, ev.clientY);
    pulsar(true);
  });
  function julgarToque(rod, r) {
    if (!P || rod.tq[r] !== null || !rod.alvo[r]) return;
    var T = P.T * 1000, melhor = null;
    rod.toques.forEach(function (x) { var d = Math.abs(x - rod.alvo[r]); if (d <= 0.6 * T && (melhor === null || d < melhor)) melhor = d; });
    var q = melhor === null ? 0 : (melhor <= 0.25 * T ? 2 : (melhor <= 0.5 * T ? 1 : 0));
    rod.tq[r] = q;
    marcarLinha(r, q);
    pontuar(q, melhor !== null && melhor <= 0.12 * T);
  }

  /* ---------- avaliação ---------- */
  function marcarLinha(r, q) {
    if (P.cartela === undefined) return;
    linhas[r].classList.remove('ok', 'quase', 'erro');
    linhas[r].classList.add(q === 2 ? 'ok' : (q === 1 ? 'quase' : 'erro'));
  }
  function pontuar(q, preciso) {
    if (q === 2) {
      P.combo++; P.melhorCombo = Math.max(P.melhorCombo, P.combo);
      P.pontos += 100 + Math.min(P.combo - 1, 5) * 10 + (preciso ? 25 : 0);
      if (P.combo === 4 || P.combo === 8 || P.combo === 12) Batida.brilho(P.combo / 4);
    } else if (q === 1) P.pontos += 40;
    else P.combo = 0;
    atualizarHud(q > 0);
  }

  function fecharCartela(k) {
    var rod = P.rodadas[k]; if (!rod || rod.fechada) return;
    rod.fechada = true;
    if (P.voz) { fecharMicrofone(); setTimeout(function () { avaliar(k); }, 900); }
    else avaliar(k);
  }

  function tempoVoz(rod) {
    var T = P.T * 1000, r = rod.rms, res = [null, null, null, null];
    if (r.length < 10) return res;
    var ord = r.map(function (x) { return x[1]; }).sort(function (a, b) { return a - b; });
    var base = ord[Math.floor(ord.length * 0.3)];
    var vies = P.vies.length ? Math.max(0, Math.min(350, P.vies.slice().sort(function (a, b) { return a - b; })[P.vies.length >> 1])) : 100;
    rod.alvo.forEach(function (alvo, i) {
      if (!alvo) return;
      var pico = null;
      r.forEach(function (x) { if (Math.abs(x[0] - alvo - vies) <= 0.7 * T && x[1] >= base + 2.5 && (!pico || x[1] > pico[1])) pico = x; });
      res[i] = pico ? pico[0] - alvo : 'sem-pico';
    });
    res.forEach(function (d) { if (typeof d === 'number') P.vies.push(d); });
    res.vies = vies;
    return res;
  }

  function avaliar(k) {
    var rod = P.rodadas[k]; if (!rod || rod.avaliada) return;
    rod.avaliada = true;
    var qs;
    if (P.voz) {
      atualizarOuvidas(rod);
      var tv = tempoVoz(rod), T = P.T * 1000;
      qs = rod.ouviu.map(function (ok, i) {
        if (!ok) return 0;
        var d = tv[i];
        if (d === null) return 2;
        if (d === 'sem-pico') return 1;
        return Math.abs(d - tv.vies) <= 0.35 * T ? 2 : 1;
      });
      qs.forEach(function (q) { pontuar(q, false); });
    } else {
      qs = rod.tq.map(function (q) { return q === null ? 0 : q; });
    }
    var acertos = qs.filter(function (q) { return q === 2; }).length;
    var erros = qs.filter(function (q) { return q === 0; }).length;
    rod.palavras.forEach(function (w, i) { P.historia.push({ w: w, q: qs[i], par: i < 2 ? 0 : 1, k: k }); });

    carimbar(acertos + '/4', acertos === 4 ? 'rimou' : (acertos >= 2 ? 'quase' : 'nao'));
    $('fala').textContent = acertos === 4 ? 'cartela limpa' : (P.voz && !rod.textos.length && !rod.ouviu.some(Boolean) ? 'não ouvi nada' : acertos + ' no tempo');
    if (P.infinito && erros >= 2) { P.vidas--; atualizarHud(false); atualizarPipsHud(k); }

    var acabou = P.infinito ? (P.vidas <= 0) : (k + 1 >= P.total);
    if (acabou) { P.encerrando = true; setTimeout(terminar, 2000); }
  }

  function atualizarHud(animar) {
    var pt = $('hud-pontos');
    pt.textContent = String(P.pontos);
    if (animar && !reduzir) {
      pt.classList.remove('pop');
      void pt.offsetWidth;
      pt.classList.add('pop');
    }
    var c = $('hud-combo');
    if (P.combo >= 2) { c.hidden = false; c.textContent = '×' + P.combo; }
    else c.hidden = true;
    if (P.infinito) $('hud-rodada').textContent = 'Sem parar · ' + P.vidas + (P.vidas === 1 ? ' vida' : ' vidas');
  }

  function carimbar(texto, classe) {
    var c = $('carimbo');
    c.className = 'carimbo ' + classe; c.textContent = texto;
    void c.offsetWidth; c.classList.add('mostra');
  }

  /* ---------- fim ---------- */
  var RANKS = [[0, 'Aquecendo'], [600, 'Já tem swing'], [1200, 'Tá no ritmo'], [1800, 'Mão boa'], [2400, 'Dono da roda']];
  function rank(p) { var r = RANKS[0][1]; RANKS.forEach(function (x) { if (p >= x[0]) r = x[1]; }); return r; }

  function terminar() {
    if (!P) return;
    P.ativa = false;
    Batida.parar(true); fecharMicrofone();
    $('fim-rank').textContent = rank(P.pontos);
    $('fim-titulo').textContent = P.pontos + ' pontos';
    var acertos = P.historia.filter(function (h) { return h.q === 2; }).length;
    var total = P.historia.length;
    $('fim-stats').innerHTML =
      '<span class="fim-stat"><strong>' + acertos + '/' + total + '</strong> rimas</span>' +
      '<span class="fim-stat">sequência <strong>×' + P.melhorCombo + '</strong></span>' +
      '<span class="fim-stat">' + Batida.ESTILOS[cfg.batida].nome + '</span>';
    desenharCapa();
    $('aviso-fim').textContent = '';
    setTimeout(function () { mostrar('fim'); }, 400);
  }

  function desenharCapa() {
    var cv = $('capa-ep'), g = cv.getContext('2d'), W = cv.width, H = cv.height;
    var fonteC = '"Bahnschrift","Roboto Condensed","sans-serif-condensed","Arial Narrow",sans-serif';
    var fonteS = '"Iowan Old Style","Palatino Linotype","Noto Serif",Georgia,serif';

    // fundo estúdio com vinheta suave
    var bg = g.createRadialGradient(W * 0.25, H * 0.15, 40, W * 0.5, H * 0.5, W * 1.1);
    bg.addColorStop(0, '#181e26');
    bg.addColorStop(1, '#0d1014');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    // moldura editorial interna
    g.strokeStyle = 'rgba(255,255,255,0.08)';
    g.lineWidth = 3;
    g.strokeRect(28, 28, W - 56, H - 56);

    // disco no canto inferior direito
    var cx = W * 0.84, cy = H * 0.88, R = W * 0.6;
    g.save();
    g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip();
    g.fillStyle = '#090b0e'; g.fillRect(0, 0, W, H);
    for (var rr = R; rr > R * 0.35; rr -= 6) {
      g.beginPath(); g.arc(cx, cy, rr, 0, 7);
      g.strokeStyle = (rr % 12 < 6) ? '#171b22' : '#0f1217';
      g.lineWidth = 2.5; g.stroke();
    }
    var selo = g.createRadialGradient(cx - 40, cy - 40, 20, cx, cy, R * 0.34);
    selo.addColorStop(0, '#ffd073'); selo.addColorStop(1, '#dfa028');
    g.beginPath(); g.arc(cx, cy, R * 0.34, 0, 7); g.fillStyle = selo; g.fill();
    g.beginPath(); g.arc(cx, cy, R * 0.036, 0, 7); g.fillStyle = '#0f1216'; g.fill();
    g.restore();

    // cabeçalho da capa do EP
    g.fillStyle = '#9aa1ab';
    g.font = '700 28px ' + fonteC;
    g.fillText('ED. LIMITADA  01', 64, 96);

    g.fillStyle = '#f2b441';
    g.font = '800 185px ' + fonteC;
    g.textBaseline = 'alphabetic';
    g.fillText('RIMANDO.', 58, 266);

    g.fillStyle = '#9aa1ab';
    g.font = 'italic 40px ' + fonteS;
    var hoje = new Date(), dd = ('0' + hoje.getDate()).slice(-2) + '.' + ('0' + (hoje.getMonth() + 1)).slice(-2) + '.' + hoje.getFullYear();
    g.fillText('seu EP — ' + dd + ' — ' + Batida.ESTILOS[cfg.batida].nome, 64, 336);

    g.fillStyle = 'rgba(255,255,255,0.12)';
    g.fillRect(64, 376, W - 128, 2);

    // faixas: pares de rima
    var pares = [];
    for (var i = 0; i + 1 < P.historia.length; i += 2) {
      var a = P.historia[i], b = P.historia[i + 1];
      pares.push({ a: a.w, b: b.w, q: Math.min(a.q, b.q) });
    }
    var lista = pares.filter(function (x) { return x.q === 2; });
    if (lista.length < 3) lista = pares;
    lista = lista.slice(0, 7);
    g.font = '800 58px ' + fonteC;
    lista.forEach(function (h, i) {
      var y = 468 + i * 88;
      g.fillStyle = '#6f7784'; g.fillText(('0' + (i + 1)).slice(-2), 64, y);
      g.fillStyle = '#e7e5e0'; g.fillText(h.a.toUpperCase(), 156, y);
      g.fillStyle = h.q === 2 ? '#f2b441' : '#6b727c';
      g.fillText('/ ' + h.b.toUpperCase(), 156 + g.measureText(h.a.toUpperCase() + ' ').width, y);
    });

    // rodapé do EP
    g.fillStyle = '#e7e5e0'; g.font = '800 116px ' + fonteC;
    g.fillText(String(P.pontos), 64, H - 124);
    g.fillStyle = '#9aa1ab'; g.font = 'italic 38px ' + fonteS;
    g.fillText('pontos — maior sequência ×' + P.melhorCombo, 64, H - 68);

    // granulação sutil
    var img = g.getImageData(0, 0, W, H), d = img.data;
    for (var j = 0; j < d.length; j += 4 * 3) {
      var n = (Math.random() - 0.5) * 18;
      d[j] += n; d[j + 1] += n; d[j + 2] += n;
    }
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
  $('previa-batida').addEventListener('click', alternarPrevia);
  $('jogar').addEventListener('click', jogar);
  $('de-novo').addEventListener('click', jogar);
  $('voltar').addEventListener('click', function () { mostrar('capa'); });
  $('salvar').addEventListener('click', salvarCapa);
  $('sair').addEventListener('click', sair);
  document.addEventListener('visibilitychange', function () { if (document.hidden && P && P.ativa) sair(); if (document.hidden) pararPrevia(); });

  window.__voltar = function () {
    if ($('jogo').classList.contains('ativa')) { sair(); return true; }
    if ($('fim').classList.contains('ativa')) { mostrar('capa'); return true; }
    return false;
  };

  window.__rimando = { cfg: cfg, estado: function () { return P; }, conferir: conferir, sortear: sortearCartelas };
  montarGrade();
  montarCapa();
})();
