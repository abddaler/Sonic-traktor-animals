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
  /* Общая громкость. Держим в одном месте: раньше число 0.85 было
     вписано и в init, и в setMuted, и они могли разъехаться. */
  var MASTER = 0.72;

  /* Куда подключаются все примитивы. Обычно это master, но на время
     одного звука play() подставляет сюда свой узел с подстройкой
     громкости (см. TRIM). Подстановка живёт ровно столько, сколько
     длится синхронный вызов, так что наложенные звуки не мешают
     друг другу: у каждого свой узел. */
  var out = null;
  var bg = null;              /* ручка громкости фоновой музыки */
  function dest() { return out || master; }

  function init(custom) {
    if (ctx && !custom) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!custom && !AC) return null;
    ctx = custom || new AC();
    noiseBuf = null;
    bg = null;    /* узел принадлежал прежнему контексту */

    master = ctx.createGain();
    master.gain.value = MASTER;

    /* Тёплый фильтр на весь выход. Резкость живёт в районе 4–6 кГц — там
       же, где детский слух чувствительнее всего. Приглушаем верх на 4 дБ:
       звук становится мягче, а разборчивость слов не страдает. */
    var warm = ctx.createBiquadFilter();
    warm.type = 'highshelf';
    warm.frequency.value = 4200;
    warm.gain.value = -4;

    /* Ограничитель: детские уши важнее громкости — на выходе никогда не будет
       перегруза, даже если несколько звуков наложатся друг на друга.
       Колено широкое, а отношение небольшое: жёсткий ограничитель сам по
       себе звучит зло — он «придавливает» звук рывком. */
    var limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.knee.value = 12;
    limiter.ratio.value = 8;
    limiter.attack.value = 0.006;
    limiter.release.value = 0.28;

    master.connect(warm);
    warm.connect(limiter);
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
    if (master) master.gain.setTargetAtTime(muted ? 0 : MASTER, ctx.currentTime, 0.05);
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

  /* ============================ МЯГКОСТЬ =================================
     Рецепты голосов писались ради похожести на зверя — и из-за этого
     звучали зло. Виноваты четыре вещи:

       • пилообразный источник  — жужжит, как злая оса;
       • drive (подгрузка)      — даёт рык; у медведя стояло 2, у ослика 3;
       • noise (шум)            — хрип и сип;
       • низкая нота + подоктава — медвежонок превращался в медведя.

     Здесь всё это один раз приводится к доброму звучанию. Форму звука —
     форманты, вибрато, тремоло — не трогаем: именно она делает «му»
     похожим на «му». Меняем только «характер».

     Это один слой на весь синтез, а не правка пятнадцати рецептов:
     новое слово автоматически зазвучит так же мягко.
     ====================================================================== */

  var SOFT = {
    drive:    0.10,   /* от прежней подгрузки оставляем десятую часть */
    driveMax: 0.28,
    noise:    0.28,   /* хрип и придыхание — почти убираем */
    noiseMax: 0.18,
    sub:      0.4,    /* подоктава утяжеляет голос — ополовиниваем */
    lift:     1.12,   /* всё чуть выше: высокий голос считывается как добрый */
    floor:    152,    /* самые низкие ноты поднимаем до этого порога */
    formant:  0.3,    /* сильно поднятый голос — ещё и «маленький» */
    formMax:  1.22,
    tilt:     0.8,    /* меньше верхов — меньше «остроты» */
    atkMin:   0.035,  /* ни одного резкого старта */
    jitter:   0.55    /* дрожание «вразнос» звучит болезненно */
  };

  function soften(r) {
    var p = r.pitch;
    if (!p) return r;

    var low = Infinity, i;
    for (i = 0; i < p.length; i++) low = Math.min(low, p[i][1]);

    /* Поднимаем весь голос целиком, сохраняя рисунок мелодии: если самая
       низкая нота ниже порога — ровно до порога, иначе просто чуть выше. */
    var k = SOFT.lift;
    if (low * k < SOFT.floor) k = SOFT.floor / low;

    /* Форманты задают размер пасти. Подняли голос сильно — поднимаем и их,
       иначе получится писклявый зверь со взрослой пастью. */
    var fk = Math.min(SOFT.formMax, 1 + (k - 1) * SOFT.formant);

    var s = {}, key;
    for (key in r) if (Object.prototype.hasOwnProperty.call(r, key)) s[key] = r[key];

    s.wave = (r.wave === 'sine') ? 'sine' : 'triangle';
    s.pitch = p.map(function (pt) { return [pt[0], pt[1] * k]; });
    s.drive = r.drive ? Math.min(SOFT.driveMax, r.drive * SOFT.drive) : 0;
    s.noise = r.noise ? Math.min(SOFT.noiseMax, r.noise * SOFT.noise) : 0;
    s.sub = r.sub ? r.sub * SOFT.sub : 0;
    s.jitter = r.jitter ? r.jitter * SOFT.jitter : 0;
    s.atk = Math.max(SOFT.atkMin, r.atk == null ? 0.05 : r.atk);
    if (r.tilt) s.tilt = r.tilt.map(function (pt) { return [pt[0], pt[1] * SOFT.tilt]; });
    if (fk > 1.001 && r.formants) {
      s.formants = r.formants.map(function (f) {
        var c = { q: f.q, g: f.g };
        c.f = f.f.map(function (pt) { return [pt[0], pt[1] * fk]; });
        return c;
      });
    }
    return s;
  }

  /* ------------------------- один «выкрик» ------------------------------ */

  function blast(r, t, variation) {
    r = soften(r);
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
    lvl.connect(dest());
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

    /* пульсация — «тарахтение» мотора, стрёкот винта.
       Форма волны по умолчанию синус, а не меандр: меандр рубит звук
       резко, и мотор звучит отбойным молотком. */
    if (o.trem) {
      var lf = ctx.createOscillator();
      lf.type = o.trem.wave || 'sine';
      lf.frequency.value = o.trem.rate;
      var lg = ctx.createGain();
      lg.gain.value = o.trem.depth * o.gain;
      lf.connect(lg); lg.connect(g.gain);
      lf.start(t); lf.stop(t + dur + 0.05);
    }

    var out2 = g;
    if (o.filter) {
      var bq = ctx.createBiquadFilter();
      bq.type = o.filter.type || 'lowpass';
      bq.Q.value = o.filter.q == null ? 1 : o.filter.q;
      envelope(bq.frequency, o.filter.f, t, dur, 1);
      g.connect(bq);
      out2 = bq;
    }
    out2.connect(o.dest || dest());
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

    ns.connect(bq); bq.connect(g); g.connect(dest());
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
    g.connect(dest());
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

  /* Все эффекты — игрушечные, а не настоящие. Настоящий мотор, настоящая
     сирена и настоящий хруст пугают: низкий рокот и резкий шум ребёнок
     читает как опасность. Поэтому здесь нет ни пилы, ни меандра, частоты
     подняты в «игрушечный» регистр, шум приглушён и завален по верхам,
     а у каждого звука мягкая атака — ничто не щёлкает. */
  var SFX = {
    /* --- машинки --- */
    engine: function (t) {
      /* тарахтелка заводной машинки, а не дизель под окном */
      tone({ t: t, dur: 1.15, gain: 0.3, wave: 'triangle', hold: 0.6, atk: 0.07,
             f: [[0, 108], [0.15, 142], [0.7, 136], [1, 112]],
             trem: { rate: 9, depth: 0.34 },
             filter: { type: 'lowpass', q: 1.6, f: [[0, 520], [0.3, 760], [1, 540]] } });
      noiseHit({ t: t, dur: 1.1, gain: 0.03, q: 0.8, hold: 0.6, atk: 0.1,
                 type: 'lowpass', f: [[0, 420], [1, 320]] });
      return 1.15;
    },
    rumble: function (t) {
      tone({ t: t, dur: 1.3, gain: 0.32, wave: 'triangle', hold: 0.65, atk: 0.09,
             f: [[0, 92], [0.2, 120], [0.8, 114], [1, 90]],
             trem: { rate: 6, depth: 0.36 },
             filter: { type: 'lowpass', q: 1.5, f: [[0, 420], [0.4, 640], [1, 440]] } });
      noiseHit({ t: t + 0.5, dur: 0.7, gain: 0.05, q: 0.7, atk: 0.12,
                 type: 'lowpass', f: [[0, 600], [1, 280]] });
      return 1.3;
    },
    horn: function (t) {
      /* «би-бип» делаем треугольником: меандр звучит пронзительно */
      tone({ t: t, dur: 0.24, gain: 0.3, wave: 'triangle', hold: 0.6, atk: 0.03,
             f: [[0, 440], [1, 440]], filter: { f: [[0, 1100], [1, 950]] } });
      tone({ t: t + 0.29, dur: 0.28, gain: 0.3, wave: 'triangle', hold: 0.6, atk: 0.03,
             f: [[0, 554], [1, 554]], filter: { f: [[0, 1100], [1, 950]] } });
      return 0.58;
    },
    siren: function (t) {
      /* Настоящая сирена — сигнал тревоги, её и взрослому неуютно слушать.
         Берём мягкий сине-тон с узким размахом и заваленными верхами:
         узнаётся как «ви-у», но не тревожит. */
      var i, d = 0.44;
      for (i = 0; i < 2; i++) {
        tone({ t: t + i * d, dur: d * 0.96, gain: 0.3, wave: 'sine', hold: 0.75, atk: 0.09,
               f: [[0, 600], [0.5, 820], [1, 620]],
               filter: { type: 'lowpass', q: 1, f: [[0, 1300], [1, 1100]] } });
      }
      return 2 * d;
    },
    siren2: function (t) {
      var i, d = 0.38;
      for (i = 0; i < 3; i++) {
        var hz = (i % 2) ? 523.25 : 659.25;   /* до–ми: двузвучие, а не вой */
        tone({ t: t + i * d, dur: d * 0.9, gain: 0.3, wave: 'sine', hold: 0.7, atk: 0.06,
               f: [[0, hz], [1, hz]],
               filter: { type: 'lowpass', q: 1, f: [[0, 1400], [1, 1200]] } });
      }
      return 3 * d;
    },
    chuff: function (t) {
      /* «чух-чух» — мягкие выдохи паровозика, без сипа */
      var i;
      for (i = 0; i < 4; i++) {
        var at = t + i * 0.2;
        noiseHit({ t: at, dur: 0.19, gain: 0.3 - i * 0.03, q: 0.9, atk: 0.035,
                   type: 'lowpass', f: [[0, 700], [1, 240]] });
      }
      /* ласковый гудок в конце */
      tone({ t: t + 0.95, dur: 0.6, gain: 0.3, wave: 'sine', hold: 0.6, atk: 0.09,
             f: [[0, 392], [0.12, 440], [1, 415]],
             filter: { type: 'lowpass', q: 1, f: [[0, 1100], [1, 800]] } });
      return 1.55;
    },
    fly: function (t) {
      tone({ t: t, dur: 1.4, gain: 0.26, wave: 'triangle', hold: 0.5, atk: 0.14,
             f: [[0, 210], [0.4, 330], [1, 190]],
             filter: { type: 'lowpass', q: 1.4, f: [[0, 620], [0.4, 1000], [1, 520]] } });
      noiseHit({ t: t, dur: 1.4, gain: 0.05, q: 0.6, hold: 0.5, atk: 0.2,
                 type: 'lowpass', f: [[0, 700], [0.4, 1200], [1, 600]] });
      return 1.4;
    },
    ship: function (t) {
      tone({ t: t, dur: 1.5, gain: 0.3, wave: 'triangle', hold: 0.75, atk: 0.14,
             f: [[0, 146], [0.1, 160], [0.9, 156], [1, 138]],
             filter: { type: 'lowpass', q: 1.2, f: [[0, 620], [1, 460]] } });
      tone({ t: t, dur: 1.5, gain: 0.12, wave: 'sine', hold: 0.75, atk: 0.14,
             f: [[0, 219], [0.1, 240], [1, 207]] });
      return 1.5;
    },
    launch: function (t) {
      /* взлёт — это «вжух» вверх, а не рёв: шум держим низким и тихим,
         а наверх уводим чистый тон */
      noiseHit({ t: t, dur: 1.1, gain: 0.1, q: 0.7, atk: 0.3, hold: 0.55,
                 type: 'lowpass', f: [[0, 300], [0.5, 700], [1, 1100]] });
      tone({ t: t, dur: 1.1, gain: 0.3, wave: 'triangle', atk: 0.25, hold: 0.6,
             f: [[0, 180], [1, 760]],
             filter: { type: 'lowpass', q: 1.4, f: [[0, 700], [1, 1800]] } });
      return 1.1;
    },
    rotor: function (t) {
      tone({ t: t, dur: 1.4, gain: 0.28, wave: 'sine', hold: 0.7, atk: 0.1,
             f: [[0, 132], [0.2, 168], [1, 146]],
             trem: { rate: 11, depth: 0.5 },
             filter: { type: 'lowpass', q: 1.2, f: [[0, 620], [1, 540]] } });
      noiseHit({ t: t, dur: 1.4, gain: 0.035, q: 0.8, hold: 0.7, atk: 0.12,
                 type: 'lowpass', f: [[0, 600], [1, 520]] });
      return 1.4;
    },

    /* --- вкусняшки --- */
    crunch: function (t) {
      /* хруст на высоком шуме сипит; опускаем полосу и глушим верх */
      noiseHit({ t: t, dur: 0.18, gain: 0.44, q: 1.1, atk: 0.02,
                 type: 'lowpass', f: [[0, 1100], [1, 480]] });
      noiseHit({ t: t + 0.22, dur: 0.21, gain: 0.4, q: 1.1, atk: 0.02,
                 type: 'lowpass', f: [[0, 950], [1, 420]] });
      return 0.45;
    },
    yum: function (t) {
      chime(t, [[0, E5, 0.3], [0.14, A5, 0.42]], 0.27, 'triangle');
      return 0.56;
    },
    sour: function (t) {
      tone({ t: t, dur: 0.7, gain: 0.32, wave: 'sine', hold: 0.4, atk: 0.05,
             f: [[0, 820], [0.3, 520], [0.6, 700], [1, 450]],
             filter: { type: 'lowpass', q: 1.2, f: [[0, 1600], [1, 800]] } });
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
        tone({ t: t + i * 0.19, dur: 0.17, gain: 0.34, wave: 'sine', atk: 0.012,
               f: [[0, 1400 - i * 140], [1, 620 - i * 60]],
               filter: { type: 'lowpass', q: 1.2, f: [[0, 1800], [1, 900]] } });
      }
      return 0.6;
    },
    poof: function (t) {
      noiseHit({ t: t, dur: 0.62, gain: 0.26, q: 0.7, atk: 0.16,
                 type: 'lowpass', f: [[0, 600], [0.4, 1200], [1, 700]] });
      chime(t + 0.1, [[0, A5, 0.4]], 0.16, 'sine');
      return 0.62;
    },
    bell: function (t) {
      ding(t, G5, 0.85, 0.26, 'sine', 2.76);
      ding(t + 0.16, C6, 0.9, 0.21, 'sine', 2.76);
      return 1.06;
    },
    pop: function (t) {
      /* атака 6 мс — это щелчок; 18 мс уже «пуньк» */
      tone({ t: t, dur: 0.15, gain: 0.5, wave: 'sine', atk: 0.018,
             f: [[0, 340], [1, 1000]],
             filter: { type: 'lowpass', q: 1.2, f: [[0, 2000], [1, 1400]] } });
      return 0.16;
    },
    bounce: function (t) {
      var i, at = 0, gaps = [0, 0.26, 0.45, 0.59];
      for (i = 0; i < gaps.length; i++) {
        at = t + gaps[i];
        tone({ t: at, dur: 0.15, gain: 0.35 - i * 0.07, wave: 'sine', atk: 0.014,
               f: [[0, 620 - i * 60], [1, 200]],
               filter: { type: 'lowpass', q: 1.4, f: [[0, 1200], [1, 500]] } });
      }
      return 0.74;
    },
    squeak: function (t) {
      /* пила через узкий фильтр визжала; мягкий скрип — это чистый тон,
         который плавно уезжает вверх и обратно */
      tone({ t: t, dur: 0.46, gain: 0.4, wave: 'sine', hold: 0.5, atk: 0.04,
             f: [[0, 760], [0.55, 1500], [1, 1150]],
             filter: { type: 'lowpass', q: 1, f: [[0, 2200], [1, 1800]] } });
      return 0.46;
    },
    knock: function (t) {
      var i;
      for (i = 0; i < 2; i++) {
        var at = t + i * 0.22;
        noiseHit({ t: at, dur: 0.17, gain: 0.34, q: 1.1, type: 'lowpass',
                   atk: 0.015, f: [[0, 600], [1, 240]] });
        tone({ t: at, dur: 0.17, gain: 0.3, wave: 'sine', atk: 0.015,
               f: [[0, 190], [1, 110]] });
      }
      return 0.4;
    }
  };

  /* --------------------------- проигрывание ----------------------------- */

  var samples = {};

  /* Играет звук предмета: настоящую запись, голос зверя или эффект.
     Возвращает длительность в секундах. */
  /* ========================= ровная громкость ==========================
     После смягчения звуки разъехались по громкости: у одних подгрузка
     и шум давали половину уровня, у других почти ничего, и убрали мы их
     у всех. Овечка стала втрое тише лошадки — то есть её просто не
     слышно.

     Поэтому у каждого звука своя поправка. Числа не выдуманы: их считает
     tools/balance.js — рендерит все звуки без динамиков, меряет пик и
     подбирает множитель до общего уровня. Меняете рецепт — перезапускаете
     и получаете новую таблицу.
     ===================================================================== */

  var TRIM = {
    ambulance: 1.19,
    apple: 2.718,
    ball: 1.313,
    balloon: 0.837,
    banana: 1.506,
    bear: 0.733,
    berry: 1.506,
    boat: 0.996,
    bus: 1.027,
    cake: 1.088,
    carrot: 2.655,
    cat: 2.186,
    cloudy: 0.988,
    cow: 1.695,
    cucumber: 3.082,
    digger: 0.954,
    dog: 1.74,
    donkey: 1.009,
    duck: 2.341,
    fire: 1.117,
    firtree: 1.152,
    flower: 1.766,
    frog: 0.844,
    garbage: 1.03,
    goat: 0.864,
    goose: 1.13,
    grapes: 1.506,
    heli: 0.927,
    hen: 1.266,
    home: 1.334,
    horse: 0.729,
    icecream: 1.283,
    lemon: 1.148,
    melon: 2.932,
    mouse: 1.374,
    mushroom: 1.521,
    pear: 1.506,
    pig: 0.911,
    plane: 1.487,
    rainbow: 1.088,
    rocket: 1.279,
    rooster: 0.784,
    sheep: 4.816,
    starry: 1.283,
    sunny: 1.283,
    tomato: 1.506,
    tractor: 1.03,
    train: 1.223,
    truck: 1.395
  };

  /* --------------------------- проигрывание ----------------------------- */

  var samples = {};

  /* Играет звук предмета: настоящую запись, голос зверя или эффект.
     Возвращает длительность в секундах. */
  function play(a) {
    if (!a) return 0;
    if (!ready()) return 0;

    duck(1.6);
    if (samples[a.id]) return playSample(samples[a.id]);

    var t0 = ctx.currentTime + 0.03;

    /* на время этого звука подставляем свой узел с поправкой громкости */
    var trim = ctx.createGain();
    trim.gain.value = TRIM[a.id] || 1;
    trim.connect(master);
    out = trim;

    try {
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
    } finally {
      /* обязательно возвращаем выход на место — иначе следующий звук
         уйдёт в чужой узел и прозвучит с чужой громкостью */
      out = null;
    }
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
    boxNote(t, C5, 0.5, 0.16);
    boxNote(t + 0.1, E5, 0.5, 0.16);
    boxNote(t + 0.2, G5, 0.55, 0.16);
    boxNote(t + 0.3, C6, 1.0, 0.18);
    chime(t + 0.42, [[0, G5, 0.5], [0, C6, 0.5]], 0.07, 'sine');
    duck(1.5);
    return 0.95;
  }

  /* ======================= МУЗЫКАЛЬНАЯ ШКАТУЛКА ==========================
     Раньше песенку «пел» тот же формантный синтез, что и зверей. Петь
     синтезатором голоса — худшая из идей: получается не ребёнок, а
     привидение, тянущее «ля-а-а». Теперь вся музыка — музыкальная
     шкатулка: чистые синусы с быстрым затуханием. Этот тембр ребёнок
     слышит с рождения (мобиль над кроваткой) и читает как ласковый.
     ====================================================================== */

  /* Обертоны шкатулки: [отношение к основному тону, громкость, скорость
     затухания]. Высокие призвуки гаснут первыми — так звенит металл. */
  var BOX = [[1, 1, 1], [2, 0.3, 0.7], [3.01, 0.14, 0.45], [5.43, 0.05, 0.3]];

  function boxNote(t, hz, dur, gain, to) {
    var i, pr, o, g;
    for (i = 0; i < BOX.length; i++) {
      pr = BOX[i];
      if (hz * pr[0] > 11000) continue;        /* выше слышимого — не тратим узлы */
      g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gain * pr[1], t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0004, t + dur * pr[2]);
      o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(hz * pr[0], t);
      o.connect(g);
      g.connect(to || dest());
      o.start(t);
      o.stop(t + dur * pr[2] + 0.05);
    }
  }

  /* ---------------------------- фон --------------------------------------
     Тихая колыбельная по кругу, пока игра открыта. Гармония I–vi–IV–V и
     I–iii–IV–V — самая тёплая и предсказуемая, какая есть; малышу важно
     именно то, что ничего не случится неожиданно.

     Ноты не расписываются все разом: каждые четверть секунды подкладываем
     те, что зазвучат в ближайшие полторы. Так музыка не рассыпается, если
     вкладку свернули, и не держит в памяти тысячи узлов.
     ------------------------------------------------------------------------ */

  var BG = { beat: 0.5, look: 1.5, tick: 250, arp: 0.034, mel: 0.062, bass: 0.038 };

  /* Восемь тактов: [основной тон, терция, квинта] */
  var CHORDS = [
    [130.81, 164.81, 196.00],   /* до мажор   */
    [110.00, 130.81, 164.81],   /* ля минор   */
    [ 87.31, 110.00, 130.81],   /* фа мажор   */
    [ 98.00, 123.47, 146.83],   /* соль мажор */
    [130.81, 164.81, 196.00],
    [ 82.41,  98.00, 123.47],   /* ми минор   */
    [ 87.31, 110.00, 130.81],
    [ 98.00, 123.47, 146.83]
  ];
  var ARP = [0, 1, 2, 1];       /* рисунок перебора внутри такта */

  /* Мелодия поверх: [доля от начала круга, нота, длительность в долях] */
  var SONG = [
    [ 0, E5, 2], [ 2, G5, 2], [ 4, A5, 2], [ 6, E5, 2],
    [ 8, F5, 2], [10, A5, 2], [12, G5, 4],
    [16, E5, 2], [18, C5, 2], [20, G5, 2], [22, E5, 2],
    [24, A5, 2], [26, G5, 2], [28, D5, 2], [30, G5, 2]
  ];
  var SONG_AT = {};
  (function () {
    for (var i = 0; i < SONG.length; i++) SONG_AT[SONG[i][0]] = SONG[i];
  }());

  var bgTimer = null, bgBeat = 0, bgTime = 0;

  function bgNode() {
    if (!bg && ctx) {
      bg = ctx.createGain();
      bg.gain.value = 1;
      bg.connect(master);
    }
    return bg;
  }

  /* Приглушить фон, пока говорят или звучит зверь: иначе музыка спорит
     с голосом, и слово становится не разобрать. */
  function duck(sec) {
    if (!bg || !ctx) return;
    var t = ctx.currentTime;
    bg.gain.cancelScheduledValues(t);
    bg.gain.setTargetAtTime(0.2, t, 0.08);
    bg.gain.setTargetAtTime(1, t + (sec || 1.2), 0.45);
  }

  function bgSchedule(b, t) {
    var bar = ((b / 4) | 0) % CHORDS.length;
    var pos = b % 4;
    var ch = CHORDS[bar];

    /* перебор — две октавы вверх, в регистр шкатулки */
    boxNote(t, ch[ARP[pos]] * 4, BG.beat * 1.9, BG.arp, bg);

    if (pos === 0) {
      tone({ t: t, dur: BG.beat * 3.7, gain: BG.bass, wave: 'sine', hold: 0.5, atk: 0.1,
             f: [[0, ch[0]], [1, ch[0]]],
             filter: { type: 'lowpass', q: 1, f: [[0, 400], [1, 300]] }, dest: bg });
    }

    var m = SONG_AT[b % 32];
    if (m) boxNote(t, m[1], m[2] * BG.beat * 1.5, BG.mel, bg);
  }

  function bgStep() {
    if (!ctx || muted || !bg) return;
    var now = ctx.currentTime;
    /* Вкладку свернули — таймеры притормозили, расписание отстало.
       Пропущенное НЕ доигрываем залпом (это был бы хлопок на сотню нот),
       а просто переезжаем в «сейчас». */
    if (bgTime < now) bgTime = now + 0.06;
    while (bgTime < now + BG.look) {
      bgSchedule(bgBeat, bgTime);
      bgTime += BG.beat;
      bgBeat++;
    }
  }

  function musicStart() {
    if (!ctx || bgTimer) return;
    bgNode();
    /* bgBeat не обнуляем: если музыку остановили на время свёрнутой
       вкладки, круг продолжится с того места, где шёл. */
    bgTime = ctx.currentTime + 0.4;
    bgTimer = setInterval(function () { try { bgStep(); } catch (e) {} }, BG.tick);
    try { bgStep(); } catch (e) {}
  }

  function musicStop() {
    if (bgTimer) { clearInterval(bgTimer); bgTimer = null; }
  }

  /* --------------------------- песенка-награда --------------------------- */

  /* Доли по 0.3 с: [доля, нота, длительность в долях] */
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
    var beat = 0.3;
    var t0 = ctx.currentTime + 0.08;
    var i, n, end = 0;

    for (i = 0; i < TUNE.length; i++) {
      n = TUNE[i];
      /* мелодия шкатулки октавой выше — там она звонкая и весёлая */
      boxNote(t0 + n[0] * beat, n[1] * 2, n[2] * beat * 1.6, 0.17);
      end = Math.max(end, (n[0] + n[2]) * beat);
    }
    /* тёплая подкладка в основном регистре */
    for (i = 0; i < TUNE.length; i++) {
      n = TUNE[i];
      tone({ t: t0 + n[0] * beat, dur: n[2] * beat * 0.95, gain: 0.1, wave: 'sine',
             hold: 0.5, atk: 0.05, f: [[0, n[1]], [1, n[1]]],
             filter: { type: 'lowpass', q: 1, f: [[0, 1600], [1, 1200]] } });
    }
    /* бас */
    for (i = 0; i < BASS.length; i++) {
      n = BASS[i];
      tone({ t: t0 + n[0] * beat, dur: n[2] * beat * 0.9, gain: 0.13, wave: 'sine',
             hold: 0.55, atk: 0.07, f: [[0, n[1]], [1, n[1]]],
             filter: { type: 'lowpass', q: 1, f: [[0, 440], [1, 320]] } });
    }
    /* завершающий блеск */
    boxNote(t0 + end, C6, 1.1, 0.14);
    boxNote(t0 + end + 0.1, G5 * 2, 1.2, 0.1);

    duck(end + 1.1);          /* на время песенки фон уходит под неё */
    return end + 1.1;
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

    /* Фон уходит вниз на время фразы, иначе слово не разобрать.
       Длительность прикидываем по словам — примерно полсекунды на слово. */
    duck(0.9 + text.split(/\s+/).length * 0.45);

    try {
      window.speechSynthesis.cancel();
      /* Chrome иногда «съедает» фразу, если сказать её сразу после cancel(). */
      setTimeout(function () {
        try {
          var u = new SpeechSynthesisUtterance(text);
          u.lang = 'ru-RU';
          if (ruVoice) u.voice = ruVoice;
          /* Не спешим: малыш разбирает слово медленнее взрослого. */
          u.rate = Math.min(0.95, rate || 0.9);
          /* Высоту держим в узде одним местом на все фразы. Было 1.25 —
             на этом подъёме синтезатор начинает звенеть и «скрипеть»,
             и доброго в голосе не остаётся. 1.12 — тёплый предел. */
          u.pitch = Math.min(1.12, pitch == null ? 1.08 : pitch);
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
    musicStart: musicStart,
    musicStop: musicStop,
    duck: duck,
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
    _trim: TRIM,
    _music: function (t0, beats) {       /* для офлайн-проверок и записи */
      bgNode();
      for (var b = 0; b < beats; b++) bgSchedule(b, t0 + b * BG.beat);
      return beats * BG.beat;
    },
    _sfx: SFX,
    _blast: blast
  };

})();
