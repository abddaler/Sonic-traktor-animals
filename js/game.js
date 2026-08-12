/* ==========================================================================
   game.js — сценарий игры.

   Цикл для самых маленьких: одно действие — одно событие, без проигрышей,
   без меню и без таймеров, которые что-то отнимают.

     едем  →  кузов вздрагивает  →  ЛЮБОЙ тап  →  крышка открывается,
     выглядывает зверёк, звучит его голос и название  →  едем дальше.
   ========================================================================== */

(function () {

  'use strict';

  var body = document.body;
  var $ = function (id) { return document.getElementById(id); };

  var el = {
    stage:    $('stage'),
    rig:      $('rig'),
    tractor:  $('tractor'),
    boxBack:  $('boxBack'),
    boxFront: $('boxFront'),
    lid:      $('lid'),
    animal:   $('animal'),
    label:    $('label'),
    name:     $('labelName'),
    say:      $('labelSay'),
    sparkles: $('sparkles'),
    splash:   $('splash'),
    splashTr: $('splashTractor'),
    playBtn:  $('playBtn'),
    muteBtn:  $('muteBtn')
  };

  /* --------------------------- построение сцены -------------------------- */

  function layer(id, svgStr) {
    var host = $(id);
    if (host) host.innerHTML = '<div class="tape">' + svgStr + svgStr + '</div>';
  }

  layer('layerClouds', Art.tileClouds());
  layer('layerHills',  Art.tileHills());
  layer('layerTrees',  Art.tileTrees());
  layer('layerField',  Art.tileField());
  layer('layerGrass',  Art.tileGrass());

  el.tractor.innerHTML  = Art.tractor('main');
  el.boxBack.innerHTML  = Art.boxBack();
  el.boxFront.innerHTML = Art.boxFront();
  el.lid.innerHTML      = Art.lid();
  el.splashTr.innerHTML = Art.tractor('splash');

  el.rig.querySelectorAll('.smoke').length; /* дым уже в разметке */
  $('smoke').innerHTML = '<i></i><i></i><i></i>';

  /* ------------------------------ масштаб -------------------------------- */

  var scale = 1;

  function fit() {
    var w = window.innerWidth, h = window.innerHeight;
    var portrait = h > w;
    /* трактор с прицепом — 560×250; оставляем поля по краям */
    var s = Math.min(w / (portrait ? 590 : 660), (h * (portrait ? 0.30 : 0.46)) / 250);
    scale = Math.max(0.3, Math.min(1.35, s));
    place(currentX, false);
  }

  function offX() {
    /* насколько нужно увезти состав, чтобы он полностью скрылся за краем */
    return window.innerWidth / 2 + 300 * scale + 40;
  }

  var currentX = 0;

  function place(x, animated, seconds, easing) {
    currentX = x;
    el.rig.style.transition = animated
      ? 'transform ' + (seconds || 2.4) + 's ' + (easing || 'cubic-bezier(.3,.5,.4,1)')
      : 'none';
    el.rig.style.transform = 'translateX(' + x.toFixed(1) + 'px) scale(' + scale.toFixed(3) + ')';
  }

  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', function () { setTimeout(fit, 120); });

  /* ------------------------- очередь животных ---------------------------- */

  var queue = [];
  var current = null;

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function nextAnimal() {
    if (!queue.length) {
      queue = shuffle(ANIMALS.slice());
      /* чтобы один и тот же зверь не повторился на стыке кругов */
      if (current && queue[0] === current && queue.length > 1) {
        var t = queue[0]; queue[0] = queue[1]; queue[1] = t;
      }
    }
    current = queue.shift();
    return current;
  }

  /* ------------------------------ таймеры -------------------------------- */

  var timers = [];

  function later(fn, ms) {
    var id = setTimeout(function () {
      timers = timers.filter(function (t) { return t !== id; });
      fn();
    }, ms);
    timers.push(id);
    return id;
  }

  function clearTimers() {
    timers.forEach(clearTimeout);
    timers = [];
  }

  /* -------------------------------- фазы --------------------------------- */

  var phase = 'splash';   /* splash | driving | waiting | open | closing */
  var lastVoiceAt = 0;

  function setPhase(p) {
    phase = p;
    body.classList.toggle('is-driving', p === 'driving');
    body.classList.toggle('is-waiting', p === 'waiting');
    if (p !== 'waiting') body.classList.remove('show-hint');
  }

  /* --- 1. трактор въезжает --- */
  function driveIn() {
    clearTimers();
    setPhase('driving');

    var a = nextAnimal();
    el.animal.innerHTML = a.art();
    el.name.textContent = a.name;
    el.say.textContent = a.say;

    Snd.startEngine();

    place(-offX(), false);
    /* принудительный reflow, иначе браузер «склеит» два состояния */
    void el.rig.offsetWidth;
    place(0, true, 2.5);

    later(arrive, 2550);
  }

  /* --- 2. приехали, кузов вздрагивает, ждём тап --- */
  function arrive() {
    setPhase('waiting');
    Snd.stopEngine();
    Snd.honk();
    later(function () {
      if (phase === 'waiting') body.classList.add('show-hint');
    }, 2600);
  }

  /* --- 3. открываем кузов --- */
  function open() {
    clearTimers();
    setPhase('open');
    body.classList.add('is-open');

    sparkle();
    voice();

    later(function () { el.animal.classList.add('dance'); }, 900);
    later(close, 5200);
  }

  /* голос зверя + название голосом и крупными буквами */
  function voice() {
    if (!current) return;
    lastVoiceAt = Date.now();
    var len = Snd.play(current.voice) || 0.6;
    var a = current;
    later(function () {
      if (phase === 'open' && current === a) Snd.say(a.name + '! ' + a.say);
    }, Math.round(len * 1000) + 320);
  }

  /* --- 4. зверёк прячется, едем дальше --- */
  function close() {
    clearTimers();
    setPhase('closing');
    el.animal.classList.remove('dance');
    body.classList.add('is-closing');

    later(function () {
      body.classList.remove('is-open');
      body.classList.remove('is-closing');
      driveOut();
    }, 420);
  }

  function driveOut() {
    setPhase('driving');
    Snd.startEngine();
    place(offX(), true, 1.9, 'cubic-bezier(.5,0,.7,.5)');
    later(driveIn, 1950);
  }

  /* ------------------------------ искорки -------------------------------- */

  var COLORS = ['#ffd23f', '#ff6f91', '#6dd44f', '#4fc3f7', '#c48cff', '#fff'];

  function sparkle() {
    var w = window.innerWidth, h = window.innerHeight;
    /* центр кузова в экранных координатах */
    var cx = w / 2 + (125 - 280) * scale + currentX;
    var cy = h * 0.98 - 200 * scale;

    for (var i = 0; i < 16; i++) {
      var b = document.createElement('b');
      var ang = (Math.PI * 2 * i) / 16 + Math.random() * 0.4;
      var dist = (70 + Math.random() * 110) * Math.max(0.6, scale);
      b.style.left = (cx - 7) + 'px';
      b.style.top = (cy - 7) + 'px';
      b.style.background = COLORS[i % COLORS.length];
      b.style.setProperty('--dx', (Math.cos(ang) * dist).toFixed(0) + 'px');
      b.style.setProperty('--dy', (Math.sin(ang) * dist - 40).toFixed(0) + 'px');
      b.style.animationDelay = (Math.random() * 0.12).toFixed(2) + 's';
      el.sparkles.appendChild(b);
      (function (node) { setTimeout(function () { node.remove(); }, 1200); })(b);
    }
  }

  /* -------------------------------- ввод --------------------------------- */

  function tap() {
    if (phase === 'waiting') {
      open();
    } else if (phase === 'open') {
      /* малыши любят нажимать ещё и ещё — повторяем голос */
      if (Date.now() - lastVoiceAt > 900) {
        voice();
        sparkle();
        clearTimers();
        later(close, 5200);
      }
    }
    /* во время движения тапы просто игнорируются — нечего ломать */
  }

  function bindTap(node, fn) {
    if (window.PointerEvent) {
      node.addEventListener('pointerdown', fn);
    } else {
      node.addEventListener('touchstart', function (e) { e.preventDefault(); fn(e); }, { passive: false });
      node.addEventListener('mousedown', fn);
    }
  }

  bindTap(el.stage, function (e) {
    if (phase === 'splash') return;
    e.preventDefault();
    tap();
  });

  document.addEventListener('keydown', function (e) {
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      if (phase === 'splash') start(); else tap();
    }
  });

  /* блокируем «лишние» жесты: контекстное меню, зум двойным тапом, скролл */
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
  document.addEventListener('touchmove', function (e) {
    if (e.touches.length > 1) e.preventDefault();
  }, { passive: false });
  document.addEventListener('dblclick', function (e) { e.preventDefault(); });

  /* ------------------------------- звук ---------------------------------- */

  var MUTE_KEY = 'sinij-traktor-muted';

  function applyMute(m) {
    body.classList.toggle('is-muted', m);
    Snd.setMuted(m);
    if (m) Snd.stopEngine();
    else if (phase === 'driving') Snd.startEngine();
    try { localStorage.setItem(MUTE_KEY, m ? '1' : '0'); } catch (e) {}
  }

  var muted = false;
  try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch (e) {}
  body.classList.toggle('is-muted', muted);

  el.muteBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    applyMute(!Snd.isMuted());
  });
  bindTap(el.muteBtn, function (e) { e.stopPropagation(); });

  /* фоновая вкладка — тишина */
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      Snd.stopEngine();
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    } else if (phase === 'driving') {
      Snd.startEngine();
    }
  });

  /* ------------------------------- старт --------------------------------- */

  var started = false;

  function start() {
    if (started) return;
    started = true;

    /* разблокировка звука обязана произойти внутри жеста пользователя */
    Snd.init();
    Snd.resume();
    Snd.primeSpeech();
    applyMute(muted);

    el.splash.classList.add('gone');
    later(function () { el.splash.style.display = 'none'; }, 500);

    fit();
    driveIn();
  }

  el.playBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    start();
  });
  el.splash.addEventListener('click', start);

  fit();
  place(-offX(), false);

})();
