/* ==========================================================================
   audio.js — весь звук игры. Ни одного внешнего файла.

   Три слоя:

   1. ГОЛОСА ЗВЕРЕЙ — синтез по модели «источник + фильтр», той же, по которой
      устроен настоящий голос: связки дают гудящий сигнал, а глотка и пасть
      подкрашивают его резонансами (формантами). Поэтому здесь не один фильтр,
      а несколько параллельных полосовых: их частоты едут по времени, и
      получается «му-у», а не гудок. Сверху — дрожание высоты (jitter),
      вибрато, придыхание шумом и хрипотца.

   2. ЗВУКИ ПРЕДМЕТОВ — моторчики, сирены, хруст, звоночки: собраны из тех же
      кирпичиков (tone / noiseHit / chime), таблица SFX внизу.

   3. РЕЧЬ — названия, вопросы и похвалу проговаривает системный синтезатор
      (ru-RU). Если русского голоса нет, слово всё равно видно крупно.

   Плюс песенка-награда: мелодия, которую «поёт» тот же формантный синтез
   на слог «ля», с подыгрышем и басом.

   Если рядом положить настоящие записи (см. sounds/README.md), они будут
   играть вместо синтеза — код это подхватит сам.
   ========================================================================== */

var Snd = (function () {

  var ctx = null;
  var master = null;
  var muted = false;

  /* ----------------------------- базовое ------------------------------- */

  /* custom — контекст извне (используется для офлайн-проверки звука). */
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

  function ready() {
    if (!ctx) init();
    if (!ctx || muted) return false;
    resume();
    return true;
  }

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

  /* ===================== кирпичики для звуков предметов =================== */

  /* Тон с огибающей высоты и фильтром. */
  function tone(o) {
    var t = o.t, dur = o.dur;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(o.gain, t + (o.atk || dur * 0.12));
    if (o.hold) g.gain.setValueAtTime(o.gain, t + dur * o.hold);
    g.gain.exponentialRampToValueAtTime(0.0006, t + dur);

    var osc = ctx.createOscillator();
    osc.type = o.wave || 'sine';
    envelope(osc.frequency, o.f, t, dur, 1);
    osc.connect(g);
    osc.start(t); osc.stop(t + dur + 0.05);

    /* пульсация — «тарахтение» мотора, стрёкот винта */
    if (o.trem) {
      var lf = ctx.createOscillator();
      lf.type = o.trem.wave || 'square';
      lf.frequency.value = o.trem.rate;
      var lg = ctx.createGain();
      lg.gain.value = o.trem.depth * o.gain;
      lf.connect(lg); lg.connect(g.gain);
      lf.start(t); lf.stop(t + dur + 0.05);
    }

    var out = g;
    if (o.filter) {
      var bq = ctx.createBiquadFilter();
      bq.type = o.filter.type || 'lowpass';
      bq.Q.value = o.filter.q == null ? 1 : o.filter.q;
      envelope(bq.frequency, o.filter.f, t, dur, 1);
      g.connect(bq);
      out = bq;
    }
    out.connect(master);
    return dur;
  }

  /* Шумовой всплеск через полосовой фильтр. */
  function noiseHit(o) {
    var t = o.t, dur = o.dur;
    var ns = ctx.createBufferSource();
    ns.buffer = noiseBuffer();
    ns.loop = true;
    ns.playbackRate.value = 0.8 + Math.random() * 0.4;

    var bq = ctx.createBiquadFilter();
    bq.type = o.type || 'bandpass';
    bq.Q.value = o.q == null ? 1.2 : o.q;
    envelope(bq.frequency, o.f, t, dur, 1);

    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(o.gain, t + (o.atk || dur * 0.15));
    if (o.hold) g.gain.setValueAtTime(o.gain, t + dur * o.hold);
    g.gain.exponentialRampToValueAtTime(0.0006, t + dur);

    ns.connect(bq); bq.connect(g); g.connect(master);
    ns.start(t); ns.stop(t + dur + 0.05);
    return dur;
  }

  /* Колокольчик / нотка: основной тон плюс обертон. */
  function ding(t, hz, dur, gain, wave, over) {
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0006, t + dur);

    var o = ctx.createOscillator();
    o.type = wave || 'triangle';
    o.frequency.setValueAtTime(hz, t);
    o.connect(g);
    o.start(t); o.stop(t + dur + 0.05);

    if (over !== 0) {
      var o2 = ctx.createOscillator();
      o2.type = 'sine';
      o2.frequency.setValueAtTime(hz * (over || 2), t);
      var g2 = ctx.createGain();
      g2.gain.value = 0.3;
      o2.connect(g2); g2.connect(g);
      o2.start(t); o2.stop(t + dur + 0.05);
    }
    g.connect(master);
    return dur;
  }

  /* Цепочка ноток: [[задержка, частота, длительность], ...] */
  function chime(t0, notes, gain, wave) {
    var end = 0, i;
    for (i = 0; i < notes.length; i++) {
      var n = notes[i];
      ding(t0 + n[0], n[1], n[2], gain, wave);
      end = Math.max(end, n[0] + n[2]);
    }
    return end;
  }

  /* ============================ таблица SFX ==============================
     Каждый эффект — функция (t) → длительность в секундах.
     ====================================================================== */

  var C5 = 523.25, D5 = 587.33, E5 = 659.25, F5 = 698.46,
      G5 = 783.99, A5 = 880.00, C6 = 1046.5, G4 = 392.00, A4 = 440, C4 = 261.63;

  var SFX = {
    /* --- машинки --- */
    engine: function (t) {
      tone({ t: t, dur: 1.15, gain: 0.3, wave: 'sawtooth', hold: 0.6,
             f: [[0, 54], [0.15, 76], [0.7, 70], [1, 58]],
             trem: { rate: 11, depth: 0.5 },
             filter: { type: 'lowpass', q: 4, f: [[0, 380], [0.3, 620], [1, 420]] } });
      noiseHit({ t: t, dur: 1.1, gain: 0.07, q: 0.8, hold: 0.6,
                 f: [[0, 500], [1, 380]] });
      return 1.15;
    },
    rumble: function (t) {
      tone({ t: t, dur: 1.3, gain: 0.32, wave: 'sawtooth', hold: 0.65,
             f: [[0, 44], [0.2, 58], [0.8, 54], [1, 42]],
             trem: { rate: 7, depth: 0.55 },
             filter: { type: 'lowpass', q: 5, f: [[0, 260], [0.4, 460], [1, 280]] } });
      noiseHit({ t: t + 0.5, dur: 0.7, gain: 0.12, q: 0.7, f: [[0, 900], [1, 320]] });
      return 1.3;
    },
    horn: function (t) {
      tone({ t: t, dur: 0.22, gain: 0.30, wave: 'square', hold: 0.6,
             f: [[0, 400], [1, 400]], filter: { f: [[0, 1300], [1, 1200]] } });
      tone({ t: t + 0.27, dur: 0.26, gain: 0.30, wave: 'square', hold: 0.6,
             f: [[0, 505], [1, 505]], filter: { f: [[0, 1300], [1, 1200]] } });
      return 0.55;
    },
    siren: function (t) {
      var i, d = 0.42;
      for (i = 0; i < 3; i++) {
        tone({ t: t + i * d, dur: d, gain: 0.36, wave: 'sine', hold: 0.8,
               f: [[0, 680], [0.5, 1080], [1, 700]],
               filter: { type: 'bandpass', q: 1.6, f: [[0, 1200], [1, 1200]] } });
      }
      return 3 * d;
    },
    siren2: function (t) {
      var i, d = 0.34;
      for (i = 0; i < 4; i++) {
        var hz = (i % 2) ? 620 : 880;
        tone({ t: t + i * d, dur: d * 0.92, gain: 0.55, wave: 'triangle', hold: 0.75,
               f: [[0, hz], [1, hz]], filter: { type: 'bandpass', q: 2, f: [[0, 1100], [1, 1100]] } });
      }
      return 4 * d;
    },
    chuff: function (t) {
      var i, end = 0;
      for (i = 0; i < 5; i++) {
        var at = t + i * 0.19;
        noiseHit({ t: at, dur: 0.17, gain: 0.34 - i * 0.02, q: 0.9,
                   f: [[0, 1400], [1, 340]] });
        end = i * 0.19 + 0.17;
      }
      /* гудок в конце */
      tone({ t: t + 1.0, dur: 0.6, gain: 0.34, wave: 'triangle', hold: 0.65,
             f: [[0, 420], [0.1, 466], [1, 440]],
             filter: { type: 'lowpass', q: 2, f: [[0, 1400], [1, 900]] } });
      return 1.6;
    },
    fly: function (t) {
      tone({ t: t, dur: 1.4, gain: 0.22, wave: 'sawtooth', hold: 0.5,
             f: [[0, 180], [0.4, 330], [1, 150]],
             filter: { type: 'lowpass', q: 3, f: [[0, 700], [0.4, 1600], [1, 500]] } });
      noiseHit({ t: t, dur: 1.4, gain: 0.14, q: 0.6, hold: 0.5,
                 f: [[0, 900], [0.4, 2200], [1, 700]] });
      return 1.4;
    },
    ship: function (t) {
      tone({ t: t, dur: 1.5, gain: 0.3, wave: 'triangle', hold: 0.75, atk: 0.12,
             f: [[0, 112], [0.1, 124], [0.9, 120], [1, 104]],
             filter: { type: 'lowpass', q: 2, f: [[0, 600], [1, 420]] } });
      tone({ t: t, dur: 1.5, gain: 0.12, wave: 'sine', hold: 0.75, atk: 0.12,
             f: [[0, 168], [0.1, 186], [1, 156]] });
      return 1.5;
    },
    launch: function (t) {
      noiseHit({ t: t, dur: 1.2, gain: 0.26, q: 0.7, atk: 0.3, hold: 0.55,
                 f: [[0, 260], [0.5, 900], [1, 2400]] });
      tone({ t: t, dur: 1.2, gain: 0.2, wave: 'sawtooth', atk: 0.25, hold: 0.6,
             f: [[0, 90], [1, 520]],
             filter: { type: 'lowpass', q: 4, f: [[0, 400], [1, 2600]] } });
      return 1.2;
    },
    rotor: function (t) {
      tone({ t: t, dur: 1.4, gain: 0.26, wave: 'triangle', hold: 0.7,
             f: [[0, 90], [0.2, 128], [1, 110]],
             trem: { rate: 14, depth: 0.85 },
             filter: { type: 'lowpass', q: 3, f: [[0, 600], [1, 520]] } });
      noiseHit({ t: t, dur: 1.4, gain: 0.1, q: 0.8, hold: 0.7, f: [[0, 800], [1, 700]] });
      return 1.4;
    },

    /* --- вкусняшки --- */
    crunch: function (t) {
      noiseHit({ t: t, dur: 0.17, gain: 0.8, q: 1.4, f: [[0, 2600], [1, 1400]] });
      noiseHit({ t: t + 0.22, dur: 0.2, gain: 0.75, q: 1.4, f: [[0, 2200], [1, 1100]] });
      return 0.45;
    },
    yum: function (t) {
      chime(t, [[0, E5, 0.3], [0.14, A5, 0.42]], 0.27, 'triangle');
      return 0.56;
    },
    sour: function (t) {
      tone({ t: t, dur: 0.7, gain: 0.34, wave: 'triangle', hold: 0.4,
             f: [[0, 900], [0.3, 500], [0.6, 760], [1, 420]],
             filter: { type: 'lowpass', q: 2, f: [[0, 2000], [1, 900]] } });
      return 0.7;
    },
    fanfare: function (t) {
      chime(t, [[0, C5, 0.26], [0.13, E5, 0.26], [0.26, G5, 0.26], [0.39, C6, 0.7]], 0.17, 'triangle');
      chime(t + 0.39, [[0, E5, 0.7], [0, G5, 0.7]], 0.09, 'sine');
      return 1.1;
    },

    /* --- мир вокруг --- */
    sparkle: function (t) {
      chime(t, [[0, G5, 0.22], [0.08, C6, 0.22], [0.16, E5 * 2, 0.3], [0.26, G5 * 2, 0.5]], 0.25, 'sine');
      return 0.76;
    },
    drip: function (t) {
      var i;
      for (i = 0; i < 3; i++) {
        tone({ t: t + i * 0.19, dur: 0.16, gain: 0.36, wave: 'sine',
               f: [[0, 1500 - i * 150], [1, 600 - i * 60]],
               filter: { type: 'bandpass', q: 2.5, f: [[0, 1400], [1, 800]] } });
      }
      return 0.6;
    },
    poof: function (t) {
      noiseHit({ t: t, dur: 0.62, gain: 0.35, q: 0.7, atk: 0.14,
                 f: [[0, 700], [0.4, 2000], [1, 900]] });
      chime(t + 0.1, [[0, A5, 0.4]], 0.16, 'sine');
      return 0.62;
    },
    bell: function (t) {
      ding(t, G5, 0.85, 0.26, 'sine', 2.76);
      ding(t + 0.16, C6, 0.9, 0.21, 'sine', 2.76);
      return 1.06;
    },
    pop: function (t) {
      tone({ t: t, dur: 0.13, gain: 0.8, wave: 'sine', atk: 0.006,
             f: [[0, 300], [1, 1100]],
             filter: { type: 'lowpass', q: 2, f: [[0, 2600], [1, 1600]] } });
      return 0.14;
    },
    bounce: function (t) {
      var i, at = 0, gaps = [0, 0.26, 0.45, 0.59];
      for (i = 0; i < gaps.length; i++) {
        at = t + gaps[i];
        tone({ t: at, dur: 0.14, gain: 0.37 - i * 0.07, wave: 'sine', atk: 0.006,
               f: [[0, 620 - i * 60], [1, 180]],
               filter: { type: 'lowpass', q: 3, f: [[0, 1400], [1, 500]] } });
      }
      return 0.74;
    },
    squeak: function (t) {
      tone({ t: t, dur: 0.5, gain: 0.62, wave: 'sawtooth', hold: 0.5,
             f: [[0, 700], [0.6, 2100], [1, 1500]],
             filter: { type: 'bandpass', q: 3.4, f: [[0, 1800], [1, 2400]] } });
      return 0.5;
    },
    knock: function (t) {
      var i;
      for (i = 0; i < 2; i++) {
        var at = t + i * 0.22;
        noiseHit({ t: at, dur: 0.16, gain: 0.44, q: 1.1, type: 'lowpass',
                   f: [[0, 900], [1, 300]] });
        tone({ t: at, dur: 0.16, gain: 0.34, wave: 'sine', atk: 0.005,
               f: [[0, 170], [1, 90]] });
      }
      return 0.4;
    }
  };

  /* --------------------------- проигрывание ----------------------------- */

  var samples = {};

  /* Играет звук предмета: настоящую запись, голос зверя или эффект.
     Возвращает длительность в секундах. */
  function play(a) {
    if (!a) return 0;
    if (!ready()) return 0;

    if (samples[a.id]) return playSample(samples[a.id]);

    var t0 = ctx.currentTime + 0.03;

    if (a.sfx && SFX[a.sfx]) return SFX[a.sfx](t0);

    var recipe = a.voice;
    if (!recipe) return 0;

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

  /* ------------------------- отклик на касание --------------------------- */

  /* Ноты берём из пентатоники — по какому месту экрана малыш ни барабанил бы,
     получается музыка, а не треск. */
  var PENT = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
  var pentAt = 0;

  function tap() {
    if (!ready()) return;
    var f = PENT[pentAt % PENT.length];
    pentAt += (Math.random() < 0.5 ? 1 : 2);
    ding(ctx.currentTime + 0.01, f, 0.42, 0.22, 'triangle');
  }

  /* Стук в дверь — зовём следующего гостя. */
  function knock() {
    if (!ready()) return;
    SFX.knock(ctx.currentTime + 0.02);
  }

  /* Короткий «ой» на неверный выбор: мягкий, без обвинения. */
  function nope() {
    if (!ready()) return;
    var t = ctx.currentTime + 0.02;
    tone({ t: t, dur: 0.3, gain: 0.16, wave: 'triangle', hold: 0.45,
           f: [[0, 420], [1, 300]],
           filter: { type: 'lowpass', q: 1.5, f: [[0, 1400], [1, 800]] } });
    return 0.3;
  }

  /* Фанфары на верный выбор. */
  function yay() {
    if (!ready()) return 0;
    var t = ctx.currentTime + 0.02;
    chime(t, [[0, C5, 0.22], [0.1, E5, 0.22], [0.2, G5, 0.22], [0.3, C6, 0.6]], 0.21, 'triangle');
    chime(t + 0.42, [[0, G5, 0.5], [0, C6, 0.5]], 0.08, 'sine');
    return 0.95;
  }

  /* ============================== ПЕСЕНКА ================================
     Награда после трёх вопросов: своя мелодия на несколько секунд.
     Поёт её тот же формантный синтез — гласная «а» с лёгким «л» на атаке,
     получается «ля-ля-ля». Снизу бас и подыгрыш.
     ====================================================================== */

  function singRecipe(hz, dur) {
    return {
      pitch: [[0, hz], [0.9, hz], [1, hz * 0.99]],
      dur: dur, gain: 0.34, atk: 0.045, hold: 0.62,
      jitter: 0.006, jitterRate: 16,
      vib: { rate: 5.4, depth: hz * 0.012 },
      formants: [
        { f: [[0, 430], [0.16, 800], [1, 780]], q: 7, g: 1 },
        { f: [[0, 1100], [0.2, 1250], [1, 1200]], q: 9, g: 0.55 },
        { f: [[0, 2500], [1, 2500]], q: 11, g: 0.16 }
      ],
      body: 0.32, bodyF: 300,
      tilt: [[0, 3000], [1, 2500]]
    };
  }

  /* Своя мелодия. Доли по 0.28 с: [доля, нота, длительность в долях] */
  var TUNE = [
    [0,  G4, 1], [1,  C5, 1], [2,  E5, 1], [3,  D5, 1],
    [4,  C5, 1], [5,  E5, 1], [6,  G5, 2],
    [8,  A4, 1], [9,  D5, 1], [10, F5, 1], [11, E5, 1],
    [12, D5, 1], [13, G4, 1], [14, C5, 2]
  ];
  var BASS = [
    [0, C4 / 2, 2], [2, C4 / 2, 2], [4, 174.61 / 2, 2], [6, 196 / 2, 2],
    [8, 220 / 2, 2], [10, 174.61 / 2, 2], [12, 196 / 2, 2], [14, C4 / 2, 2]
  ];

  function tune() {
    if (!ready()) return 0;
    var beat = 0.28;
    var t0 = ctx.currentTime + 0.08;
    var i, n, end = 0;

    /* голос */
    for (i = 0; i < TUNE.length; i++) {
      n = TUNE[i];
      blast(singRecipe(n[1], n[2] * beat * 0.94), t0 + n[0] * beat, (Math.random() - 0.5) * 0.01);
      end = Math.max(end, (n[0] + n[2]) * beat);
    }
    /* подыгрыш-колокольчик октавой выше */
    for (i = 0; i < TUNE.length; i++) {
      n = TUNE[i];
      ding(t0 + n[0] * beat, n[1] * 2, n[2] * beat * 0.9, 0.055, 'triangle');
    }
    /* бас */
    for (i = 0; i < BASS.length; i++) {
      n = BASS[i];
      tone({ t: t0 + n[0] * beat, dur: n[2] * beat * 0.9, gain: 0.17, wave: 'triangle',
             hold: 0.55, f: [[0, n[1]], [1, n[1]]],
             filter: { type: 'lowpass', q: 1.2, f: [[0, 500], [1, 360]] } });
    }
    /* завершающий блеск */
    chime(t0 + end, [[0, C6, 0.7], [0.08, G5 * 2, 0.8]], 0.07, 'sine');
    return end + 0.8;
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

  /* Произнести текст. rate/pitch чуть разные у вопроса и похвалы —
     вопрос спокойный, похвала звонкая. */
  function speak(text, rate, pitch) {
    if (muted || !text || !('speechSynthesis' in window)) return;
    if (!ruVoice && voicesTried < 6) { voicesTried++; pickVoice(); }
    try {
      window.speechSynthesis.cancel();
      /* Chrome иногда «съедает» фразу, если сказать её сразу после cancel(). */
      setTimeout(function () {
        try {
          var u = new SpeechSynthesisUtterance(text);
          u.lang = 'ru-RU';
          if (ruVoice) u.voice = ruVoice;
          u.rate = rate || 0.95;
          u.pitch = pitch == null ? 1.25 : pitch;
          u.volume = 1;
          window.speechSynthesis.speak(u);
        } catch (e) {}
      }, 60);
    } catch (e) {}
  }

  /* Небольшой генератор «не повторяться два раза подряд». */
  function roller(list) {
    var at = (Math.random() * list.length) | 0;
    return function () {
      at = (at + 1 + ((Math.random() * (list.length - 1)) | 0)) % list.length;
      return list[at];
    };
  }

  /* --- знакомство: называем предмет --- */
  var NAMING = roller([
    '{N}!',
    'Это {n}.',
    'Смотри, {n}!',
    '{N}! {s}',
    'Вот {n}. {s}',
    'Кто это? {N}!',
    'Ух ты, {n}!'
  ]);

  function name(item) {
    if (!item) return;
    speak(NAMING()
      .replace('{N}', item.name)
      .replace('{n}', item.acc ? item.name.toLowerCase() : item.name.toLowerCase())
      .replace('{s}', item.say), 0.95, 1.25);
  }

  /* --- вопрос викторины --- */
  var ASKING = roller([
    'Где {n}?',
    'Покажи, где {n}?',
    'Найди {a}!',
    'А где же {n}?',
    'Где у нас {n}?',
    'Нажми на {a}!',
    'Покажи {a}.'
  ]);

  function ask(item) {
    if (!item) return;
    speak(ASKING()
      .replace('{n}', item.name.toLowerCase())
      .replace('{a}', item.acc), 0.92, 1.2);
  }

  /* --- похвала --- */
  var PRAISE = roller([
    'Молодец!',
    'Правильно!',
    'Умница!',
    'Ура! Нашёл!',
    'Верно! Это {n}.',
    'Вот и {n}! Молодец!',
    'Здорово! {N}!',
    'Супер!',
    'Какой молодец!',
    'Точно! {N}.'
  ]);

  function praise(item) {
    var t = PRAISE();
    if (item) {
      t = t.replace('{n}', item.name.toLowerCase()).replace('{N}', item.name);
    } else {
      t = t.replace('{n}', '').replace('{N}', '');
    }
    speak(t, 1.0, 1.35);
  }

  /* --- мягкая подсказка на ошибку --- */
  var NUDGE = roller([
    'Это {w}. А где {n}?',
    'Почти! Поищи ещё.',
    'Это {w}. Найди {a}!',
    'Ой! А {n} где?',
    'Попробуй ещё разок.'
  ]);

  function nudge(wrong, right) {
    speak(NUDGE()
      .replace('{w}', wrong ? wrong.name.toLowerCase() : 'не то')
      .replace('{n}', right.name.toLowerCase())
      .replace('{a}', right.acc), 0.95, 1.15);
  }

  /* --- подсказка, когда ребёнок совсем не нажимает --- */
  function hint(item) {
    speak('Вот {n}. Нажми на неё!'.replace('{n}', item.name.toLowerCase()), 0.95, 1.2);
  }

  /* --------------------------------------------------------------------- */

  return {
    init: init,
    resume: resume,
    play: play,
    tap: tap,
    knock: knock,
    nope: nope,
    yay: yay,
    tune: tune,
    speak: speak,
    name: name,
    ask: ask,
    praise: praise,
    nudge: nudge,
    hint: hint,
    shutUp: shutUp,
    primeSpeech: primeSpeech,
    setMuted: setMuted,
    isMuted: isMuted,
    _sfx: SFX,
    _blast: blast
  };

})();
