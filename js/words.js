/* ==========================================================================
   words.js — словарь игры: 49 слов в четырёх темах.

   У каждого слова:
     id    — ключ
     name  — название, именительный падеж («Собака») — для подписи и «Где собака?»
     acc   — винительный падеж («собаку») — для «Найди собаку!»
     say   — что говорит предмет («Гав-гав!»)
     art() — картинка
     voice — рецепт голоса (у зверей) ИЛИ
     sfx   — имя звукового эффекта (у всего остального)

   Падежи хранятся отдельно специально: без них вопросы звучат как
   «найди собака», и ребёнок слышит неправильную речь.
   ========================================================================== */

var WORDS = (function () {

  /* Винительный падеж для зверей из animals.js. */
  var ACC = {
    cow: 'корову', cat: 'кошку', dog: 'собаку', horse: 'лошадку',
    pig: 'свинку', sheep: 'овечку', goat: 'козочку', rooster: 'петушка',
    hen: 'курочку', duck: 'уточку', goose: 'гуся', frog: 'лягушку',
    mouse: 'мышку', bear: 'медвежонка', donkey: 'ослика'
  };

  /* --- Тема 1: зверята. Берём готовых из animals.js, добавляем падеж. --- */
  var animals = ANIMALS.map(function (a) {
    return {
      id: a.id, name: a.name, acc: ACC[a.id] || a.name.toLowerCase(),
      say: a.say, art: a.art, voice: a.voice
    };
  });

  /* ------------------------- Тема 2: машинки ---------------------------- */
  var cars = [
    { id: 'tractor',   name: 'Трактор',          acc: 'трактор',          say: 'Тр-р-р!',        art: THINGS.tractor,   sfx: 'engine' },
    { id: 'digger',    name: 'Экскаватор',       acc: 'экскаватор',       say: 'Гр-р-р!',        art: THINGS.digger,    sfx: 'rumble' },
    { id: 'truck',     name: 'Грузовик',         acc: 'грузовик',         say: 'Би-бип!',        art: THINGS.truck,     sfx: 'horn' },
    { id: 'fire',      name: 'Пожарная машина',  acc: 'пожарную машину',  say: 'Ви-у! Ви-у!',    art: THINGS.fire,      sfx: 'siren' },
    { id: 'ambulance', name: 'Скорая помощь',    acc: 'скорую помощь',    say: 'Би-бо! Би-бо!',  art: THINGS.ambulance, sfx: 'siren2' },
    { id: 'bus',       name: 'Автобус',          acc: 'автобус',          say: 'Поехали!',       art: THINGS.bus,       sfx: 'engine' },
    { id: 'train',     name: 'Паровозик',        acc: 'паровозик',        say: 'Ту-ту! Чух-чух!',art: THINGS.train,     sfx: 'chuff' },
    { id: 'plane',     name: 'Самолёт',          acc: 'самолёт',          say: 'У-у-у-у!',       art: THINGS.plane,     sfx: 'fly' },
    { id: 'boat',      name: 'Кораблик',         acc: 'кораблик',         say: 'Ту-у-у!',        art: THINGS.boat,      sfx: 'ship' },
    { id: 'rocket',    name: 'Ракета',           acc: 'ракету',           say: 'Вжух!',          art: THINGS.rocket,    sfx: 'launch' },
    { id: 'heli',      name: 'Вертолёт',         acc: 'вертолёт',         say: 'Тух-тух-тух!',   art: THINGS.heli,      sfx: 'rotor' },
    { id: 'garbage',   name: 'Мусоровоз',        acc: 'мусоровоз',        say: 'Бум!',           art: THINGS.garbage,   sfx: 'engine' }
  ];

  /* ------------------------ Тема 3: вкусняшки --------------------------- */
  var food = [
    { id: 'apple',    name: 'Яблоко',     acc: 'яблоко',    say: 'Хрум-хрум!', art: THINGS.apple,    sfx: 'crunch' },
    { id: 'banana',   name: 'Банан',      acc: 'банан',     say: 'Ням-ням!',   art: THINGS.banana,   sfx: 'yum' },
    { id: 'carrot',   name: 'Морковка',   acc: 'морковку',  say: 'Хрум!',      art: THINGS.carrot,   sfx: 'crunch' },
    { id: 'tomato',   name: 'Помидор',    acc: 'помидор',   say: 'Ням!',       art: THINGS.tomato,   sfx: 'yum' },
    { id: 'melon',    name: 'Арбуз',      acc: 'арбуз',     say: 'Вкусно!',    art: THINGS.melon,    sfx: 'crunch' },
    { id: 'berry',    name: 'Клубничка',  acc: 'клубничку', say: 'Сладкая!',   art: THINGS.berry,    sfx: 'yum' },
    { id: 'pear',     name: 'Груша',      acc: 'грушу',     say: 'Ням-ням!',   art: THINGS.pear,     sfx: 'yum' },
    { id: 'grapes',   name: 'Виноград',   acc: 'виноград',  say: 'Вкусно!',    art: THINGS.grapes,   sfx: 'yum' },
    { id: 'lemon',    name: 'Лимон',      acc: 'лимон',     say: 'Кислый!',    art: THINGS.lemon,    sfx: 'sour' },
    { id: 'cucumber', name: 'Огурчик',    acc: 'огурчик',   say: 'Хрум!',      art: THINGS.cucumber, sfx: 'crunch' },
    { id: 'icecream', name: 'Мороженое',  acc: 'мороженое', say: 'Холодное!',  art: THINGS.icecream, sfx: 'sparkle' },
    { id: 'cake',     name: 'Тортик',     acc: 'тортик',    say: 'Ура! Торт!', art: THINGS.cake,     sfx: 'fanfare' }
  ];

  /* ----------------------- Тема 4: мир вокруг --------------------------- */
  var world = [
    { id: 'sunny',    name: 'Солнышко',  acc: 'солнышко',  say: 'Светит!',    art: THINGS.sunny,     sfx: 'sparkle' },
    { id: 'cloudy',   name: 'Тучка',     acc: 'тучку',     say: 'Кап-кап!',   art: THINGS.cloudy,    sfx: 'drip' },
    { id: 'starry',   name: 'Звёздочка', acc: 'звёздочку', say: 'Блестит!',   art: THINGS.starry,    sfx: 'sparkle' },
    { id: 'rainbow',  name: 'Радуга',    acc: 'радугу',    say: 'Красиво!',   art: THINGS.rainbow,   sfx: 'fanfare' },
    { id: 'flower',   name: 'Цветочек',  acc: 'цветочек',  say: 'Ах, пахнет!',art: THINGS.flowerBig, sfx: 'poof' },
    { id: 'firtree',  name: 'Ёлочка',    acc: 'ёлочку',    say: 'Колючая!',   art: THINGS.firtree,   sfx: 'bell' },
    { id: 'mushroom', name: 'Грибок',    acc: 'грибок',    say: 'В лесу!',    art: THINGS.mushroom,  sfx: 'pop' },
    { id: 'ball',     name: 'Мячик',     acc: 'мячик',     say: 'Прыг-скок!', art: THINGS.ball,      sfx: 'bounce' },
    { id: 'balloon',  name: 'Шарик',     acc: 'шарик',     say: 'Летит!',     art: THINGS.balloon,   sfx: 'squeak' },
    { id: 'home',     name: 'Домик',     acc: 'домик',     say: 'Тук-тук!',   art: THINGS.homeSmall, sfx: 'knock' }
  ];

  /* ------------------------------ темы ----------------------------------
     sky / ground — цвета фона. Каждая тема перекрашивает всю сцену,
     чтобы переход был заметен даже годовалому.
     ---------------------------------------------------------------------- */
  var THEMES = [
    { id: 'animals', title: 'Зверята',    intro: 'Кто живёт в домике?',
      sky: ['#9fe0ff', '#d8f5ff'], ground: ['#8ed45e', '#5fae3c'], items: animals },
    { id: 'cars',    title: 'Машинки',    intro: 'Кто поехал?',
      sky: ['#ffd9a0', '#fff3d6'], ground: ['#b6bcc8', '#8a919e'], items: cars },
    { id: 'food',    title: 'Вкусняшки',  intro: 'Что вкусненькое?',
      sky: ['#ffd1e4', '#fff0f6'], ground: ['#c8d94a', '#8fa32c'], items: food },
    { id: 'world',   title: 'Вокруг нас', intro: 'Что это такое?',
      sky: ['#b9d6ff', '#e8f2ff'], ground: ['#7cc456', '#4f9e3a'], items: world }
  ];

  /* Все слова одним списком — удобно для проверок. */
  var ALL = [];
  THEMES.forEach(function (t) { t.items.forEach(function (i) { ALL.push(i); }); });

  return { THEMES: THEMES, ALL: ALL };
})();

if (typeof module !== 'undefined' && module.exports) { module.exports = WORDS; }
