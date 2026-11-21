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
// tamanho das famílias
const fam = {};
P.DICIONARIO.forEach(p => { const k = Rima.chave(p).replace(/s$/,''); (fam[k] = fam[k] || []).push(p); });
let pequenas = [];
Object.keys(P.TEMAS).forEach(t => {
  const ps = P.TEMAS[t].palavras; if (!ps) return;
  ps.split(' ').forEach(p => { const k = Rima.chave(p).replace(/s$/,''); const n = (fam[k]||[]).length;
    if (!P.DICIONARIO.includes(p)) pequenas.push(t+':'+p+' (fora do dicionário)');
    else if (n < 3) pequenas.push(t+':'+p+' família '+n); });
});
console.log('famílias pequenas:', pequenas.join(' | ') || 'nenhuma');
console.log('palavras no dicionário:', P.DICIONARIO.length, 'famílias:', Object.keys(fam).length);
console.log(falhas ? falhas + ' FALHAS' : 'TUDO CERTO');
process.exit(falhas ? 1 : 0);
