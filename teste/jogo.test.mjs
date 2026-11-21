// Teste no navegador (celular simulado): cartela 4x4, modo voz com microfone de mentira e modo toque.
// Uso: node teste/jogo.test.mjs
import { pathToFileURL, fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
import { mkdirSync } from 'node:fs';
const aqui = dirname(fileURLToPath(import.meta.url));
const PUP = 'file:///C:/AI/2026.11.11%20Comercial%20Um%20Prompt/01%20Projeto/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';
const puppeteer = (await import(PUP)).default;
const saida = resolve(aqui, 'prints'); mkdirSync(saida, { recursive: true });
const pagina = pathToFileURL(resolve(aqui, '../app/src/main/assets/web/index.html')).href;
const esp = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true,
  args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio', '--no-first-run'] });
let falhas = 0;

async function abrir(comVoz, cfg) {
  const p = await browser.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  p.erros = []; p.on('pageerror', (e) => p.erros.push(String(e)));
  if (comVoz) await p.evaluateOnNewDocument(() => {
    // Microfone de mentira: na 1ª cartela diz as 4 palavras no 4º tempo; na 2ª pula a linha 3.
    const vistas = {};
    window.Nativo = {
      temPermissao: () => true, pedirPermissao: () => {}, parar: () => {}, salvarImagem: () => true,
      ouvir: () => {
        const P = __rimando.estado(), k = P.cartela; if (vistas[k]) return; vistas[k] = 1;
        const T = P.T * 1000, pal = P.rodadas[k].palavras, t0 = performance.now();
        const ruido = setInterval(() => window.aoOuvir('nivel', '0.5'), 50);
        setTimeout(() => clearInterval(ruido), 18 * T);
        pal.forEach((w, i) => {
          if (k === 1 && i === 2) return;
          const quando = (4 * i + 4) * T;            // 4º tempo da linha i, contado do tempo 4 do LEIA
          setTimeout(() => window.aoOuvir('nivel', '8'), quando - 10);
          setTimeout(() => window.aoOuvir('parcial', w), quando + 150);
          setTimeout(() => window.aoOuvir('final', w), quando + 0.4 * T);
        });
      }
    };
  });
  await p.goto(pagina);
  await p.evaluate((c) => localStorage.setItem('rimando-cfg', JSON.stringify(c)), cfg);
  await p.reload();
  return p;
}

// 1) voz
let p = await abrir(true, { resp: 'voz', modo: 'rodada', batida: 'calcada', tema: 'livre' });
await p.screenshot({ path: resolve(saida, '1-capa.png') });
await p.click('#jogar');
await p.evaluate(() => { __rimando.estado().total = 2; });
const T1 = await p.evaluate(() => __rimando.estado().T * 1000);
await esp(0.35 * 1000 + 1.5 * T1); await p.screenshot({ path: resolve(saida, '2-leia.png') });
await esp(4.8 * T1); await p.screenshot({ path: resolve(saida, '3-linha1-tempo4.png') });
await esp(6 * T1); await p.screenshot({ path: resolve(saida, '4-linha3.png') });
await esp(10 * T1); await p.screenshot({ path: resolve(saida, '5-resultado.png') });
await esp(24 * T1);
let e = await p.evaluate(() => __rimando.estado().historia.map((h) => h.w + ':' + h.q).join(' '));
console.log('voz:', e);
const qv = e.split(' ').map((x) => +x.split(':')[1]);
if (!(qv.length === 8 && qv.slice(0, 4).every((q) => q === 2) && qv[6] === 0 && qv[7] === 2)) { falhas++; console.log('FALHOU voz'); }
await esp(2500); await p.screenshot({ path: resolve(saida, '6-fim.png') });
if (p.erros.length) { falhas++; console.log('erros', p.erros); }
await p.close();

// 2) toque: 1ª cartela no tempo; 2ª com a linha 2 atrasada
p = await abrir(false, { modo: 'rodada', batida: 'domingo', tema: 'festa' });
await p.click('#jogar');
await p.evaluate(() => {
  const est = () => __rimando.estado();
  const tocar = () => document.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
  est().total = 2;
  const feitos = {};
  const vigia = setInterval(() => {
    const P = est(), k = P.cartela; if (k === null || k === undefined || feitos[k]) return;
    feitos[k] = 1;
    const T = P.T * 1000;
    for (let i = 0; i < 4; i++) {
      const atraso = (k === 1 && i === 1) ? 0.55 * T : 0;
      setTimeout(tocar, (4 * i + 7) * T + atraso);   // a cartela abre no tempo 0; linha i, tempo 4 = 4i+7
    }
    if (k === 1) clearInterval(vigia);
  }, 2);
});
const T2 = await p.evaluate(() => __rimando.estado().T * 1000);
await esp(42 * T2);
e = await p.evaluate(() => __rimando.estado().historia.map((h) => h.w + ':' + h.q).join(' '));
console.log('toque:', e);
const qt = e.split(' ').map((x) => +x.split(':')[1]);
if (!(qt.length === 8 && qt.slice(0, 4).every((q) => q === 2) && qt[5] < 2)) { falhas++; console.log('FALHOU toque'); }
if (p.erros.length) { falhas++; console.log('erros', p.erros); }
await browser.close();
console.log(falhas ? falhas + ' FALHAS' : 'TUDO CERTO');
process.exit(falhas ? 1 : 0);
