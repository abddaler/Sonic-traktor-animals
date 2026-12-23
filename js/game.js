/* ==========================================================================
   game.js — сценарий игры «Тук-тук! Кто там?»

   КРУГ ИГРЫ (повторяется бесконечно, каждый раз новая тема):

     1. ЗНАКОМСТВО — три слова подряд:
        в домике кто-то стучится → ребёнок жмёт на экран → дверь открывается,
        гость выпрыгивает, звучит его голос и название → гость уходит на полочку.

     2. ВИКТОРИНА — три вопроса по этим же трём словам:
        «Где собака?» → ребёнок жмёт на карточку → похвала.
        Ошибка никогда не наказывает: мягкая подсказка, после двух
        промахов правильная карточка начинает светиться.

     3. НАГРАДА — песенка на несколько секунд, все трое танцуют, конфетти.

   УСТРОЙСТВО: не цепочка setTimeout, а один requestAnimationFrame-цикл с
   временем фазы. Это принципиально: если звук упадёт (а Web Audio на iOS
   падает после входящего звонка), таймер продолжения не потеряется и игра
   не встанет. Каждый вызов наружу обёрнут в safe().
   ========================================================================== */

(function () {
  'use strict';

  /* ----------------------------- элементы ------------------------------- */

  var $ = function (id) { return document.getElementById(id); };

  var body = document.body;
  var elScene = $('scene'), elDecor = $('decor');
  var elMascot = $('mascot'), elBubble = $('bubble'), elBubbleText = $('bubbleText');
  var elHouseBody = $('houseBody'), elHole = $('hole'), elDoor = $('door');
  var elGuest = $('guest'), elCaption = $('caption');
  var elCards = $('cards'), elDancers = $('dancers');
  var elShelf = $('shelf'), elDots = $('dots'), elFx = $('fx');
  var elSplash = $('splash'), elSplashArt = $('splashArt'), elPlay = $('playBtn');
  var elMute = $('mute');

  /* ------------------------------- фазы --------------------------------- */

  var SPLASH = 0, LEARN_WAIT = 1, LEARN_SHOW = 2, LEARN_HIDE = 3,
      QUIZ_ASK = 4, QUIZ_GOOD = 5, PARTY = 6;

  var MS = {
    hintAt:    2800,   /* молчит — подсказываем голосом */
    show:      3400,   /* держим гостя открытым */
    showMax:  10000,   /* дольше не держим, даже если по экрану барабанят */
    hide:       760,   /* дверь закрывается */
    askAt:      620,   /* пауза перед вопросом */
    reAsk:     7000,   /* повтор вопроса */
    tipAt:    14000,   /* совсем не жмёт — подсвечиваем правильную */
    good:      2300,   /* празднуем верный ответ */
    party:     7200    /* песенка */
  };

  var phase = SPLASH;
  var phaseAt = 0;          /* момент входа в фазу; нажатия могут его двигать */
  var phaseStarted = 0;     /* а это — честное начало фазы, его не двигает никто */
  var now = 0;
  var lastFrame = 0;
  var hinted = false;
  var asked = false;
  var reAsked = 0;

  /* --------------------------- состояние круга --------------------------- */

  var themeAt = -1;         /* индекс текущей темы */
  var theme = null;
  var trio = [];            /* три слова круга */
  var learnAt = 0;          /* какое из трёх сейчас учим */
  var quizOrder = [];       /* порядок вопросов */
  var quizAt = 0;
  var target = null;        /* что сейчас ищем */
  var wrongs = 0;
  var cardEls = [];

  /* Чтобы слова не повторялись: у каждой темы свой перемешанный круг. */
  var bags = {};

  /* ----------------------------- утилиты --------------------------------- */

  function safe(fn, a, b) { try { return fn(a, b); } catch (e) { return null; } }

  function shuffle(a) {
    var r = a.slice(), i, j, t;
    for (i = r.length - 1; i > 0; i--) {
      j = (Math.random() * (i + 1)) | 0;
      t = r[i]; r[i] = r[j]; r[j] = t;
    }
    return r;
  }

  /* Берёт n слов из темы так, чтобы обойти весь словарь до повторов. */
  function draw(t, n) {
    if (!bags[t.id]) bags[t.id] = shuffle(t.items);
    if (bags[t.id].length < n) bags[t.id] = bags[t.id].concat(shuffle(t.items));
    return bags[t.id].splice(0, n);
  }

  function setPhase(p) {
    phase = p;
    phaseAt = now;
    phaseStarted = now;
    hinted = false;
    asked = false;
    reAsked = 0;

    body.classList.toggle('ph-learn', p === LEARN_WAIT || p === LEARN_SHOW || p === LEARN_HIDE);
    body.classList.toggle('ph-quiz', p === QUIZ_ASK || p === QUIZ_GOOD);
    body.classList.toggle('ph-party', p === PARTY);
    body.classList.toggle('knocking', p === LEARN_WAIT);
    body.classList.toggle('open', p === LEARN_SHOW);
  }

  function mood(m) {
    body.classList.toggle('m-happy', m === 'happy');
    body.classList.toggle('m-ask', m === 'ask');
    elMascot.innerHTML = safe(Art.mascot, m === 'happy' ? 'happy' : m === 'ask' ? 'ask' : 'idle') || '';
  }

  function bubble(text) {
    if (text) {
      elBubbleText.textContent = text;
      elBubble.classList.add('on');
    } else {
      elBubble.classList.remove('on');
    }
  }

  /* ------------------------------ салют ---------------------------------- */

  var COLORS = ['#ff5f7e', '#ffd34d', '#5fd16e', '#4aa6e0', '#b97cf0', '#ff9d3b', '#fff'];
  var live = 0;

  function burst(x, y, count) {
    if (live > 220) return;
    count = count || 16;

    var made = [];

    var ring = document.createElement('u');
    ring.style.left = x + 'px';
    ring.style.top = y + 'px';
    elFx.appendChild(ring);
    made.push(ring);

    var frag = document.createDocumentFragment(), i;
    for (i = 0; i < count; i++) {
      var a = Math.random() * Math.PI * 2;
      var d = 40 + Math.random() * 130;
      var b = document.createElement('b');
      b.style.left = x + 'px';
      b.style.top = y + 'px';
      b.style.background = COLORS[(Math.random() * COLORS.length) | 0];
      b.style.setProperty('--dx', (Math.cos(a) * d).toFixed(1) + 'px');
      b.style.setProperty('--dy', (Math.sin(a) * d).toFixed(1) + 'px');
      b.style.setProperty('--rot', ((Math.random() * 720 - 360) | 0) + 'deg');
      b.style.animationDelay = (Math.random() * 0.08).toFixed(3) + 's';
      frag.appendChild(b);
      made.push(b);
    }
    elFx.appendChild(frag);
    live += made.length;

    /* Убираем ровно свои узлы: иначе параллельные залпы отгрызают чужие. */
    setTimeout(function () {
      for (var k = 0; k < made.length; k++) {
        if (made[k].parentNode === elFx) elFx.removeChild(made[k]);
      }
      live = Math.max(0, live - made.length);
    }, 1300);
  }

  /* Конфетти награды — сыплется сверху несколько секунд. */
  function confetti(n) {
    var made = [], frag = document.createDocumentFragment(), i;
    for (i = 0; i < n; i++) {
      var s = document.createElement('s');
      s.style.left = (Math.random() * 100).toFixed(1) + '%';
      s.style.background = COLORS[(Math.random() * COLORS.length) | 0];
      s.style.animationDuration = (2.1 + Math.random() * 1.9).toFixed(2) + 's';
      s.style.animationDelay = (Math.random() * 2.6).toFixed(2) + 's';
      s.style.setProperty('--rot', ((Math.random() * 1080 - 540) | 0) + 'deg');
      if (Math.random() < 0.4) s.style.borderRadius = '50%';
      frag.appendChild(s);
      made.push(s);
    }
    elFx.appendChild(frag);
    setTimeout(function () {
      for (var k = 0; k < made.length; k++) {
        if (made[k].parentNode === elFx) elFx.removeChild(made[k]);
      }
    }, 6400);
  }

  /* ---------------------------- смена темы -------------------------------- */

  function nextTheme() {
    themeAt = (themeAt + 1) % WORDS.THEMES.length;
    theme = WORDS.THEMES[themeAt];

    body.style.setProperty('--sky1', theme.sky[0]);
    body.style.setProperty('--sky2', theme.sky[1]);
    body.style.setProperty('--g1', theme.ground[0]);
    body.style.setProperty('--g2', theme.ground[1]);

    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme.sky[0]);

    trio = draw(theme, 3);
    learnAt = 0;

    elShelf.innerHTML = '';
    elDots.innerHTML = '';

    startLearn();
  }

  /* --------------------------- 1. ЗНАКОМСТВО ------------------------------ */

  function startLearn() {
    elGuest.innerHTML = '';
    elCaption.classList.remove('on');
    mood('idle');
    bubble(learnAt === 0 ? theme.intro : 'Тук-тук! Кто там?');
    setPhase(LEARN_WAIT);
    safe(Snd.knock);
  }

  function openDoor() {
    var item = trio[learnAt];
    if (!item) { startQuiz(); return; }

    elGuest.innerHTML = '<div class="g-in">' + (safe(item.art) || '') + '</div>';
    elCaption.textContent = item.name;
    mood('happy');
    bubble(item.name + ' — ' + item.say);

    setPhase(LEARN_SHOW);

    safe(Snd.play, item);
    /* название — чуть позже голоса, чтобы они не наложились */
    sayAt = now + 820;
    sayWhat = item;

    var r = elGuest.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height * 0.45, 20);
    capAt = now + 420;
  }

  function closeDoor() {
    var item = trio[learnAt];

    /* гость переезжает на полочку */
    if (item) {
      var slot = document.createElement('div');
      slot.innerHTML = safe(item.art) || '';
      elShelf.appendChild(slot);
    }

    elCaption.classList.remove('on');
    mood('idle');
    bubble('');
    setPhase(LEARN_HIDE);
  }

  /* --------------------------- 2. ВИКТОРИНА ------------------------------- */

  function startQuiz() {
    quizOrder = shuffle([0, 1, 2]);
    quizAt = 0;

    elDots.innerHTML = '';
    for (var i = 0; i < 3; i++) elDots.appendChild(document.createElement('i'));

    askQuestion();
  }

  function askQuestion() {
    target = trio[quizOrder[quizAt]] || trio[0];
    wrongs = 0;

    /* карточки каждый раз в новом порядке — чтобы ребёнок искал картинку,
       а не запоминал, что правильная всегда слева */
    var order = shuffle(trio);
    elCards.innerHTML = '';
    cardEls = [];

    order.forEach(function (item) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'card alive';
      btn.setAttribute('aria-label', item.name);
      var box = document.createElement('div');
      box.innerHTML = safe(item.art) || '';
      btn.appendChild(box);
      btn._item = item;
      elCards.appendChild(btn);
      cardEls.push(btn);
    });

    mood('ask');
    bubble('Где ' + target.name.toLowerCase() + '?');
    setPhase(QUIZ_ASK);
  }

  function answer(btn) {
    if (phase !== QUIZ_ASK || !btn || !btn._item) return;

    var r = btn.getBoundingClientRect();

    if (btn._item === target) {
      /* --- верно --- */
      cardEls.forEach(function (c) {
        c.classList.remove('tip', 'alive');
        if (c !== btn) c.classList.add('fade');
      });
      btn.classList.add('good');

      mood('happy');
      bubble('Молодец! ' + target.name + '!');

      safe(Snd.yay);
      safe(Snd.play, target);
      sayAt = now + 760;
      sayPraise = target;
      sayWhat = null;

      burst(r.left + r.width / 2, r.top + r.height / 2, 30);

      var dot = elDots.children[quizAt];
      if (dot) dot.classList.add('done');

      setPhase(QUIZ_GOOD);
    } else {
      /* --- мимо: мягко, без наказания --- */
      wrongs++;
      btn.classList.remove('alive');
      btn.classList.add('bad');
      (function (b) { setTimeout(function () { b.classList.remove('bad'); }, 460); })(btn);

      mood('idle');
      bubble('Это ' + btn._item.name.toLowerCase() + '. А где ' + target.name.toLowerCase() + '?');

      safe(Snd.nope);
      sayAt = now + 380;
      sayNudge = [btn._item, target];
      sayWhat = null;

      if (wrongs >= 2) showTip();
      /* фаза не меняется: ребёнок может пробовать сколько угодно,
         но отсчёт повтора вопроса начинаем заново */
      phaseAt = now;
      asked = true;
      reAsked = 0;
    }
  }

  function showTip() {
    cardEls.forEach(function (c) {
      if (c._item === target) c.classList.add('tip');
    });
  }

  /* ---------------------------- 3. НАГРАДА -------------------------------- */

  function startParty() {
    elDancers.innerHTML = '';
    trio.forEach(function (item) {
      var d = document.createElement('div');
      d.innerHTML = safe(item.art) || '';
      elDancers.appendChild(d);
    });

    mood('happy');
    bubble('Ура! Молодец!');
    setPhase(PARTY);

    confetti(70);
    safe(Snd.tune);
    sayAt = now + 400;
    sayText = 'Ура! Ты всё нашёл! Молодец!';
  }

  /* ------------------------ отложенные действия ---------------------------
     Речь и подпись не вешаем на setTimeout: если вкладку свернут, таймеры
     врут. Проверяем в цикле — так всё звучит вовремя или не звучит вовсе.
     ------------------------------------------------------------------------ */

  var sayAt = 0, sayWhat = null, sayPraise = null, sayNudge = null, sayText = null;
  var capAt = 0;

  function dueWork() {
    if (capAt && now >= capAt) {
      capAt = 0;
      if (phase === LEARN_SHOW) elCaption.classList.add('on');
    }
    if (!sayAt || now < sayAt) return;
    sayAt = 0;
    if (sayWhat) { safe(Snd.name, sayWhat); sayWhat = null; }
    else if (sayPraise) { safe(Snd.praise, sayPraise); sayPraise = null; }
    else if (sayNudge) { safe(Snd.nudge, sayNudge[0], sayNudge[1]); sayNudge = null; }
    else if (sayText) { safe(Snd.speak, sayText, 1.0, 1.35); sayText = null; }
  }

  /* ------------------------------ цикл ------------------------------------ */

  function step(ts) {
    /* Вкладку свернули — время ушло вперёд. Сдвигаем начало фазы, иначе
       сцена перескочит через несколько шагов разом. */
    if (lastFrame && ts - lastFrame > 400) {
      var skip = ts - lastFrame - 16;
      phaseAt += skip;
      phaseStarted += skip;
      if (sayAt) sayAt += skip;
      if (capAt) capAt += skip;
    }
    lastFrame = ts;
    now = ts;

    var el = now - phaseAt;
    dueWork();

    switch (phase) {

      case LEARN_WAIT:
        if (!hinted && el > MS.hintAt) {
          hinted = true;
          safe(Snd.knock);
          safe(Snd.speak, 'Тук-тук! Кто там? Нажми!', 0.95, 1.2);
        }
        break;

      case LEARN_SHOW:
        /* Второе условие — страховка от настоящего зависания: повторное
           нажатие продлевает показ (ребёнок хочет послушать ещё раз), но
           если он барабанит по экрану не переставая, отсчёт сбрасывался бы
           бесконечно и игра не шла бы дальше. Дольше MS.showMax не держим. */
        if (el > MS.show || now - phaseStarted > MS.showMax) closeDoor();
        break;

      case LEARN_HIDE:
        if (el > MS.hide) {
          learnAt++;
          if (learnAt < trio.length) startLearn();
          else startQuiz();
        }
        break;

      case QUIZ_ASK:
        /* вопрос задаём не мгновенно: сначала карточки должны появиться */
        if (!asked && el > MS.askAt) {
          asked = true;
          safe(Snd.ask, target);
        }
        /* молчит — повторяем вопрос, а потом подсвечиваем правильную */
        if (asked && el > MS.reAsk * (reAsked + 1)) {
          reAsked++;
          safe(Snd.ask, target);
        }
        /* Считаем от честного начала вопроса: иначе ребёнок, который жмёт
           мимо карточек, никогда не дождётся подсветки правильной. */
        if (now - phaseStarted > MS.tipAt) showTip();
        break;

      case QUIZ_GOOD:
        if (el > MS.good) {
          quizAt++;
          if (quizAt < 3) askQuestion();
          else startParty();
        }
        break;

      case PARTY:
        if (el > MS.party) nextTheme();
        break;
    }
  }

  function frame(ts) {
    requestAnimationFrame(frame);   /* ПЕРВЫМ делом — цикл не оборвётся */
    try { step(ts); } catch (e) {}
  }

  /* ----------------------------- касания ---------------------------------- */

  function tap(px, py, targetEl) {
    /* Ни одно касание не остаётся без ответа — это половина ощущения
       «игра живая». Салют и нотка всегда, что бы ни происходило. */
    burst(px, py, 14);
    safe(Snd.tap);

    var card = targetEl && targetEl.closest ? targetEl.closest('.card') : null;

    switch (phase) {
      case LEARN_WAIT:
        openDoor();
        break;

      case LEARN_SHOW:
        /* повтор слова, если ребёнок жмёт ещё раз */
        if (now - phaseAt > 700) {
          safe(Snd.play, trio[learnAt]);
          sayAt = now + 700;
          sayWhat = trio[learnAt];
          phaseAt = now;
        }
        break;

      case LEARN_HIDE:
        phaseAt = now - MS.hide;    /* не ждём — сразу дальше */
        break;

      case QUIZ_ASK:
        if (card) answer(card);
        else { safe(Snd.ask, target); phaseAt = now - MS.askAt; asked = true; reAsked = 0; }
        break;

      case QUIZ_GOOD:
        phaseAt = now - MS.good + 400;
        break;

      case PARTY:
        break;
    }
  }

  elScene.addEventListener('pointerdown', function (e) {
    if (phase === SPLASH) return;
    if (e.target === elMute || (e.target.closest && e.target.closest('.mute'))) return;
    safe(Snd.resume);
    tap(e.clientX, e.clientY, e.target);
  }, { passive: true });

  /* Контекстное меню по долгому нажатию ребёнку ни к чему. */
  elScene.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  /* ------------------------------ запуск ---------------------------------- */

  function paintStatic() {
    elHouseBody.innerHTML = safe(Art.house, 'h') || '';
    elHole.innerHTML = safe(Art.doorway) || '';
    elDoor.innerHTML = safe(Art.door, 'd') || '';

    elDecor.innerHTML =
      '<div class="d-sun">' + (safe(Art.sun) || '') + '</div>' +
      '<div class="d-cloud c1">' + (safe(Art.cloud) || '') + '</div>' +
      '<div class="d-cloud c2">' + (safe(Art.cloud) || '') + '</div>' +
      '<div class="d-tree t1">' + (safe(Art.tree) || '') + '</div>' +
      '<div class="d-tree t2">' + (safe(Art.tree) || '') + '</div>' +
      '<div class="d-bush b1">' + (safe(Art.bush) || '') + '</div>' +
      '<div class="d-bush b2">' + (safe(Art.bush, '#6cc455') || '') + '</div>';

    elSplashArt.innerHTML =
      '<div class="sa-house">' + (safe(Art.house, 's') || '') + '</div>' +
      '<div class="sa-mascot">' + (safe(Art.mascot, 'happy') || '') + '</div>';

    mood('idle');
  }

  function start() {
    elSplash.classList.add('gone');
    setTimeout(function () { elSplash.style.display = 'none'; }, 500);

    safe(Snd.init);
    safe(Snd.resume);
    safe(Snd.primeSpeech);   /* разблокировка речи внутри жеста — нужно iOS */
    safe(Snd.musicStart);    /* фоновая музыка — тоже только внутри жеста */

    nextTheme();
  }

  elPlay.addEventListener('click', function (e) {
    e.stopPropagation();
    start();
  });

  elMute.addEventListener('click', function (e) {
    e.stopPropagation();
    var m = !safe(Snd.isMuted);
    safe(Snd.setMuted, m);
    body.classList.toggle('muted', m);
  });

  /* Свернули вкладку — замолкаем, чтобы голос и музыка не звучали из кармана.
     Вернулись — музыка подхватывается с текущего места, а не доигрывает
     пропущенное залпом. */
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      safe(Snd.shutUp);
      safe(Snd.musicStop);
    } else if (phase !== SPLASH) {
      safe(Snd.musicStart);
    }
  });

  paintStatic();
  requestAnimationFrame(frame);

  /* Для проверок из браузера. */
  window.Game = {
    peek: function () {
      return {
        phase: phase, theme: theme && theme.id,
        trio: trio.map(function (i) { return i.id; }),
        learnAt: learnAt, quizAt: quizAt,
        target: target && target.id, wrongs: wrongs,
        particles: elFx.childElementCount
      };
    },
    tap: tap,
    cards: function () { return cardEls; },
    answer: answer,
    start: start,
    skip: function () { phaseAt -= 1e7; }
  };

})();
