/* ==========================================================================
   make-icon.js — собирает иконки приложения из той же графики, что и игра.

   Запуск:  node tools/make-icon.js
   Пишет:   icons/icon.svg, icons/icon-maskable.svg, favicon.svg
            PNG-версии делает tools/render-icons.js

   Иконку намеренно не рисуем второй раз руками: она берёт трактор, кузов и
   корову прямо из js/art.js и js/animals.js, поэтому не разъедется с игрой,
   если что-то в ней поменяется.
   ========================================================================== */

'use strict';

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');

/* art.js и animals.js — обычные строковые сборщики без обращений к DOM,
   так что их можно просто выполнить здесь. */
const sandbox = { Math: Math };
new Function('ctx', 'with (ctx) { ' + fs.readFileSync(path.join(root, 'js/art.js'), 'utf8') +
  '; ctx.Art = Art; }')(sandbox);
new Function('ctx', 'with (ctx) { ' + fs.readFileSync(path.join(root, 'js/animals.js'), 'utf8') +
  '; ctx.ANIMALS = ANIMALS; }')(sandbox);

const Art = sandbox.Art;
const ANIMALS = sandbox.ANIMALS;

/* Вкладывает готовый <svg> внутрь другого, задав ему место и размер. */
function nest(svgStr, x, y, w, h) {
  return svgStr.replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${h}" `);
}

/* -------------------------------------------------------------------------
   Сцена: трактор с открытым кузовом, из которого выглядывает корова.
   Координаты те же, что в игре (см. css/style.css):
     кузов   — 250×250 в точке (0,0)
     крышка  — 242×36  в точке (4,54), поворот вокруг (12,90)
     зверь   — 200×210 в точке (25,-110)
     трактор — 324×250 в точке (236,0)
   Итого содержимое занимает 560×360 при основании колёс на y = 250.
   ------------------------------------------------------------------------- */

const cow = ANIMALS.find(a => a.id === 'cow');

function scene(lidAngle) {
  return [
    nest(Art.boxBack(), 0, 0, 250, 250),
    `<g transform="rotate(${lidAngle} 12 90)">` + nest(Art.lid(), 4, 54, 242, 36) + '</g>',
    nest(cow.art(), 25, -110, 200, 210),
    nest(Art.boxFront(), 0, 0, 250, 250),
    nest(Art.tractor('icon'), 236, 0, 324, 250)
  ].join('');
}

/* ------------------------------- фон -------------------------------------- */

/* Горизонт и дорога считаются от линии колёс, чтобы трактор всегда стоял
   на дороге, какой бы масштаб мы ни выбрали. */
function backdrop(size, baseline, rounded, pad) {
  const r = rounded ? size * 0.22 : 0;
  const horizon = baseline - size * 0.115;
  const road = baseline - size * 0.028;
  /* при большом поле (maskable) солнце уводим внутрь, иначе круглая
     обрезка срежет его пополам */
  const sx = size * (0.83 - pad * 0.8), sy = size * (0.17 + pad * 0.7), sr = size * 0.082;
  return `
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#5cbdf0"/><stop offset="1" stop-color="#bfe9ff"/>
    </linearGradient>
    <clipPath id="frame"><rect width="${size}" height="${size}" rx="${r}"/></clipPath>
  </defs>
  <g clip-path="url(#frame)">
    <rect width="${size}" height="${size}" fill="url(#sky)"/>
    <circle cx="${sx}" cy="${sy}" r="${sr}" fill="#ffd93d"/>
    <g stroke="#ffd93d" stroke-width="${size * 0.017}" stroke-linecap="round" opacity=".8">
      <line x1="${sx}" y1="${sy - sr * 1.55}" x2="${sx}" y2="${sy - sr * 1.2}"/>
      <line x1="${sx + sr * 1.55}" y1="${sy}" x2="${sx + sr * 1.2}" y2="${sy}"/>
      <line x1="${sx - sr * 1.1}" y1="${sy - sr * 1.1}" x2="${sx - sr * 0.85}" y2="${sy - sr * 0.85}"/>
      <line x1="${sx + sr * 1.1}" y1="${sy - sr * 1.1}" x2="${sx + sr * 0.85}" y2="${sy - sr * 0.85}"/>
      <line x1="${sx + sr * 1.1}" y1="${sy + sr * 1.1}" x2="${sx + sr * 0.85}" y2="${sy + sr * 0.85}"/>
    </g>
    <path d="M 0 ${horizon + size * 0.02} Q ${size * 0.26} ${horizon - size * 0.055} ${size * 0.55} ${horizon}
             Q ${size * 0.8} ${horizon + size * 0.03} ${size} ${horizon - size * 0.03}
             L ${size} ${size} L 0 ${size} Z" fill="#8ed46b"/>
    <rect y="${road}" width="${size}" height="${size - road}" fill="#d7ac72"/>
    <rect y="${road}" width="${size}" height="${size * 0.011}" fill="#c79a63"/>
  </g>`;
}

/* ------------------------------ сборка ------------------------------------ */

/* Содержимое сцены — прямоугольник 560×360: от макушки коровы (y = −110)
   до колёс (y = 250).
   pad — поле по краям. Для maskable оно больше: лаунчеры обрезают иконку
   по кругу и «съедают» примерно по 10% с каждой стороны. */
function build(size, pad, rounded, lidAngle) {
  const s = (size * (1 - 2 * pad)) / 560;
  const contentH = 360 * s;
  const top = (size - contentH) * 0.62;   /* чуть ниже центра — сверху небо */
  const ty = top + 110 * s;
  const tx = (size - 560 * s) / 2;
  const baseline = ty + 250 * s;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
${backdrop(size, baseline, rounded, pad)}
  <g clip-path="url(#frame)">
    <g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${s.toFixed(4)})">
${scene(lidAngle)}
    </g>
  </g>
</svg>
`;
}

/* Мелкая иконка для вкладки браузера: на 16–32 точках сцена превращается в
   кашу, поэтому здесь только «лицо» трактора — синее, с глазами. */
function buildFavicon() {
  const S = '#12428f';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <defs>
    <linearGradient id="b" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#57a0f2"/><stop offset="1" stop-color="#1f5fc4"/>
    </linearGradient>
  </defs>
  <rect width="64" height="64" rx="14" fill="#8fd4f7"/>
  <path d="M 0 46 Q 18 41 34 45 Q 50 49 64 44 L 64 64 L 0 64 Z" fill="#8ed46b"/>
  <rect x="9" y="8" width="46" height="8" rx="4" fill="#ffd23f"/>
  <rect x="12" y="15" width="40" height="36" rx="8" fill="url(#b)" stroke="${S}" stroke-width="2.5"/>
  <rect x="17" y="20" width="30" height="19" rx="5" fill="#dff4ff" stroke="${S}" stroke-width="2"/>
  <circle cx="25" cy="29" r="6" fill="#fff" stroke="#3a2f2a" stroke-width="1.6"/>
  <circle cx="39" cy="29" r="6" fill="#fff" stroke="#3a2f2a" stroke-width="1.6"/>
  <circle cx="26.5" cy="30" r="3" fill="#2b2430"/>
  <circle cx="40.5" cy="30" r="3" fill="#2b2430"/>
  <path d="M 26 45 q 6 6 12 0" fill="none" stroke="#dff4ff" stroke-width="3" stroke-linecap="round"/>
  <circle cx="18" cy="53" r="9" fill="#33323a"/><circle cx="18" cy="53" r="4" fill="#ffd23f"/>
  <circle cx="47" cy="55" r="7" fill="#33323a"/><circle cx="47" cy="55" r="3" fill="#ffd23f"/>
</svg>
`;
}

const out = [
  ['icons/icon.svg',          build(512, 0.02, false, -70)],
  ['icons/icon-maskable.svg', build(512, 0.135, false, -70)],
  ['favicon.svg',             buildFavicon()]
];

fs.mkdirSync(path.join(root, 'icons'), { recursive: true });
out.forEach(([name, data]) => {
  fs.writeFileSync(path.join(root, name), data);
  console.log('записан', name, '(' + data.length + ' байт)');
});
