/* ==========================================================================
   art.js — общие детальки для рисования и декорации сцены.
   Вся графика игры рисуется кодом (SVG), внешних картинок нет совсем.

   Здесь лежит то, что нужно всем: глаза, улыбка, щёчки, а также домик,
   дверь, маскот Тёпа и мелкий декор сцены.
   Сами предметы (звери, машинки, еда) — в animals.js и things.js.
   ========================================================================== */

var Art = (function () {

  var S = '#3a2f2a';        /* цвет контуров */
  var W = 4;                /* толщина контуров */

  function svg(vb, inner, cls) {
    return '<svg viewBox="' + vb + '" xmlns="http://www.w3.org/2000/svg"' +
           (cls ? ' class="' + cls + '"' : '') + '>' + inner + '</svg>';
  }

  /* ------------------------- общие детальки ----------------------------- */

  /* Глаз: белок + зрачок + блик. dir — куда смотрит зрачок (-1..1). */
  function eye(x, y, r, dir) {
    dir = dir || 0;
    var px = x + r * 0.22 * dir;
    return '<g>' +
      '<ellipse cx="' + x + '" cy="' + y + '" rx="' + r + '" ry="' + (r * 1.06) + '" fill="#fff" stroke="' + S + '" stroke-width="3"/>' +
      '<circle cx="' + px + '" cy="' + (y + r * 0.08) + '" r="' + (r * 0.55) + '" fill="#2b2430"/>' +
      '<circle cx="' + (px - r * 0.2) + '" cy="' + (y - r * 0.28) + '" r="' + (r * 0.2) + '" fill="#fff"/>' +
      '</g>';
  }

  function eyes(x1, x2, y, r, dir) {
    return eye(x1, y, r, dir) + eye(x2, y, r, dir);
  }

  /* Румяные щёчки. */
  function blush(x1, x2, y, rx, ry, color) {
    color = color || '#ff9ab0';
    var e = function (x) {
      return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry +
             '" fill="' + color + '" opacity=".55"/>';
    };
    return e(x1) + e(x2);
  }

  /* Улыбка. */
  function smile(x, y, w, h, color, width) {
    return '<path d="M ' + (x - w) + ' ' + y + ' Q ' + x + ' ' + (y + h) + ' ' + (x + w) + ' ' + y +
           '" fill="none" stroke="' + (color || S) + '" stroke-width="' + (width || 4) +
           '" stroke-linecap="round"/>';
  }

  function whiskers(x, y, dir, len) {
    var s = '';
    for (var i = -1; i <= 1; i++) {
      var y1 = y + i * 9;
      var y2 = y + i * 15;
      s += '<line x1="' + x + '" y1="' + y1 + '" x2="' + (x + dir * len) + '" y2="' + y2 +
           '" stroke="' + S + '" stroke-width="2.6" stroke-linecap="round" opacity=".85"/>';
    }
    return s;
  }

  /* Блик на круглом боку — делает предмет «объёмным». */
  function shine(x, y, rx, ry, rot) {
    return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry +
           '" fill="#fff" opacity=".4" transform="rotate(' + (rot || -25) + ' ' + x + ' ' + y + ')"/>';
  }

  /* Звезда: используется в награде и в подсказке. */
  function starPath(cx, cy, r, inner) {
    inner = inner || r * 0.45;
    var d = '', i, a, rr;
    for (i = 0; i < 10; i++) {
      a = -Math.PI / 2 + i * Math.PI / 5;
      rr = (i % 2 === 0) ? r : inner;
      d += (i ? ' L ' : 'M ') + (cx + Math.cos(a) * rr).toFixed(1) + ' ' + (cy + Math.sin(a) * rr).toFixed(1);
    }
    return d + ' Z';
  }

  function star(cx, cy, r, fill) {
    return '<path d="' + starPath(cx, cy, r) + '" fill="' + (fill || '#ffd34d') +
           '" stroke="' + S + '" stroke-width="3" stroke-linejoin="round"/>';
  }

  /* ============================== ДОМИК ==================================
     Главная декорация: яркий домик, из двери которого выходят гости.
     Нарисован без двери — дверь это отдельный слой, она открывается.
     Система координат 300×260, земля на y=250.
     ====================================================================== */

  function house(uid) {
    uid = uid || 'h';
    return svg('0 0 300 260',
      '<defs>' +
        '<linearGradient id="wall' + uid + '" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0" stop-color="#fff3d6"/><stop offset="1" stop-color="#ffd9a0"/>' +
        '</linearGradient>' +
        '<linearGradient id="roof' + uid + '" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0" stop-color="#ff8f6b"/><stop offset="1" stop-color="#e8513f"/>' +
        '</linearGradient>' +
      '</defs>' +

      /* тень на земле */
      '<ellipse cx="150" cy="250" rx="118" ry="16" fill="#000" opacity=".13"/>' +

      /* труба */
      '<rect x="212" y="40" width="30" height="52" rx="10" fill="#e8513f" stroke="' + S + '" stroke-width="4"/>' +
      '<rect x="206" y="34" width="42" height="18" rx="9" fill="#ff8f6b" stroke="' + S + '" stroke-width="4"/>' +

      /* стены */
      '<rect x="44" y="104" width="212" height="146" rx="18" fill="url(#wall' + uid + ')" stroke="' + S + '" stroke-width="4.5"/>' +

      /* крыша — трапеция с широким свесом */
      '<path d="M 150 26 L 282 110 Q 288 120 276 120 L 24 120 Q 12 120 18 110 Z" ' +
        'fill="url(#roof' + uid + ')" stroke="' + S + '" stroke-width="4.5" stroke-linejoin="round"/>' +
      /* черепица — три дуги, чтобы крыша не была плоским пятном */
      '<path d="M 60 112 q 22 -14 44 0 M 110 112 q 22 -14 44 0 M 160 112 q 22 -14 44 0" ' +
        'fill="none" stroke="#c9402f" stroke-width="4" stroke-linecap="round" opacity=".6"/>' +
      /* чердачное окошко-сердечко */
      '<circle cx="150" cy="78" r="17" fill="#ffe9b3" stroke="' + S + '" stroke-width="3.5"/>' +
      '<path d="M 150 85 q -9 -7 -9 -13 a 4.6 4.6 0 0 1 9 -2 a 4.6 4.6 0 0 1 9 2 q 0 6 -9 13 z" fill="#e8513f"/>' +

      /* окна слева и справа от двери */
      window2(78, 150) + window2(222, 150) +

      /* крылечко */
      '<rect x="104" y="238" width="92" height="14" rx="7" fill="#c98a52" stroke="' + S + '" stroke-width="4"/>' +

      /* цветочки у стен */
      flower(36, 236, '#ff6f91') + flower(264, 236, '#ffd34d') + flower(22, 244, '#9ad26a'),
      'house-svg');
  }

  function window2(cx, cy) {
    return '<g>' +
      '<rect x="' + (cx - 27) + '" y="' + (cy - 27) + '" width="54" height="54" rx="14" ' +
        'fill="#bfe9ff" stroke="' + S + '" stroke-width="4"/>' +
      '<path d="M ' + cx + ' ' + (cy - 27) + ' V ' + (cy + 27) + ' M ' + (cx - 27) + ' ' + cy + ' H ' + (cx + 27) + '" ' +
        'stroke="' + S + '" stroke-width="3.5"/>' +
      '<path d="M ' + (cx - 22) + ' ' + (cy - 20) + ' l 14 0 l -20 20 l 0 -14 z" fill="#fff" opacity=".65"/>' +
      '</g>';
  }

  function flower(cx, cy, color) {
    var p = '', i, a;
    for (i = 0; i < 5; i++) {
      a = i * Math.PI * 2 / 5 - Math.PI / 2;
      p += '<circle cx="' + (cx + Math.cos(a) * 8).toFixed(1) + '" cy="' + (cy + Math.sin(a) * 8).toFixed(1) +
           '" r="6" fill="' + color + '" stroke="' + S + '" stroke-width="2.5"/>';
    }
    return '<g>' + p + '<circle cx="' + cx + '" cy="' + cy + '" r="4.5" fill="#fff6c9" stroke="' + S + '" stroke-width="2"/></g>';
  }

  /* Дверь — отдельный слой, крутится вокруг левого края. */
  function door(uid) {
    uid = uid || 'd';
    return svg('0 0 92 134',
      '<defs>' +
        '<linearGradient id="dr' + uid + '" x1="0" y1="0" x2="1" y2="0">' +
          '<stop offset="0" stop-color="#8ed0f7"/><stop offset="1" stop-color="#4aa6e0"/>' +
        '</linearGradient>' +
      '</defs>' +
      '<path d="M 4 130 V 48 Q 4 4 46 4 Q 88 4 88 48 V 130 Z" ' +
        'fill="url(#dr' + uid + ')" stroke="' + S + '" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M 46 18 V 126" stroke="#2f7ab5" stroke-width="3.5" opacity=".55"/>' +
      '<circle cx="72" cy="80" r="7.5" fill="#ffd34d" stroke="' + S + '" stroke-width="3.5"/>' +
      '<path d="M 18 40 q 28 -22 56 0" fill="none" stroke="#fff" stroke-width="4" opacity=".45" stroke-linecap="round"/>',
      'door-svg');
  }

  /* Тёмный проём за дверью. */
  function doorway() {
    return svg('0 0 92 134',
      '<path d="M 4 130 V 48 Q 4 4 46 4 Q 88 4 88 48 V 130 Z" fill="#2b2033"/>' +
      '<path d="M 4 130 V 48 Q 4 4 46 4 Q 88 4 88 48 V 130 Z" fill="url(#dwg)" opacity=".5"/>' +
      '<defs><radialGradient id="dwg" cx=".5" cy=".9" r=".9">' +
        '<stop offset="0" stop-color="#6b4f7a"/><stop offset="1" stop-color="#2b2033"/>' +
      '</radialGradient></defs>');
  }

  /* ============================== ТЁПА ===================================
     Маскот: круглый жёлтый птенчик. Ведёт игру, радуется, подсказывает.
     Своя придумка: шарик-тело, хохолок, крылышки, большие глаза.
     Настроения: idle | happy | ask | oops
     ====================================================================== */

  function mascot(mood) {
    mood = mood || 'idle';
    var B = '#ffd34d', D = '#f0ad1f', BEAK = '#ff9d3b';

    /* глаза и рот под настроение */
    var face;
    if (mood === 'happy') {
      face = '<path d="M 62 86 q 11 -13 22 0" fill="none" stroke="' + S + '" stroke-width="5" stroke-linecap="round"/>' +
             '<path d="M 116 86 q 11 -13 22 0" fill="none" stroke="' + S + '" stroke-width="5" stroke-linecap="round"/>';
    } else if (mood === 'oops') {
      face = eyes(73, 127, 88, 13, 0) +
             '<path d="M 90 128 q 10 -9 20 0" fill="none" stroke="' + S + '" stroke-width="4" stroke-linecap="round"/>';
    } else if (mood === 'ask') {
      face = eyes(73, 127, 86, 15, 0);
    } else {
      face = eyes(73, 127, 88, 14, 0);
    }

    return svg('0 0 200 200',
      '<defs><radialGradient id="tp" cx=".38" cy=".3" r=".8">' +
        '<stop offset="0" stop-color="#ffe88a"/><stop offset="1" stop-color="' + B + '"/>' +
      '</radialGradient></defs>' +
      /* хохолок */
      '<path d="M 100 30 q -8 -22 6 -26 q -2 12 8 16 q 10 -10 18 -2 q -8 4 -8 14 z" ' +
        'fill="' + D + '" stroke="' + S + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      /* лапки */
      '<path d="M 80 176 l 0 14 m -9 0 h 18 M 120 176 l 0 14 m -9 0 h 18" ' +
        'stroke="' + BEAK + '" stroke-width="7" stroke-linecap="round" fill="none"/>' +
      /* крылышки */
      '<ellipse cx="24" cy="116" rx="19" ry="30" fill="' + D + '" stroke="' + S + '" stroke-width="3.5" transform="rotate(-18 24 116)"/>' +
      '<ellipse cx="176" cy="116" rx="19" ry="30" fill="' + D + '" stroke="' + S + '" stroke-width="3.5" transform="rotate(18 176 116)"/>' +
      /* тело */
      '<ellipse cx="100" cy="108" rx="72" ry="70" fill="url(#tp)" stroke="' + S + '" stroke-width="4.5"/>' +
      '<ellipse cx="100" cy="128" rx="44" ry="42" fill="#fff6d0" opacity=".75"/>' +
      face +
      /* клювик */
      '<path d="M 88 104 L 112 104 L 100 122 Z" fill="' + BEAK + '" stroke="' + S + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      blush(58, 142, 112, 13, 9),
      'mascot-svg');
  }

  /* ----------------------------- декор ---------------------------------- */

  function cloud(w) {
    return svg('0 0 120 60',
      '<g fill="#fff" opacity=".92">' +
      '<ellipse cx="38" cy="38" rx="30" ry="21"/>' +
      '<ellipse cx="68" cy="30" rx="26" ry="24"/>' +
      '<ellipse cx="92" cy="40" rx="22" ry="17"/>' +
      '<rect x="36" y="38" width="58" height="19" rx="9"/>' +
      '</g>');
  }

  function sun() {
    var rays = '', i, a;
    for (i = 0; i < 12; i++) {
      a = i * Math.PI / 6;
      rays += '<line x1="' + (60 + Math.cos(a) * 34).toFixed(1) + '" y1="' + (60 + Math.sin(a) * 34).toFixed(1) +
              '" x2="' + (60 + Math.cos(a) * 52).toFixed(1) + '" y2="' + (60 + Math.sin(a) * 52).toFixed(1) +
              '" stroke="#ffc83d" stroke-width="7" stroke-linecap="round"/>';
    }
    return svg('0 0 120 120', rays +
      '<circle cx="60" cy="60" r="32" fill="#ffd84d" stroke="#f0a81f" stroke-width="4"/>' +
      eyes(50, 70, 56, 6, 0) +
      smile(60, 70, 10, 7, '#e8913f', 3.5));
  }

  /* Кустик / холмик для подножия сцены. */
  function bush(color) {
    color = color || '#7cc456';
    return svg('0 0 160 70',
      '<g fill="' + color + '" stroke="' + S + '" stroke-width="4" stroke-linejoin="round">' +
      '<path d="M 6 66 q 10 -40 40 -34 q 12 -26 40 -16 q 26 -14 40 14 q 26 2 28 36 z"/>' +
      '</g>');
  }

  function tree() {
    return svg('0 0 120 180',
      '<rect x="50" y="96" width="22" height="78" rx="10" fill="#b4793f" stroke="' + S + '" stroke-width="4"/>' +
      '<circle cx="60" cy="68" r="46" fill="#5fb84a" stroke="' + S + '" stroke-width="4"/>' +
      '<circle cx="32" cy="88" r="28" fill="#6cc455" stroke="' + S + '" stroke-width="4"/>' +
      '<circle cx="90" cy="88" r="28" fill="#6cc455" stroke="' + S + '" stroke-width="4"/>' +
      '<circle cx="46" cy="52" r="9" fill="#ff6f6f" stroke="' + S + '" stroke-width="3"/>' +
      '<circle cx="78" cy="74" r="9" fill="#ff6f6f" stroke="' + S + '" stroke-width="3"/>');
  }

  return {
    S: S, W: W, svg: svg,
    eye: eye, eyes: eyes, blush: blush, smile: smile, whiskers: whiskers,
    shine: shine, star: star, starPath: starPath, flower: flower,
    house: house, door: door, doorway: doorway, mascot: mascot,
    cloud: cloud, sun: sun, bush: bush, tree: tree
  };
})();

if (typeof module !== 'undefined' && module.exports) { module.exports = Art; }
