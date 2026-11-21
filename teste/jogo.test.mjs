// Teste no navegador (celular simulado): modo voz com microfone de mentira e modo toque.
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
    let ultima = '', n = 0;
    window.Nativo = {
      temPermissao: () => true, pedirPermissao: () => {}, parar: () => {}, salvarImagem: () => true,
      ouvir: () => {
        const a = document.getElementById('pa').textContent, b = document.getElementById('pb').textContent;
        if (a === ultima) return; ultima = a; n++;
        // 1ª rodada: diz as duas; 2ª: só uma
        const tx = n === 2 ? 'eu falei ' + a : a + ' e ' + b;
        setTimeout(() => { window.aoOuvir('parcial', a); setTimeout(() => window.aoOuvir('final', tx), 500); }, 700);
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
await esp(3400); await p.screenshot({ path: resolve(saida, '2-ouca.png') });
await esp(2500); await p.screenshot({ path: resolve(saida, '3-sua-vez.png') });
await esp(2600); await p.screenshot({ path: resolve(saida, '4-resultado.png') });
await p.evaluate(() => { __rimando.estado().total = 2; });
await esp(9000);
let e = await p.evaluate(() => __rimando.estado().historia);
console.log('voz:', JSON.stringify(e));
if (!(e[0] && e[0].q === 2 && e[1] && e[1].q === 1)) { falhas++; console.log('FALHOU voz'); }
await esp(3500); await p.screenshot({ path: resolve(saida, '5-fim.png') });
if (p.erros.length) { falhas++; console.log('erros', p.erros); }
await p.close();

// 2) toque: no tempo certo na 1ª rodada, atrasado na 2ª
p = await abrir(false, { modo: 'rodada', batida: 'domingo', tema: 'quebrada' });
await p.click('#jogar');
await p.evaluate(() => {
  const est = () => __rimando.estado();
  const tocar = () => document.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
  const T = est().T * 1000;
  est().total = 2;
  const feitos = {};
  const vigia = setInterval(() => {
    const P = est(), rod = P.rodadas[P.rodada]; if (!rod || feitos[rod.r]) return;
    feitos[rod.r] = 1;
    // a rodada abre no tempo 1 do compasso OUÇA; alvos: 5 e 7 tempos depois
    const atraso = rod.r === 0 ? 0 : 0.55 * T;
    setTimeout(tocar, 5 * T + atraso); setTimeout(tocar, 7 * T + atraso);
    if (rod.r === 1) clearInterval(vigia);
  }, 2);
});
await esp(17000);
e = await p.evaluate(() => __rimando.estado().historia);
console.log('toque:', JSON.stringify(e));
if (!(e[0] && e[0].q === 2 && e[1] && e[1].q < 2)) { falhas++; console.log('FALHOU toque'); }
if (p.erros.length) { falhas++; console.log('erros', p.erros); }
await browser.close();
console.log(falhas ? falhas + ' FALHAS' : 'TUDO CERTO');
process.exit(falhas ? 1 : 0);
