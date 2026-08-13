/* ==========================================================================
   render-icons.js — превращает SVG-иконки в PNG нужных размеров.

   Запуск:  node tools/make-icon.js && node tools/render-icons.js

   Нужен playwright (npm i -D playwright) — он есть только у разработчика,
   самой игре для работы ничего из этого не требуется: в репозитории уже
   лежат готовые PNG.
   ========================================================================== */

'use strict';

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');

const jobs = [
  ['icons/icon.svg',          512, 'icons/icon-512.png'],
  ['icons/icon.svg',          192, 'icons/icon-192.png'],
  ['icons/icon.svg',          180, 'apple-touch-icon.png'],
  ['icons/icon-maskable.svg', 512, 'icons/icon-maskable-512.png'],
  ['favicon.svg',              32, 'icons/favicon-32.png']
];

(async () => {
  let chromium;
  try {
    ({ chromium } = require('playwright'));
  } catch (e) {
    console.error('Нужен playwright:  npm i -D playwright');
    process.exit(1);
  }

  /* PLAYWRIGHT_CHROMIUM — путь к браузеру, если он лежит не там, где ждёт
     playwright (в некоторых окружениях он предустановлен отдельно). */
  const opts = process.env.PLAYWRIGHT_CHROMIUM
    ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM }
    : {};
  const browser = await chromium.launch(opts);

  for (const [src, size, out] of jobs) {
    const page = await browser.newPage({
      viewport: { width: size, height: size },
      deviceScaleFactor: 1
    });

    /* SVG вставляем прямо в документ: так им можно управлять стилями.
       Селектор именно body > svg — иначе правило заденет и вложенные
       <svg> внутри иконки и всё разъедется по размеру. */
    const svg = fs.readFileSync(path.join(root, src), 'utf8');
    await page.setContent(
      '<style>html,body{margin:0;padding:0;overflow:hidden}' +
      `body>svg{display:block;width:${size}px;height:${size}px}</style>` + svg
    );
    await page.waitForTimeout(100);

    const dest = path.join(root, out);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    await page.screenshot({ path: dest });
    await page.close();
    console.log('записан', out, size + '×' + size);
  }

  await browser.close();
})();
