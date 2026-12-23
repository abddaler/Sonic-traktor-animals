/* ==========================================================================
   balance.js — считает таблицу TRIM в js/audio.js.

   Зачем. Голоса и эффекты собраны из разных кирпичиков: у одного шум и
   подгрузка дают половину уровня, у другого один чистый тон. Поэтому
   одинаковые на вид числа gain дают очень разную громкость. На слух это
   «этого зверя не слышно, а этот орёт».

   Как. Рендерим каждый звук без звуковой карты (OfflineAudioContext),
   меряем пик, подбираем множитель до общего уровня. На выходе — готовая
   таблица, которая вписывается прямо в js/audio.js.

   Сходимся не за один проход: на выходе стоит ограничитель, он поджимает
   громкое, поэтому зависимость «множитель → пик» не прямая.

   Запуск (нужен поднятый сервер на 8123):
     NODE_PATH=<путь к node_modules> node tools/balance.js
   ========================================================================== */

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const EXE = process.env.PLAYWRIGHT_CHROMIUM ||
            '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
const URL = process.env.GAME_URL || 'http://127.0.0.1:8123/index.html';
const SRC = path.join(__dirname, '..', 'js', 'audio.js');

/* Куда целимся. Голос зверя — главное в игре, он громче эффекта.
   Оба уровня с запасом ниже единицы: ограничителю нечего ловить. */
const TARGET = { voice: 0.46, sfx: 0.40 };
const PASSES = 4;

const measure = async (page, trims) => page.evaluate(async (trims) => {
  /* подставляем текущую таблицу поправок */
  Object.keys(Snd._trim).forEach(k => delete Snd._trim[k]);
  Object.assign(Snd._trim, trims);

  const res = {};
  for (const item of WORDS.ALL) {
    const ctx = new OfflineAudioContext(1, Math.ceil(44100 * 5), 44100);
    Snd.init(ctx);
    Object.assign(Snd._trim, trims);     /* init сбрасывает состояние узлов */
    Snd.play(item);
    const d = (await ctx.startRendering()).getChannelData(0);
    let peak = 0;
    for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; }
    res[item.id] = { peak, kind: item.voice ? 'voice' : 'sfx' };
  }
  return res;
}, trims);

(async () => {
  const browser = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.goto(URL, { waitUntil: 'networkidle' });

  let trims = {};
  let last = null;

  for (let pass = 1; pass <= PASSES; pass++) {
    last = await measure(page, trims);
    let worst = 0;
    for (const id of Object.keys(last)) {
      const { peak, kind } = last[id];
      const want = TARGET[kind];
      if (peak < 1e-5) continue;                 /* молчит — поправка не спасёт */
      const err = Math.abs(peak - want) / want;
      if (err > worst) worst = err;
      /* шаг с недолётом: ограничитель делает отклик нелинейным,
         полный шаг заставляет значения прыгать туда-сюда */
      const k = Math.pow(want / peak, 0.75);
      trims[id] = +Math.max(0.15, Math.min(8, (trims[id] || 1) * k)).toFixed(3);
    }
    console.log(`проход ${pass}: худшее отклонение ${(worst * 100).toFixed(0)}%`);
    if (worst < 0.06) break;
  }

  /* финальный замер — им и отчитываемся */
  last = await measure(page, trims);
  const peaks = Object.values(last).map(v => v.peak);
  const silent = Object.keys(last).filter(id => last[id].peak < 1e-5);

  console.log(`\nзвуков: ${peaks.length}`);
  console.log(`пик: ${Math.min(...peaks).toFixed(3)} … ${Math.max(...peaks).toFixed(3)}`);
  console.log(`перегруз (> 1.0): ${peaks.filter(p => p > 1).length}`);
  if (silent.length) console.log(`молчат: ${silent.join(', ')}`);

  /* --- вписываем таблицу в исходник --- */
  const ids = Object.keys(trims).sort();
  const body = ids.map(id => `    ${id}: ${trims[id]}`).join(',\n');
  const table = `  var TRIM = {\n${body}\n  };`;

  const src = fs.readFileSync(SRC, 'utf8');
  /* [^}]* принципиально: оно не умеет перешагнуть через закрывающую
     скобку, поэтому совпадение заканчивается на скобке самой таблицы.
     С [\s\S]*? этот поиск однажды проглотил полфайла. */
  const re = /  var TRIM = \{[^}]*\};/;
  if (!re.test(src)) {
    console.error('не нашёл объявление TRIM в js/audio.js — ничего не меняю');
    process.exitCode = 1;
  } else {
    fs.writeFileSync(SRC, src.replace(re, table));
    console.log(`\nтаблица из ${ids.length} поправок записана в js/audio.js`);
  }

  await browser.close();
})();
