/* Rimou: lógica do jogo e das telas.
   Linha do tempo (em tempos da batida, 4 por compasso):
     0-3    contagem (ouça a batida)
     4+8r   OUÇA: a palavra aparece        | 7+8r  o microfone abre
     8+8r   SUA VEZ: rima no 4º tempo      | 12+8r o microfone fecha e a rima é avaliada */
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
    { id: 'rodada', n: '01', t: 'Rodada', d: '10 palavras novas' },
    { id: 'corrente', n: '02', t: 'Corrente', d: 'uma palavra, 3 vidas' }
  ];
  var RESPOSTAS = [
    { id: 'voz', n: '01', t: 'Falando', d: 'usa o microfone' },
    { id: 'teclado', n: '02', t: 'Digitando', d: 'sem microfone' }
  ];

  var cfg = { batida: 'calcada', tema: 'livre', modo: 'rodada', resp: NATIVO ? 'voz' : 'teclado' };
  try { var salvo = JSON.parse(localStorage.getItem('rimou-cfg') || '{}'); Object.keys(cfg).forEach(function (k) { if (salvo[k]) cfg[k] = salvo[k]; }); } catch (e) {}
  if (!NATIVO) cfg.resp = 'teclado';
  function guardar() { try { localStorage.setItem('rimou-cfg', JSON.stringify(cfg)); } catch (e) {} }

  /* ---------- palavras ---------- */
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
      return (familias[chaveFam(p)] || []).length >= 4;
    });
  }
  function sortear(qtd, tema) {
    var base = embaralhar(candidatas(tema)), saida = [], recentes = [];
    for (var i = 0; i < base.length && saida.length < qtd; i++) {
      var k = chaveFam(base[i]);
      if (recentes.indexOf(k) >= 0) continue;
      saida.push(base[i]); recentes.push(k); if (recentes.length > 4) recentes.shift();
    }
    return saida;
  }
  function exemplos(palavra) {
    var fam = (familias[chaveFam(palavra)] || []).filter(function (p) { return !Rima.mesma(p, palavra); });
    return embaralhar(fam).slice(0, 3);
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
    $('aviso-capa').textContent = (cfg.resp === 'voz') ? 'O jogo vai pedir o microfone na primeira vez.' : 'Você digita a rima antes do fim do 4º tempo.';
  }

  /* ---------- partida ---------- */
  var P = null; // estado da partida

  function novaPartida() {
    var corrente = cfg.modo === 'corrente';
    P = {
      ativa: true, corrente: corrente, voz: cfg.resp === 'voz' && !!NATIVO,
      palavras: corrente ? sortear(1, cfg.tema) : sortear(10, cfg.tema),
      total: corrente ? 0 : 10,
      pontos: 0, combo: 0, melhorCombo: 0, vidas: 3, historia: [],
      usadas: {}, rodada: null, rodadas: {}, tempoDeUmTempo: 60 / Batida.ESTILOS[cfg.batida].bpm,
      encerrando: false, sons: 0
    };
    if (corrente) P.base = P.palavras[0];
  }

  function palavraDaRodada(r) {
    return P.corrente ? P.base : P.palavras[r];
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
    Batida.abrir(); // precisa ser dentro do toque do jogador
    novaPartida();
    pedirPermissao(function (ok) {
      if (!ok) {
        P.voz = false; cfg.resp = 'teclado';
        $('aviso-capa').textContent = 'Sem microfone, jogamos digitando. Dá para liberar nas configurações do celular.';
      }
      comecar();
    });
  }

  function comecar() {
    $('hud-pontos').textContent = '0';
    $('hud-combo').hidden = true;
    $('hud-rodada').textContent = 'Prepare';
    $('palavra').textContent = ' '; $('palavra').className = 'palavra';
    $('fala').textContent = ''; $('dica').textContent = '';
    $('estado').textContent = 'Ouça a batida'; $('estado').className = 'estado';
    $('digitar').hidden = P.voz;
    $('micro').classList.remove('ligado');
    document.documentElement.style.setProperty('--bpm', (4 * P.tempoDeUmTempo) + 's');
    mostrar('jogo');
    Batida.iniciar(cfg.batida, aoTempo);
  }

  function marcarTempo(b, vez) {
    var el = document.querySelectorAll('#jogo .tempo');
    Array.prototype.forEach.call(el, function (e, i) { e.classList.toggle('on', i === b); });
    $('jogo').classList.toggle('vez', !!vez);
    if (!reduzir) {
      var forte = b === 3;
      $('pulso').animate([{ transform: 'scale(' + (forte ? 1.06 : 1.025) + ')' }, { transform: 'scale(1)' }], { duration: forte ? 340 : 220, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }
  }
  function reiniciarBarra() {
    var i = $('barra-i');
    i.classList.remove('corre'); void i.offsetWidth;
    i.style.setProperty('--duracao-barra', (4 * P.tempoDeUmTempo) + 's');
    i.classList.add('corre');
  }

  function aoTempo(t, tAudio) {
    if (!P || !P.ativa) return;
    var b = t & 3;
    if (t < 4) { marcarTempo(b, false); if (b === 0) reiniciarBarra(); return; }
    var r = (t - 4) >> 3, d = (t - 4) & 7;
    if (P.encerrando) { marcarTempo(b, false); return; }

    if (d === 0) {                       // nova palavra
      if (r > 0) fecharRodada(r - 1);
      if (P.encerrando) return;
      if (!P.corrente && r >= P.total) { marcarTempo(b, false); return; } // só espera a última avaliação
      abrirRodada(r);
    }
    if (d === 4 && P.rodadas[r]) {      // sua vez
      $('estado').textContent = P.voz ? 'Sua vez: fale' : 'Sua vez: digite'; $('estado').className = 'estado agora';
      $('palavra').classList.add('rima-aqui');
      reiniciarBarra();
      if (!P.voz) setTimeout(function () { try { $('campo').focus({ preventScroll: true }); } catch (e) {} }, 50);
    }
    if (d === 3 && P.voz && P.rodadas[r]) abrirMicrofone(r);
    if (d === 7 && P.rodadas[r]) P.rodadas[r].tBatida4 = Batida.paraPagina(tAudio);
    marcarTempo(b, d >= 4);
    if (d === 7 && !reduzir) { try { if (navigator.vibrate && P.vibrar) navigator.vibrate(18); } catch (e) {} }
  }

  function abrirRodada(r) {
    var palavra = palavraDaRodada(r);
    P.rodadas[r] = { r: r, palavra: palavra, texto: '', parcial: '', fechada: false, avaliada: false, rms: [], tBatida4: 0, janela: false };
    P.rodada = r;
    $('hud-rodada').textContent = P.corrente ? ('Corrente · ' + (r + 1) + 'ª rima') : ('Palavra ' + (r + 1) + ' de ' + P.total);
    var el = $('palavra');
    el.textContent = palavra; el.className = 'palavra';
    el.style.fontSize = 'max(44px, ' + Math.min(25, 88 / (palavra.length * 0.56)).toFixed(1) + 'vw)';
    void el.offsetWidth; if (!reduzir) el.classList.add('entra');
    $('estado').textContent = 'Ouça'; $('estado').className = 'estado';
    $('fala').textContent = ''; $('campo').value = '';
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
      if (rod.fechada) { avaliar(rod.r); }
      else if (mic.ativo) { setTimeout(function () { if (mic.ativo && !rod.fechada) { try { NATIVO.ouvir(); } catch (e) {} } }, 120); }
    } else if (tipo === 'erro') {
      // sem fala ou tempo esgotado: tenta de novo enquanto a janela estiver aberta
      if (rod.fechada) { avaliar(rod.r); }
      else if (mic.ativo) { setTimeout(function () { if (mic.ativo && !rod.fechada) { try { NATIVO.ouvir(); } catch (e) {} } }, 200); }
    }
  };

  /* digitar */
  $('digitar').addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (!P || !P.ativa || P.voz) return;
    var rod = P.rodadas[P.rodada]; if (!rod || rod.fechada) return;
    var v = $('campo').value.trim(); if (!v) return;
    rod.texto = v; $('fala').textContent = v;
    $('campo').value = '';
  });

  /* ---------- avaliação ---------- */
  function fecharRodada(r) {
    var rod = P.rodadas[r]; if (!rod || rod.fechada) return;
    rod.fechada = true;
    if (P.voz) {
      fecharMicrofone();
      setTimeout(function () { avaliar(r); }, 900); // espera o último resultado do reconhecimento
    } else {
      var digitado = $('campo').value.trim(); if (digitado && !rod.texto) rod.texto = digitado;
      avaliar(r);
    }
  }

  function naBatida(rod) {
    if (!rod.rms.length || !rod.tBatida4) return false;
    var ruido = rod.rms.slice(0, 6).reduce(function (s, x) { return s + x[1]; }, 0) / Math.min(6, rod.rms.length);
    var pico = rod.rms[0];
    rod.rms.forEach(function (x) { if (x[1] > pico[1]) pico = x; });
    if (pico[1] < ruido + 3) return false;
    return Math.abs(pico[0] - rod.tBatida4) < P.tempoDeUmTempo * 1000 * 0.3;
  }

  function avaliar(r) {
    var rod = P.rodadas[r]; if (!rod || rod.avaliada) return;
    rod.avaliada = true;
    var texto = rod.texto || rod.parcial || '';
    var dita = Rima.ultimaPalavra(texto);
    var q = 0, motivo = '';
    if (!dita) motivo = 'sem-voz';
    else if (P.corrente && P.usadas[Rima.limpar(dita).replace(/s$/, '')]) { motivo = 'repetida'; }
    else q = Rima.comparar(rod.palavra, dita);
    var bateu = q > 0 && P.voz && naBatida(rod);

    var ganho = 0, rotulo, classe;
    if (q === 2) {
      P.combo++; P.melhorCombo = Math.max(P.melhorCombo, P.combo);
      ganho = 100 + Math.min(P.combo - 1, 5) * 10 + (bateu ? 25 : 0);
      rotulo = 'Rimou'; classe = 'rimou';
    } else if (q === 1) {
      ganho = 40 + (bateu ? 25 : 0); rotulo = 'Quase'; classe = 'quase';
    } else {
      P.combo = 0; classe = 'nao';
      rotulo = motivo === 'sem-voz' ? 'Sem rima' : (motivo === 'repetida' ? 'Repetiu' : 'Não rimou');
      if (P.corrente) P.vidas--;
    }
    if (dita && q > 0) P.usadas[Rima.limpar(dita).replace(/s$/, '')] = 1;
    P.pontos += ganho; P.sons++;
    P.historia.push({ palavra: rod.palavra, dita: dita, q: q });

    carimbar(rotulo, classe);
    var fala = dita ? (rod.palavra + ' → ' + dita + (bateu ? ' · no tempo' : '')) : (rod.palavra + ' → ' + (P.voz ? 'não ouvi nada' : 'nada digitado'));
    $('fala').textContent = fala;
    if (q === 0) {
      var ex = exemplos(rod.palavra);
      $('dica').textContent = ex.length ? ('rimava: ' + ex.join(', ')) : '';
    } else $('dica').textContent = '';
    atualizarHud();
    if (q === 2) { Batida.toque(); if (P.combo === 3 || P.combo === 5 || P.combo === 8) Batida.brilho(P.combo); }

    var acabou = P.corrente ? (P.vidas <= 0) : (r + 1 >= P.total);
    if (acabou) { P.encerrando = true; setTimeout(terminar, 2300); }
  }

  function atualizarHud() {
    $('hud-pontos').textContent = String(P.pontos);
    var c = $('hud-combo');
    if (P.combo >= 2) { c.hidden = false; c.textContent = '×' + P.combo; c.style.animation = 'none'; void c.offsetWidth; c.style.animation = ''; }
    else c.hidden = true;
    if (P.corrente) {
      var v = ''; for (var i = 0; i < 3; i++) v += i < P.vidas ? '●' : '○';
      $('hud-rodada').textContent = 'Corrente · ' + v;
    }
  }

  function carimbar(texto, classe) {
    var c = $('carimbo');
    c.className = 'carimbo ' + classe; c.textContent = texto;
    void c.offsetWidth; c.classList.add('mostra');
  }

  /* ---------- fim ---------- */
  var RANKS = [[0, 'Aquecendo'], [250, 'Já tem estilo'], [550, 'Tá rimando'], [850, 'Mão boa'], [1200, 'Dono da roda']];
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
    // disco cortado no canto
    var cx = W * 0.82, cy = H * 0.9, R = W * 0.62;
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip();
    g.fillStyle = '#0b0d10'; g.fillRect(0, 0, W, H);
    for (var rr = R; rr > R * 0.35; rr -= 7) { g.beginPath(); g.arc(cx, cy, rr, 0, 7); g.strokeStyle = (rr % 14 < 7) ? '#171a1f' : '#101215'; g.lineWidth = 3; g.stroke(); }
    g.beginPath(); g.arc(cx, cy, R * 0.34, 0, 7); g.fillStyle = '#f2b441'; g.fill();
    g.beginPath(); g.arc(cx, cy, R * 0.035, 0, 7); g.fillStyle = '#0f1216'; g.fill();
    g.restore();
    // título
    g.fillStyle = '#f2b441'; g.font = '800 215px ' + fonteC; g.textBaseline = 'alphabetic';
    g.fillText('RIMANDO', 56, 262);
    g.fillStyle = '#9aa1ab'; g.font = 'italic 44px ' + fonteS;
    var hoje = new Date(), dd = ('0' + hoje.getDate()).slice(-2) + '.' + ('0' + (hoje.getMonth() + 1)).slice(-2) + '.' + hoje.getFullYear();
    g.fillText('seu EP · ' + dd + ' · ' + Batida.ESTILOS[cfg.batida].nome, 62, 340);
    // faixas
    var lista = P.historia.filter(function (h) { return h.q > 0; });
    if (!lista.length) lista = P.historia;
    lista = lista.slice(0, 8);
    g.font = '800 62px ' + fonteC;
    lista.forEach(function (h, i) {
      var y = 470 + i * 92;
      g.fillStyle = '#9aa1ab'; g.fillText(('0' + (i + 1)).slice(-2), 62, y);
      g.fillStyle = '#e7e5e0'; g.fillText(h.palavra.toUpperCase(), 160, y);
      g.fillStyle = h.q > 0 ? '#f2b441' : '#6b727c';
      g.fillText(h.dita ? ('· ' + h.dita.toUpperCase()) : '· —', 160 + g.measureText(h.palavra.toUpperCase() + ' ').width, y);
    });
    g.fillStyle = '#e7e5e0'; g.font = '800 120px ' + fonteC;
    g.fillText(String(P.pontos), 62, H - 120);
    g.fillStyle = '#9aa1ab'; g.font = 'italic 40px ' + fonteS;
    g.fillText('pontos · maior sequência ×' + P.melhorCombo, 62, H - 64);
    // grão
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

  // Botão voltar do celular: true se o jogo tratou (saiu da partida ou voltou ao início).
  window.__voltar = function () {
    if ($('jogo').classList.contains('ativa')) { sair(); return true; }
    if ($('fim').classList.contains('ativa')) { mostrar('capa'); return true; }
    return false;
  };

  window.__rimou = { cfg: cfg, estado: function () { return P; }, avaliarTexto: function (a, b) { return Rima.comparar(a, b); } };
  montarCapa();
})();
