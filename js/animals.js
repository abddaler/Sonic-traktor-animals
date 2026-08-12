/* ==========================================================================
   animals.js — пятнадцать самых узнаваемых зверей.

   У каждого:
     name   — название (крупная подпись + синтез речи)
     say    — звукоподражание («Му-у!»)
     art()  — картинка, SVG 200×210 (низ прячется за бортом кузова)
     voice  — «рецепт» голоса для Web Audio (см. js/audio.js)
   ========================================================================== */

var ANIMALS = (function () {

  var S = Art.S;
  var eyes = Art.eyes, blush = Art.blush, smile = Art.smile, whiskers = Art.whiskers;
  var VB = '0 0 200 210';

  function wrap(inner) { return Art.svg(VB, inner); }

  /* ------------------------------ КОРОВА -------------------------------- */
  function cow() {
    return wrap(
      '<ellipse cx="100" cy="198" rx="64" ry="44" fill="#fdfcf8" stroke="' + S + '" stroke-width="4"/>' +
      '<ellipse cx="66" cy="192" rx="21" ry="16" fill="#3c3a44"/>' +
      '<ellipse cx="136" cy="206" rx="17" ry="13" fill="#3c3a44"/>' +
      /* уши */
      '<ellipse cx="34" cy="94" rx="25" ry="14" fill="#fdfcf8" stroke="' + S + '" stroke-width="3.5" transform="rotate(-16 34 94)"/>' +
      '<ellipse cx="166" cy="94" rx="25" ry="14" fill="#fdfcf8" stroke="' + S + '" stroke-width="3.5" transform="rotate(16 166 94)"/>' +
      /* рожки */
      '<path d="M 66 52 q -12 -18 -26 -16 q 12 6 14 24 z" fill="#f2e0b0" stroke="' + S + '" stroke-width="3"/>' +
      '<path d="M 134 52 q 12 -18 26 -16 q -12 6 -14 24 z" fill="#f2e0b0" stroke="' + S + '" stroke-width="3"/>' +
      /* голова */
      '<ellipse cx="100" cy="96" rx="56" ry="50" fill="#fdfcf8" stroke="' + S + '" stroke-width="4"/>' +
      '<path d="M 60 56 q 26 -6 34 14 q -14 20 -38 12 q -8 -16 4 -26 z" fill="#3c3a44"/>' +
      eyes(76, 124, 88, 13, 0) +
      /* морда */
      '<ellipse cx="100" cy="132" rx="40" ry="27" fill="#ffc2cf" stroke="' + S + '" stroke-width="3.5"/>' +
      '<ellipse cx="86" cy="126" rx="6" ry="8" fill="#e0879c"/>' +
      '<ellipse cx="114" cy="126" rx="6" ry="8" fill="#e0879c"/>' +
      smile(100, 142, 15, 11, '#d97f95', 3.5)
    );
  }

  /* ------------------------------ КОШКА --------------------------------- */
  function cat() {
    var C = '#f0a04b', D = '#d9803a';
    return wrap(
      '<ellipse cx="100" cy="198" rx="58" ry="42" fill="' + C + '" stroke="' + S + '" stroke-width="4"/>' +
      '<ellipse cx="100" cy="206" rx="30" ry="26" fill="#fff1dd"/>' +
      /* ушки */
      '<path d="M 54 64 L 44 16 L 88 44 Z" fill="' + C + '" stroke="' + S + '" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M 146 64 L 156 16 L 112 44 Z" fill="' + C + '" stroke="' + S + '" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M 60 58 L 55 32 L 78 46 Z" fill="#ffb6c1"/>' +
      '<path d="M 140 58 L 145 32 L 122 46 Z" fill="#ffb6c1"/>' +
      /* голова */
      '<ellipse cx="100" cy="98" rx="55" ry="50" fill="' + C + '" stroke="' + S + '" stroke-width="4"/>' +
      '<path d="M 84 56 q 16 -10 32 0" fill="none" stroke="' + D + '" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M 70 66 q 12 -9 24 -3" fill="none" stroke="' + D + '" stroke-width="4.5" stroke-linecap="round"/>' +
      '<path d="M 130 66 q -12 -9 -24 -3" fill="none" stroke="' + D + '" stroke-width="4.5" stroke-linecap="round"/>' +
      eyes(76, 124, 92, 14, 0) +
      /* мордочка */
      '<ellipse cx="86" cy="130" rx="21" ry="16" fill="#fff1dd"/>' +
      '<ellipse cx="114" cy="130" rx="21" ry="16" fill="#fff1dd"/>' +
      '<path d="M 92 118 L 108 118 L 100 128 Z" fill="#ff8fa3" stroke="' + S + '" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M 100 128 q -8 12 -16 4 M 100 128 q 8 12 16 4" fill="none" stroke="' + S + '" stroke-width="3" stroke-linecap="round"/>' +
      whiskers(64, 128, -1, 34) + whiskers(136, 128, 1, 34)
    );
  }

  /* ----------------------------- СОБАКА --------------------------------- */
  function dog() {
    var C = '#c98a4b', D = '#8d5f38';
    return wrap(
      '<ellipse cx="100" cy="198" rx="60" ry="42" fill="' + C + '" stroke="' + S + '" stroke-width="4"/>' +
      '<ellipse cx="100" cy="208" rx="28" ry="24" fill="#f0d3a8"/>' +
      /* уши */
      '<ellipse cx="42" cy="108" rx="19" ry="38" fill="' + D + '" stroke="' + S + '" stroke-width="4" transform="rotate(-14 42 108)"/>' +
      '<ellipse cx="158" cy="108" rx="19" ry="38" fill="' + D + '" stroke="' + S + '" stroke-width="4" transform="rotate(14 158 108)"/>' +
      /* голова */
      '<ellipse cx="100" cy="94" rx="53" ry="49" fill="' + C + '" stroke="' + S + '" stroke-width="4"/>' +
      '<ellipse cx="128" cy="80" rx="24" ry="21" fill="' + D + '"/>' +
      eyes(76, 124, 86, 13, 0) +
      /* морда */
      '<ellipse cx="100" cy="130" rx="35" ry="25" fill="#f0d3a8" stroke="' + S + '" stroke-width="3.5"/>' +
      '<ellipse cx="100" cy="118" rx="13" ry="10" fill="#3a2f2a"/>' +
      '<ellipse cx="96" cy="115" rx="4" ry="3" fill="#fff" opacity=".7"/>' +
      '<path d="M 100 128 q -9 12 -17 3 M 100 128 q 9 12 17 3" fill="none" stroke="' + S + '" stroke-width="3.5" stroke-linecap="round"/>' +
      '<path d="M 92 140 q 8 22 18 2 z" fill="#ff7b91" stroke="' + S + '" stroke-width="3" stroke-linejoin="round"/>'
    );
  }

  /* ---------------------------- ЛОШАДКА --------------------------------- */
  function horse() {
    var C = '#b3773f', D = '#4a2f1c', L = '#d9a468';
    return wrap(
      '<ellipse cx="100" cy="200" rx="60" ry="42" fill="' + C + '" stroke="' + S + '" stroke-width="4"/>' +
      /* уши */
      '<path d="M 68 46 L 60 8 L 86 36 Z" fill="' + C + '" stroke="' + S + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M 132 46 L 140 8 L 114 36 Z" fill="' + C + '" stroke="' + S + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      /* грива */
      '<path d="M 60 74 q -12 -44 20 -58 q -6 24 8 34 q 12 -30 34 -30 q -8 22 6 32 q 14 -22 30 -8 q -20 8 -18 30 z" fill="' + D + '" stroke="' + S + '" stroke-width="3"/>' +
      /* голова */
      '<ellipse cx="100" cy="100" rx="45" ry="54" fill="' + C + '" stroke="' + S + '" stroke-width="4"/>' +
      eyes(78, 122, 88, 12, 0) +
      /* морда */
      '<ellipse cx="100" cy="146" rx="33" ry="26" fill="' + L + '" stroke="' + S + '" stroke-width="3.5"/>' +
      '<ellipse cx="88" cy="142" rx="5.5" ry="7" fill="#6b4526"/>' +
      '<ellipse cx="112" cy="142" rx="5.5" ry="7" fill="#6b4526"/>' +
      smile(100, 156, 13, 10, '#6b4526', 3.5)
    );
  }

  /* ----------------------------- СВИНКА --------------------------------- */
  function pig() {
    var C = '#ff9db5', D = '#ff7f9e';
    return wrap(
      '<ellipse cx="100" cy="198" rx="62" ry="42" fill="' + C + '" stroke="' + S + '" stroke-width="4"/>' +
      /* ушки */
      '<path d="M 52 66 L 40 24 L 84 44 Z" fill="' + D + '" stroke="' + S + '" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M 148 66 L 160 24 L 116 44 Z" fill="' + D + '" stroke="' + S + '" stroke-width="4" stroke-linejoin="round"/>' +
      /* голова */
      '<ellipse cx="100" cy="100" rx="55" ry="49" fill="' + C + '" stroke="' + S + '" stroke-width="4"/>' +
      eyes(75, 125, 84, 12, 0) +
      blush(56, 144, 112, 13, 9, '#ff6f91') +
      /* пятачок */
      '<ellipse cx="100" cy="126" rx="31" ry="24" fill="' + D + '" stroke="' + S + '" stroke-width="3.5"/>' +
      '<ellipse cx="89" cy="126" rx="6" ry="9" fill="#d95f7e"/>' +
      '<ellipse cx="111" cy="126" rx="6" ry="9" fill="#d95f7e"/>' +
      smile(100, 158, 16, 12, '#d95f7e', 3.5)
    );
  }

  /* ----------------------------- ОВЕЧКА --------------------------------- */
  function sheep() {
    var wool = '#fdfcf8', face = '#7a6b5e';
    var puff = '';
    [[54, 62, 26], [100, 44, 30], [146, 62, 26], [40, 100, 22], [160, 100, 22]].forEach(function (p) {
      puff += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + p[2] + '" fill="' + wool +
              '" stroke="' + S + '" stroke-width="3.5"/>';
    });
    var bodyPuff = '';
    [[52, 186, 30], [100, 172, 34], [148, 186, 30], [76, 206, 28], [126, 206, 28]].forEach(function (p) {
      bodyPuff += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + p[2] + '" fill="' + wool +
                  '" stroke="' + S + '" stroke-width="3.5"/>';
    });
    return wrap(
      bodyPuff +
      '<ellipse cx="48" cy="104" rx="20" ry="12" fill="' + face + '" stroke="' + S + '" stroke-width="3.5" transform="rotate(-20 48 104)"/>' +
      '<ellipse cx="152" cy="104" rx="20" ry="12" fill="' + face + '" stroke="' + S + '" stroke-width="3.5" transform="rotate(20 152 104)"/>' +
      puff +
      '<ellipse cx="100" cy="108" rx="39" ry="41" fill="' + face + '" stroke="' + S + '" stroke-width="4"/>' +
      eyes(85, 115, 100, 12, 0) +
      '<ellipse cx="100" cy="132" rx="17" ry="13" fill="#a3958a"/>' +
      '<ellipse cx="94" cy="130" rx="3.4" ry="4.6" fill="#4f453d"/>' +
      '<ellipse cx="106" cy="130" rx="3.4" ry="4.6" fill="#4f453d"/>' +
      smile(100, 140, 11, 9, '#4f453d', 3)
    );
  }

  /* ----------------------------- КОЗОЧКА -------------------------------- */
  function goat() {
    var C = '#f4efe4';
    return wrap(
      '<ellipse cx="100" cy="200" rx="58" ry="42" fill="' + C + '" stroke="' + S + '" stroke-width="4"/>' +
      /* рожки назад */
      '<path d="M 74 48 q -14 -30 -34 -34 q 10 16 8 32 q 2 12 14 14 z" fill="#d9c9a8" stroke="' + S + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M 126 48 q 14 -30 34 -34 q -10 16 -8 32 q -2 12 -14 14 z" fill="#d9c9a8" stroke="' + S + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      /* уши */
      '<ellipse cx="44" cy="104" rx="22" ry="11" fill="' + C + '" stroke="' + S + '" stroke-width="3.5" transform="rotate(24 44 104)"/>' +
      '<ellipse cx="156" cy="104" rx="22" ry="11" fill="' + C + '" stroke="' + S + '" stroke-width="3.5" transform="rotate(-24 156 104)"/>' +
      /* голова */
      '<ellipse cx="100" cy="98" rx="46" ry="50" fill="' + C + '" stroke="' + S + '" stroke-width="4"/>' +
      eyes(80, 120, 88, 12, 0) +
      '<ellipse cx="100" cy="132" rx="28" ry="22" fill="#fff" stroke="' + S + '" stroke-width="3.5"/>' +
      '<ellipse cx="91" cy="128" rx="4.6" ry="6" fill="#a3907a"/>' +
      '<ellipse cx="109" cy="128" rx="4.6" ry="6" fill="#a3907a"/>' +
      smile(100, 140, 12, 10, '#a3907a', 3.2) +
      /* бородка */
      '<path d="M 88 152 q 12 30 24 0 q -6 12 -12 12 q -6 0 -12 -12 z" fill="' + C + '" stroke="' + S + '" stroke-width="3"/>'
    );
  }

  /* ----------------------------- ПЕТУШОК -------------------------------- */
  function rooster() {
    var C = '#e0574a', D = '#c9442f';
    return wrap(
      '<ellipse cx="100" cy="200" rx="60" ry="42" fill="' + C + '" stroke="' + S + '" stroke-width="4"/>' +
      '<ellipse cx="68" cy="204" rx="26" ry="22" fill="' + D + '"/>' +
      /* гребешок */
      '<path d="M 68 58 C 60 28 78 22 84 40 C 86 12 108 12 106 36 C 112 8 132 16 126 40 C 138 34 142 52 132 58 Z" ' +
        'fill="#e8342b" stroke="' + S + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      /* голова */
      '<circle cx="100" cy="94" r="48" fill="' + C + '" stroke="' + S + '" stroke-width="4"/>' +
      eyes(80, 120, 84, 13, 0) +
      /* клюв */
      '<path d="M 100 106 L 82 118 L 100 126 Z" fill="#ffc233" stroke="' + S + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M 100 106 L 118 118 L 100 126 Z" fill="#e8a91f" stroke="' + S + '" stroke-width="3" stroke-linejoin="round"/>' +
      /* бородка */
      '<ellipse cx="90" cy="140" rx="9" ry="14" fill="#e8342b" stroke="' + S + '" stroke-width="3"/>' +
      '<ellipse cx="110" cy="140" rx="9" ry="14" fill="#e8342b" stroke="' + S + '" stroke-width="3"/>'
    );
  }

  /* ----------------------------- КУРОЧКА -------------------------------- */
  function hen() {
    var C = '#f2e2c4', D = '#dcc49a';
    return wrap(
      '<ellipse cx="100" cy="200" rx="60" ry="42" fill="' + C + '" stroke="' + S + '" stroke-width="4"/>' +
      '<ellipse cx="66" cy="206" rx="26" ry="22" fill="' + D + '"/>' +
      '<path d="M 80 60 C 74 38 90 34 94 48 C 96 28 114 30 112 48 C 122 42 126 56 118 60 Z" ' +
        'fill="#e8342b" stroke="' + S + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<circle cx="100" cy="98" r="46" fill="' + C + '" stroke="' + S + '" stroke-width="4"/>' +
      eyes(80, 120, 88, 12, 0) +
      '<path d="M 100 110 L 84 122 L 100 130 Z" fill="#ffc233" stroke="' + S + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M 100 110 L 116 122 L 100 130 Z" fill="#e8a91f" stroke="' + S + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<ellipse cx="92" cy="142" rx="7" ry="11" fill="#e8342b" stroke="' + S + '" stroke-width="2.6"/>' +
      '<ellipse cx="108" cy="142" rx="7" ry="11" fill="#e8342b" stroke="' + S + '" stroke-width="2.6"/>' +
      blush(58, 142, 112, 12, 8)
    );
  }

  /* ------------------------------ УТОЧКА -------------------------------- */
  function duck() {
    var C = '#ffd23f', D = '#f0be2e';
    return wrap(
      '<ellipse cx="100" cy="198" rx="62" ry="42" fill="' + C + '" stroke="' + S + '" stroke-width="4"/>' +
      '<ellipse cx="62" cy="202" rx="26" ry="20" fill="' + D + '" transform="rotate(-12 62 202)"/>' +
      '<circle cx="100" cy="92" r="48" fill="' + C + '" stroke="' + S + '" stroke-width="4"/>' +
      '<path d="M 74 60 q 20 -14 44 -4 q -22 4 -44 4 z" fill="#fff3b0" opacity=".8"/>' +
      eyes(80, 120, 84, 13, 0) +
      /* клюв */
      '<ellipse cx="100" cy="122" rx="30" ry="14" fill="#ff9a2e" stroke="' + S + '" stroke-width="3.5"/>' +
      '<path d="M 74 120 q 26 10 52 0" fill="none" stroke="#d97a1e" stroke-width="3" stroke-linecap="round"/>' +
      '<circle cx="88" cy="115" r="2.6" fill="#d97a1e"/>' +
      '<circle cx="112" cy="115" r="2.6" fill="#d97a1e"/>' +
      blush(56, 144, 106, 12, 8)
    );
  }

  /* ------------------------------- ГУСЬ --------------------------------- */
  function goose() {
    var C = '#fdfcf8';
    return wrap(
      '<ellipse cx="100" cy="202" rx="64" ry="42" fill="' + C + '" stroke="' + S + '" stroke-width="4"/>' +
      '<path d="M 82 176 q -6 -50 18 -70 q 24 20 18 70 z" fill="' + C + '" stroke="' + S + '" stroke-width="4"/>' +
      '<ellipse cx="100" cy="82" rx="37" ry="41" fill="' + C + '" stroke="' + S + '" stroke-width="4"/>' +
      eyes(85, 115, 74, 11, 0) +
      '<ellipse cx="100" cy="108" rx="21" ry="13" fill="#ff8f2e" stroke="' + S + '" stroke-width="3.5"/>' +
      '<ellipse cx="100" cy="96" rx="9" ry="7" fill="#ffab54" stroke="' + S + '" stroke-width="2.6"/>' +
      '<path d="M 82 108 q 18 7 36 0" fill="none" stroke="#d97a1e" stroke-width="2.6" stroke-linecap="round"/>' +
      '<ellipse cx="52" cy="200" rx="24" ry="18" fill="#f0ece0" transform="rotate(-14 52 200)"/>'
    );
  }

  /* ----------------------------- ЛЯГУШКА -------------------------------- */
  function frog() {
    var C = '#6fbf4a', D = '#8ed46b';
    return wrap(
      '<ellipse cx="100" cy="200" rx="64" ry="42" fill="' + C + '" stroke="' + S + '" stroke-width="4"/>' +
      '<ellipse cx="100" cy="210" rx="36" ry="26" fill="#d9ef9a"/>' +
      /* глазные бугорки */
      '<circle cx="64" cy="56" r="27" fill="' + D + '" stroke="' + S + '" stroke-width="4"/>' +
      '<circle cx="136" cy="56" r="27" fill="' + D + '" stroke="' + S + '" stroke-width="4"/>' +
      /* голова */
      '<ellipse cx="100" cy="112" rx="60" ry="48" fill="' + C + '" stroke="' + S + '" stroke-width="4"/>' +
      Art.eye(64, 54, 17, 0) + Art.eye(136, 54, 17, 0) +
      '<circle cx="88" cy="98" r="3.4" fill="#3f8f3a"/>' +
      '<circle cx="112" cy="98" r="3.4" fill="#3f8f3a"/>' +
      smile(100, 116, 40, 30, S, 5) +
      blush(52, 148, 126, 13, 8, '#ff9ab0')
    );
  }

  /* ------------------------------ МЫШКА --------------------------------- */
  function mouse() {
    var C = '#b9b3c2', D = '#cfc9d6';
    return wrap(
      '<ellipse cx="100" cy="200" rx="54" ry="40" fill="' + C + '" stroke="' + S + '" stroke-width="4"/>' +
      '<ellipse cx="100" cy="208" rx="26" ry="22" fill="#efeaf4"/>' +
      /* ушки */
      '<circle cx="48" cy="60" r="31" fill="' + C + '" stroke="' + S + '" stroke-width="4"/>' +
      '<circle cx="152" cy="60" r="31" fill="' + C + '" stroke="' + S + '" stroke-width="4"/>' +
      '<circle cx="48" cy="60" r="20" fill="#ffb6c1"/>' +
      '<circle cx="152" cy="60" r="20" fill="#ffb6c1"/>' +
      /* голова */
      '<ellipse cx="100" cy="108" rx="46" ry="44" fill="' + D + '" stroke="' + S + '" stroke-width="4"/>' +
      eyes(82, 118, 100, 12, 0) +
      '<ellipse cx="100" cy="130" rx="9" ry="7" fill="#ff8fa3" stroke="' + S + '" stroke-width="2.6"/>' +
      '<path d="M 100 137 v 6" stroke="' + S + '" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="M 100 143 q -8 8 -14 2 M 100 143 q 8 8 14 2" fill="none" stroke="' + S + '" stroke-width="2.8" stroke-linecap="round"/>' +
      whiskers(72, 132, -1, 30) + whiskers(128, 132, 1, 30)
    );
  }

  /* ---------------------------- МЕДВЕЖОНОК ------------------------------ */
  function bear() {
    var C = '#a3703f', D = '#c98a5a', L = '#d9b48a';
    return wrap(
      '<ellipse cx="100" cy="198" rx="62" ry="42" fill="' + C + '" stroke="' + S + '" stroke-width="4"/>' +
      '<ellipse cx="100" cy="208" rx="30" ry="24" fill="' + L + '"/>' +
      '<circle cx="54" cy="50" r="23" fill="' + C + '" stroke="' + S + '" stroke-width="4"/>' +
      '<circle cx="146" cy="50" r="23" fill="' + C + '" stroke="' + S + '" stroke-width="4"/>' +
      '<circle cx="54" cy="50" r="12" fill="' + D + '"/>' +
      '<circle cx="146" cy="50" r="12" fill="' + D + '"/>' +
      '<ellipse cx="100" cy="100" rx="53" ry="49" fill="' + C + '" stroke="' + S + '" stroke-width="4"/>' +
      eyes(78, 122, 90, 12, 0) +
      '<ellipse cx="100" cy="130" rx="33" ry="25" fill="' + L + '" stroke="' + S + '" stroke-width="3.5"/>' +
      '<ellipse cx="100" cy="120" rx="12" ry="9" fill="#3a2f2a"/>' +
      '<ellipse cx="96" cy="117" rx="3.6" ry="2.6" fill="#fff" opacity=".7"/>' +
      '<path d="M 100 129 v 6" stroke="' + S + '" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M 100 135 q -9 10 -16 2 M 100 135 q 9 10 16 2" fill="none" stroke="' + S + '" stroke-width="3.2" stroke-linecap="round"/>'
    );
  }

  /* ------------------------------ ОСЛИК --------------------------------- */
  function donkey() {
    var C = '#9aa0a8', D = '#7d838b', L = '#cfd4da';
    return wrap(
      '<ellipse cx="100" cy="200" rx="58" ry="42" fill="' + C + '" stroke="' + S + '" stroke-width="4"/>' +
      /* длинные уши */
      '<ellipse cx="64" cy="36" rx="14" ry="39" fill="' + C + '" stroke="' + S + '" stroke-width="4" transform="rotate(-14 64 36)"/>' +
      '<ellipse cx="136" cy="36" rx="14" ry="39" fill="' + C + '" stroke="' + S + '" stroke-width="4" transform="rotate(14 136 36)"/>' +
      '<ellipse cx="64" cy="38" rx="7" ry="26" fill="#b7bcc3" transform="rotate(-14 64 38)"/>' +
      '<ellipse cx="136" cy="38" rx="7" ry="26" fill="#b7bcc3" transform="rotate(14 136 38)"/>' +
      /* чубчик */
      '<path d="M 84 62 q 6 -26 18 -26 q 12 0 16 26 z" fill="' + D + '" stroke="' + S + '" stroke-width="3"/>' +
      /* голова */
      '<ellipse cx="100" cy="104" rx="45" ry="50" fill="' + C + '" stroke="' + S + '" stroke-width="4"/>' +
      eyes(80, 120, 94, 12, 0) +
      '<ellipse cx="100" cy="148" rx="33" ry="25" fill="' + L + '" stroke="' + S + '" stroke-width="3.5"/>' +
      '<ellipse cx="89" cy="144" rx="5.4" ry="7" fill="#7d838b"/>' +
      '<ellipse cx="111" cy="144" rx="5.4" ry="7" fill="#7d838b"/>' +
      smile(100, 158, 13, 10, '#7d838b', 3.4)
    );
  }

  /* ============================== СПИСОК ================================= */

  return [
    {
      id: 'cow', name: 'Корова', say: 'Му-у!', art: cow,
      voice: { wave: 'sawtooth', pitch: [[0, 150], [.12, 172], [.55, 150], [1, 108]],
               dur: 1.0, gain: .45, atk: .1, hold: .5, drive: .6, q: 5,
               filter: [[0, 700], [.3, 1050], [1, 420]],
               vib: { rate: 5.5, depth: 5 }, harm: .5, harmGain: .3 }
    },
    {
      id: 'cat', name: 'Кошка', say: 'Мяу!', art: cat,
      voice: { wave: 'sawtooth', pitch: [[0, 470], [.18, 780], [.45, 700], [1, 410]],
               dur: .62, gain: .3, atk: .05, hold: .45, drive: 1.2, q: 7,
               filter: [[0, 1200], [.25, 2700], [1, 900]],
               vib: { rate: 7, depth: 14 } }
    },
    {
      id: 'dog', name: 'Собака', say: 'Гав-гав!', art: dog,
      voice: { wave: 'sawtooth', pitch: [[0, 260], [.1, 300], [1, 145]],
               dur: .19, gain: .48, atk: .008, hold: .25, drive: 2, q: 3,
               filter: [[0, 1800], [.2, 2500], [1, 600]],
               noise: .55, noiseMul: 4, reps: 2, gap: .16, step: -.04 }
    },
    {
      id: 'horse', name: 'Лошадка', say: 'И-го-го!', art: horse,
      voice: { parts: [
        { wave: 'sawtooth', pitch: [[0, 420], [.1, 530], [1, 480]], dur: .28, gain: .28,
          filter: [[0, 2000], [1, 1400]], q: 4, drive: 1.5, vib: { rate: 18, depth: 40 } },
        { delay: .32, wave: 'sawtooth', pitch: [[0, 640], [.15, 700], [1, 230]], dur: .8, gain: .32,
          filter: [[0, 2600], [1, 800]], q: 5, drive: 2,
          vib: { rate: 26, depth: 60 }, trem: { rate: 24, depth: .5 } }
      ] }
    },
    {
      id: 'pig', name: 'Свинка', say: 'Хрю-хрю!', art: pig,
      voice: { wave: 'square', pitch: [[0, 148], [.3, 195], [1, 118]],
               dur: .22, gain: .34, atk: .015, hold: .4, drive: 3, q: 4,
               filter: [[0, 900], [.4, 1600], [1, 500]],
               trem: { rate: 26, depth: .75 }, noise: .5, noiseMul: 6,
               reps: 3, gap: .1, step: .03 }
    },
    {
      id: 'sheep', name: 'Овечка', say: 'Бе-е-е!', art: sheep,
      voice: { wave: 'sawtooth', pitch: [[0, 330], [.15, 365], [1, 295]],
               dur: .85, gain: .3, atk: .06, hold: .5, drive: 1.4, q: 5,
               filter: [[0, 1500], [.2, 2200], [1, 1000]],
               vib: { rate: 14, depth: 26 } }
    },
    {
      id: 'goat', name: 'Козочка', say: 'Ме-е-е!', art: goat,
      voice: { wave: 'sawtooth', pitch: [[0, 430], [.15, 470], [1, 380]],
               dur: .7, gain: .28, atk: .05, hold: .5, drive: 1.6, q: 6,
               filter: [[0, 1700], [.2, 2600], [1, 1100]],
               vib: { rate: 18, depth: 30 } }
    },
    {
      id: 'rooster', name: 'Петушок', say: 'Ку-ка-ре-ку!', art: rooster,
      voice: { parts: [
        { wave: 'sawtooth', pitch: [[0, 500], [1, 560]], dur: .22, gain: .44,
          filter: [[0, 1500], [1, 2000]], q: 4, drive: 1.8, ftype: 'bandpass' },
        { delay: .27, wave: 'sawtooth', pitch: [[0, 680], [1, 700]], dur: .18, gain: .44,
          filter: [[0, 2000], [1, 2200]], q: 4, drive: 1.8, ftype: 'bandpass' },
        { delay: .5, wave: 'sawtooth', pitch: [[0, 620], [.3, 900], [1, 860]], dur: .46, gain: .46,
          filter: [[0, 2200], [1, 2600]], q: 4, drive: 2, ftype: 'bandpass',
          vib: { rate: 9, depth: 18 } },
        { delay: 1.0, wave: 'sawtooth', pitch: [[0, 540], [1, 360]], dur: .34, gain: .44,
          filter: [[0, 1800], [1, 1100]], q: 4, drive: 2, ftype: 'bandpass' }
      ] }
    },
    {
      id: 'hen', name: 'Курочка', say: 'Ко-ко-ко!', art: hen,
      voice: { wave: 'square', pitch: [[0, 700], [.25, 840], [1, 420]],
               dur: .13, gain: .28, atk: .01, hold: .3, drive: 1.5, q: 6,
               filter: [[0, 1800], [.3, 3000], [1, 1200]],
               noise: .35, noiseMul: 3, reps: 4, gap: .09, step: -.02 }
    },
    {
      id: 'duck', name: 'Уточка', say: 'Кря-кря!', art: duck,
      voice: { wave: 'sawtooth', pitch: [[0, 300], [.2, 345], [1, 195]],
               dur: .2, gain: .32, atk: .012, hold: .4, drive: 4, q: 8,
               filter: [[0, 1100], [.3, 1900], [1, 700]],
               trem: { rate: 38, depth: .7 }, reps: 3, gap: .11, step: -.03 }
    },
    {
      id: 'goose', name: 'Гусь', say: 'Га-га-га!', art: goose,
      voice: { wave: 'sawtooth', pitch: [[0, 220], [.2, 265], [1, 155]],
               dur: .26, gain: .34, atk: .015, hold: .4, drive: 5, q: 9,
               filter: [[0, 800], [.3, 1400], [1, 560]],
               trem: { rate: 30, depth: .75 }, reps: 3, gap: .12, step: -.02 }
    },
    {
      id: 'frog', name: 'Лягушка', say: 'Ква-ква!', art: frog,
      voice: { wave: 'square', pitch: [[0, 175], [.25, 245], [1, 145]],
               dur: .28, gain: .3, atk: .02, hold: .45, drive: 3, q: 9,
               filter: [[0, 700], [.3, 1400], [1, 500]],
               trem: { rate: 45, depth: .85 }, reps: 3, gap: .16, step: .02 }
    },
    {
      id: 'mouse', name: 'Мышка', say: 'Пи-пи-пи!', art: mouse,
      voice: { wave: 'sine', pitch: [[0, 1900], [.3, 2550], [1, 2100]],
               dur: .11, gain: .42, atk: .015, hold: .4, q: 1,
               filter: [[0, 5000], [1, 4200]],
               harm: 2, harmGain: .18, reps: 3, gap: .07, step: .05 }
    },
    {
      id: 'bear', name: 'Медвежонок', say: 'Р-р-р!', art: bear,
      voice: { wave: 'sawtooth', pitch: [[0, 80], [.3, 96], [1, 60]],
               dur: 1.1, gain: .42, atk: .13, hold: .55, drive: 2.5, q: 6,
               filter: [[0, 500], [.3, 820], [1, 260]],
               vib: { rate: 22, depth: 12 }, trem: { rate: 19, depth: .45 },
               noise: .5, noiseMul: 5, noiseQ: .8, harm: .5, harmGain: .3 }
    },
    {
      id: 'donkey', name: 'Ослик', say: 'И-а! И-а!', art: donkey,
      voice: { parts: [
        { wave: 'sawtooth', pitch: [[0, 300], [.2, 530], [1, 490]], dur: .5, gain: .3,
          filter: [[0, 2200], [1, 1600]], q: 4, drive: 3,
          vib: { rate: 11, depth: 35 }, trem: { rate: 11, depth: .4 } },
        { delay: .54, wave: 'sawtooth', pitch: [[0, 260], [.2, 200], [1, 115]], dur: .62, gain: .34,
          filter: [[0, 1400], [1, 480]], q: 5, drive: 3.5,
          vib: { rate: 9, depth: 24 } }
      ] }
    }
  ];

})();
