(function() {
  if (typeof CITIES === "undefined" || typeof TERMS === "undefined") return;

  let qmCityIdx = -1, qmActive = -1;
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
    qmCityIdx = -1; qmCityHint.textContent = "";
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
      e.preventDefault(); pickQmCity(items[qmActive].dataset.name);
    } else if (e.key === "Escape") { qmCityList.hidden = true; }
  });

  document.addEventListener("click", e => {
    if (!qmCityList.contains(e.target) && e.target !== qmCityInput) qmCityList.hidden = true;
  });

  const startInput = document.getElementById("qmStartDate");
  if (startInput && !startInput.value) startInput.value = new Date().toISOString().split("T")[0];

  const JIEQI_JU = new Array(
    new Array(1,2,8,5), new Array(1,3,9,6), new Array(1,8,5,2), new Array(1,9,6,3),
    new Array(1,1,7,4), new Array(1,3,9,6), new Array(1,4,1,7), new Array(1,5,2,8),
    new Array(1,4,1,7), new Array(1,5,2,8), new Array(1,6,3,9), new Array(-1,9,3,6),
    new Array(-1,8,2,5), new Array(-1,7,1,4), new Array(-1,2,5,8), new Array(-1,1,4,7),
    new Array(-1,9,3,6), new Array(-1,7,1,4), new Array(-1,6,9,3), new Array(-1,5,8,2),
    new Array(-1,6,9,3), new Array(-1,5,8,2), new Array(-1,4,7,1), new Array(1,1,7,4)
  );

  function get24Terms(year) {
    const res = [];
    for (const y of new Array(year - 1, year, year + 1)) {
      for (let k = 0; k < 12; k++) {
        const t1 = termMs(y, k);
        const t2 = (k < 11) ? termMs(y, k + 1) : termMs(y + 1, 0);
        res.push({ ms: t1, idx24: k * 2 });
        res.push({ ms: Math.round((t1 + t2) / 2), idx24: k * 2 + 1 });
      }
    }
    return res.sort((a, b) => a.ms - b.ms);
  }

  const RING_STEMS = new Array(4, 5, 6, 7, 8, 9, 3, 2, 1);
  const OUTER_CW = new Array(1, 8, 3, 4, 9, 2, 7, 6);
  const BASE_DOORS = { 1: "Сю (Отдых)", 8: "Шэн (Жизнь)", 3: "Шан (Ранение)", 4: "Ду (Тайник)", 9: "Цзин (Сцена)", 2: "Сы (Смерть)", 7: "Цзин (Страх)", 6: "Кай (Открытие)" };
  const GOOD_DOORS = new Array("Сю (Отдых)", "Шэн (Жизнь)", "Кай (Открытие)");
  const PALACE_DIR = { 1: "Север", 2: "Юго-Запад", 3: "Восток", 4: "Юго-Восток", 6: "Северо-Запад", 7: "Запад", 8: "Северо-Восток", 9: "Юг" };
  const PALACE_BRANCHES = {
    1: new Array(0), 8: new Array(1, 2), 3: new Array(3), 4: new Array(4, 5),
    9: new Array(6), 2: new Array(7, 8), 7: new Array(9), 6: new Array(10, 11)
  };

  function calcHourQimen(utcMs, lon, terms24) {
    let curTerm = terms24[0];
    for (const t of terms24) { if (t.ms <= utcMs) curTerm = t; }

    const solarMs = utcMs + Math.round(lon * 4 * 60000);
    const sDate = new Date(solarMs);
    const sH = sDate.getUTCHours();
    const dayShift = (sH >= 23) ? 1 : 0;
    const dayBase = Date.UTC(sDate.getUTCFullYear(), sDate.getUTCMonth(), sDate.getUTCDate()) + dayShift * 86400000;
    const diff = Math.round((dayBase - Date.UTC(2000, 0, 7)) / 86400000);
    const dayIdx = ((diff % 60) + 60) % 60;
    const dayStem = dayIdx % 10, dayBranch = dayIdx % 12;

    const hBranch = Math.floor(((sH + 1) % 24) / 2);
    const hStem = ((dayStem * 2) % 10 + hBranch) % 10;
    const hIdx60 = ((6 * hStem - 5 * hBranch) % 60 + 60) % 60;

    const yuanList = new Array(0, 2, 1, 0, 2, 1, 0, 2, 1, 0, 2, 1);
    const yuanType = yuanList[dayBranch];
    const juInfo = JIEQI_JU[curTerm.idx24];
    const isYang = juInfo[0] === 1;
    const juNum = juInfo[yuanType + 1];

    const earth = {};
    for (let i = 0; i < 9; i++) {
      let p = isYang ? ((juNum - 1 + i) % 9) + 1 : (((juNum - 1 - i) % 9 + 9) % 9) + 1;
      earth[p] = RING_STEMS[i];
    }

    const xunIndex = Math.floor(hIdx60 / 10);
    const leadList = new Array(4, 5, 6, 7, 8, 9);
    const leadStem = leadList[xunIndex];
    let leadPalace = 1;
    for (let p = 1; p <= 9; p++) { if (earth[p] === leadStem) { leadPalace = p; break; } }
    const baseLeadPalace = (leadPalace === 5) ? 2 : leadPalace;

    const targetStem = (hStem === 0) ? leadStem : hStem;
    let targetPalace = 1;
    for (let p = 1; p <= 9; p++) { if (earth[p] === targetStem) { targetPalace = p; break; } }
    const baseTargetPalace = (targetPalace === 5) ? 2 : targetPalace;

    const heaven = {};
    const shift = (OUTER_CW.indexOf(baseTargetPalace) - OUTER_CW.indexOf(baseLeadPalace) + 8) % 8;
    for (let i = 0; i < 8; i++) heaven[OUTER_CW[(i + shift) % 8]] = earth[OUTER_CW[i]];

    const stepsFromLead = hIdx60 % 10;
    let doorPalace = leadPalace;
    for (let s = 0; s < stepsFromLead; s++) {
      doorPalace = isYang ? (doorPalace % 9) + 1 : ((doorPalace - 2 + 9) % 9) + 1;
    }
    const baseDoorTarget = (doorPalace === 5) ? 2 : doorPalace;
    const doors = {};
    const dShift = (OUTER_CW.indexOf(baseDoorTarget) - OUTER_CW.indexOf(baseLeadPalace) + 8) % 8;
    for (let i = 0; i < 8; i++) doors[OUTER_CW[(i + dShift) % 8]] = BASE_DOORS[OUTER_CW[i]];

    const voidMap = new Array(
      new Array(10, 11), new Array(8, 9), new Array(6, 7),
      new Array(4, 5), new Array(2, 3), new Array(0, 1)
    );
    const voidBranches = voidMap[xunIndex];
    const found = [];

    for (const p of OUTER_CW) {
      const hSt = heaven[p], eSt = earth[p], door = doors[p];
      if (PALACE_BRANCHES[p].some(b => voidBranches.includes(b)) || !GOOD_DOORS.includes(door)) continue;

      if (hSt === 4 && eSt === 2) {
        found.push({ name: "Зелёный Дракон поворачивает голову", sector: PALACE_DIR[p], door, action: "Зажечь свечу или включить активный предмет в секторе на 2 часа; сфокусироваться на финансовой цели." });
      } else if (hSt === 2 && eSt === 4) {
        found.push({ name: "Птица, падающая в гнездо", sector: PALACE_DIR[p], door, action: "Спокойно сидеть в секторе 30–60 минут, писать планы, отправлять предложения или запускать рекламу." });
      } else if ((hSt === 1 || hSt === 2 || hSt === 3) && eSt !== 6 && eSt !== hSt) {
        const genName = hSt === 1 ? "Мистик И (乙)" : (hSt === 2 ? "Мистик Бин (丙)" : "Мистик Дин (丁)");
        found.push({ name: `Три Генерала (${genName})`, sector: PALACE_DIR[p], door, action: "Прогулка в направлении сектора (15–20 мин) или активация свечой/водой для привлечения клиентов и поддержки." });
      }
    }
    return { dayBranch, hBranch, found };
  }

  // ===== Фильтр "грязных" секторов =====
  // Порядок полёта звёзд от центра: центр(5), СЗ(6), З(7), СВ(8), Ю(9), С(1), ЮЗ(2), В(3), ЮВ(4)
  const FLY_PALACES = new Array(5, 6, 7, 8, 9, 1, 2, 3, 4);
  // Стартовая звезда первого месяца (инюй) по ветви года: 子卯午酉->8, 丑辰未戌->5, 寅巳申亥->2
  const MONTH_START = new Array(8, 5, 2, 8, 5, 2, 8, 5, 2, 8, 5, 2);
  const PAL_OF_BRANCH = new Array(
    "Север", "Северо-Восток", "Северо-Восток", "Восток", "Юго-Восток", "Юго-Восток",
    "Юг", "Юго-Запад", "Юго-Запад", "Запад", "Северо-Запад", "Северо-Запад"
  );
  const ANCHOR0 = Date.UTC(2000, 0, 7); // опорный день цзя-цзы (甲子) из расчёта дня

  function palaceDir(n, c) {
    const p = FLY_PALACES[((n - c) % 9 + 9) % 9];
    return p === 5 ? null : PALACE_DIR[p];
  }

  function dirtyFor(dayBase, terms24) {
    const dayNum = Math.round((dayBase - ANCHOR0) / 86400000);

    let y = new Date(dayBase).getUTCFullYear();
    if (dayBase < termMs(y, 1)) y -= 1;
    const yearBranch = ((y - 4) % 12 + 12) % 12;

    const annualC = ((10 - (y % 9) + 18) % 9) + 1;
    const annual5 = palaceDir(5, annualC);

    let termK = 0, bestMs = -Infinity;
    for (const t of terms24) {
      if (t.ms <= dayBase && (t.idx24 % 2) === 0 && t.ms > bestMs) { termK = t.idx24 / 2; bestMs = t.ms; }
    }
    const monthNum = (termK === 0) ? 12 : termK;
    const mStart = MONTH_START[yearBranch];
    const monthC = ((mStart - (monthNum - 1) - 1 + 18) % 9) + 1;
    const month5 = palaceDir(5, monthC);

    let solstice = null;
    for (const t of terms24) {
      if ((t.idx24 === 11 || t.idx24 === 23) && t.ms <= dayBase) solstice = t;
    }
    let daily5 = null;
    if (solstice) {
      const sNum = Math.round((solstice.ms - ANCHOR0) / 86400000);
      let aNum = sNum + ((60 - (((sNum % 60) + 60) % 60)) % 60);
      if (dayNum < aNum) aNum -= 60;
      const days = dayNum - aNum;
      const dailyC = (solstice.idx24 === 23) ? ((days % 9) + 1) : (((8 - (days % 9)) % 9) + 1);
      daily5 = palaceDir(5, dailyC);
    }

    const fives = new Set();
    if (annual5) fives.add(annual5);
    if (month5) fives.add(month5);
    if (daily5) fives.add(daily5);

    const yearStuff = new Set();
    const taiSui = PAL_OF_BRANCH[yearBranch];
    const suiPo = PAL_OF_BRANCH[(yearBranch + 6) % 12];
    let sha;
    if (yearBranch === 0 || yearBranch === 4 || yearBranch === 8) sha = "Юг";
    else if (yearBranch === 2 || yearBranch === 6 || yearBranch === 10) sha = "Север";
    else if (yearBranch === 5 || yearBranch === 9 || yearBranch === 1) sha = "Восток";
    else sha = "Запад";
    yearStuff.add(taiSui); yearStuff.add(suiPo); yearStuff.add(sha);

    return { fives, yearStuff, annual5, month5, daily5, taiSui, suiPo, sha, yearBranch };
  }

  function solarDayBase(utcMs, lon) {
    const solarMs = utcMs + Math.round(lon * 4 * 60000);
    const sDate = new Date(solarMs);
    const dayShift = (sDate.getUTCHours() >= 23) ? 1 : 0;
    return Date.UTC(sDate.getUTCFullYear(), sDate.getUTCMonth(), sDate.getUTCDate()) + dayShift * 86400000;
  }

  document.getElementById("qimenForm").addEventListener("submit", e => {
    e.preventDefault();
    const err = document.getElementById("qmError"), res = document.getElementById("qmResult");
    err.hidden = true; res.hidden = true;

    const birthDate = document.getElementById("qmBirthDate").value;
    const startDate = document.getElementById("qmStartDate").value;
    if (!birthDate || !startDate) { err.textContent = "Укажите дату рождения и дату начала расчёта."; err.hidden = false; return; }

    const userChart = pillars(birthDate, "", qmCityIdx);
    if (userChart.error) { err.textContent = userChart.error; err.hidden = false; return; }

    const clashYear = (userChart.year.branch + 6) % 12;
    const clashDay  = (userChart.day.branch + 6) % 12;
    const [name, lat, lon, off0, dstEnd] = CITIES[qmCityIdx];
    const [sY, sM, sD] = startDate.split("-").map(Number);
    const terms24 = get24Terms(sY);

    const effOff = off0 + (inDst(sY, sM - 1, sD, 12, 0, off0, dstEnd) ? 1 : 0);
    const solarShiftMin = Math.round(effOff * 60 - lon * 4);
    const pad2 = n => String(n).padStart(2, "0");
    const formatTime = totalMin => {
      const m = ((totalMin % 1440) + 1440) % 1440;
      return `${pad2(Math.floor(m / 60))}:${pad2(m % 60)}`;
    };

    const results = [];
    const baseUtc = Date.UTC(sY, sM - 1, sD, 0, 0) - effOff * 3600000;
    const filter5 = !document.getElementById("qmFilter5") || document.getElementById("qmFilter5").checked;
    const filterYear = !document.getElementById("qmFilterYear") || document.getElementById("qmFilterYear").checked;
    const dirtyCache = new Map();

    for (let d = 0; d < 30; d++) {
      for (let hb = 1; hb <= 11; hb++) {
        const solarCenterMin = hb * 120;
        const checkUtcMs = baseUtc + d * 86400000 + (solarCenterMin + solarShiftMin) * 60000;
        const qm = calcHourQimen(checkUtcMs, lon, terms24);

        if (qm.dayBranch === clashYear || qm.dayBranch === clashDay) continue;
        if (qm.hBranch === clashYear || qm.hBranch === clashDay) continue;

        if (qm.found.length > 0) {
          const curDate = new Date(Date.UTC(sY, sM - 1, sD) + d * 86400000);
          const dateLabel = `${pad2(curDate.getUTCDate())}.${pad2(curDate.getUTCMonth() + 1)}.${curDate.getUTCFullYear()}`;
          const timeRange = `${formatTime((hb * 120 - 60) + solarShiftMin)} – ${formatTime((hb * 120 + 60) + solarShiftMin)}`;
          const db = solarDayBase(checkUtcMs, lon);
          if (!dirtyCache.has(db)) dirtyCache.set(db, dirtyFor(db, terms24));
          const dirty = dirtyCache.get(db);
          for (const item of qm.found) {
            if (filter5 && dirty.fives.has(item.sector)) continue;
            if (filterYear && dirty.yearStuff.has(item.sector)) continue;
            results.push({ dateLabel, timeRange, ...item });
          }
        }
      }

    }

    if (!results.length) {
      err.textContent = "В ближайшие 30 дней активаций не нашлось — попробуйте другую дату начала расчёта.";
      err.hidden = false;
      return;
    }

    const sortKey = r => r.dateLabel.split(".").reverse().join("") + " " + r.timeRange;
    results.sort((a, b) => (sortKey(a) < sortKey(b) ? -1 : 1));

    const d0 = dirtyFor(solarDayBase(baseUtc, lon), terms24);
    const f5txt = filter5
      ? ` Пятёрки исключены: год — ${d0.annual5 || "центр"}, месяц — ${d0.month5 || "центр"}, дневная — меняется ежедневно.`
      : "";
    const ytxt = filterYear
      ? ` Тай Су (${d0.taiSui}), Суй По (${d0.suiPo}) и Три Ша (${d0.sha}) исключены.`
      : "";
    document.getElementById("qmSummary").textContent =
      `Найдено активаций: ${results.length}. Период: с ${startDate.split("-").reverse().join(".")} ` +
      `на 30 дней, город: ${name} (учтено солнечное время).` + f5txt + ytxt +
      ` Дни и часы личных столкновений исключены.`;

    document.getElementById("qmBody").innerHTML = results.map(r =>
      `<tr><td>${r.dateLabel}<br><span class="hint">${r.timeRange}</span></td>` +
      `<td>${r.name}</td><td>${r.sector} (${r.door})</td><td>${r.action}</td></tr>`
    ).join("");

    res.hidden = false;
    res.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
})();
