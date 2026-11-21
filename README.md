# Rimando

Jogo de rima em português do Brasil. Uma palavra aparece, a batida toca, e você rima no quarto tempo.
Fala (microfone) ou digita. Quatro batidas geradas na hora, sem arquivos de áudio.

- `app/src/main/assets/web/` — o jogo (HTML/CSS/JS). `rima.js` é o motor de rima: compara o som final da palavra, sem dicionário.
- `app/src/main/java/` — casca Android (WebView) e o reconhecimento de voz em português.
- `teste/rima.test.cjs` — testes do motor de rima (`node teste/rima.test.cjs`).

Cada push na `main` gera o APK assinado e publica em
https://github.com/JVHubert/rimando/releases/download/ultima/rimando.apk
