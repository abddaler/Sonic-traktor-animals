/* ==========================================================================
   things.js — предметы, кроме зверей: машинки, вкусняшки, мир вокруг.

   У каждого:
     art()  — картинка, SVG 200×210 (та же сетка, что у зверей)
     sfx    — имя звукового эффекта из js/audio.js
   Названия и падежи — в js/words.js.
   ========================================================================== */

var THINGS = (function () {

  var S = Art.S;
  var eyes = Art.eyes, blush = Art.blush, smile = Art.smile, shine = Art.shine;
  /* Та же рамка, что у зверей (248), чтобы в одном ряду карточек всё было
     одного масштаба. Предметы нарисованы в поле 210 и стоят на земле y≈198,
     поэтому опускаем их на 38 — тогда «земля» у всех на одной высоте. */
  var VB = '0 0 200 248';
  var DROP = 38;

  function wrap(inner) {
    return Art.svg(VB, '<g transform="translate(0 ' + DROP + ')">' + inner + '</g>');
  }

  /* Тень под предметом — «ставит» его на землю. */
  function shadow(cx, cy, rx) {
    return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + (rx * 0.17) +
           '" fill="#000" opacity=".15"/>';
  }

  /* Колесо: покрышка, диск, блик. */
  function wheel(cx, cy, r) {
    return '<g>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#3a3a44" stroke="' + S + '" stroke-width="4"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.46) + '" fill="#f4f1e8" stroke="' + S + '" stroke-width="3"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.17) + '" fill="#9aa0ab"/>' +
      '</g>';
  }

  /* Лицо на машинке: глазки на стекле + улыбка на бампере. */
  function carFace(x1, x2, y, r, mx, my, mw, mcol) {
    return eyes(x1, x2, y, r, 0) + smile(mx, my, mw, mw * 0.7, mcol || '#fff', 4.5);
  }

  /* =========================== МАШИНКИ ================================== */

  /* --------------------------- ТРАКТОР ---------------------------------- */
  function tractor() {
    var C = '#4fb84f', D = '#2f8f3a';
    return wrap(
      shadow(100, 196, 76) +
      /* корпус */
      '<rect x="26" y="104" width="86" height="54" rx="16" fill="' + C + '" stroke="' + S + '" stroke-width="4.5"/>' +
      /* кабина */
      '<rect x="96" y="56" width="74" height="86" rx="18" fill="' + C + '" stroke="' + S + '" stroke-width="4.5"/>' +
      '<rect x="106" y="66" width="54" height="44" rx="12" fill="#cdeeff" stroke="' + S + '" stroke-width="3.5"/>' +
      /* крыша-навес */
      '<rect x="88" y="38" width="92" height="18" rx="9" fill="#ffd34d" stroke="' + S + '" stroke-width="4"/>' +
      /* труба */
      '<rect x="54" y="68" width="16" height="40" rx="7" fill="#48505c" stroke="' + S + '" stroke-width="3.5"/>' +
      /* фара */
      '<circle cx="36" cy="120" r="10" fill="#fff0a8" stroke="' + S + '" stroke-width="3.5"/>' +
      carFace(120, 148, 88, 11, 60, 136, 14, '#1f6b28') +
      wheel(146, 162, 42) + wheel(52, 172, 28)
    );
  }

  /* -------------------------- ЭКСКАВАТОР -------------------------------- */
  function digger() {
    var C = '#ffc02e', D = '#e09a10';
    return wrap(
      shadow(100, 196, 74) +
      /* стрела и ковш */
      '<path d="M 112 112 L 54 60 L 28 76" fill="none" stroke="' + S + '" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M 112 112 L 54 60 L 28 76" fill="none" stroke="' + D + '" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M 10 68 q -6 28 16 34 q 20 4 26 -14 z" fill="#8f98a6" stroke="' + S + '" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M 12 100 l 6 8 M 24 104 l 5 8 M 36 102 l 5 8" stroke="' + S + '" stroke-width="4" stroke-linecap="round"/>' +
      /* корпус и кабина */
      '<rect x="66" y="104" width="112" height="46" rx="14" fill="' + C + '" stroke="' + S + '" stroke-width="4.5"/>' +
      '<rect x="112" y="52" width="62" height="60" rx="16" fill="' + C + '" stroke="' + S + '" stroke-width="4.5"/>' +
      '<rect x="122" y="62" width="42" height="34" rx="10" fill="#cdeeff" stroke="' + S + '" stroke-width="3.5"/>' +
      carFace(132, 154, 80, 10, 90, 130, 13, '#9c6c00') +
      /* гусеница */
      '<rect x="54" y="150" width="134" height="40" rx="20" fill="#4a505c" stroke="' + S + '" stroke-width="4.5"/>' +
      '<circle cx="78" cy="170" r="12" fill="#f4f1e8" stroke="' + S + '" stroke-width="3"/>' +
      '<circle cx="164" cy="170" r="12" fill="#f4f1e8" stroke="' + S + '" stroke-width="3"/>' +
      '<path d="M 100 152 v 36 M 120 152 v 36 M 140 152 v 36" stroke="' + S + '" stroke-width="3" opacity=".6"/>'
    );
  }

  /* --------------------------- ГРУЗОВИК --------------------------------- */
  function truck() {
    var C = '#4a9bf0', D = '#2a6fc0';
    return wrap(
      shadow(100, 196, 80) +
      /* кузов */
      '<rect x="18" y="86" width="102" height="76" rx="14" fill="#ffb648" stroke="' + S + '" stroke-width="4.5"/>' +
      '<path d="M 18 118 h 102 M 68 86 v 76" stroke="' + S + '" stroke-width="3.5" opacity=".5"/>' +
      /* кабина */
      '<path d="M 120 162 V 96 q 0 -12 12 -12 h 24 q 10 0 14 9 l 12 30 q 2 5 2 10 v 29 z" ' +
        'fill="' + C + '" stroke="' + S + '" stroke-width="4.5" stroke-linejoin="round"/>' +
      '<path d="M 132 96 h 22 q 6 0 8 6 l 9 22 h -39 z" fill="#cdeeff" stroke="' + S + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<circle cx="178" cy="146" r="8" fill="#fff0a8" stroke="' + S + '" stroke-width="3"/>' +
      carFace(140, 162, 112, 10, 152, 140, 13, '#1d5390') +
      wheel(52, 168, 26) + wheel(146, 168, 26)
    );
  }

  /* ------------------------ ПОЖАРНАЯ МАШИНА ----------------------------- */
  function fire() {
    var C = '#f04a3f', D = '#c5302a';
    return wrap(
      shadow(100, 196, 82) +
      /* лестница */
      '<g transform="rotate(-14 60 90)">' +
        '<rect x="14" y="78" width="92" height="20" rx="8" fill="#d8dde6" stroke="' + S + '" stroke-width="4"/>' +
        '<path d="M 32 78 v 20 M 50 78 v 20 M 68 78 v 20 M 86 78 v 20" stroke="' + S + '" stroke-width="3.5"/>' +
      '</g>' +
      /* корпус */
      '<rect x="16" y="104" width="168" height="58" rx="15" fill="' + C + '" stroke="' + S + '" stroke-width="4.5"/>' +
      '<rect x="24" y="118" width="46" height="26" rx="7" fill="' + D + '" stroke="' + S + '" stroke-width="3"/>' +
      /* кабина */
      '<rect x="118" y="74" width="66" height="48" rx="14" fill="' + C + '" stroke="' + S + '" stroke-width="4.5"/>' +
      '<rect x="128" y="84" width="46" height="26" rx="8" fill="#cdeeff" stroke="' + S + '" stroke-width="3.5"/>' +
      /* мигалка */
      '<rect x="134" y="60" width="34" height="16" rx="8" fill="#4a9bf0" stroke="' + S + '" stroke-width="3.5"/>' +
      carFace(138, 164, 100, 10, 150, 140, 14, '#fff') +
      wheel(54, 168, 26) + wheel(148, 168, 26)
    );
  }

  /* --------------------------- СКОРАЯ ----------------------------------- */
  function ambulance() {
    return wrap(
      shadow(100, 196, 80) +
      '<rect x="18" y="86" width="164" height="76" rx="18" fill="#fdfcf8" stroke="' + S + '" stroke-width="4.5"/>' +
      '<rect x="18" y="138" width="164" height="14" fill="#f04a3f" opacity=".85"/>' +
      /* крест */
      '<path d="M 56 100 h 16 v 12 h 12 v 16 h -12 v 12 h -16 v -12 h -12 v -16 h 12 z" ' +
        'fill="#f04a3f" stroke="' + S + '" stroke-width="3" stroke-linejoin="round"/>' +
      /* стекло */
      '<rect x="120" y="98" width="52" height="32" rx="10" fill="#cdeeff" stroke="' + S + '" stroke-width="3.5"/>' +
      /* мигалка */
      '<rect x="78" y="72" width="36" height="16" rx="8" fill="#4a9bf0" stroke="' + S + '" stroke-width="3.5"/>' +
      carFace(134, 158, 112, 10, 146, 142, 13, '#2a6fc0') +
      wheel(56, 168, 26) + wheel(146, 168, 26)
    );
  }

  /* -------------------------- АВТОБУС ----------------------------------- */
  function bus() {
    var C = '#ffc02e';
    return wrap(
      shadow(100, 196, 84) +
      '<rect x="12" y="72" width="176" height="92" rx="22" fill="' + C + '" stroke="' + S + '" stroke-width="4.5"/>' +
      '<rect x="12" y="140" width="176" height="12" fill="#e89f14" opacity=".7"/>' +
      /* окошки */
      '<rect x="26" y="86" width="40" height="36" rx="10" fill="#cdeeff" stroke="' + S + '" stroke-width="3.5"/>' +
      '<rect x="74" y="86" width="40" height="36" rx="10" fill="#cdeeff" stroke="' + S + '" stroke-width="3.5"/>' +
      '<rect x="128" y="86" width="48" height="36" rx="10" fill="#cdeeff" stroke="' + S + '" stroke-width="3.5"/>' +
      carFace(140, 166, 104, 10, 100, 148, 16, '#8a5f00') +
      '<circle cx="24" cy="132" r="8" fill="#fff0a8" stroke="' + S + '" stroke-width="3"/>' +
      '<circle cx="176" cy="132" r="8" fill="#fff0a8" stroke="' + S + '" stroke-width="3"/>' +
      wheel(54, 168, 26) + wheel(146, 168, 26)
    );
  }

  /* --------------------------- ПОЕЗД ------------------------------------ */
  function train() {
    var C = '#4a9bf0', D = '#2a6fc0';
    return wrap(
      shadow(100, 196, 80) +
      /* труба и дымок */
      '<rect x="42" y="66" width="26" height="34" rx="8" fill="#48505c" stroke="' + S + '" stroke-width="4"/>' +
      '<rect x="34" y="58" width="42" height="14" rx="7" fill="#5c6472" stroke="' + S + '" stroke-width="3.5"/>' +
      '<circle cx="48" cy="34" r="11" fill="#fff" opacity=".8"/>' +
      '<circle cx="70" cy="22" r="8" fill="#fff" opacity=".6"/>' +
      /* котёл */
      '<rect x="22" y="100" width="94" height="58" rx="22" fill="' + C + '" stroke="' + S + '" stroke-width="4.5"/>' +
      '<circle cx="30" cy="129" r="14" fill="#ffd34d" stroke="' + S + '" stroke-width="3.5"/>' +
      /* будка */
      '<rect x="112" y="74" width="68" height="84" rx="16" fill="' + C + '" stroke="' + S + '" stroke-width="4.5"/>' +
      '<rect x="124" y="86" width="44" height="34" rx="10" fill="#cdeeff" stroke="' + S + '" stroke-width="3.5"/>' +
      '<rect x="104" y="60" width="86" height="16" rx="8" fill="#f04a3f" stroke="' + S + '" stroke-width="4"/>' +
      carFace(136, 160, 110, 10, 70, 134, 16, '#1d5390') +
      wheel(60, 170, 24) + wheel(118, 174, 20) + wheel(164, 174, 20)
    );
  }

  /* -------------------------- САМОЛЁТ ----------------------------------- */
  function plane() {
    var C = '#fdfcf8', D = '#4a9bf0';
    return wrap(
      shadow(100, 196, 58) +
      /* хвост */
      '<path d="M 24 128 L 10 74 L 44 100 Z" fill="' + D + '" stroke="' + S + '" stroke-width="4" stroke-linejoin="round"/>' +
      /* нижнее крыло */
      '<path d="M 92 136 L 58 180 L 120 164 Z" fill="' + D + '" stroke="' + S + '" stroke-width="4" stroke-linejoin="round"/>' +
      /* фюзеляж */
      '<path d="M 20 126 q 40 -34 112 -30 q 44 2 48 28 q -4 26 -48 28 q -72 4 -112 -26 z" ' +
        'fill="' + C + '" stroke="' + S + '" stroke-width="4.5" stroke-linejoin="round"/>' +
      '<path d="M 24 124 h 150" stroke="' + D + '" stroke-width="7" opacity=".5"/>' +
      /* иллюминаторы */
      '<circle cx="74" cy="112" r="9" fill="#cdeeff" stroke="' + S + '" stroke-width="3"/>' +
      '<circle cx="102" cy="110" r="9" fill="#cdeeff" stroke="' + S + '" stroke-width="3"/>' +
      /* верхнее крыло */
      '<path d="M 96 102 L 76 56 L 134 84 Z" fill="' + D + '" stroke="' + S + '" stroke-width="4" stroke-linejoin="round"/>' +
      /* нос и лицо */
      '<path d="M 150 100 q 26 4 28 24 q -2 20 -28 24 z" fill="#ffd34d" stroke="' + S + '" stroke-width="4" stroke-linejoin="round"/>' +
      /* лицо держим на белом фюзеляже: если сдвинуть вправо, глаза
         наезжают на жёлтый нос и читаются как рыбьи */
      eyes(124, 148, 114, 10, 0) +
      smile(136, 136, 12, 9, '#2a6fc0', 4)
    );
  }

  /* -------------------------- КОРАБЛИК ---------------------------------- */
  function boat() {
    var C = '#f04a3f';
    return wrap(
      /* волны */
      '<path d="M 0 176 q 22 -14 44 0 q 22 14 44 0 q 22 -14 44 0 q 22 14 44 0 v 34 H 0 z" fill="#5fc0ef" stroke="' + S + '" stroke-width="4"/>' +
      '<path d="M 0 192 q 22 -12 44 0 q 22 12 44 0 q 22 -12 44 0 q 22 12 44 0" fill="none" stroke="#fff" stroke-width="4" opacity=".6"/>' +
      /* мачта и парус */
      '<rect x="96" y="30" width="9" height="108" rx="4" fill="#b4793f" stroke="' + S + '" stroke-width="3.5"/>' +
      '<path d="M 96 36 L 36 124 L 96 124 Z" fill="#fdfcf8" stroke="' + S + '" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M 105 48 L 160 124 L 105 124 Z" fill="#ffd34d" stroke="' + S + '" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M 100 20 l 20 8 l -20 8 z" fill="' + C + '" stroke="' + S + '" stroke-width="3" stroke-linejoin="round"/>' +
      /* корпус */
      '<path d="M 22 136 h 156 q -14 44 -78 44 q -64 0 -78 -44 z" fill="' + C + '" stroke="' + S + '" stroke-width="4.5" stroke-linejoin="round"/>' +
      '<path d="M 28 150 h 144" stroke="#fdfcf8" stroke-width="7" opacity=".8"/>' +
      eyes(78, 122, 162, 9, 0)
    );
  }

  /* --------------------------- РАКЕТА ----------------------------------- */
  function rocket() {
    var C = '#fdfcf8', R = '#f04a3f';
    return wrap(
      /* огонь */
      '<path d="M 100 196 q -22 -8 -20 -30 q 8 8 12 2 q 2 -14 8 -20 q 6 6 8 20 q 4 6 12 -2 q 2 22 -20 30 z" ' +
        'fill="#ffb648" stroke="' + S + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M 100 184 q -9 -5 -8 -16 q 4 4 8 -8 q 4 12 8 8 q 1 11 -8 16 z" fill="#ffe36b"/>' +
      /* крылья */
      '<path d="M 62 110 q -32 24 -26 54 q 16 -6 28 -20 z" fill="' + R + '" stroke="' + S + '" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M 138 110 q 32 24 26 54 q -16 -6 -28 -20 z" fill="' + R + '" stroke="' + S + '" stroke-width="4" stroke-linejoin="round"/>' +
      /* корпус */
      '<path d="M 100 12 q 40 36 40 92 v 48 q 0 14 -14 14 h -52 q -14 0 -14 -14 v -48 q 0 -56 40 -92 z" ' +
        'fill="' + C + '" stroke="' + S + '" stroke-width="4.5" stroke-linejoin="round"/>' +
      '<path d="M 100 12 q 20 18 30 50 h -60 q 10 -32 30 -50 z" fill="' + R + '" stroke="' + S + '" stroke-width="4" stroke-linejoin="round"/>' +
      '<circle cx="100" cy="104" r="24" fill="#cdeeff" stroke="' + S + '" stroke-width="4"/>' +
      eyes(91, 109, 101, 8, 0) +
      smile(100, 116, 9, 7, '#2a6fc0', 3.5) +
      '<path d="M 76 148 h 48" stroke="' + R + '" stroke-width="8" opacity=".8"/>'
    );
  }

  /* -------------------------- ВЕРТОЛЁТ ---------------------------------- */
  function heli() {
    var C = '#ffc02e';
    return wrap(
      shadow(100, 198, 56) +
      /* верхний винт */
      '<rect x="92" y="22" width="14" height="24" rx="6" fill="#48505c" stroke="' + S + '" stroke-width="3.5"/>' +
      '<rect x="14" y="16" width="170" height="11" rx="5.5" fill="#5c6472" stroke="' + S + '" stroke-width="3.5"/>' +
      /* хвост */
      '<path d="M 112 118 h 68 q 8 0 8 8 v 10 q 0 8 -8 8 h -68 z" fill="' + C + '" stroke="' + S + '" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M 172 100 l 18 0 l -8 48 l -14 0 z" fill="#f04a3f" stroke="' + S + '" stroke-width="4" stroke-linejoin="round"/>' +
      /* кабина */
      '<ellipse cx="78" cy="122" rx="64" ry="50" fill="' + C + '" stroke="' + S + '" stroke-width="4.5"/>' +
      '<path d="M 44 100 q 26 -16 50 2 q -4 34 -48 30 q -8 -18 -2 -32 z" fill="#cdeeff" stroke="' + S + '" stroke-width="3.5"/>' +
      eyes(58, 86, 116, 11, 0) +
      smile(72, 146, 14, 10, '#8a5f00', 4) +
      /* полозья */
      '<path d="M 34 174 h 100 M 52 164 v 10 M 116 164 v 10" stroke="' + S + '" stroke-width="6" stroke-linecap="round" fill="none"/>'
    );
  }

  /* ------------------------- МУСОРОВОЗ ---------------------------------- */
  function garbage() {
    var C = '#4fb84f', D = '#2f8f3a';
    return wrap(
      shadow(100, 196, 80) +
      /* бак */
      '<rect x="18" y="78" width="96" height="84" rx="14" fill="' + C + '" stroke="' + S + '" stroke-width="4.5"/>' +
      '<rect x="12" y="66" width="108" height="18" rx="9" fill="' + D + '" stroke="' + S + '" stroke-width="4"/>' +
      '<path d="M 40 96 v 56 M 66 96 v 56 M 92 96 v 56" stroke="' + D + '" stroke-width="4" opacity=".7"/>' +
      /* знак «перерабатывай» */
      '<path d="M 66 112 l 10 18 h -20 z" fill="#fdfcf8" opacity=".9"/>' +
      /* кабина */
      '<path d="M 114 162 V 98 q 0 -12 12 -12 h 28 q 10 0 14 9 l 12 28 q 2 5 2 10 v 29 z" ' +
        'fill="#cde85c" stroke="' + S + '" stroke-width="4.5" stroke-linejoin="round"/>' +
      '<path d="M 126 98 h 26 q 6 0 8 6 l 8 20 h -42 z" fill="#cdeeff" stroke="' + S + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      carFace(134, 158, 112, 10, 146, 140, 13, '#5e7d00') +
      wheel(52, 168, 26) + wheel(146, 168, 26)
    );
  }

  /* =========================== ВКУСНЯШКИ ================================ */

  function leaf(x, y, rot) {
    return '<path d="M ' + x + ' ' + y + ' q 22 -16 40 2 q -22 14 -40 -2 z" fill="#5fb84a" stroke="' + S +
           '" stroke-width="3.5" stroke-linejoin="round" transform="rotate(' + rot + ' ' + x + ' ' + y + ')"/>';
  }

  function stalk(x, y, h) {
    return '<path d="M ' + x + ' ' + y + ' q 4 -' + h + ' 12 -' + (h + 6) + '" fill="none" stroke="#8a5a32" stroke-width="8" stroke-linecap="round"/>';
  }

  function tinyFace(cx, cy, r, mcol) {
    return eyes(cx - 16, cx + 16, cy, r || 9, 0) +
           smile(cx, cy + 16, 11, 8, mcol || S, 3.5) +
           blush(cx - 30, cx + 30, cy + 16, 10, 7);
  }

  function apple() {
    return wrap(
      shadow(100, 198, 54) +
      stalk(100, 56, 18) + leaf(104, 44, -14) +
      '<path d="M 100 64 q -26 -14 -48 6 q -22 20 -14 62 q 8 42 36 46 q 14 2 26 -8 q 12 10 26 8 q 28 -4 36 -46 q 8 -42 -14 -62 q -22 -20 -48 -6 z" ' +
        'fill="#f0463c" stroke="' + S + '" stroke-width="4.5" stroke-linejoin="round"/>' +
      shine(70, 104, 16, 10, -35) +
      tinyFace(100, 130, 10, '#9c1f18')
    );
  }

  function banana() {
    return wrap(
      shadow(100, 198, 60) +
      '<path d="M 36 54 q -10 70 36 104 q 44 32 94 14 q -16 -10 -26 -26 q 26 -2 36 -14 q -58 10 -92 -22 q -32 -30 -22 -58 z" ' +
        'fill="#ffd93d" stroke="' + S + '" stroke-width="4.5" stroke-linejoin="round"/>' +
      '<path d="M 50 68 q -4 54 34 82 q 34 26 72 18" fill="none" stroke="#e8b400" stroke-width="5" opacity=".7" stroke-linecap="round"/>' +
      '<path d="M 36 54 q -8 -16 6 -22 q 14 -4 16 14 z" fill="#8a6b2f" stroke="' + S + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      eyes(84, 114, 118, 10, 0) +
      smile(100, 140, 12, 9, '#b08500', 4)
    );
  }

  function carrot() {
    return wrap(
      shadow(100, 198, 46) +
      /* ботва */
      '<path d="M 100 70 q -8 -40 -34 -50 q 2 30 18 50 z" fill="#4fae3c" stroke="' + S + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M 100 70 q 8 -40 34 -50 q -2 30 -18 50 z" fill="#4fae3c" stroke="' + S + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M 100 68 q 0 -42 0 -52 q 16 24 10 52 z" fill="#5fc44a" stroke="' + S + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      /* корнеплод */
      '<path d="M 62 72 h 76 q 8 0 6 10 l -38 110 q -6 12 -12 0 l -38 -110 q -2 -10 6 -10 z" ' +
        'fill="#ff8f2e" stroke="' + S + '" stroke-width="4.5" stroke-linejoin="round"/>' +
      '<path d="M 76 104 h 48 M 82 128 h 36 M 88 152 h 24" stroke="#d96e14" stroke-width="4" stroke-linecap="round" opacity=".8"/>' +
      eyes(86, 114, 96, 10, 0) +
      smile(100, 118, 11, 8, '#a84f08', 3.5)
    );
  }

  function tomato() {
    return wrap(
      shadow(100, 198, 58) +
      '<circle cx="100" cy="128" r="66" fill="#f0463c" stroke="' + S + '" stroke-width="4.5"/>' +
      shine(72, 102, 18, 11, -35) +
      /* чашелистик */
      '<path d="M 100 62 l 0 0 M 100 70 q -30 -16 -40 -26 q 22 2 32 10 q -4 -18 8 -26 q 12 8 8 26 q 10 -8 32 -10 q -10 10 -40 26 z" ' +
        'fill="#4fae3c" stroke="' + S + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      tinyFace(100, 132, 10, '#9c1f18')
    );
  }

  function melon() {
    return wrap(
      shadow(100, 198, 60) +
      '<circle cx="100" cy="124" r="70" fill="#3f9e3a" stroke="' + S + '" stroke-width="4.5"/>' +
      '<path d="M 60 66 q 14 58 0 116 M 100 54 q 12 70 0 140 M 140 66 q -14 58 0 116" ' +
        'fill="none" stroke="#1f6b28" stroke-width="9" stroke-linecap="round" opacity=".85"/>' +
      shine(70, 96, 17, 11, -35) +
      tinyFace(100, 128, 10, '#114a16')
    );
  }

  function berry() {
    var seeds = '', i, j;
    for (i = 0; i < 4; i++) for (j = 0; j < 3; j++) {
      seeds += '<ellipse cx="' + (72 + j * 28 + (i % 2) * 14) + '" cy="' + (112 + i * 20) +
               '" rx="3.4" ry="4.6" fill="#ffe36b"/>';
    }
    return wrap(
      shadow(100, 198, 50) +
      /* листики */
      '<path d="M 100 66 q -34 -10 -44 -22 q 26 -4 40 6 q -8 -20 2 -30 q 10 10 4 30 q 14 -10 40 -6 q -10 12 -44 22 z" ' +
        'fill="#4fae3c" stroke="' + S + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M 100 72 q -56 2 -56 52 q 0 56 56 70 q 56 -14 56 -70 q 0 -50 -56 -52 z" ' +
        'fill="#f0463c" stroke="' + S + '" stroke-width="4.5" stroke-linejoin="round"/>' +
      seeds + shine(74, 104, 14, 9, -35) +
      eyes(84, 116, 128, 10, 0) +
      smile(100, 152, 11, 8, '#9c1f18', 3.5)
    );
  }

  function pear() {
    return wrap(
      shadow(100, 198, 50) +
      stalk(100, 46, 16) + leaf(106, 36, -20) +
      '<path d="M 100 56 q -22 0 -24 28 q -2 18 -14 32 q -16 20 -16 44 q 0 40 54 40 q 54 0 54 -40 q 0 -24 -16 -44 q -12 -14 -14 -32 q -2 -28 -24 -28 z" ' +
        'fill="#c8d94a" stroke="' + S + '" stroke-width="4.5" stroke-linejoin="round"/>' +
      shine(74, 128, 14, 10, -35) +
      tinyFace(100, 142, 10, '#78882a')
    );
  }

  function grapes() {
    var b = '', rows = [[100, 96], [78, 122], [122, 122], [56, 148], [100, 148], [144, 148], [78, 174], [122, 174]], i;
    for (i = 0; i < rows.length; i++) {
      b += '<circle cx="' + rows[i][0] + '" cy="' + rows[i][1] + '" r="23" fill="#9b6fd6" stroke="' + S + '" stroke-width="4"/>';
    }
    return wrap(
      shadow(100, 200, 56) +
      '<path d="M 100 72 q 4 -22 24 -30" fill="none" stroke="#8a5a32" stroke-width="8" stroke-linecap="round"/>' +
      leaf(118, 40, -18) + b +
      '<circle cx="92" cy="90" r="7" fill="#fff" opacity=".45"/>' +
      eyes(86, 114, 146, 9, 0) +
      smile(100, 168, 10, 8, '#5c3b85', 3.5)
    );
  }

  function lemon() {
    return wrap(
      shadow(100, 198, 54) +
      leaf(118, 68, -24) +
      '<ellipse cx="100" cy="130" rx="68" ry="52" fill="#ffd93d" stroke="' + S + '" stroke-width="4.5"/>' +
      '<path d="M 32 130 q -12 0 -14 -6 q 8 -4 14 -2 z" fill="#ffd93d" stroke="' + S + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M 168 130 q 12 0 14 -6 q -8 -4 -14 -2 z" fill="#ffd93d" stroke="' + S + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      shine(74, 110, 16, 9, -30) +
      tinyFace(100, 132, 10, '#b08500')
    );
  }

  function cucumber() {
    var bump = '', i;
    for (i = 0; i < 5; i++) {
      bump += '<circle cx="' + (76 + i * 12) + '" cy="' + (106 + i * 14) + '" r="4" fill="#2f7a2c" opacity=".7"/>';
    }
    return wrap(
      shadow(100, 198, 46) +
      '<path d="M 62 58 q 30 -10 44 8 q 22 26 22 70 q 0 52 -28 60 q -28 8 -40 -16 q -14 -30 -10 -72 q 4 -42 12 -50 z" ' +
        'fill="#4fae3c" stroke="' + S + '" stroke-width="4.5" stroke-linejoin="round"/>' +
      '<path d="M 76 74 q 22 24 24 68 q 2 40 -8 52" fill="none" stroke="#3b8a2c" stroke-width="5" opacity=".6"/>' +
      bump +
      '<path d="M 72 56 q -4 -16 8 -18 q 10 -2 12 14 z" fill="#ffd93d" stroke="' + S + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      eyes(82, 110, 118, 10, 0) +
      smile(98, 142, 11, 8, '#2f7a2c', 3.5)
    );
  }

  function icecream() {
    return wrap(
      shadow(100, 200, 42) +
      /* рожок */
      '<path d="M 62 120 h 76 l -30 76 q -8 14 -16 0 z" fill="#e0a860" stroke="' + S + '" stroke-width="4.5" stroke-linejoin="round"/>' +
      '<path d="M 74 142 l 48 0 M 82 162 l 32 0" stroke="#b4793f" stroke-width="4" stroke-linecap="round"/>' +
      /* шарики */
      '<circle cx="74" cy="104" r="30" fill="#ffb3c7" stroke="' + S + '" stroke-width="4"/>' +
      '<circle cx="126" cy="104" r="30" fill="#b3e5c0" stroke="' + S + '" stroke-width="4"/>' +
      '<circle cx="100" cy="68" r="32" fill="#fff0c2" stroke="' + S + '" stroke-width="4"/>' +
      /* вишенка */
      '<path d="M 100 36 q 4 -14 16 -18" fill="none" stroke="#4fae3c" stroke-width="4" stroke-linecap="round"/>' +
      '<circle cx="100" cy="40" r="10" fill="#f0463c" stroke="' + S + '" stroke-width="3.5"/>' +
      eyes(88, 112, 70, 9, 0) +
      smile(100, 84, 10, 8, '#c58a00', 3.5)
    );
  }

  function cake() {
    return wrap(
      shadow(100, 200, 62) +
      /* свечка */
      '<rect x="94" y="46" width="12" height="28" rx="5" fill="#ff8fb3" stroke="' + S + '" stroke-width="3"/>' +
      '<path d="M 100 24 q 10 12 0 20 q -10 -8 0 -20 z" fill="#ffc02e" stroke="' + S + '" stroke-width="3" stroke-linejoin="round"/>' +
      /* верх с глазурью */
      '<rect x="30" y="74" width="140" height="40" rx="14" fill="#fff0c2" stroke="' + S + '" stroke-width="4.5"/>' +
      '<path d="M 30 92 q 18 18 34 0 q 18 18 36 0 q 18 18 36 0 q 16 18 34 0 v 22 H 30 z" ' +
        'fill="#f0607a" stroke="' + S + '" stroke-width="4" stroke-linejoin="round"/>' +
      /* ярусы */
      '<rect x="22" y="112" width="156" height="36" rx="12" fill="#ffd9a0" stroke="' + S + '" stroke-width="4.5"/>' +
      '<rect x="30" y="146" width="140" height="36" rx="12" fill="#e0a860" stroke="' + S + '" stroke-width="4.5"/>' +
      /* ягодки */
      '<circle cx="54" cy="84" r="8" fill="#f0463c" stroke="' + S + '" stroke-width="3"/>' +
      '<circle cx="146" cy="84" r="8" fill="#9b6fd6" stroke="' + S + '" stroke-width="3"/>' +
      eyes(84, 116, 128, 10, 0) +
      smile(100, 158, 12, 9, '#8a5a32', 4)
    );
  }

  /* ========================== МИР ВОКРУГ ================================ */

  function sunny() {
    var rays = '', i, a;
    for (i = 0; i < 12; i++) {
      a = i * Math.PI / 6;
      rays += '<line x1="' + (100 + Math.cos(a) * 62).toFixed(1) + '" y1="' + (110 + Math.sin(a) * 62).toFixed(1) +
              '" x2="' + (100 + Math.cos(a) * 88).toFixed(1) + '" y2="' + (110 + Math.sin(a) * 88).toFixed(1) +
              '" stroke="#ffc02e" stroke-width="11" stroke-linecap="round"/>';
    }
    return wrap(rays +
      '<circle cx="100" cy="110" r="58" fill="#ffd93d" stroke="' + S + '" stroke-width="4.5"/>' +
      eyes(82, 118, 102, 12, 0) +
      smile(100, 128, 16, 12, '#d98f14', 4.5) +
      blush(66, 134, 124, 12, 8, '#ff8f6b'));
  }

  function cloudy() {
    return wrap(
      '<g fill="#dfeaf5" stroke="' + S + '" stroke-width="4.5" stroke-linejoin="round">' +
      '<path d="M 44 142 q -26 0 -26 -24 q 0 -22 24 -24 q 2 -34 36 -34 q 24 0 34 20 q 30 -6 38 22 q 24 2 24 22 q 0 18 -24 18 z"/>' +
      '</g>' +
      /* дождик */
      '<path d="M 56 152 l -6 26 M 90 156 l -6 28 M 124 152 l -6 26 M 152 148 l -6 22" ' +
        'stroke="#4aa6e0" stroke-width="8" stroke-linecap="round"/>' +
      eyes(80, 116, 112, 11, 0) +
      smile(98, 124, 13, 10, '#8a97a6', 4));
  }

  function starry() {
    return wrap(
      '<path d="' + Art.starPath(100, 110, 84, 38) + '" fill="#ffd93d" stroke="' + S + '" stroke-width="4.5" stroke-linejoin="round"/>' +
      eyes(84, 116, 102, 12, 0) +
      smile(100, 126, 14, 11, '#d98f14', 4.5) +
      blush(68, 132, 122, 11, 8, '#ff8f6b'));
  }

  function rainbow() {
    var cols = ['#f0463c', '#ff9d3b', '#ffd93d', '#5fb84a', '#4aa6e0', '#9b6fd6'], s = '', i;
    for (i = 0; i < cols.length; i++) {
      var r = 88 - i * 13;
      s += '<path d="M ' + (100 - r) + ' 164 a ' + r + ' ' + r + ' 0 0 1 ' + (r * 2) + ' 0" ' +
           'fill="none" stroke="' + cols[i] + '" stroke-width="13"/>';
    }
    return wrap(s +
      '<path d="M 12 164 a 88 88 0 0 1 176 0" fill="none" stroke="' + S + '" stroke-width="4"/>' +
      '<path d="M 90 164 a 10 10 0 0 1 20 0" fill="none" stroke="' + S + '" stroke-width="4"/>' +
      '<g>' +
      '<ellipse cx="34" cy="172" rx="30" ry="20" fill="#fff" stroke="' + S + '" stroke-width="4"/>' +
      '<ellipse cx="166" cy="172" rx="30" ry="20" fill="#fff" stroke="' + S + '" stroke-width="4"/>' +
      '</g>');
  }

  function flowerBig() {
    var p = '', i, a;
    for (i = 0; i < 7; i++) {
      a = i * Math.PI * 2 / 7 - Math.PI / 2;
      p += '<ellipse cx="' + (100 + Math.cos(a) * 42).toFixed(1) + '" cy="' + (84 + Math.sin(a) * 42).toFixed(1) +
           '" rx="24" ry="22" fill="#ff6f91" stroke="' + S + '" stroke-width="4" ' +
           'transform="rotate(' + (i * 360 / 7) + ' ' + (100 + Math.cos(a) * 42).toFixed(1) + ' ' + (84 + Math.sin(a) * 42).toFixed(1) + ')"/>';
    }
    return wrap(
      '<path d="M 100 120 q -4 40 2 82" fill="none" stroke="#4fae3c" stroke-width="11" stroke-linecap="round"/>' +
      leaf(104, 158, 16) +
      '<path d="M 96 146 q -24 -4 -34 -18 q 20 -8 34 4 z" fill="#5fb84a" stroke="' + S + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      p +
      '<circle cx="100" cy="84" r="30" fill="#ffd93d" stroke="' + S + '" stroke-width="4"/>' +
      eyes(90, 110, 80, 8, 0) +
      smile(100, 94, 9, 7, '#d98f14', 3.5));
  }

  function firtree() {
    return wrap(
      shadow(100, 200, 50) +
      '<rect x="88" y="168" width="24" height="30" rx="8" fill="#b4793f" stroke="' + S + '" stroke-width="4"/>' +
      '<path d="M 100 16 L 148 76 H 52 Z" fill="#3f9e3a" stroke="' + S + '" stroke-width="4.5" stroke-linejoin="round"/>' +
      '<path d="M 100 56 L 160 124 H 40 Z" fill="#4fae3c" stroke="' + S + '" stroke-width="4.5" stroke-linejoin="round"/>' +
      '<path d="M 100 100 L 172 172 H 28 Z" fill="#5fb84a" stroke="' + S + '" stroke-width="4.5" stroke-linejoin="round"/>' +
      Art.star(100, 20, 18, '#ffd93d') +
      '<circle cx="74" cy="110" r="9" fill="#f0463c" stroke="' + S + '" stroke-width="3"/>' +
      '<circle cx="128" cy="150" r="9" fill="#4aa6e0" stroke="' + S + '" stroke-width="3"/>' +
      '<circle cx="86" cy="156" r="9" fill="#ffd93d" stroke="' + S + '" stroke-width="3"/>' +
      eyes(88, 116, 136, 9, 0));
  }

  function mushroom() {
    return wrap(
      shadow(100, 198, 46) +
      '<path d="M 76 130 q -6 50 4 60 q 20 8 40 0 q 10 -10 4 -60 z" fill="#fff0db" stroke="' + S + '" stroke-width="4.5" stroke-linejoin="round"/>' +
      '<path d="M 100 44 q -62 0 -74 62 q -2 14 14 14 h 120 q 16 0 14 -14 q -12 -62 -74 -62 z" ' +
        'fill="#f0463c" stroke="' + S + '" stroke-width="4.5" stroke-linejoin="round"/>' +
      '<circle cx="64" cy="94" r="12" fill="#fff0db" stroke="' + S + '" stroke-width="3"/>' +
      '<circle cx="132" cy="90" r="14" fill="#fff0db" stroke="' + S + '" stroke-width="3"/>' +
      '<circle cx="100" cy="66" r="10" fill="#fff0db" stroke="' + S + '" stroke-width="3"/>' +
      eyes(86, 114, 152, 10, 0) +
      smile(100, 170, 10, 8, '#c08b5c', 3.5));
  }

  function ball() {
    /* Дольки обязаны быть с дугами по обоим краям. Прямая линия посередине
       превращает мяч в флаг — именно так и выглядел первый вариант. */
    return wrap(
      shadow(100, 198, 56) +
      '<circle cx="100" cy="124" r="68" fill="#ffd93d" stroke="' + S + '" stroke-width="4.5"/>' +
      '<path d="M 100 56 A 68 68 0 0 0 100 192 A 40 68 0 0 1 100 56 Z" fill="#f0463c"/>' +
      '<path d="M 100 56 A 68 68 0 0 1 100 192 A 40 68 0 0 0 100 56 Z" fill="#4aa6e0"/>' +
      '<ellipse cx="100" cy="124" rx="40" ry="68" fill="none" stroke="' + S + '" stroke-width="3.5" opacity=".7"/>' +
      '<circle cx="100" cy="124" r="68" fill="none" stroke="' + S + '" stroke-width="4.5"/>' +
      shine(78, 94, 14, 9, -35) +
      eyes(86, 114, 118, 10, 0) +
      smile(100, 148, 12, 9, '#c58a00', 4));
  }

  function balloon() {
    return wrap(
      '<path d="M 100 160 q 12 24 -4 44" fill="none" stroke="' + S + '" stroke-width="3.5" stroke-linecap="round"/>' +
      '<path d="M 100 148 q -56 -6 -56 -52 q 0 -52 56 -52 q 56 0 56 52 q 0 46 -56 52 z" ' +
        'fill="#f0607a" stroke="' + S + '" stroke-width="4.5" stroke-linejoin="round"/>' +
      '<path d="M 92 150 h 16 l -4 14 h -8 z" fill="#f0607a" stroke="' + S + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      shine(76, 72, 16, 11, -35) +
      eyes(84, 116, 94, 11, 0) +
      smile(100, 116, 12, 9, '#a8314a', 4) +
      blush(68, 132, 112, 11, 8));
  }

  function homeSmall() {
    return wrap(
      shadow(100, 198, 66) +
      '<rect x="40" y="104" width="120" height="90" rx="12" fill="#ffd9a0" stroke="' + S + '" stroke-width="4.5"/>' +
      '<path d="M 100 36 L 178 104 H 22 Z" fill="#f0463c" stroke="' + S + '" stroke-width="4.5" stroke-linejoin="round"/>' +
      '<rect x="84" y="142" width="36" height="52" rx="10" fill="#4aa6e0" stroke="' + S + '" stroke-width="4"/>' +
      '<circle cx="112" cy="168" r="5" fill="#ffd93d" stroke="' + S + '" stroke-width="2.5"/>' +
      '<rect x="48" y="120" width="28" height="28" rx="8" fill="#cdeeff" stroke="' + S + '" stroke-width="3.5"/>' +
      '<rect x="124" y="120" width="28" height="28" rx="8" fill="#cdeeff" stroke="' + S + '" stroke-width="3.5"/>' +
      '<rect x="136" y="48" width="22" height="34" rx="8" fill="#e8513f" stroke="' + S + '" stroke-width="4"/>' +
      '<circle cx="147" cy="30" r="10" fill="#fff" opacity=".8"/>' +
      eyes(62, 138, 134, 8, 0));
  }

  /* --------------------------------------------------------------------- */

  return {
    /* машинки */
    tractor: tractor, digger: digger, truck: truck, fire: fire,
    ambulance: ambulance, bus: bus, train: train, plane: plane,
    boat: boat, rocket: rocket, heli: heli, garbage: garbage,
    /* вкусняшки */
    apple: apple, banana: banana, carrot: carrot, tomato: tomato,
    melon: melon, berry: berry, pear: pear, grapes: grapes,
    lemon: lemon, cucumber: cucumber, icecream: icecream, cake: cake,
    /* мир вокруг */
    sunny: sunny, cloudy: cloudy, starry: starry, rainbow: rainbow,
    flowerBig: flowerBig, firtree: firtree, mushroom: mushroom,
    ball: ball, balloon: balloon, homeSmall: homeSmall
  };
})();

if (typeof module !== 'undefined' && module.exports) { module.exports = THINGS; }
