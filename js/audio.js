/* ==========================================================================
   audio.js — голоса животных и озвучка названий.

   Звуки не берутся из файлов: каждый голос синтезируется прямо в браузере
   через Web Audio API по «рецепту» (см. js/animals.js). Это значит — никаких
   загрузок, нулевая задержка и работа офлайн, что важно для малышей.

   Название животного проговаривается системным синтезатором речи (ru-RU).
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
    if (muted && 'speechSynthesis' in window) window.speechSynthesis.cancel();
  }

  function isMuted() { return muted; }

  /* ------------------------- вспомогательные узлы ----------------------- */

  var noiseBuf = null;
  function noiseBuffer() {
    if (noiseBuf) return noiseBuf;
    var len = ctx.sampleRate * 2;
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
    var v0 = Math.max(1, points[0][1] * scale);
    param.setValueAtTime(v0, t0);
    for (var i = 1; i < points.length; i++) {
      var t = t0 + dur * points[i][0];
      var v = Math.max(1, points[i][1] * scale);
      param.linearRampToValueAtTime(v, t);
    }
  }

  /* ----------------------------- один «выкрик» --------------------------- */

  function blast(r, t, variation) {
    var dur = r.dur || 0.4;
    var det = 1 + (variation || 0);

    var out = ctx.createGain();
    var peak = (r.gain == null ? 0.5 : r.gain);
    var atk = r.atk == null ? Math.min(0.04, dur * 0.15) : r.atk;
    var hold = r.hold == null ? 0.55 : r.hold;

    out.gain.setValueAtTime(0.0001, t);
    out.gain.linearRampToValueAtTime(peak, t + atk);
    out.gain.setValueAtTime(peak, t + dur * hold);
    out.gain.exponentialRampToValueAtTime(0.0008, t + dur);

    var tail = out;
    if (r.drive) {
      var d = shaper(r.drive);
      var g = ctx.createGain();
      g.gain.value = 1;
      out.connect(d);
      d.connect(g);
      tail = g;
    }

    var filt = ctx.createBiquadFilter();
    filt.type = r.ftype || 'lowpass';
    filt.Q.value = r.q == null ? 1 : r.q;
    envelope(filt.frequency, r.filter || [[0, 3000], [1, 3000]], t, dur, det);
    tail.connect(filt);
    filt.connect(master);

    /* основной тон */
    var osc = ctx.createOscillator();
    osc.type = r.wave || 'sawtooth';
    envelope(osc.frequency, r.pitch, t, dur, det);
    osc.connect(out);
    osc.start(t);
    osc.stop(t + dur + 0.05);

    /* вторая гармоника — «толще» голос */
    if (r.harm) {
      var o2 = ctx.createOscillator();
      o2.type = r.harm2wave || 'triangle';
      envelope(o2.frequency, r.pitch, t, dur, det * (r.harm || 2));
      var hg = ctx.createGain();
      hg.gain.value = r.harmGain == null ? 0.35 : r.harmGain;
      o2.connect(hg);
      hg.connect(out);
      o2.start(t);
      o2.stop(t + dur + 0.05);
    }

    /* вибрато / «блеяние» / рычание */
    if (r.vib) {
      var lfo = ctx.createOscillator();
      lfo.type = r.vib.wave || 'sine';
      lfo.frequency.value = r.vib.rate;
      var lg = ctx.createGain();
      lg.gain.value = r.vib.depth;
      lfo.connect(lg);
      lg.connect(osc.frequency);
      lfo.start(t);
      lfo.stop(t + dur + 0.05);
    }

    /* амплитудная пульсация — хрюканье, кваканье, кудахтанье */
    if (r.trem) {
      var tl = ctx.createOscillator();
      tl.type = 'sine';
      tl.frequency.value = r.trem.rate;
      var tg = ctx.createGain();
      tg.gain.value = (r.trem.depth == null ? 0.6 : r.trem.depth) * peak;
      tl.connect(tg);
      tg.connect(out.gain);
      tl.start(t);
      tl.stop(t + dur + 0.05);
    }

    /* шумовая составляющая — придыхание, шипение, рык */
    if (r.noise) {
      var src = ctx.createBufferSource();
      src.buffer = noiseBuffer();
      src.loop = true;
      var nf = ctx.createBiquadFilter();
      nf.type = 'bandpass';
      nf.Q.value = r.noiseQ == null ? 1.2 : r.noiseQ;
      envelope(nf.frequency, r.noiseF || r.pitch, t, dur, det * (r.noiseMul || 2));
      var ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, t);
      ng.gain.linearRampToValueAtTime(r.noise * peak, t + atk);
      ng.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      src.connect(nf);
      nf.connect(ng);
      ng.connect(filt);
      src.start(t);
      src.stop(t + dur + 0.05);
    }
  }

  /* Играет голос: рецепт = объект или { parts: [ {delay, ...}, ... ] }. */
  function play(recipe) {
    if (!recipe) return 0;
    if (!ctx) init();
    if (!ctx) return 0;
    resume();

    var t0 = ctx.currentTime + 0.03;
    var parts = recipe.parts || [recipe];
    var end = 0;

    for (var p = 0; p < parts.length; p++) {
      var r = parts[p];
      var reps = r.reps || 1;
      var gap = r.gap || 0.06;
      for (var i = 0; i < reps; i++) {
        var at = t0 + (r.delay || 0) + i * ((r.dur || 0.4) + gap);
        blast(r, at, (Math.random() - 0.5) * 0.05 + i * (r.step || 0));
        end = Math.max(end, at - t0 + (r.dur || 0.4));
      }
    }
    return end;
  }

  /* ------------------------------ моторчик ------------------------------- */

  function startEngine() {
    if (!ctx || engineNodes || muted) return;
    var g = ctx.createGain();
    g.gain.value = 0.0001;
    g.gain.setTargetAtTime(0.055, ctx.currentTime, 0.3);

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
    lg.gain.value = 0.035;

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

  /* Бибикалка трактора — короткое «би-бип». */
  function honk() {
    play({ parts: [
      { wave: 'square', pitch: [[0, 420], [1, 400]], dur: 0.14, gain: 0.22,
        filter: [[0, 1400], [1, 1100]], drive: 0.4 },
      { delay: 0.2, wave: 'square', pitch: [[0, 520], [1, 500]], dur: 0.2, gain: 0.22,
        filter: [[0, 1600], [1, 1200]], drive: 0.4 }
    ] });
  }

  /* ------------------------------- речь --------------------------------- */

  var voicesReady = false;
  var ruVoice = null;

  function pickVoice() {
    if (!('speechSynthesis' in window)) return null;
    var list = window.speechSynthesis.getVoices();
    if (!list || !list.length) return null;
    voicesReady = true;

    var ru = list.filter(function (v) { return /^ru/i.test(v.lang || ''); });
    if (!ru.length) return null;

    /* Женские/детские голоса приятнее для малышей — ищем их по имени. */
    var nice = ru.filter(function (v) {
      return /(milena|alena|katya|tatyana|svetlana|female|женск)/i.test(v.name || '');
    });
    ruVoice = nice[0] || ru[0];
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

  function say(text, opts) {
    if (muted || !text || !('speechSynthesis' in window)) return;
    opts = opts || {};
    try {
      if (!voicesReady) pickVoice();
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'ru-RU';
      if (ruVoice) u.voice = ruVoice;
      u.rate = opts.rate || 0.82;
      u.pitch = opts.pitch || 1.25;
      u.volume = 1;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  function hasSpeech() {
    return ('speechSynthesis' in window);
  }

  /* --------------------------------------------------------------------- */

  return {
    init: init,
    resume: resume,
    play: play,
    honk: honk,
    say: say,
    hasSpeech: hasSpeech,
    primeSpeech: primeSpeech,
    startEngine: startEngine,
    stopEngine: stopEngine,
    setMuted: setMuted,
    isMuted: isMuted
  };

})();
