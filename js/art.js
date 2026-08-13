/* ==========================================================================
   art.js — вся графика рисуется кодом (SVG), без внешних картинок.
   Трактор, кузов, крышка и фоновые слои (облака, холмы, деревья, поле, трава).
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

  /* ------------------------------ ТРАКТОР -------------------------------- */

  /* Синий трактор: пузатый, скруглённый, с лицом на лобовом стекле и
     жёлтым навесом-крышей — как у героя мультфильма. Всё скругления
     крупные: у малышей «доброе» считывается именно через округлость. */
  function tractor(uid) {
    uid = uid || 't';
    var body = 'url(#body' + uid + ')';
    var OUT = '#11407f';      /* контур корпуса */
    var DARK = '#1a5bb8';     /* рама и тени */

    var defs =
      '<defs>' +
        '<linearGradient id="body' + uid + '" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0" stop-color="#63aef8"/>' +
          '<stop offset="0.55" stop-color="#2f7ee6"/>' +
          '<stop offset="1" stop-color="#1d5fc9"/>' +
        '</linearGradient>' +
        '<linearGradient id="glass' + uid + '" x1="0" y1="0" x2="1" y2="1">' +
          '<stop offset="0" stop-color="#f2fdff"/><stop offset="1" stop-color="#a5daf7"/>' +
        '</linearGradient>' +
        '<linearGradient id="roof' + uid + '" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0" stop-color="#ffe066"/><stop offset="1" stop-color="#f0b429"/>' +
        '</linearGradient>' +
      '</defs>';

    function wheel(cx, cy, r, uid2) {
      var rim = r * 0.52;
      var spokes = '';
      for (var i = 0; i < 6; i++) {
        var a = (Math.PI / 3) * i;
        spokes += '<line x1="0" y1="0" x2="' + (Math.cos(a) * rim * 0.78).toFixed(1) +
                  '" y2="' + (Math.sin(a) * rim * 0.78).toFixed(1) +
                  '" stroke="#e0a800" stroke-width="' + (r * 0.09).toFixed(1) + '" stroke-linecap="round"/>';
      }
      return '<g transform="translate(' + cx + ',' + cy + ')"><g class="wheel">' +
        '<circle r="' + r + '" fill="#33323a"/>' +
        '<circle r="' + (r * 0.9) + '" fill="none" stroke="#4b4954" stroke-width="' + (r * 0.2) +
          '" stroke-dasharray="' + (r * 0.18).toFixed(1) + ' ' + (r * 0.26).toFixed(1) + '"/>' +
        '<circle r="' + rim + '" fill="#ffd23f" stroke="#e0a800" stroke-width="3"/>' +
        spokes +
        '<circle r="' + (r * 0.17) + '" fill="#fff6dd" stroke="#e0a800" stroke-width="2.5"/>' +
        '</g></g>';
    }

    var g =
      defs +
      '<ellipse cx="170" cy="243" rx="152" ry="11" fill="#000" opacity=".16"/>' +

      /* сцепка к кузову */
      '<rect x="-14" y="178" width="78" height="16" rx="8" fill="#3d4d63"/>' +
      '<circle cx="8" cy="186" r="9" fill="#2f3b4a"/>' +

      /* рама */
      '<rect x="44" y="172" width="252" height="30" rx="13" fill="' + DARK + '"/>' +

      /* капот — пузатый, с круглым носом */
      '<path d="M 156 198 L 156 146 Q 156 116 190 116 L 272 116 Q 310 116 312 156 ' +
        'L 314 190 Q 314 198 304 198 Z" fill="' + body + '" stroke="' + OUT + '" stroke-width="4.5"/>' +
      '<rect x="172" y="128" width="116" height="14" rx="7" fill="#a9d6ff" opacity=".5"/>' +

      /* фара и решётка радиатора */
      '<rect x="292" y="160" width="22" height="34" rx="9" fill="url(#roof' + uid + ')" stroke="#d99b1f" stroke-width="3"/>' +
      '<circle cx="292" cy="140" r="17" fill="#fff7bd" stroke="#e0a800" stroke-width="3.5"/>' +
      '<circle cx="286" cy="134" r="5.5" fill="#fff"/>' +

      /* выхлопная труба — стоит на капоте, рядом с кабиной */
      '<rect x="186" y="46" width="18" height="76" rx="8" fill="#39424f"/>' +
      '<rect x="180" y="34" width="30" height="14" rx="7" fill="#2b333d"/>' +

      /* кабина */
      '<rect x="50" y="46" width="128" height="152" rx="28" fill="' + body + '" stroke="' + OUT + '" stroke-width="4.5"/>' +

      /* лобовое стекло — оно же лицо */
      '<rect x="64" y="58" width="100" height="80" rx="22" fill="url(#glass' + uid + ')" stroke="' + OUT + '" stroke-width="3.5"/>' +
      '<path d="M 76 128 L 104 62 L 117 62 L 89 128 Z" fill="#fff" opacity=".33"/>' +

      /* крыша-навес */
      '<rect x="34" y="24" width="160" height="26" rx="13" fill="url(#roof' + uid + ')" stroke="#d99b1f" stroke-width="3.5"/>' +
      '<rect x="102" y="10" width="12" height="16" rx="6" fill="#d99b1f"/>' +
      '<circle cx="108" cy="8" r="8" fill="#ff7043" stroke="#d1502a" stroke-width="2.5"/>' +

      /* лицо: глаза на стекле, улыбка — там, где её не закроет колесо */
      eyes(100, 142, 94, 18, 1) +
      blush(80, 160, 118, 11, 7) +
      smile(122, 114, 18, 14, '#2f7ee6', 5.5) +

      wheel(84, 188, 58) +

      /* крыло только над передним колесом: над задним оно перечеркнуло бы лицо */
      '<path d="M 208 208 A 46 46 0 0 1 296 206" fill="none" stroke="' + DARK +
        '" stroke-width="14" stroke-linecap="round"/>' +
      wheel(252, 206, 42);

    return svg('0 0 324 250', g);
  }

  /* ------------------------------- КУЗОВ --------------------------------- */

  /* Дальняя стенка, колёса и дышло. Видно, когда крышка открыта. */
  function boxBack() {
    function wheel(cx, cy, r) {
      return '<g transform="translate(' + cx + ',' + cy + ')"><g class="wheel">' +
        '<circle r="' + r + '" fill="#33323a"/>' +
        '<circle r="' + (r * 0.88) + '" fill="none" stroke="#4b4954" stroke-width="' + (r * 0.22) +
          '" stroke-dasharray="6 9"/>' +
        '<circle r="' + (r * 0.45) + '" fill="#ffd23f" stroke="#e0a800" stroke-width="2.5"/>' +
        '<circle r="' + (r * 0.14) + '" fill="#fff6dd"/>' +
        '</g></g>';
    }

    var g =
      '<ellipse cx="128" cy="243" rx="128" ry="10" fill="#000" opacity=".16"/>' +

      /* дышло к трактору */
      '<rect x="196" y="176" width="66" height="14" rx="7" fill="#3d4d63"/>' +

      /* рама */
      '<rect x="22" y="188" width="216" height="20" rx="9" fill="#17509f"/>' +

      wheel(72, 216, 30) +
      wheel(178, 216, 30) +

      /* дальняя стенка + тёмная внутренность */
      '<rect x="18" y="62" width="220" height="130" rx="10" fill="#7a4a28" stroke="#5a3419" stroke-width="' + W + '"/>' +
      '<rect x="26" y="70" width="204" height="118" rx="7" fill="#4a2b14"/>' +
      '<rect x="26" y="70" width="204" height="26" fill="#3a2110" opacity=".7"/>' +

      /* петля крышки */
      '<circle cx="16" cy="88" r="7" fill="#c9922f" stroke="#8a6112" stroke-width="2.5"/>';

    return svg('0 0 250 250', g);
  }

  /* Ближняя (передняя) стенка — за ней «сидит» зверёк. */
  function boxFront() {
    var planks = '';
    for (var i = 0; i < 4; i++) {
      planks += '<line x1="24" y1="' + (104 + i * 22) + '" x2="230" y2="' + (104 + i * 22) +
                '" stroke="#a9662f" stroke-width="2.5" opacity=".55"/>';
    }
    var bolts = '';
    [30, 224].forEach(function (x) {
      [96, 182].forEach(function (y) {
        bolts += '<circle cx="' + x + '" cy="' + y + '" r="4" fill="#e8b055" stroke="#8a6112" stroke-width="1.6"/>';
      });
    });

    var g =
      '<rect x="16" y="86" width="224" height="110" rx="10" fill="#c98040" stroke="#8a5320" stroke-width="' + W + '"/>' +
      planks + bolts +

      /* нарисованный на борту цветочек */
      '<g transform="translate(128,140)">' +
        '<circle r="9" fill="#ffd23f" stroke="#e0a800" stroke-width="2"/>' +
        '<circle cx="0" cy="-17" r="8" fill="#fff" stroke="#e8e0cf" stroke-width="1.5"/>' +
        '<circle cx="0" cy="17" r="8" fill="#fff" stroke="#e8e0cf" stroke-width="1.5"/>' +
        '<circle cx="-17" cy="0" r="8" fill="#fff" stroke="#e8e0cf" stroke-width="1.5"/>' +
        '<circle cx="17" cy="0" r="8" fill="#fff" stroke="#e8e0cf" stroke-width="1.5"/>' +
      '</g>' +

      /* верхний кант борта */
      '<rect x="14" y="82" width="228" height="14" rx="7" fill="#e0a15c" stroke="#8a5320" stroke-width="3"/>';

    return svg('0 0 250 250', g);
  }

  /* Крышка кузова. */
  function lid() {
    var g =
      '<rect x="6" y="4" width="232" height="28" rx="12" fill="#e0a15c" stroke="#8a5320" stroke-width="' + W + '"/>' +
      '<line x1="24" y1="18" x2="220" y2="18" stroke="#b57b3c" stroke-width="3" opacity=".7"/>' +
      '<circle cx="212" cy="18" r="8" fill="#ffd23f" stroke="#e0a800" stroke-width="2.5"/>';
    return svg('0 0 242 36', g);
  }

  /* ============================ ФОНОВЫЕ СЛОИ ============================= */

  function cloud(x, y, s) {
    return '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')" fill="#fff" opacity=".92">' +
      '<ellipse cx="0" cy="0" rx="46" ry="30"/>' +
      '<ellipse cx="-42" cy="10" rx="32" ry="22"/>' +
      '<ellipse cx="44" cy="10" rx="36" ry="24"/>' +
      '<ellipse cx="6" cy="-22" rx="28" ry="20"/>' +
      '</g>';
  }

  function tileClouds() {
    return svg('0 0 900 200',
      cloud(120, 70, 1) + cloud(400, 110, .72) + cloud(660, 60, .9) + cloud(830, 130, .6));
  }

  function tileHills() {
    var g =
      '<path d="M 0 260 L 0 150 Q 120 70 250 140 Q 340 190 430 130 Q 540 60 640 140 Q 760 220 880 130 Q 950 80 1000 130 L 1000 260 Z" fill="#8fd46a"/>' +
      '<path d="M 0 260 L 0 200 Q 150 150 300 200 Q 460 250 620 195 Q 800 135 1000 200 L 1000 260 Z" fill="#79c455"/>' +
      /* мельница на дальнем холме */
      '<g transform="translate(640,86)">' +
        '<path d="M -16 62 L -9 0 L 9 0 L 16 62 Z" fill="#f0e4cd" stroke="#c9b48c" stroke-width="3"/>' +
        '<path d="M 0 -6 L -14 -14 L 0 -22 L 14 -14 Z" fill="#d0553f"/>' +
        '<g stroke="#8a6a45" stroke-width="4" stroke-linecap="round">' +
          '<line x1="0" y1="-6" x2="-34" y2="-30"/><line x1="0" y1="-6" x2="34" y2="18"/>' +
          '<line x1="0" y1="-6" x2="-24" y2="26"/><line x1="0" y1="-6" x2="24" y2="-38"/>' +
        '</g>' +
        '<circle cx="0" cy="-6" r="5" fill="#8a6a45"/>' +
      '</g>';
    return svg('0 0 1000 260', g);
  }

  function tree(x, y, s, dark) {
    var trunk = dark ? '#7a5230' : '#8d5f38';
    var leaf1 = dark ? '#3f8f3a' : '#4da346';
    var leaf2 = dark ? '#57a84a' : '#69bd55';
    return '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')">' +
      '<rect x="-11" y="-70" width="22" height="76" rx="8" fill="' + trunk + '"/>' +
      '<circle cx="0" cy="-96" r="52" fill="' + leaf1 + '"/>' +
      '<circle cx="-38" cy="-72" r="34" fill="' + leaf2 + '"/>' +
      '<circle cx="38" cy="-74" r="36" fill="' + leaf2 + '"/>' +
      '<circle cx="4" cy="-126" r="32" fill="' + leaf2 + '"/>' +
      '</g>';
  }

  function bush(x, y, s) {
    return '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')" fill="#5cb04b">' +
      '<circle cx="-26" cy="0" r="24"/><circle cx="0" cy="-12" r="30"/><circle cx="28" cy="2" r="22"/>' +
      '</g>';
  }

  function tileTrees() {
    var g =
      tree(120, 300, 1) +
      bush(300, 300, 1) +
      /* сарайчик */
      '<g transform="translate(500,300)">' +
        '<rect x="-70" y="-104" width="140" height="104" rx="6" fill="#e05a45" stroke="#b03e2c" stroke-width="4"/>' +
        '<path d="M -84 -104 L 0 -152 L 84 -104 Z" fill="#c94433" stroke="#a2352a" stroke-width="4"/>' +
        '<rect x="-24" y="-64" width="48" height="64" rx="4" fill="#f6e6c8" stroke="#b03e2c" stroke-width="3"/>' +
        '<line x1="0" y1="-64" x2="0" y2="0" stroke="#b03e2c" stroke-width="3"/>' +
        '<circle cx="0" cy="-118" r="10" fill="#ffd23f" stroke="#c9a02f" stroke-width="3"/>' +
      '</g>' +
      /* стожок сена */
      '<g transform="translate(700,300)">' +
        '<ellipse cx="0" cy="-30" rx="52" ry="34" fill="#f0c65a"/>' +
        '<ellipse cx="0" cy="-52" rx="38" ry="26" fill="#f7d777"/>' +
        '<ellipse cx="0" cy="-2" rx="56" ry="14" fill="#e0ac44"/>' +
      '</g>' +
      tree(880, 300, .86, true) +
      bush(1010, 300, .8);
    return svg('0 0 1100 300', g);
  }

  function flower(x, y, c) {
    return '<g transform="translate(' + x + ',' + y + ')">' +
      '<line x1="0" y1="0" x2="0" y2="-22" stroke="#3f8f3a" stroke-width="4" stroke-linecap="round"/>' +
      '<circle cx="0" cy="-28" r="7" fill="' + c + '"/>' +
      '<circle cx="-8" cy="-28" r="5" fill="' + c + '"/>' +
      '<circle cx="8" cy="-28" r="5" fill="' + c + '"/>' +
      '<circle cx="0" cy="-36" r="5" fill="' + c + '"/>' +
      '<circle cx="0" cy="-20" r="5" fill="' + c + '"/>' +
      '<circle cx="0" cy="-28" r="3.4" fill="#ffd23f"/>' +
      '</g>';
  }

  function tileField() {
    var rows = '';
    for (var i = 0; i < 5; i++) {
      var y = 60 + i * 28;
      rows += '<path d="M 0 ' + y + ' Q 250 ' + (y - 12) + ' 500 ' + y + ' T 1000 ' + y +
              '" fill="none" stroke="#6bb840" stroke-width="9" opacity=".55"/>';
    }
    /* заборчик */
    var fence = '<g stroke="#f2ead3" stroke-width="9" stroke-linecap="round">';
    for (var x = 30; x < 1000; x += 96) {
      fence += '<line x1="' + x + '" y1="14" x2="' + x + '" y2="66"/>';
    }
    fence += '<line x1="0" y1="30" x2="1000" y2="30"/><line x1="0" y1="52" x2="1000" y2="52"/></g>';

    return svg('0 0 1000 200',
      fence + rows +
      flower(150, 180, '#ff6f91') + flower(430, 170, '#ffd23f') +
      flower(690, 184, '#fff') + flower(880, 172, '#c48cff'));
  }

  function tileGrass() {
    var tufts = '';
    for (var i = 0; i < 12; i++) {
      var x = 20 + i * 74 + (i % 3) * 11;
      var y = 150;
      var s = 0.8 + (i % 4) * 0.14;
      tufts += '<g transform="translate(' + x + ',' + y + ') scale(' + s.toFixed(2) + ')" ' +
        'fill="none" stroke="#4f9e33" stroke-width="7" stroke-linecap="round">' +
        '<path d="M 0 0 C -4 -18 -14 -26 -20 -32"/>' +
        '<path d="M 0 0 C 0 -22 0 -30 2 -40"/>' +
        '<path d="M 0 0 C 6 -18 14 -24 22 -30"/>' +
        '</g>';
    }
    var stones = '<ellipse cx="240" cy="146" rx="20" ry="9" fill="#c7a071" opacity=".8"/>' +
                 '<ellipse cx="620" cy="152" rx="26" ry="10" fill="#c7a071" opacity=".8"/>';
    return svg('0 0 900 160', stones + tufts +
      flower(80, 150, '#ff6f91') + flower(470, 152, '#fff') + flower(790, 148, '#ffd23f'));
  }

  /* --------------------------------------------------------------------- */

  return {
    S: S, W: W,
    svg: svg, eye: eye, eyes: eyes, blush: blush, smile: smile, whiskers: whiskers,
    tractor: tractor, boxBack: boxBack, boxFront: boxFront, lid: lid,
    tileClouds: tileClouds, tileHills: tileHills, tileTrees: tileTrees,
    tileField: tileField, tileGrass: tileGrass
  };

})();
