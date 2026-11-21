// Teste no navegador (celular simulado) com microfone de mentira.
// Uso: node teste/jogo.test.mjs [pasta-dos-prints]
import { pathToFileURL } from 'node:url';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
const aqui = dirname(fileURLToPath(import.meta.url));
const PUP = 'file:///C:/AI/2026.11.11%20Comercial%20Um%20Prompt/01%20Projeto/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';
const puppeteer = (await import(PUP)).default;
const saida = resolve(process.argv[2] || resolve(aqui, 'prints'));
mkdirSync(saida, { recursive: true });
const pagina = pathToFileURL(resolve(aqui, '../app/src/main/assets/web/index.html')).href;

const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true,
  args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio', '--no-first-run'] });
const p = await browser.newPage();
await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const erros = [];
p.on('pageerror', (e) => erros.push(String(e)));
p.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()); });

// Microfone de mentira: depois de ~1 s "ouve" a rima certa (ou errada) da palavra na tela.
await p.evaluateOnNewDocument(() => {
  let n = 0, ultima = '';
  window.Nativo = {
    temPermissao: () => true, pedirPermissao: () => setTimeout(() => window.aoPermissao && window.aoPermissao(true), 50),
    parar: () => {}, salvarImagem: () => true,
    ouvir: () => {
      const palavra = document.getElementById('palavra').textContent.trim().toLowerCase();
      if (palavra === ultima) return; ultima = palavra;
      setTimeout(() => {
        n++;
        const certo = n % 3 !== 0;
        const tx = certo ? 'eu falo da ' + (window.__acha ? window.__acha(palavra) : 'lua') : 'eu falo da casa';
        window.aoOuvir('parcial', tx.slice(0, 8));
        setTimeout(() => window.aoOuvir('final', tx), 500);
      }, 600);
    }
  };
});
await p.goto(pagina, { waitUntil: 'load' });
await p.evaluate(() => {
  // acha uma palavra que rima usando o próprio dicionário
  window.__acha = (pal) => (PALAVRAS.DICIONARIO.find((x) => Rima.comparar(pal, x) === 2) || 'lua');
});
await p.screenshot({ path: resolve(saida, '1-capa.png') });
await p.evaluate(() => document.getElementById('capa').scrollTo(0, 700));
await new Promise((r) => setTimeout(r, 300));
await p.screenshot({ path: resolve(saida, '1b-capa-opcoes.png') });
await p.evaluate(() => document.getElementById('capa').scrollTo(0, 0));

await p.click('#jogar');
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
await espera(3300); await p.screenshot({ path: resolve(saida, '2-ouca.png') });
await espera(2300); await p.screenshot({ path: resolve(saida, '3-sua-vez.png') });
await espera(2700); await p.screenshot({ path: resolve(saida, '4-carimbo.png') });
// encurta a partida para ver o fim
await p.evaluate(() => { __rimou.estado().total = 2; });
await espera(14000);
await p.screenshot({ path: resolve(saida, '5-depois.png') });
const est = await p.evaluate(() => { const e = __rimou.estado(); return { pontos: e.pontos, combo: e.combo, historia: e.historia, ativa: e.ativa }; });
console.log(JSON.stringify(est));
await espera(4000);
await p.screenshot({ path: resolve(saida, '6-fim.png') });
console.log('erros:', erros.length ? erros.join(' | ') : 'nenhum');
await browser.close();
