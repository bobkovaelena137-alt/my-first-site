// Калькулятор четырёх столпов судьбы (упрощённая версия)
document.getElementById('calcForm').addEventListener('submit', function (e) {
  e.preventDefault();
  var dateStr = document.getElementById('birthDate').value;
  var timeStr = document.getElementById('birthTime').value;
  var tz = parseFloat(document.getElementById('birthTz').value);
  var result = document.getElementById('result');

  if (!dateStr) { result.classList.remove('hidden'); result.innerHTML = '<p>Пожалуйста, укажите дату рождения.</p>'; return; }

  var parts = dateStr.split('-');
  var y = parseInt(parts[0], 10), m = parseInt(parts[1], 10), d = parseInt(parts[2], 10);
  var hh = 12, mm = 0;
  if (timeStr) { var t = timeStr.split(':'); hh = parseInt(t[0], 10); mm = parseInt(t[1], 10); }

  // Переводим местное время в пекинское (UTC+8)
  var localMs = Date.UTC(y, m - 1, d, hh, mm);
  var beijing = new Date(localMs + (8 - tz) * 3600 * 1000);
  var by = beijing.getUTCFullYear(), bm = beijing.getUTCMonth() + 1, bd = beijing.getUTCDate();
  var bh = beijing.getUTCHours();

  var STEMS = ['甲','乙','丙','丁','戊','己','庚','辛','壬','癸'];
  var BRANCHES = ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'];
  var STEM_NAMES = ['Янское Дерево (Цзя)','Иньское Дерево (И)','Янский Огонь (Бин)','Иньский Огонь (Дин)','Янская Земля (У)','Иньская Земля (Цзи)','Янский Металл (Гэн)','Иньский Металл (Синь)','Янская Вода (Жэнь)','Иньская Вода (Гуй)'];
  var BRANCH_NAMES = ['Крыса (Цзы)','Бык (Чоу)','Тигр (Инь)','Кролик (Мао)','Дракон (Чэнь)','Змея (Сы)','Лошадь (У)','Коза (Вэй)','Обезьяна (Шэнь)','Петух (Ю)','Собака (Сюй)','Свинья (Хай)'];

  // --- Год (от Личуня ~4 февраля) ---
  var yin = by;
  if (bm < 2 || (bm === 2 && bd < 4)) yin = by - 1;
  var yearOff = ((yin - 1984) % 60 + 60) % 60;
  var yStem = yearOff % 10, yBranch = yearOff % 12;

  // --- Месяц (солнечные термины, приблизительно) ---
  var monthBranch;
  var boundaries = [[2,4],[3,6],[4,5],[5,6],[6,6],[7,7],[8,8],[9,8],[10,8],[11,7],[12,7]];
  var mbIdx = 11; // по умолчанию — 丑 (до 6 января)
  var beforeJan6 = (bm === 1 && bd < 6);
  if (!beforeJan6) {
    for (var i = 0; i < boundaries.length; i++) {
      if (bm > boundaries[i][0] || (bm === boundaries[i][0] && bd >= boundaries[i][1])) mbIdx = i;
    }
  }
  monthBranch = beforeJan6 ? 1 : (mbIdx + 2) % 12;

  // Ствол месяца — правило пяти тигров
  var firstMonthStem = ((yStem % 5) * 2 + 2) % 10;
  var step = (monthBranch - 2 + 12) % 12;
  var mStem = (firstMonthStem + step) % 10;
  var mBranch = monthBranch;

  // --- День (непрерывный 60-дневный цикл) ---
  var anchor = Date.UTC(2000, 0, 7); // 7 января 2000 — день Цзя-Цзы
  var dayDiff = Math.round((Date.UTC(by, bm - 1, bd) - anchor) / 86400000);
  var dayIdx = ((dayDiff % 60) + 60) % 60;
  var dStem = dayIdx % 10, dBranch = dayIdx % 12;

  // --- Час (двухчасовые окна) ---
  var hourInfo = '';
  if (timeStr) {
    var hBranch = Math.floor(((bh + 1) % 24) / 2);
    var dayStemForHour = dStem;
    if (bh >= 23) dayStemForHour = (dStem + 1) % 10; // час Крысы — следующий день
    var hStem = ((dayStemForHour * 2) + hBranch) % 10;
    hourInfo = buildPillar(STEMS[hStem], BRANCHES[hBranch], STEM_NAMES[hStem] + ' · ' + BRANCH_NAMES[hBranch], 'Час', false);
  }

  function buildPillar(stem, branch, name, label, isDay) {
    return '<div class="pillar' + (isDay ? ' day-master' : '') + '">' +
      '<div class="glyphs">' + stem + branch + '</div>' +
      '<div class="label">' + name + '</div>' +
      '<div class="label">' + label + '</div></div>';
  }

  var descriptions = {
    0: 'Янское Дерево (Цзя) — могучее дерево, столп. Прямота, лидерство, рост. Не гнётся, но может переломиться: важно учиться гибкости.',
    1: 'Иньское Дерево (И) — гибкая лоза. Мягкость, дипломатия, умение приспосабливаться и выживать в любых условиях.',
    2: 'Янский Огонь (Бин) — солнце. Яркость, открытость, щедрость. Силу черпает в том, чтобы светить другим, но важно не выгорать.',
    3: 'Иньский Огонь (Дин) — свеча, пламя лампы. Тонкий, тёплый свет: чуткость, интуиция, умение озарять близких.',
    4: 'Янская Земля (У) — гора,городская стена. Надёжность, основательность, умение держать удар и хранить верность.',
    5: 'Иньская Земля (Цзи) — плодородная почва, сад. Терпение, забота, умение взращивать и давать плоды в тихом темпе.',
    6: 'Янский Металл (Гэн) — топор, меч. Решительность, прямота, чувство справедливости. Сила — в действиях, а не в словах.',
    7: 'Иньский Металл (Синь) — драгоценность, украшение. Точность, вкус, внимание к деталям, высокая планка к себе.',
    8: 'Янская Вода (Жэнь) — океан, большая река. Широта натуры, ум, свобода, умение идти напролом к цели.',
    9: 'Иньская Вода (Гуй) — роса, дождь, туман. Мягкость, проницательность, умение находить обходные пути и быть рядом с людьми.'
  };

  var html = '<h3>Ваша карта</h3><div class="pillars">';
  html += buildPillar(STEMS[yStem], BRANCHES[yBranch], STEM_NAMES[yStem] + ' · ' + BRANCH_NAMES[yBranch], 'Год', false);
  html += buildPillar(STEMS[mStem], BRANCHES[mBranch], STEM_NAMES[mStem] + ' · ' + BRANCH_NAMES[mBranch], 'Месяц', false);
  html += buildPillar(STEMS[dStem], BRANCHES[dBranch], STEM_NAMES[dStem] + ' · ' + BRANCH_NAMES[dBranch], 'День', true);
  html += hourInfo;
  html += '</div>';
  html += '<h3>Хозяин дня — ваш элемент личности</h3>';
  html += '<p><strong>' + STEM_NAMES[dStem] + '</strong>. ' + descriptions[dStem] + '</p>';
  html += '<p class="calc-note">Результат показывает день, месяц и год по пекинскому календарю. Границы месяцев указаны с точностью ±1 день, час — по пекинскому времени без поправки на солнечное время. Для рождений на стыке дат или на границе месяцев рекомендуем полный разбор со специалистом.</p>';
  result.innerHTML = html;
  result.classList.remove('hidden');
});
