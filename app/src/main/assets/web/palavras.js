/* Famílias de rima escolhidas à mão.
   Regra: dentro de uma família, tudo rima EXATO em português do Brasil, da vogal tônica até o fim,
   inclusive vogal aberta/fechada (é ≠ ê, ó ≠ ô) e som de s/z. Palavras do dia a dia, sem gíria forçada.
   Cada cartela do jogo junta duas famílias: linhas 1 e 2 rimam entre si, linhas 3 e 4 também (AABB). */
(function (raiz) {
  'use strict';

  var FAMILIAS = [
    // amor
    { t: 'amor', p: 'coração paixão canção emoção perdão razão ilusão solidão' },
    { t: 'amor', p: 'amor flor calor sabor dor favor cor valor' },
    { t: 'amor', p: 'saudade verdade vontade metade amizade felicidade' },
    { t: 'amor', p: 'beijo desejo vejo festejo' },
    { t: 'amor', p: 'olhar luar lugar sonhar amar abraçar' },
    { t: 'amor', p: 'sorriso paraíso aviso preciso juízo' },
    { t: 'amor', p: 'carinho caminho sozinho vizinho ninho vinho' },
    { t: 'amor', p: 'presente gente quente frente semente sente' },
    { t: 'amor', p: 'lembrança esperança dança criança mudança confiança' },
    { t: 'amor', p: 'vida querida saída partida comida bebida subida' },
    { t: 'amor', p: 'beleza certeza tristeza natureza mesa surpresa princesa' },
    // dia a dia
    { t: 'dia', p: 'café pé fé maré jacaré até chulé' },
    { t: 'dia', p: 'casa asa brasa atrasa' },
    { t: 'dia', p: 'trabalho atalho baralho orvalho galho alho' },
    { t: 'dia', p: 'cedo medo dedo segredo brinquedo enredo' },
    { t: 'dia', p: 'tarde arde alarde covarde' },
    { t: 'dia', p: 'escola bola sacola gola mola' },
    { t: 'dia', p: 'carro barro jarro cigarro' },
    { t: 'dia', p: 'dinheiro chuveiro banheiro cheiro inteiro primeiro janeiro' },
    { t: 'dia', p: 'semana banana cabana bacana grana' },
    { t: 'dia', p: 'cama fama drama chama lama' },
    { t: 'dia', p: 'gato rato prato sapato mato pato' },
    { t: 'dia', p: 'janela panela vela bela novela tela' },
    { t: 'dia', p: 'mão chão pão feijão sabão botão colchão limão' },
    // natureza
    { t: 'natureza', p: 'sol futebol farol anzol caracol girassol lençol' },
    { t: 'natureza', p: 'chuva luva uva viúva' },
    { t: 'natureza', p: 'rio frio navio arrepio vazio' },
    { t: 'natureza', p: 'lua rua sua nua' },
    { t: 'natureza', p: 'terra serra guerra berra' },
    { t: 'natureza', p: 'onda redonda ronda sonda' },
    { t: 'natureza', p: 'vento momento lento atento sentimento' },
    { t: 'natureza', p: 'montanha aranha castanha campanha' },
    { t: 'natureza', p: 'areia sereia baleia teia cheia' },
    { t: 'natureza', p: 'verão trovão sertão estação' },
    { t: 'natureza', p: 'mar ar luar voar' },
    // festa
    { t: 'festa', p: 'festa testa floresta fresta seresta' },
    { t: 'festa', p: 'cerveja bandeja igreja deseja' },
    { t: 'festa', p: 'bolo tolo miolo consolo' },
    { t: 'festa', p: 'alegria dia magia fantasia folia poesia harmonia' },
    { t: 'festa', p: 'pagode bigode sacode pode' },
    { t: 'festa', p: 'praia saia vaia arraia' },
    { t: 'festa', p: 'violão balão canção animação' },
    { t: 'festa', p: 'cantar dançar brindar tocar' }
  ];

  FAMILIAS.forEach(function (f) { f.palavras = f.p.split(/\s+/).filter(Boolean); });

  var TEMAS = {
    livre: { nome: 'Livre', frase: 'De tudo um pouco.' },
    dia: { nome: 'Dia a dia', frase: 'Casa, café, trabalho, bola.' },
    amor: { nome: 'Amor e saudade', frase: 'O que o peito segura.' },
    natureza: { nome: 'Natureza', frase: 'Sol, chuva, mar e vento.' },
    festa: { nome: 'Festa', frase: 'Samba, praia, bolo e brinde.' }
  };

  raiz.PALAVRAS = { FAMILIAS: FAMILIAS, TEMAS: TEMAS };
  if (typeof module !== 'undefined' && module.exports) module.exports = raiz.PALAVRAS;
})(typeof window !== 'undefined' ? window : globalThis);
