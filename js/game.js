/* ==========================================================================
   game.js — сценарий игры.

   Цикл для самых маленьких: одно действие — одно событие, без проигрышей,
   без меню и без таймеров, которые что-то отнимают.

     едем  →  кузов вздрагивает  →  ЛЮБОЙ тап  →  крышка открывается,
     выглядывает зверёк, звучит его голос и название  →  едем дальше.

   Время игры считается в одном кадровом цикле, а не цепочкой setTimeout.
   Так игра не может «зависнуть»: даже если звук на каком-то устройстве
   бросит ошибку, следующий кадр всё равно придёт и сцена поедет дальше.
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

  /* Ни одна ошибка в звуке не должна ломать игру: звук — приятное
     дополнение, а картинка обязана ехать дальше при любых обстоятельствах. */
  function safe(fn, a, b) {
    try { return fn(a, b); } catch (e) { return null; }
  }

  var now = (window.performance && performance.now)
    ? function () { return performance.now(); }
    : function () { return Date.now(); };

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
  $('smoke').innerHTML  = '<i></i><i></i><i></i>';

  /* ------------------------------ масштаб -------------------------------- */

  var scale = 1;

  function fit() {
    var w = window.innerWidth, h = window.innerHeight;
    var portrait = h > w;
    /* трактор с прицепом — 560×250; оставляем поля по краям */
    var s = Math.min(w / (portrait ? 590 : 660), (h * (portrait ? 0.30 : 0.46)) / 250);
    scale = Math.max(0.3, Math.min(1.35, s));
  }

  /* насколько нужно увезти состав, чтобы он полностью скрылся за краем */
  function offX() {
    return window.innerWidth / 2 + 300 * scale + 40;
  }

  function draw() {
    el.rig.style.transform =
      'translateX(' + x.toFixed(1) + 'px) scale(' + scale.toFixed(3) + ')';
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

    el.animal.innerHTML = current.art();
    el.name.textContent = current.name;
    el.say.textContent = current.say;
    return current;
  }

  /* ------------------------------- фазы ---------------------------------- */

  var SPLASH = 0, DRIVE_IN = 1, WAIT = 2, OPEN = 3, CLOSING = 4, DRIVE_OUT = 5;

  var MS = {
    driveIn:  2000,   /* въезд */
    hint:     2400,   /* через сколько показать пальчик */
    open:     4600,   /* сколько зверь стоит и радуется */
    closing:   420,   /* ныряет обратно */
    driveOut: 1400    /* уезжает */
  };

  var phase = SPLASH;
  var phaseAt = 0;
  var x = 0, xFrom = 0, xTo = 0;
  var lastVoiceAt = 0;

  function setPhase(p) {
    phase = p;
    phaseAt = now();

    var driving = (p === DRIVE_IN || p === DRIVE_OUT);
    body.classList.toggle('is-driving', driving);
    body.classList.toggle('is-waiting', p === WAIT);
    if (p !== WAIT) body.classList.remove('show-hint');

    if (driving) safe(Snd.startEngine); else safe(Snd.stopEngine);
  }

  function easeOut(p) { return 1 - Math.pow(1 - p, 3); }
  function easeIn(p)  { return p * p * p; }

  function beginDriveIn() {
    nextAnimal();
    xFrom = -offX();
    xTo = 0;
    x = xFrom;
    setPhase(DRIVE_IN);
  }

  function beginWait() {
    x = 0;
    setPhase(WAIT);
    safe(Snd.honk);
  }

  function beginOpen() {
    setPhase(OPEN);
    body.classList.add('is-open');
    burst(boxScreenX(), boxScreenY(), 22);
    speak();
  }

  function beginClosing() {
    setPhase(CLOSING);
    el.animal.classList.remove('dance');
    body.classList.add('is-closing');
  }

  function beginDriveOut() {
    body.classList.remove('is-open');
    body.classList.remove('is-closing');
    xFrom = 0;
    xTo = offX();
    setPhase(DRIVE_OUT);
  }

  /* Название произносим из кадрового цикла, а не по таймеру: если звук
     животного не заладился, речь всё равно прозвучит вовремя. */
  var sayAt = 0, sayWhat = null;

  /* голос зверя, следом — название */
  function speak() {
    if (!current) return;
    lastVoiceAt = now();
    var a = current;
    var len = safe(Snd.play, a) || 0.7;
    sayAt = now() + len * 1000 + 260;
    sayWhat = a;
  }

  /* ------------------------------ кадры ---------------------------------- */

  var lastFrame = 0;

  function step(ts) {
    /* пока вкладка была скрыта, кадров не было — не даём игре «перескочить» */
    if (lastFrame && ts - lastFrame > 400) phaseAt += (ts - lastFrame - 16);
    lastFrame = ts;

    var el0 = ts - phaseAt;

    switch (phase) {

      case DRIVE_IN:
        x = xFrom + (xTo - xFrom) * easeOut(Math.min(1, el0 / MS.driveIn));
        if (el0 >= MS.driveIn) beginWait();
        break;

      case WAIT:
        if (el0 > MS.hint) body.classList.add('show-hint');
        break;

      case OPEN:
        if (el0 > 900) el.animal.classList.add('dance');
        if (el0 >= MS.open) beginClosing();
        break;

      case CLOSING:
        if (el0 >= MS.closing) beginDriveOut();
        break;

      case DRIVE_OUT:
        x = xFrom + (xTo - xFrom) * easeIn(Math.min(1, el0 / MS.driveOut));
        if (el0 >= MS.driveOut) beginDriveIn();
        break;
    }

    if (sayWhat && ts >= sayAt) {
      var a = sayWhat;
      sayWhat = null;
      if (phase === OPEN && current === a) safe(Snd.say, a);
    }

    draw();
  }

  function frame(ts) {
    /* следующий кадр запрашиваем ПЕРВЫМ делом: что бы ни случилось внутри,
       цикл не оборвётся и игра не встанет намертво */
    requestAnimationFrame(frame);
    try { step(ts); } catch (e) {}
  }

  /* ---------------------------- фейерверк -------------------------------- */

  var COLORS = ['#ffd23f', '#ff6f91', '#6dd44f', '#4fc3f7', '#c48cff', '#ff9a2e', '#fff'];

  /* центр кузова на экране — туда летят искры при открытии */
  function boxScreenX() { return window.innerWidth / 2 + (125 - 280) * scale + x; }
  function boxScreenY() { return window.innerHeight * 0.98 - 200 * scale; }

  function burst(cx, cy, count) {
    /* если малыш барабанит по экрану — не копим тысячи частиц */
    if (el.sparkles.childElementCount > 220) el.sparkles.textContent = '';

    var ring = document.createElement('u');
    ring.style.left = cx + 'px';
    ring.style.top = cy + 'px';
    el.sparkles.appendChild(ring);

    var frag = document.createDocumentFragment();
    for (var i = 0; i < count; i++) {
      var b = document.createElement('b');
      var ang = (Math.PI * 2 * i) / count + Math.random() * 0.5;
      var dist = 60 + Math.random() * 120;
      var size = 8 + Math.random() * 10;

      b.style.left = cx + 'px';
      b.style.top = cy + 'px';
      b.style.width = b.style.height = size.toFixed(0) + 'px';
      b.style.background = COLORS[(Math.random() * COLORS.length) | 0];
      if (i % 3 === 0) b.style.borderRadius = '3px';
      b.style.setProperty('--dx', (Math.cos(ang) * dist).toFixed(0) + 'px');
      b.style.setProperty('--dy', (Math.sin(ang) * dist).toFixed(0) + 'px');
      b.style.setProperty('--rot', ((Math.random() * 720 - 360) | 0) + 'deg');
      b.style.animationDelay = (Math.random() * 0.08).toFixed(2) + 's';
      frag.appendChild(b);
    }
    el.sparkles.appendChild(frag);

    setTimeout(function () {
      if (ring.parentNode) ring.remove();
      for (var k = 0; k < count; k++) {
        var n = el.sparkles.querySelector('b');
        if (n) n.remove();
      }
    }, 1300);
  }

  /* -------------------------------- ввод --------------------------------- */

  function tap(px, py) {
    /* Салют — на КАЖДОЕ касание, в любой момент игры. Малыш всегда видит
       ответ на своё нажатие, даже пока трактор ещё едет. */
    burst(px, py, 16);
    safe(Snd.pop);

    switch (phase) {

      case WAIT:
        beginOpen();
        break;

      case OPEN:
        /* тапают ещё и ещё — повторяем голос и продлеваем показ */
        if (now() - lastVoiceAt > 700) {
          speak();
          phaseAt = now();
          burst(boxScreenX(), boxScreenY(), 18);
        }
        break;

      case DRIVE_IN:
      case DRIVE_OUT:
        /* торопим трактор, чтобы нажатие не осталось «без ответа» */
        var total = (phase === DRIVE_IN) ? MS.driveIn : MS.driveOut;
        var done = now() - phaseAt;
        if (done < total * 0.72) phaseAt = now() - total * 0.72;
        break;
    }
  }

  function pointFrom(e) {
    if (e.touches && e.touches.length) return [e.touches[0].clientX, e.touches[0].clientY];
    if (e.clientX != null) return [e.clientX, e.clientY];
    return [window.innerWidth / 2, window.innerHeight / 2];
  }

  function onDown(e) {
    if (phase === SPLASH) return;
    if (e.cancelable) e.preventDefault();
    var p = pointFrom(e);
    tap(p[0], p[1]);
  }

  if (window.PointerEvent) {
    el.stage.addEventListener('pointerdown', onDown);
  } else {
    el.stage.addEventListener('touchstart', onDown, { passive: false });
    el.stage.addEventListener('mousedown', onDown);
  }

  document.addEventListener('keydown', function (e) {
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      if (phase === SPLASH) start();
      else tap(window.innerWidth / 2, window.innerHeight / 2);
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
    safe(Snd.setMuted, m);
    if (m) safe(Snd.stopEngine);
    else if (phase === DRIVE_IN || phase === DRIVE_OUT) safe(Snd.startEngine);
    try { localStorage.setItem(MUTE_KEY, m ? '1' : '0'); } catch (e) {}
  }

  var muted = false;
  try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch (e) {}
  body.classList.toggle('is-muted', muted);

  el.muteBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    applyMute(!Snd.isMuted());
  });
  el.muteBtn.addEventListener('pointerdown', function (e) { e.stopPropagation(); });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      safe(Snd.stopEngine);
      safe(Snd.shutUp);
    } else if (phase === DRIVE_IN || phase === DRIVE_OUT) {
      safe(Snd.startEngine);
    }
  });

  /* ------------------------------- старт --------------------------------- */

  var started = false;

  function start() {
    if (started) return;
    started = true;

    /* разблокировка звука обязана произойти внутри жеста пользователя */
    safe(Snd.init);
    safe(Snd.resume);
    safe(Snd.primeSpeech);
    applyMute(muted);

    el.splash.classList.add('gone');
    setTimeout(function () { el.splash.style.display = 'none'; }, 500);

    fit();
    beginDriveIn();
    requestAnimationFrame(frame);
  }

  el.playBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    start();
  });
  el.splash.addEventListener('click', start);

  fit();
  x = -offX();
  draw();

})();
