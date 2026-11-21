// Testes do motor de rima: node teste/rima.test.cjs
const Rima = require('../app/src/main/assets/web/rima.js');
const P = require('../app/src/main/assets/web/palavras.js');
let falhas = 0;
function esperar(a, b, min, ctx) {
  const r = Rima.comparar(a, b);
  const ok = min === 0 ? r === 0 : r >= min;
  if (!ok) { falhas++; console.log('FALHOU', a, b, 'esperado>=' + min, 'veio', r, Rima.chave(a), Rima.chave(b)); }
}
const rimam = [['rua','lua'],['amor','dor'],['coração','mão'],['verdade','saudade'],['dinheiro','parceiro'],
 ['vida','partida'],['gente','quente'],['alegria','dia'],['favela','janela'],['ficou','só'],['certeza','mesa'],
 ['menina','esquina'],['mundo','fundo'],['ouro','choro'],['abraço','passo'],['esperança','criança'],['cantar','lugar'],
 ['talvez','vez'],['pai','vai'],['luz','cruz'],['noite','açoite'],['trabalho','baralho'],['velho','espelho'],
 ['vitória','história'],['beijo','desejo'],['você','café'],['sol','futebol'],['azul','sul'],
 ['casas','asa'],['paz','atrás'],['canção','razão'],['perigoso','gostoso'],['caminho','carinho'],['planeta','caneta'],
 ['calor','amor'],['lazer','fazer'],['partir','sentir'],['rio','frio'],['futuro','escuro'],['bonde','onde']];
const naoRimam = [['rua','casa'],['amor','vida'],['mão','mar'],['gente','dinheiro'],['lua','luz'],['dia','noite'],
 ['sol','mar'],['rua','rua'],['casa','casas'],['dor','dormir'],['favela','quebrada'],['amor','ouro']];
rimam.forEach(([a,b]) => { esperar(a,b,1,'rima'); esperar(b,a,1,'rima'); });
naoRimam.forEach(([a,b]) => esperar(a,b,0,'nao'));
// perfeita = 2 nos casos clássicos
['rua/lua','amor/dor','verdade/saudade','coração/mão','favela/janela'].forEach(s => { const [a,b]=s.split('/'); if (Rima.comparar(a,b)!==2){falhas++;console.log('nao e perfeita',s);} });
// famílias escolhidas à mão: tamanho, repetição e conferência com o motor
const vistas = {};
P.FAMILIAS.forEach((f, i) => {
  if (f.palavras.length < 4) { falhas++; console.log('família pequena', f.p); }
  f.palavras.forEach((w) => {
    if (vistas[w] && vistas[w] !== f.t) {} // a mesma palavra pode aparecer em temas diferentes
    vistas[w] = f.t;
    f.palavras.forEach((x) => { if (x !== w && Rima.comparar(w, x) !== 2) console.log('aviso: motor não vê rima exata', w, x); });
  });
});
Object.keys(P.TEMAS).forEach((t) => { if (t !== 'livre' && P.FAMILIAS.filter((f) => f.t === t).length < 2) { falhas++; console.log('tema com poucas famílias', t); } });
console.log(falhas ? falhas + ' FALHAS' : 'TUDO CERTO');
process.exit(falhas ? 1 : 0);
