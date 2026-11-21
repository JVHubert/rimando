/* Motor de rima em português do Brasil.
   Não usa dicionário: calcula a "chave" do som final da palavra (da vogal tônica até o fim)
   e compara. Funciona no celular (WebView) e no Node (testes). */
(function (raiz) {
  'use strict';

  var VOGAIS = 'aeiouáàâãéêíóôõúü';
  var ACENTO_FORTE = 'áàâéêíóôú';   // sílaba tônica marcada
  var FORTES = 'aeoáàâéêóôãõ';       // vogais "fortes" (separam hiato)

  function ehVogal(c) { return VOGAIS.indexOf(c) >= 0; }

  function limpar(p) {
    return String(p || '').toLowerCase().replace(/[^a-záàâãéêíóôõúüç]/g, '');
  }

  // Troca letras por sons parecidos. Mantém acentos e til (a tônica depende deles).
  function fonetica(w) {
    return w
      .replace(/qu(?=[eéêií])/g, 'k')
      .replace(/qu/g, 'kw')
      .replace(/gu(?=[eéêií])/g, 'g')
      .replace(/ç/g, 's')
      .replace(/ch/g, 'x')
      .replace(/lh/g, 'L')
      .replace(/nh/g, 'N')
      .replace(/rr/g, 'R')
      .replace(/ss/g, 's')
      .replace(/sc(?=[eéêií])/g, 's')
      .replace(/c(?=[eéêií])/g, 's')
      .replace(/c/g, 'k')
      .replace(/g(?=[eéêií])/g, 'j')
      .replace(/h/g, '')
      .replace(/ph/g, 'f')
      .replace(/[zx]/g, function (m) { return m === 'z' ? 's' : 'x'; });
  }

  // Divide em núcleos de vogais (grupos). Duas vogais fortes seguidas viram dois núcleos.
  function nucleos(w) {
    var lista = [], i = 0;
    while (i < w.length) {
      if (!ehVogal(w[i])) { i++; continue; }
      var ini = i, fim = i + 1;
      while (fim < w.length && ehVogal(w[fim])) {
        // hiato: duas fortes seguidas, ou acento depois de vogal
        if (FORTES.indexOf(w[fim - 1]) >= 0 && FORTES.indexOf(w[fim]) >= 0) break;
        if (w[fim] === 'í' || w[fim] === 'ú') break;
        fim++;
      }
      lista.push([ini, fim]);
      i = fim;
    }
    return lista;
  }

  // Descobre onde fica a sílaba tônica (índice do começo do núcleo).
  function inicioTonica(original, w) {
    var ns = nucleos(w);
    if (!ns.length) return 0;
    var k, j;
    // 1) acento agudo/circunflexo
    for (k = 0; k < ns.length; k++)
      for (j = ns[k][0]; j < ns[k][1]; j++)
        if (ACENTO_FORTE.indexOf(w[j]) >= 0) return ns[k][0];
    // 2) til
    for (k = 0; k < ns.length; k++)
      for (j = ns[k][0]; j < ns[k][1]; j++)
        if (w[j] === 'ã' || w[j] === 'õ') return ns[k][0];
    // 3) terminações em i/u + vogal sem acento: dia, rua, alegria, queria, frio
    var m = /[bcdfgjklmnprstvxzLNR][iu][aeo]s?$/.exec(w);
    if (m) {
      var pos = m.index + 1;
      for (k = 0; k < ns.length; k++) if (ns[k][0] <= pos && pos < ns[k][1]) return pos;
    }
    // 4) regra geral: termina em a/e/o (+ s, m, ns) = penúltima; senão a última
    var penultima = /(a|e|o)(s|m|ns)?$/.test(original);
    var g = (penultima && ns.length > 1) ? ns[ns.length - 2] : ns[ns.length - 1];
    // criança, piada, suor: i/u seguido de vogal forte é hiato, a tônica é a segunda vogal
    if ((w[g[0]] === 'i' || w[g[0]] === 'u') && g[1] - g[0] > 1 && 'aeo'.indexOf(w[g[0] + 1]) >= 0) return g[0] + 1;
    return g[0];
  }

  // Passa o rabo da palavra para um "som" comparável.
  function normalizarCauda(cauda, comTonicaNoFim) {
    var c = cauda;
    var tonica = c[0];
    // til
    c = c.replace(/ã/g, 'a~').replace(/õ/g, 'o~');
    // vogal + m/n antes de consoante ou fim = vogal nasal
    c = c.replace(/([aeiouáàâéêíóôú])[mn](?![aeiouáàâéêíóôú])/g, '$1~');
    // tira acentos
    c = c.replace(/[áàâ]/g, 'a').replace(/[éê]/g, 'e').replace(/í/g, 'i')
         .replace(/[óô]/g, 'o').replace(/ú/g, 'u').replace(/ü/g, 'u');
    // sons parecidos na fala
    c = c.replace(/ou/g, 'o').replace(/ei(?=[jx])/g, 'e');
    c = c.replace(/l$/, 'u');             // sol, mal, azul
    c = c.replace(/([aeiou])u$/, '$1u');
    // vogais finais átonas: e -> i, o -> u (cauda maior que a tônica sozinha)
    if (c.length > 1) {
      c = c.replace(/e(s?)$/, 'i$1').replace(/o(s?)$/, 'u$1');
    }
    // am/ão final = mesmo som
    c = c.replace(/a~u~?$/, 'a~u');
    return c;
  }

  function chave(palavra) {
    var original = limpar(palavra);
    if (!original) return '';
    var w = fonetica(original);
    var ini = inicioTonica(original, w);
    return normalizarCauda(w.slice(ini));
  }

  function semS(k) { return k.replace(/s$/, ''); }
  function soVogais(k) { return k.replace(/[^aeiou~]/g, '').replace(/~/g, ''); }

  // devolve 2 = rima de verdade, 1 = rima "toante" (só as vogais combinam), 0 = não rima
  function comparar(a, b) {
    var pa = limpar(a), pb = limpar(b);
    if (!pa || !pb) return 0;
    if (mesma(pa, pb)) return 0;
    var ka = chave(pa), kb = chave(pb);
    if (!ka || !kb) return 0;
    if (ka === kb || semS(ka) === semS(kb)) return 2;
    // só "toante" se o som final tem duas ou mais vogais iguais ou a tônica + final iguais
    var va = soVogais(semS(ka)), vb = soVogais(semS(kb));
    if (va.length >= 2 && va === vb) return 1;
    return 0;
  }

  // mesma palavra (ou só muda o plural): não vale
  function mesma(a, b) {
    var x = a.replace(/s$/, ''), y = b.replace(/s$/, '');
    return a === b || x === y;
  }

  // Pega a palavra que vale numa fala: a última.
  function ultimaPalavra(texto) {
    var partes = String(texto || '').toLowerCase().split(/[^a-záàâãéêíóôõúüç]+/).filter(Boolean);
    return partes.length ? partes[partes.length - 1] : '';
  }

  var API = { chave: chave, comparar: comparar, ultimaPalavra: ultimaPalavra, limpar: limpar, mesma: mesma };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else raiz.Rima = API;
})(typeof window !== 'undefined' ? window : globalThis);
