// ====== МОДУЛЬ ЦИ МЭНЬ ДУНЬ ЦЗЯ (СИСТЕМА ЧАЙ БУ) ======
(function() {
  if (typeof CITIES === "undefined" || typeof TERMS === "undefined") {
    console.error("Не найден основной скрипт Ба-цзы с CITIES и TERMS.");
    return;
  }

  // Настройка автодополнения города для формы Ци Мэнь
  let qmCityIdx = -1;
  let qmActive = -1;
  const qmCityInput = document.getElementById("qmCityInput");
  const qmCityList  = document.getElementById("qmCityList");
  const qmCityHint  = document.getElementById("qmCityHint");

  if (!qmCityInput) return;

  function renderQmCities(items) {
    if (!items.length) { qmCityList.hidden = true; return; }
    qmCityList.innerHTML = items.map(c =>
      `<div class="city-item" data-name="${c[0]}">${c[0]} <span>UTC+${c[3]}</span></div>`
    ).join("");
    qmCityList.hidden = false;
    qmActive = -1;
    qmCityList.querySelectorAll(".city-item").forEach(el => {
      el.addEventListener("mousedown", e => { e.preventDefault(); pickQmCity(el.dataset.name); });
    });
  }

  function pickQmCity(name) {
    qmCityIdx = CITIES.findIndex(c => c[0] === name);
    qmCityInput.value = name;
    qmCityList.hidden = true;
    const off = CITIES[qmCityIdx][3];
    qmCityHint.textContent = `Часовой пояс: UTC+${off} — учтён автоматически`;
  }

  qmCityInput.addEventListener("input", () => {
    qmCityIdx = -1;
    qmCityHint.textContent = "";
    renderQmCities(searchCities(qmCityInput.value));
  });

  qmCityInput.addEventListener("keydown", e => {
    const items = qmCityList.querySelectorAll(".city-item");
    if (qmCityList.hidden || !items.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      qmActive = (qmActive + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
      items.forEach((el, i) => el.classList.toggle("active", i === qmActive));
    } else if (e.key === "Enter" && qmActive >= 0) {
      e.preventDefault();
      pickQmCity(items[qmActive].dataset.name);
    } else if (e.key === "Escape") {
      qmCityList.hidden = true;
    }
  });

  document.addEventListener("click", e => {
    if (!qmCityList.contains(e.target) && e.target !== qmCityInput) qmCityList.hidden = true;
  });

  // Установка сегодняшней даты по умолчанию в поле старта
  const startInput = document.getElementById("qmStartDate");
  if (startInput && !startInput.value) {
    startInput.value = new Date().toISOString().split("T")[0];
  }

  // Таблица 24 солнечных сезонов (индекс 0..23 от Сяо Хань) -> [Ян(1)/Инь(-1), Верхний, Средний, Нижний Юань]
  const JIEQI_JU = [,   // 0: 小寒 Сяо Хань (Малые холода),   // 1: 大寒 Да Хань (Большие холода),   // 2: 立春 Ли Чунь (Начало весны),   // 3: 雨水 Юй Шуй (Дождевая вода),   // 4: 惊蛰 Цзин Чжэ (Пробуждение насекомых),   // 5: 春分 Чунь Фэнь (Весеннее равноденствие),   // 6: 清明 Цин Мин (Ясный свет),   // 7: 谷雨 Гу Юй (Хлебные дожди),   // 8: 立夏 Ли Ся (Начало лета),   // 9: 小满 Сяо Мань (Малое изобилие),   // 10: 芒种 Ман Чжун (Колошение хлебов)
    [-1, 9, 3, 6],  // 11: 夏至 Ся Чжи (Летнее солнцестояние)
    [-1, 8, 2, 5],  // 12: 小暑 Сяо Шу (Малая жара)
    [-1, 7, 1, 4],  // 13: 大暑 Да Шу (Большая жара)
    [-1, 2, 5, 8],  // 14: 立秋 Ли Цю (Начало осени)
    [-1, 1, 4, 7],  // 15: 处暑 Чу Шу (Прекращение жары)
    [-1, 9, 3, 6],  // 16: 白露 Бай Лу (Белые росы)
    [-1, 7, 1, 4],  // 17: 秋分 Цю Фэнь (Осеннее равноденствие)
    [-1, 6, 9, 3],  // 18: 寒露 Хань Лу (Холодные росы)
    [-1, 5, 8, 2],  // 19: 霜降 Шуан Цзян (Выпадение инея)
    [-1, 6, 9, 3],  // 20: 立冬 Ли Дун (Начало зимы)
    [-1, 5, 8, 2],  // 21: 小雪 Сяо Сюэ (Малые снега)
    [-1, 4, 7, 1],  // 22: 大雪 Да Сюэ (Большие снега)
    [1, 1, 7, 4]    // 23: 冬至 Дун Чжи (Зимнее солнцестояние)
  ];

  // Построение всех 24 границ сезонов (включая промежуточные Чжун Ци)
  function get24Terms(year) {
    const res = [];
    for (const y of [year - 1, year, year + 1]) {
      for (let k = 0; k < 12; k++) {
        const t1 = termMs(y, k);
        const t2 = (k < 11) ? termMs(y, k + 1) : termMs(y + 1, 0);
        res.push({ ms: t1, idx24: k * 2 });
        res.push({ ms: Math.round((t1 + t2) / 2), idx24: k * 2 + 1 });
      }
    }
    return res.sort((a, b) => a.ms - b.ms);
  }

  // Порядок стволов на кольцах Ци Мэнь (6 инструментов + 3 мистика)
  const RING_STEMS =; // 戊己庚辛壬癸丁丙乙
  // Порядок обхода 8 внешних дворцов по часовой стрелке (Ло Шу)
  const OUTER_CW =;
  // Исходные позиции 8 Врат по дворцам: 1:Сю, 8:Шэн, 3:Шан, 4:Ду, 9:Цзин(Сцена), 2:Сы, 7:Цзин(Страх), 6:Кай
  const BASE_DOORS = { 1: "Сю (Отдых)", 8: "Шэн (Жизнь)", 3: "Шан (Ранение)", 4: "Ду (Тайник)", 9: "Цзин (Сцена)", 2: "Сы (Смерть)", 7: "Цзин (Страх)", 6: "Кай (Открытие)" };
  const GOOD_DOORS = ["Сю (Отдых)", "Шэн (Жизнь)", "Кай (Открытие)"];
  const PALACE_DIR = { 1: "Север", 2: "Юго-Запад", 3: "Восток", 4: "Юго-Восток", 6: "Северо-Запад", 7: "Запад", 8: "Северо-Восток", 9: "Юг" };

  // Расчёт одного двухчасового расклада Ци Мэнь (Чай Бу)
  function calcHourQimen(utcMs, lon, terms24) {
    // 1. Определяем солнечный сезон (Чай Бу привязан к моменту смены сезона)
    let curTerm = terms24[0];
    for (const t of terms24) {
      if (t.ms <= utcMs) curTerm = t;
    }

    // 2. Определяем столп дня и часа по истинному солнечному времени
    const solarMs = utcMs + Math.round(lon * 4 * 60000);
    const sDate = new Date(solarMs);
    const sH = sDate.getUTCHours();
    const dayShift = (sH >= 23) ? 1 : 0; // переход в раннюю Крысу с 23:00 солн. времени
    const dayBase = Date.UTC(sDate.getUTCFullYear(), sDate.getUTCMonth(), sDate.getUTCDate()) + dayShift * 86400000;
    const diff = Math.round((dayBase - Date.UTC(2000, 0, 7)) / 86400000);
    const dayIdx = ((diff % 60) + 60) % 60;
    const dayStem = dayIdx % 10;
    const dayBranch = dayIdx % 12;

    const hBranch = Math.floor(((sH + 1) % 24) / 2);
    const hStem = ((dayStem * 2) % 10 + hBranch) % 10;
    const hIdx60 = ((6 * hStem - 5 * hBranch) % 60 + 60) % 60;

    // 3. Определяем Юань по Чай Бу (по ветви дня: 子午卯酉=Верхний(1), 寅申巳亥=Средний(2), 辰戌丑未=Нижний(3))
    const yuanType = [0, 2, 1, 0, 2, 1, 0, 2, 1, 0, 2, 1][dayBranch]; // 0=Верх, 1=Сред, 2=Нижн
    const juInfo = JIEQI_JU[curTerm.idx24];
    const isYang = juInfo[0] === 1;
    const juNum = juInfo[yuanType + 1];

    // 4. Расставляем Земное кольцо по 9 дворцам
    const earth = {};
    for (let i = 0; i < 9; i++) {
      let p = isYang ? ((juNum - 1 + i) % 9) + 1 : (((juNum - 1 - i) % 9 + 9) % 9) + 1;
      earth[p] = RING_STEMS[i];
    }

    // 5. Находим Джи Фу (Дежурного) по текущей декаде часа (Сюнь Шоу)
    const xunIndex = Math.floor(hIdx60 / 10); // 0:甲子(戊), 1:甲戌(己), 2:甲申(庚), 3:甲午(辛), 4:甲辰(壬), 5:甲寅(癸)
    const leadStem = [4, 5, 6, 7, 8, 9][xunIndex];
    let leadPalace = 1;
    for (let p = 1; p <= 9; p++) {
      if (earth[p] === leadStem) { leadPalace = p; break; }
    }
    const baseLeadPalace = (leadPalace === 5) ? 2 : leadPalace;

    // 6. Поворачиваем Небесное кольцо (Джи Фу летит на ствол часа)
    const targetStem = (hStem === 0) ? leadStem : hStem;
    let targetPalace = 1;
    for (let p = 1; p <= 9; p++) {
      if (earth[p] === targetStem) { targetPalace = p; break; }
    }
    const baseTargetPalace = (targetPalace === 5) ? 2 : targetPalace;

    const heaven = {};
    const idxStart = OUTER_CW.indexOf(baseLeadPalace);
    const idxEnd = OUTER_CW.indexOf(baseTargetPalace);
    const shift = (idxEnd - idxStart + 8) % 8;

    for (let i = 0; i < 8; i++) {
      const fromP = OUTER_CW[i];
      const toP = OUTER_CW[(i + shift) % 8];
      heaven[toP] = earth[fromP];
    }

    // 7. Джи Ши (Дежурные Врата) шагают по дворцам по номерам Ло Шу
    const stepsFromLead = hIdx60 % 10;
    let doorPalace = leadPalace;
    for (let s = 0; s < stepsFromLead; s++) {
      doorPalace = isYang ? (doorPalace % 9) + 1 : ((doorPalace - 2 + 9) % 9) + 1;
    }
    const baseDoorTarget = (doorPalace === 5) ? 2 : doorPalace;
    const doors = {};
    const dStart = OUTER_CW.indexOf(baseLeadPalace);
    const dEnd = OUTER_CW.indexOf(baseDoorTarget);
    const dShift = (dEnd - dStart + 8) % 8;

    for (let i = 0; i < 8; i++) {
      const fromP = OUTER_CW[i];
      const toP = OUTER_CW[(i + dShift) % 8];
      doors[toP] = BASE_DOORS[fromP];
    }

    // 8. Пустота (Кун Ван) по декаде часа
    const voidBranches = [[10, 11], [8, 9], [6, 7], [4, 5], [2, 3], [0, 1]][xunIndex];
    const PALACE_BRANCHES = { 1:, 8:, 3:, 4:, 9:, 2:, 7:, 6: [10, 11] };

    // 9. Проверка структур в 8 внешних дворцах
    const found = [];
    for (const p of OUTER_CW) {
      const hSt = heaven[p];
      const eSt = earth[p];
      const door = doors[p];
      const isGoodDoor = GOOD_DOORS.includes(door);
      const isVoid = PALACE_BRANCHES[p].some(b => voidBranches.includes(b));

      if (isVoid || !isGoodDoor) continue;

      // Зелёный Дракон поворачивает голову: Небо 戊 (4) + Земля 丙 (2)
      if (hSt === 4 && eSt === 2) {
        found.push({
          name: "Зелёный Дракон поворачивает голову",
          sector: PALACE_DIR[p],
          door,
          action: "Зажечь свечу или поставить активный мобиль/вентилятор в секторе на 2 часа; сфокусироваться на денежной цели."
        });
      }
      // Птица падает в гнездо: Небо 丙 (2) + Земля 戊 (4)
      else if (hSt === 2 && eSt === 4) {
        found.push({
          name: "Птица, падающая в гнездо",
          sector: PALACE_DIR[p],
          door,
          action: "Спокойно сидеть в секторе 30–60 минут спиной или лицом к нему, писать планы, запускать рекламу или отправлять КП."
        });
      }
      // Три Генерала (Мистики 乙=1, 丙=2, 丁=3 с открытыми благоприятными вратами, без 庚=6)
      else if ((hSt === 1 || hSt === 2 || hSt === 3) && eSt !== 6 && eSt !== hSt) {
