/* ==========================================================================
   audio.js — голоса животных и озвучка названий.

   Голоса синтезируются в браузере по модели «источник + фильтр» — той же,
   по которой устроен настоящий голос: связки дают гудящий сигнал, а глотка
   и пасть подкрашивают его резонансами (формантами). Поэтому здесь не один
   фильтр, а несколько параллельных полосовых: их частоты едут по времени и
   получается «му-у», а не гудок. Сверху — дрожание высоты (jitter), лёгкое
   вибрато, придыхание шумом и хрипотца.

   Если рядом положить настоящие записи (см. sounds/README.md), они будут
   играть вместо синтеза — код это подхватит сам.

   Название животного проговаривает системный синтезатор речи (ru-RU).
   ========================================================================== */

var Snd = (function () {

  var ctx = null;
  var master = null;
  var muted = false;
  var engineNodes = null;

  /* ----------------------------- базовое ------------------------------- */

  /* custom — контекст извне (используется для офлайн-проверки голосов). */
  function init(custom) {
    if (ctx && !custom) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!custom && !AC) return null;
    ctx = custom || new AC();
    noiseBuf = null;

    master = ctx.createGain();
    master.gain.value = 0.85;

    /* Ограничитель: детские уши важнее громкости — на выходе никогда не будет
       перегруза, даже если несколько звуков наложатся друг на друга. */
    var limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -8;
    limiter.knee.value = 6;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.2;

    master.connect(limiter);
    limiter.connect(ctx.destination);

    if (!custom) loadSamples();
    return ctx;
  }

  function resume() {
    if (!ctx) init();
    /* startRendering есть только у офлайн-контекста — его будить не нужно */
    if (ctx && ctx.state === 'suspended' && typeof ctx.startRendering !== 'function') ctx.resume();
  }

  function setMuted(m) {
    muted = !!m;
    if (master) master.gain.setTargetAtTime(muted ? 0 : 0.85, ctx.currentTime, 0.05);
    if (muted) shutUp();
  }

  function isMuted() { return muted; }

  /* ------------------------- вспомогательные узлы ----------------------- */

  var noiseBuf = null;
  function noiseBuffer() {
    if (noiseBuf) return noiseBuf;
    var len = Math.floor(ctx.sampleRate * 2);
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = noiseBuf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return noiseBuf;
  }

  /* Кривая «подгрузки» — придаёт голосу хрипотцу. Кэшируем только массив:
     сам узел обязан быть свой у каждого выкрика, иначе звуки складываются
     друг с другом и разъезжаются по чужим цепочкам.
     Длина нечётная, чтобы нулю на входе точно соответствовал ноль на выходе
     (иначе на выходе повисает постоянная составляющая). */
  var curves = {};
  function shaper(amount) {
    var key = String(amount);
    if (!curves[key]) {
      var n = 1025, curve = new Float32Array(n), k = amount * 12;
      for (var i = 0; i < n; i++) {
        var x = (i * 2) / (n - 1) - 1;
        curve[i] = ((1 + k) * x) / (1 + k * Math.abs(x));
      }
      curves[key] = curve;
    }
    var ws = ctx.createWaveShaper();
    ws.curve = curves[key];
    ws.oversample = '2x';
    return ws;
  }

  /* Применяет огибающую [[доля_времени, значение], ...] к AudioParam. */
  function envelope(param, points, t0, dur, scale) {
    scale = scale || 1;
    param.setValueAtTime(Math.max(1, points[0][1] * scale), t0);
    for (var i = 1; i < points.length; i++) {
      param.linearRampToValueAtTime(
        Math.max(1, points[i][1] * scale),
        t0 + dur * points[i][0]
      );
    }
  }

  /* ------------------------- один «выкрик» ------------------------------ */

  function blast(r, t, variation) {
    var dur = r.dur || 0.4;
    var det = 1 + (variation || 0);
    var peak = r.gain == null ? 0.5 : r.gain;
    var atk = r.atk == null ? Math.min(0.05, dur * 0.18) : r.atk;
    var hold = r.hold == null ? 0.55 : r.hold;
    var stop = t + dur + 0.08;

    /* ---- источник: гудение связок ---- */

    var voiceGain = ctx.createGain();
    voiceGain.gain.setValueAtTime(0.0001, t);
    voiceGain.gain.linearRampToValueAtTime(peak, t + atk);
    voiceGain.gain.setValueAtTime(peak, t + dur * hold);
    voiceGain.gain.exponentialRampToValueAtTime(0.0008, t + dur);

    var osc = ctx.createOscillator();
    osc.type = r.wave || 'sawtooth';
    envelope(osc.frequency, r.pitch, t, dur, det);
    osc.connect(voiceGain);
    osc.start(t);
    osc.stop(stop);

    /* подоктава — «толщина» у коровы и медведя */
    if (r.sub) {
      var o2 = ctx.createOscillator();
      o2.type = 'triangle';
      envelope(o2.frequency, r.pitch, t, dur, det * 0.5);
      var sg = ctx.createGain();
      sg.gain.value = r.sub;
      o2.connect(sg); sg.connect(voiceGain);
      o2.start(t); o2.stop(stop);
    }

    /* вибрато — ровное покачивание высоты (блеяние овцы, ржание) */
    if (r.vib) {
      var lfo = ctx.createOscillator();
      lfo.type = r.vib.wave || 'sine';
      lfo.frequency.value = r.vib.rate;
      var lg = ctx.createGain();
      lg.gain.value = r.vib.depth;
      lfo.connect(lg); lg.connect(osc.frequency);
      lfo.start(t); lfo.stop(stop);
    }

    /* джиттер — мелкое случайное дрожание высоты. Именно из-за него живой
       голос не звучит как синтезатор. */
    if (r.jitter) {
      var jn = ctx.createBufferSource();
      jn.buffer = noiseBuffer();
      jn.loop = true;
      var jf = ctx.createBiquadFilter();
      jf.type = 'lowpass';
      jf.frequency.value = r.jitterRate || 45;
      var jg = ctx.createGain();
      jg.gain.value = r.jitter * (r.pitch[0][1] || 200);
      jn.connect(jf); jf.connect(jg); jg.connect(osc.frequency);
      jn.start(t); jn.stop(stop);
    }

    /* тремоло — пульсация громкости (хрюканье, кваканье, кряканье) */
    if (r.trem) {
      var tl = ctx.createOscillator();
      tl.type = r.trem.wave || 'sine';
      tl.frequency.value = r.trem.rate;
      var tg = ctx.createGain();
      tg.gain.value = (r.trem.depth == null ? 0.6 : r.trem.depth) * peak;
      tl.connect(tg); tg.connect(voiceGain.gain);
      tl.start(t); tl.stop(stop);
    }

    /* придыхание / рык — шумовая составляющая */
    if (r.noise) {
      var ns = ctx.createBufferSource();
      ns.buffer = noiseBuffer();
      ns.loop = true;
      var nf = ctx.createBiquadFilter();
      nf.type = 'bandpass';
      nf.Q.value = r.noiseQ == null ? 1.1 : r.noiseQ;
      envelope(nf.frequency, r.noiseF || [[0, 1600], [1, 1200]], t, dur, 1);
      var ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, t);
      ng.gain.linearRampToValueAtTime(r.noise * peak, t + (r.noiseAtk || atk));
      ng.gain.exponentialRampToValueAtTime(0.0008, t + dur * (r.noiseLen || 1));
      ns.connect(nf); nf.connect(ng); ng.connect(voiceGain);
      ns.start(t); ns.stop(stop);
    }

    /* ---- фильтр: глотка и пасть ---- */

    var sum = ctx.createGain();
    sum.gain.value = 1;

    var forms = r.formants || [{ f: [[0, 700], [1, 700]], q: 6, g: 1 }];
    for (var i = 0; i < forms.length; i++) {
      var f = forms[i];
      var bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = f.q == null ? 8 : f.q;
      envelope(bp.frequency, f.f, t, dur, 1);
      var fg = ctx.createGain();
      fg.gain.value = f.g == null ? 1 : f.g;
      voiceGain.connect(bp); bp.connect(fg); fg.connect(sum);
    }

    /* Полосовые фильтры срезают основной тон, а он даёт «тело» голоса —
       поэтому пускаем низ ещё и напрямую. */
    var lowPath = ctx.createBiquadFilter();
    lowPath.type = 'lowpass';
    lowPath.frequency.value = r.bodyF || 320;
    var lowGain = ctx.createGain();
    lowGain.gain.value = r.body == null ? 0.4 : r.body;
    voiceGain.connect(lowPath); lowPath.connect(lowGain); lowGain.connect(sum);

    /* общий завал верхов — звук «изо рта», а не из динамика */
    var tilt = ctx.createBiquadFilter();
    tilt.type = 'lowpass';
    tilt.Q.value = 0.7;
    envelope(tilt.frequency, r.tilt || [[0, 3800], [1, 3000]], t, dur, 1);
    sum.connect(tilt);

    var tail = tilt;
    if (r.drive) {
      var ws = shaper(r.drive);
      tilt.connect(ws);
      tail = ws;
    }

    var lvl = ctx.createGain();
    lvl.gain.value = r.out == null ? 1 : r.out;
    tail.connect(lvl);
    lvl.connect(master);
  }

  /* --------------------------- проигрывание ----------------------------- */

  var samples = {};

  /* Играет голос животного. Если для него есть настоящая запись — берём её,
     иначе синтезируем. a = { id, voice }.
     Возвращает длительность в секундах. */
  function play(a) {
    if (!a) return 0;
    if (!ctx) init();
    if (!ctx) return 0;
    resume();

    if (samples[a.id]) return playSample(samples[a.id]);

    var recipe = a.voice || a;
    var t0 = ctx.currentTime + 0.03;
    var parts = recipe.parts || [recipe];
    var end = 0;

    for (var p = 0; p < parts.length; p++) {
      var r = parts[p];
      var reps = r.reps || 1;
      var gap = r.gap || 0.06;
      for (var i = 0; i < reps; i++) {
        var at = t0 + (r.delay || 0) + i * ((r.dur || 0.4) + gap);
        blast(r, at, (Math.random() - 0.5) * 0.04 + i * (r.step || 0));
        end = Math.max(end, at - t0 + (r.dur || 0.4));
      }
    }
    return end;
  }

  function playSample(buf) {
    var s = ctx.createBufferSource();
    s.buffer = buf;
    s.playbackRate.value = 0.98 + Math.random() * 0.04;
    var g = ctx.createGain();
    g.gain.value = 0.9;
    s.connect(g); g.connect(master);
    s.start();
    return buf.duration;
  }

  /* Настоящие записи — необязательные. Если файла sounds/index.json нет,
     молча остаёмся на синтезе. */
  function loadSamples() {
    if (!window.fetch) return;
    fetch('sounds/index.json')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (list) {
        if (!list) return;
        Object.keys(list).forEach(function (id) {
          fetch('sounds/' + list[id])
            .then(function (r) { return r.ok ? r.arrayBuffer() : Promise.reject(); })
            .then(function (buf) {
              return new Promise(function (ok, no) {
                ctx.decodeAudioData(buf, ok, no);
              });
            })
            .then(function (b) { samples[id] = b; })
            .catch(function () {});
        });
      })
      .catch(function () {});
  }

  /* ------------------------- короткие звуки ----------------------------- */

  /* Отклик на касание. Ноты берём из пентатоники — по какому месту экрана
     малыш ни барабанил бы, получается музыка, а не треск. */
  var PENT = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
  var pentAt = 0;

  function pop() {
    if (!ctx) init();
    if (!ctx || muted) return;
    resume();

    var f = PENT[pentAt % PENT.length];
    pentAt += (Math.random() < 0.5 ? 1 : 2);

    var t = ctx.currentTime + 0.01;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.16, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0006, t + 0.42);

    var o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(f, t);

    var o2 = ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.setValueAtTime(f * 2, t);
    var g2 = ctx.createGain();
    g2.gain.value = 0.35;

    o.connect(g); o2.connect(g2); g2.connect(g);
    g.connect(master);
    o.start(t); o.stop(t + 0.45);
    o2.start(t); o2.stop(t + 0.45);
  }

  /* Бибикалка трактора — короткое «би-бип». */
  function honk() {
    if (!ctx) init();
    if (!ctx) return;
    resume();
    var t0 = ctx.currentTime + 0.02;
    [[0, 400], [0.2, 500]].forEach(function (n) {
      var t = t0 + n[0];
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.2, t + 0.02);
      g.gain.setValueAtTime(0.2, t + 0.1);
      g.gain.exponentialRampToValueAtTime(0.0006, t + 0.18);
      var o = ctx.createOscillator();
      o.type = 'square';
      o.frequency.value = n[1];
      var f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 1300;
      o.connect(g); g.connect(f); f.connect(master);
      o.start(t); o.stop(t + 0.2);
    });
  }

  /* ------------------------------ моторчик ------------------------------- */

  function startEngine() {
    if (!ctx || engineNodes || muted) return;
    var g = ctx.createGain();
    g.gain.value = 0.0001;
    g.gain.setTargetAtTime(0.05, ctx.currentTime, 0.3);

    var f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 420;
    f.Q.value = 3;

    var o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = 62;

    var lfo = ctx.createOscillator();
    lfo.type = 'square';
    lfo.frequency.value = 9;
    var lg = ctx.createGain();
    lg.gain.value = 0.032;

    o.connect(f); f.connect(g); g.connect(master);
    lfo.connect(lg); lg.connect(g.gain);
    o.start(); lfo.start();

    engineNodes = { o: o, lfo: lfo, g: g };
  }

  function stopEngine() {
    if (!engineNodes) return;
    var n = engineNodes;
    engineNodes = null;
    n.g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.15);
    try { n.o.stop(ctx.currentTime + 0.6); n.lfo.stop(ctx.currentTime + 0.6); } catch (e) {}
  }

  /* ------------------------------- речь --------------------------------- */

  var ruVoice = null;
  var voicesTried = 0;

  function pickVoice() {
    if (!('speechSynthesis' in window)) return null;
    var list = window.speechSynthesis.getVoices();
    if (!list || !list.length) return null;

    var ru = list.filter(function (v) {
      return /^ru/i.test(v.lang || '') || /рус/i.test(v.name || '');
    });
    if (!ru.length) return null;

    /* Голоса сильно разные по живости. Выбираем самый приятный на слух:
       у Google на Android и Milena на iOS человеческая интонация, а
       служебные «эхо»-голоса звучат механически. */
    function rank(v) {
      var n = (v.name || '').toLowerCase();
      var s = 0;
      if (/google/.test(n)) s += 6;
      if (/milena|alena|алёна|katya|катя|tatyana|татьяна|svetlana|светлана|irina|ирина/.test(n)) s += 5;
      if (/female|женск/.test(n)) s += 2;
      if (v.localService === false) s += 1;
      if (/yuri|юрий|pavel|павел|male|мужск|artemiy/.test(n)) s -= 3;
      if (/compact|eloquence|espeak/.test(n)) s -= 4;
      return s;
    }
    ru.sort(function (a, b) { return rank(b) - rank(a); });
    ruVoice = ru[0];
    return ruVoice;
  }

  if ('speechSynthesis' in window) {
    pickVoice();
    window.speechSynthesis.onvoiceschanged = pickVoice;
  }

  /* Пустая фраза внутри первого касания — разблокировка синтеза на iOS. */
  function primeSpeech() {
    if (!('speechSynthesis' in window)) return;
    try {
      var u = new SpeechSynthesisUtterance(' ');
      u.volume = 0;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  function shutUp() {
    if ('speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
  }

  /* Одно и то же «Корова» на десятый раз надоедает — чуть меняем фразу. */
  var PHRASES = [
    '{N}!',
    'Это {n}!',
    'Смотри, {n}!',
    '{N}! {s}',
    '{N} говорит: {s}',
    'Кто это? {N}!'
  ];
  var phraseAt = 0;

  function say(a) {
    if (muted || !a || !('speechSynthesis' in window)) return;

    if (!ruVoice && voicesTried < 6) { voicesTried++; pickVoice(); }

    var tmpl = PHRASES[phraseAt % PHRASES.length];
    phraseAt += 1 + ((Math.random() * 2) | 0);

    var text = tmpl
      .replace('{N}', a.name)
      .replace('{n}', a.name.toLowerCase())
      .replace('{s}', a.say);

    try {
      window.speechSynthesis.cancel();
      /* Chrome иногда «съедает» фразу, если сказать её сразу после cancel(). */
      setTimeout(function () {
        try {
          var u = new SpeechSynthesisUtterance(text);
          u.lang = 'ru-RU';
          if (ruVoice) u.voice = ruVoice;
          u.rate = 0.97;     /* медленнее звучит вяло, быстрее — неразборчиво */
          u.pitch = 1.25;    /* повыше — звонче и веселее */
          u.volume = 1;
          window.speechSynthesis.speak(u);
        } catch (e) {}
      }, 60);
    } catch (e) {}
  }

  /* --------------------------------------------------------------------- */

  return {
    init: init,
    resume: resume,
    play: play,
    pop: pop,
    honk: honk,
    say: say,
    shutUp: shutUp,
    primeSpeech: primeSpeech,
    startEngine: startEngine,
    stopEngine: stopEngine,
    setMuted: setMuted,
    isMuted: isMuted
  };

})();
