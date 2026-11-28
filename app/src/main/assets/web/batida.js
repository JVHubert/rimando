/* Batidas geradas na hora (WebAudio). Nenhum arquivo de áudio.
   Cada compasso tem 16 passos (4 tempos x 4). O relógio do áudio manda; a tela só segue. */
(function (raiz) {
  'use strict';

  var ESTILOS = {
    calcada: {
      nome: 'Calçada', bpm: 88, tipo: 'boom bap',
      kick:  [0, 7, 10], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], swing: 0.16,
      acordes: [[50, 57, 60, 64], [43, 50, 55, 59], [48, 55, 59, 62], [45, 52, 57, 60]], // Dm9 G Cmaj7 Am7
      baixo: [[0, 0], [7, 0], [10, 0]], poeira: 0.05
    },
    madrugada: {
      nome: 'Madrugada', bpm: 72, tipo: 'trap lento',
      kick: [0, 3, 10], snare: [8], hat: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], hatFraco: [1, 3, 5, 7, 9, 11, 13, 15],
      acordes: [[45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 58], [40, 47, 52, 56]], baixo: [[0, 0], [3, 0], [10, 0]], sub: true, poeira: 0.02
    },
    domingo: {
      nome: 'Domingo', bpm: 96, tipo: 'samba rap',
      kick: [0, 6, 10], snare: [4, 12], hat: [0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15], swing: 0.06, surdo: [4, 12],
      acordes: [[48, 55, 60, 64], [45, 52, 57, 60], [41, 48, 55, 57], [43, 50, 55, 59]], baixo: [[0, 0], [6, 0], [8, 0], [14, 0]], violao: true, poeira: 0.03
    }
  };

  var ctx = null, mestre = null, ruido = null;
  var estilo = null, rodando = false, passo = 0, proximo = 0, timer = null;
  var eventos = [], aoPasso = null, volume = 0.8;

  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function criarRuido() {
    var n = ctx.sampleRate * 2, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }

  function osc(tipo, f, t, dur, g, destino) {
    var o = ctx.createOscillator(), a = ctx.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f, t);
    a.gain.setValueAtTime(0.0001, t);
    a.gain.exponentialRampToValueAtTime(g, t + 0.01);
    a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(a); a.connect(destino || mestre);
    o.start(t); o.stop(t + dur + 0.05);
    return o;
  }

  function bumbo(t, forte) {
    var o = ctx.createOscillator(), a = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(forte ? 120 : 150, t);
    o.frequency.exponentialRampToValueAtTime(44, t + 0.14);
    a.gain.setValueAtTime(forte ? 1.0 : 0.9, t);
    a.gain.exponentialRampToValueAtTime(0.0001, t + (forte ? 0.5 : 0.28));
    o.connect(a); a.connect(mestre);
    o.start(t); o.stop(t + 0.6);
  }

  function caixa(t, leve) {
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), a = ctx.createGain();
    s.buffer = ruido; f.type = 'highpass'; f.frequency.value = 1400;
    a.gain.setValueAtTime(leve ? 0.35 : 0.6, t);
    a.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    s.connect(f); f.connect(a); a.connect(mestre);
    s.start(t, Math.random()); s.stop(t + 0.22);
    osc('triangle', 190, t, 0.09, leve ? 0.25 : 0.4);
  }

  function chimbal(t, g, longo) {
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), a = ctx.createGain();
    s.buffer = ruido; f.type = 'highpass'; f.frequency.value = 7500;
    a.gain.setValueAtTime(g, t);
    a.gain.exponentialRampToValueAtTime(0.0001, t + (longo ? 0.14 : 0.045));
    s.connect(f); f.connect(a); a.connect(mestre);
    s.start(t, Math.random()); s.stop(t + 0.2);
  }

  function surdo(t) { osc('sine', 78, t, 0.35, 0.8); }

  function baixo(t, nota, dur, sub) {
    var f = hz(nota - 12);
    osc(sub ? 'sine' : 'triangle', f, t, dur, sub ? 0.9 : 0.55);
  }

  // piano elétrico simples (duas senoides, uma só no ataque)
  function piano(t, nota, dur, g) {
    var f = hz(nota);
    osc('sine', f, t, dur, g);
    osc('sine', f * 2, t, dur * 0.35, g * 0.35);
    osc('triangle', f * 4.01, t, 0.06, g * 0.12);
  }

  function corda(t, nota, g) { // violão sintético: triângulo com decaimento curto
    var f = hz(nota + 12);
    osc('triangle', f, t, 0.32, g);
    osc('square', f, t, 0.05, g * 0.15);
  }

  function chuvisco(inicio) { // poeira de vinil
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), a = ctx.createGain();
    s.buffer = ruido; s.loop = true; f.type = 'bandpass'; f.frequency.value = 3200; f.Q.value = 0.6;
    a.gain.value = estilo.poeira * 0.4;
    s.connect(f); f.connect(a); a.connect(mestre); s.start(inicio);
    return { s: s, a: a };
  }
  var poeiraNo = null;

  function agendar(p, t, compasso) {
    var e = estilo, dur = 60 / e.bpm / 4;
    var swing = (e.swing && p % 2 === 1) ? e.swing * dur * 2 : 0;
    var tt = t + swing;
    if (e.kick.indexOf(p) >= 0) bumbo(tt, e.sub);
    if (e.snare.indexOf(p) >= 0) caixa(tt, false);
    if (e.hat.indexOf(p) >= 0) {
      var fraco = (e.hatFraco && e.hatFraco.indexOf(p) >= 0) || p % 4 !== 0;
      chimbal(tt, fraco ? 0.10 : 0.18, p === 14 && !e.hatFraco);
    }
    if (e.surdo && e.surdo.indexOf(p) >= 0) surdo(tt);
    var ac = e.acordes[compasso % e.acordes.length];
    for (var i = 0; i < e.baixo.length; i++) {
      if (e.baixo[i][0] === p) baixo(tt, ac[0], dur * (e.sub ? 7 : 3.2), e.sub);
    }
    if (p === 0 || p === 6 || (p === 10 && !e.violao)) {
      ac.forEach(function (n, k) { piano(tt + k * 0.012, n + 12, dur * 5, 0.11); });
    }
    if (e.violao && p % 4 !== 1 && p !== 5) {
      corda(tt, ac[(p >> 1) % 4], 0.09);
    }
  }

  function loop() {
    while (proximo < ctx.currentTime + 0.18) {
      var dur = 60 / estilo.bpm / 4;
      var p = passo % 16, compasso = Math.floor(passo / 16);
      agendar(p, proximo, compasso);
      eventos.push({ t: proximo, passo: passo });
      passo++; proximo += dur;
    }
  }

  // aoPasso(tempoGlobal) é chamado quando um tempo (4 passos) começa de verdade no som.
  var ultimoTempoAvisado = -1;
  function seguir() {
    if (!rodando) return;
    var agora = ctx.currentTime;
    while (eventos.length && eventos[0].t <= agora) {
      var ev = eventos.shift();
      if (ev.passo % 4 === 0) {
        var tempo = ev.passo / 4;
        if (tempo !== ultimoTempoAvisado) { ultimoTempoAvisado = tempo; if (aoPasso) aoPasso(tempo, ev.t); }
      }
    }
    raiz.requestAnimationFrame(seguir);
  }

  var Batida = {
    ESTILOS: ESTILOS,
    abrir: function () {
      if (!ctx) {
        var C = raiz.AudioContext || raiz.webkitAudioContext;
        ctx = new C();
        mestre = ctx.createGain(); mestre.gain.value = volume;
        var comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -14; comp.ratio.value = 4;
        mestre.connect(comp); comp.connect(ctx.destination);
        ruido = criarRuido();
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    },
    iniciar: function (chaveEstilo, callback) {
      Batida.abrir();
      if (timer) { clearInterval(timer); timer = null; }
      estilo = ESTILOS[chaveEstilo] || ESTILOS.calcada;
      aoPasso = callback; passo = 0; eventos = []; ultimoTempoAvisado = -1;
      proximo = ctx.currentTime + 0.35; rodando = true;
      mestre.gain.cancelScheduledValues(ctx.currentTime);
      mestre.gain.setValueAtTime(volume, ctx.currentTime);
      timer = setInterval(loop, 25); loop();
      raiz.requestAnimationFrame(seguir);
      return { inicio: proximo, tempo: 60 / estilo.bpm };
    },
    parar: function (suave) {
      rodando = false; clearInterval(timer); timer = null;
      if (!ctx) return;
      var t = ctx.currentTime;
      mestre.gain.cancelScheduledValues(t);
      mestre.gain.setValueAtTime(mestre.gain.value, t);
      mestre.gain.linearRampToValueAtTime(0.0001, t + (suave ? 1.2 : 0.05));
      if (poeiraNo) { try { poeiraNo.s.stop(t + (suave ? 1.3 : 0.1)); } catch (e) {} poeiraNo = null; }
    },
    // pequeno som de comemoração (marcos de sequência)
    brilho: function (nivel) {
      if (!ctx) return;
      var t = ctx.currentTime, base = 72 + (nivel || 0) * 2;
      [0, 4, 7, 12].forEach(function (n, i) { osc('sine', hz(base + n), t + i * 0.07, 0.5, 0.12, mestre); });
    },
    // acerto discreto
    toque: function () { if (ctx) osc('sine', hz(84), ctx.currentTime, 0.18, 0.1, mestre); },
    // converte tempo do relógio do áudio em tempo do relógio da página (ms)
    paraPagina: function (tAudio) {
      var snap = ctx.getOutputTimestamp ? ctx.getOutputTimestamp() : null;
      if (snap && snap.contextTime) return snap.performanceTime + (tAudio - snap.contextTime) * 1000;
      return performance.now() + (tAudio - ctx.currentTime) * 1000;
    },
    get relogio() { return ctx; },
    get estilo() { return estilo; }
  };

  raiz.Batida = Batida;
})(typeof window !== 'undefined' ? window : globalThis);
