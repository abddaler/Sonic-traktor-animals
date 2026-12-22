/* ==========================================================================
   make-icon.js — собирает иконки приложения из той же графики, что и игра.

   Запуск:  node tools/make-icon.js
   Пишет:   icons/icon.svg, icons/icon-maskable.svg, favicon.svg
            PNG-версии делает tools/render-icons.js

   Иконку намеренно не рисуем второй раз руками: она берёт домик, проём и
   Тёпу прямо из js/art.js, поэтому не разъедется с игрой, если в ней
   что-то поменяется.
   ========================================================================== */

'use strict';

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');

/* art.js — обычный строковый сборщик без обращений к DOM, так что его
   можно просто выполнить здесь. */
const sandbox = { Math: Math };
new Function('ctx', 'with (ctx) { ' + fs.readFileSync(path.join(root, 'js/art.js'), 'utf8') +
  '; ctx.Art = Art; }')(sandbox);

const Art = sandbox.Art;

/* Вкладывает готовый <svg> внутрь другого, задав ему место и размер. */
function nest(svgStr, x, y, w, h) {
  return svgStr.replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${h}" `);
}

/* -------------------------------------------------------------------------
   Сцена: домик с открытой дверью, рядом Тёпа — то самое «тук-тук, кто там?».

   Домик рисуется в своей сетке 300×260 (дверной проём там в точке 104,116
   размером 92×134 — см. css/style.css), поэтому домик и проём кладём в одну
   группу с общим масштабом: так проём всегда попадает ровно в дверь.

   Итого содержимое занимает 340×270 при «земле» на y = 270.
   ------------------------------------------------------------------------- */

const HOUSE_W = 280;
const K = HOUSE_W / 300;          /* масштаб сетки домика */

function scene() {
  return [
    `<g transform="translate(0 27) scale(${K.toFixed(4)})">`,
    nest(Art.house('ic'), 0, 0, 300, 260),
    nest(Art.doorway(), 104, 116, 92, 134),
    '</g>',
    nest(Art.mascot('happy'), 208, 138, 132, 132)
  ].join('');
}

/* ------------------------------- фон -------------------------------------- */

/* Горизонт считается от «земли», чтобы домик всегда стоял на траве,
   какой бы масштаб мы ни выбрали. */
function backdrop(size, baseline, rounded, pad) {
  const r = rounded ? size * 0.22 : 0;
  const horizon = baseline - size * 0.1;
  /* при большом поле (maskable) солнце уводим внутрь, иначе круглая
     обрезка срежет его пополам */
  const sx = size * (0.84 - pad * 0.8), sy = size * (0.16 + pad * 0.7), sr = size * 0.08;
  return `
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#5cbdf0"/><stop offset="1" stop-color="#cdf0ff"/>
    </linearGradient>
    <linearGradient id="grass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#8ed45e"/><stop offset="1" stop-color="#5fae3c"/>
    </linearGradient>
    <clipPath id="frame"><rect width="${size}" height="${size}" rx="${r}"/></clipPath>
  </defs>
  <g clip-path="url(#frame)">
    <rect width="${size}" height="${size}" fill="url(#sky)"/>
    <circle cx="${sx}" cy="${sy}" r="${sr}" fill="#ffd93d"/>
    <g stroke="#ffd93d" stroke-width="${size * 0.017}" stroke-linecap="round" opacity=".85">
      <line x1="${sx}" y1="${sy - sr * 1.6}" x2="${sx}" y2="${sy - sr * 1.22}"/>
      <line x1="${sx + sr * 1.6}" y1="${sy}" x2="${sx + sr * 1.22}" y2="${sy}"/>
      <line x1="${sx - sr * 1.13}" y1="${sy - sr * 1.13}" x2="${sx - sr * 0.86}" y2="${sy - sr * 0.86}"/>
      <line x1="${sx + sr * 1.13}" y1="${sy - sr * 1.13}" x2="${sx + sr * 0.86}" y2="${sy - sr * 0.86}"/>
      <line x1="${sx + sr * 1.13}" y1="${sy + sr * 1.13}" x2="${sx + sr * 0.86}" y2="${sy + sr * 0.86}"/>
    </g>
    <path d="M 0 ${horizon + size * 0.025} Q ${size * 0.3} ${horizon - size * 0.06} ${size * 0.6} ${horizon}
             Q ${size * 0.84} ${horizon + size * 0.035} ${size} ${horizon - size * 0.025}
             L ${size} ${size} L 0 ${size} Z" fill="url(#grass)"/>
  </g>`;
}

/* ------------------------------ сборка ------------------------------------ */

/* Содержимое сцены — прямоугольник 340×270.
   pad — поле по краям. Для maskable оно больше: лаунчеры обрезают иконку
   по кругу и «съедают» примерно по 10% с каждой стороны. */
function build(size, pad, rounded) {
  const s = (size * (1 - 2 * pad)) / 340;
  const contentH = 270 * s;
  const top = (size - contentH) * 0.6;   /* чуть ниже центра — сверху небо */
  const tx = (size - 340 * s) / 2;
  const baseline = top + contentH;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
${backdrop(size, baseline, rounded, pad)}
  <g clip-path="url(#frame)">
    <g transform="translate(${tx.toFixed(2)} ${top.toFixed(2)}) scale(${s.toFixed(4)})">
${scene()}
    </g>
  </g>
</svg>
`;
}

/* Мелкая иконка для вкладки браузера: на 16–32 точках домик с Тёпой
   превращается в кашу, поэтому здесь только «лицо» Тёпы — жёлтое, с
   большими глазами и клювиком. Читается даже на 16 точках. */
function buildFavicon() {
  const S = '#3a2f2a';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <defs>
    <radialGradient id="t" cx=".38" cy=".3" r=".8">
      <stop offset="0" stop-color="#ffe88a"/><stop offset="1" stop-color="#ffd34d"/>
    </radialGradient>
  </defs>
  <rect width="64" height="64" rx="14" fill="#6cc6f2"/>
  <path d="M 0 48 Q 16 43 32 47 Q 48 51 64 46 L 64 64 L 0 64 Z" fill="#7cc456"/>
  <path d="M 32 10 q -3 -8 2 -9 q -1 4 3 5 q 4 -3 7 -1 q -3 2 -3 5 z" fill="#f0ad1f" stroke="${S}" stroke-width="2" stroke-linejoin="round"/>
  <ellipse cx="9" cy="37" rx="7" ry="11" fill="#f0ad1f" stroke="${S}" stroke-width="2.4" transform="rotate(-18 9 37)"/>
  <ellipse cx="55" cy="37" rx="7" ry="11" fill="#f0ad1f" stroke="${S}" stroke-width="2.4" transform="rotate(18 55 37)"/>
  <circle cx="32" cy="36" r="24" fill="url(#t)" stroke="${S}" stroke-width="3"/>
  <ellipse cx="32" cy="43" rx="15" ry="14" fill="#fff6d0" opacity=".75"/>
  <circle cx="23" cy="32" r="7" fill="#fff" stroke="${S}" stroke-width="2.2"/>
  <circle cx="41" cy="32" r="7" fill="#fff" stroke="${S}" stroke-width="2.2"/>
  <circle cx="24" cy="33" r="3.6" fill="#2b2430"/>
  <circle cx="42" cy="33" r="3.6" fill="#2b2430"/>
  <circle cx="22.4" cy="31.2" r="1.4" fill="#fff"/>
  <circle cx="40.4" cy="31.2" r="1.4" fill="#fff"/>
  <path d="M 27 41 L 37 41 L 32 49 Z" fill="#ff9d3b" stroke="${S}" stroke-width="2.2" stroke-linejoin="round"/>
  <ellipse cx="15" cy="44" rx="5" ry="3.4" fill="#ff9ab0" opacity=".55"/>
  <ellipse cx="49" cy="44" rx="5" ry="3.4" fill="#ff9ab0" opacity=".55"/>
</svg>
`;
}

const out = [
  ['icons/icon.svg',          build(512, 0.02, false)],
  ['icons/icon-maskable.svg', build(512, 0.135, false)],
  ['favicon.svg',             buildFavicon()]
];

fs.mkdirSync(path.join(root, 'icons'), { recursive: true });
out.forEach(([name, data]) => {
  fs.writeFileSync(path.join(root, name), data);
  console.log('записан', name, '(' + data.length + ' байт)');
});
