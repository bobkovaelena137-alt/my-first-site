// ===== Калькулятор ба цзы =====
// Столп дня: якорь — 7 января 2000 г. = 甲子 (индекс 0) — проверенный источник.
// Столп года: от Личуня (~4 февраля). Столп месяца: по приближённым границам солнечных узлов.

const STEMS = ["甲","乙","丙","丁","戊","己","庚","辛","壬","癸"];
const STEMS_RU = ["Цзя","И","Бин","Дин","У","Цзи","Гэн","Синь","Жэнь","Гуй"];
const ELEMENTS = ["Дерево","Дерево","Огонь","Огонь","Земля","Земля","Металл","Металл","Вода","Вода"];
const POLARITY = ["ян","инь","ян","инь","ян","инь","ян","инь","ян","инь"];

const BRANCHES = ["子","丑","寅","卯","辰","巳","午","未","申","酉","戌","亥"];
const ANIMALS = ["Крыса","Бык","Тигр","Кролик","Дракон","Змея","Лошадь","Коза","Обезьяна","Петух","Собака","Свинья"];

const DESCRIPTIONS = {
  "Дерево-ян": "Янское Дерево (Цзя) — как могучий ствол: прямой, надёжный, с внутренней осью. Берёт ответственность, ведёт за собой, но может быть жёстким в мелочах.",
  "Дерево-инь": "Иньское Дерево (И) — как гибкая лоза: адаптируется, цветёт там, где выживает другой. Обаяние, дипломатичность, умение находить путь там, где нет прямой дороги.",
  "Огонь-ян": "Янский Огонь (Бин) — солнце: открытый, щедрый, заметный издалека. Заряжает людей энергией, но нуждается в том, чтобы не перегорать.",
  "Огонь-инь": "Иньский Огонь (Дин) — свеча или пламя очага: тёплый, вдумчивый, светит тем, кто рядом. Сила — в глубине, а не в яркости.",
  "Земля-ян": "Янская Земля (У) — гора: основательность, надёжность, терпение. Медленно раскачивается, но держит удар и создаёт опору для других.",
  "Земля-инь": "Иньская Земля (Цзи) — плодородная почва или сад: забота, практичность, умение взращивать. Всё, к чему прикасается, становится уютнее.",
  "Металл-ян": "Янский Металл (Гэн) — меч или топор: решительность, прямота, чувство справедливости. Действует быстро, ценит честность и не любит пустых слов.",
  "Металл-инь": "Иньский Металл (Синь) — драгоценность или скальпель: точность, вкус, внимание к деталям. Совершенствует всё, за что берётся.",
  "Вода-ян": "Янская Вода (Жэнь) — река или океан: масштаб мышления, ум, поток идей. Неудержима в движении к цели, но нуждается в русле.",
  "Вода-инь": "Иньская Вода (Гуй) — роса или туман: тонкое восприятие, интуиция, дипломатия. Чувствует то, что не проговорено, и мягко находит обходные пути."
};

function daysDiff(from, to) {
  return Math.round((to - from) / 86400000);
}

// День: 2000-01-07 = 甲子
function dayPillar(date) {
  const anchor = new Date(2000, 0, 7);
  const idx = ((daysDiff(anchor, date) % 60) + 60) % 60;
  return idx;
}

// Год: отсчёт от Личуня (~4 февраля), 1984 = 甲子
function yearPillar(date) {
  let y = date.getFullYear();
  const beforeLichun = (date.getMonth() === 0) || (date.getMonth() === 1 && date.getDate() < 4);
  if (beforeLichun) y -= 1;
  const idx = ((y - 1984) % 60 + 60) % 60;
  return idx;
}

// Месяц: границы солнечных узлов (приближённо ±1 день)
const MONTH_BORDERS = [
  [2, 4], [3, 6], [4, 5], [5, 6], [6, 6], [7, 7],
  [8, 8], [9, 8], [10, 8], [11, 7], [12, 7]
]; // месяц (с февраля) и день начала ветви 寅, 卯, ...

function monthPillar(date) {
  let branch = 11; // январь до 6-го = 丑 (индекс 1), затем 寅
  let mbMonth = 1, mbDay = 6; // 6 января → 丑
  for (let i = 0; i < 12; i++) {
    const [m, d] = MONTH_BORDERS[i];
    if (date.getMonth() + 1 === m && date.getDate() >= d) { branch = 2 + i; mbMonth = m; mbDay = d; }
  }
  if (date.getMonth() + 1 === 1 && date.getDate() < 6) branch = 1;
  // Ствол месяца (五虎遁): ствол месяца 寅 = (2*стволГода + 2) % 10
  const yearIdx = yearPillar(date);
  let offset = branch - 2; // сколько месяцев прошло от 寅
  const stem = (2 * (yearIdx % 10) + 2 + offset + 10) % 10;
  return [stem, branch];
}

// Час (五鼠遁): ствол часа 子 = (2 * (стволДня % 5)) % 10
function hourPillar(dayIdx, hour) {
  const branch = (Math.floor((hour + 1) / 2)) % 12;
  const stem = (2 * (dayIdx % 5) + branch) % 10;
  return [stem, branch];
}

function pillarHTML(label, stemIdx, branchIdx) {
  return `<div class="pillar">
    <div class="zh">${STEMS[stemIdx]}${BRANCHES[branchIdx]}</div>
    <div class="ru">${STEMS_RU[stemIdx]} · ${ANIMALS[branchIdx]}</div>
    <div class="ru">${label}</div>
  </div>`;
}

document.getElementById("bazi-form").addEventListener("submit", function (e) {
  e.preventDefault();
  const dateVal = document.getElementById("birth-date").value;
  const timeVal = document.getElementById("birth-time").value;
  if (!dateVal) return;

  const [y, m, d] = dateVal.split("-").map(Number);
  const date = new Date(y, m - 1, d);

  let hour = null;
  if (timeVal) {
    const [hh] = timeVal.split(":").map(Number);
    hour = hh;
  }

  const dIdx = dayPillar(date);
  const yIdx = yearPillar(date);
  const [mStem, mBranch] = monthPillar(date);

  let html = "<h3>Ваша карта</h3><div class='pillars'>";
  html += pillarHTML("Год", yIdx % 10, yIdx % 12);
  html += pillarHTML("Месяц", mStem, mBranch);
  html += pillarHTML("День", dIdx % 10, dIdx % 12);
  if (hour !== null) {
    const [hStem, hBranch] = hourPillar(dIdx, hour);
    html += pillarHTML("Час", hStem, hBranch);
  }
  html += "</div>";

  const key = `${ELEMENTS[dIdx % 10]}-${POLARITY[dIdx % 10]}`;
  html += `<div class="element-note">
    <h3>Элемент личности: ${ELEMENTS[dIdx % 10]} (${POLARITY[dIdx % 10]}), ствол ${STEMS_RU[dIdx % 10]}</h3>
    <p>${DESCRIPTIONS[key]}</p>
  </div>`;
  html += `<p class="disclaimer">Месяц рассчитан по приближённым границам солнечных узлов (±1 день),
    год — от Личуня (~4 февраля). Для точной карты, тактов удачи и полного разбора —
    раздел «Услуги».</p>`;

  const box = document.getElementById("calc-result");
  box.innerHTML = html;
  box.hidden = false;
  box.scrollIntoView({ behavior: "smooth", block: "nearest" });
});
