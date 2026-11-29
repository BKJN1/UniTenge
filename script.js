// Ключи localStorage: в имени фамилии авторов (п. 4.3 ТЗ)
const STORAGE_KEY = "budget_argin_amanzhol";
const LIMIT_KEY = "limit_argin_amanzhol";
const TEMPLATES_KEY = "templates_argin_amanzhol";
const THEME_KEY = "theme_argin_amanzhol";
const PLAN_KEY = "plan_argin_amanzhol";

// План на месяц: постоянные доходы (всегда две строки) и кнопки обязательных расходов
const INCOME_PRESETS = [
  { id: "income-stipend", name: "Стипендия" },
  { id: "income-salary", name: "Работа" }
];
const BILL_PRESETS = ["Квартплата", "Подписки", "Мобильная связь", "Интернет", "Проездной", "Кредит"];
// В какую категорию записать оплату обязательного расхода кнопкой; остальные — «Другое»
const BILL_CATEGORIES = { "Мобильная связь": "Связь и интернет", "Интернет": "Связь и интернет", "Проездной": "Транспорт" };

// Кнопки быстрого добавления по умолчанию (Д3). Пользователь может добавлять свои и удалять любые.
const DEFAULT_TEMPLATES = [
  { name: "Обед", amount: 1500, category: "Еда" },
  { name: "Проезд", amount: 200, category: "Транспорт" },
  { name: "Интернет", amount: 3000, category: "Связь и интернет" }
];

// Категории хранятся в коде (п. 2.3 ТЗ)
const CATEGORIES = {
  income: ["Стипендия", "Подработка", "Помощь семьи", "Другое"],
  expense: ["Еда", "Транспорт", "Связь и интернет", "Учёба", "Развлечения", "Другое"]
};

// Цвет каждой категории расходов на диаграмме и в легенде (О2)
const CATEGORY_COLORS = {
  "Еда": "#f59e0b",
  "Транспорт": "#3b82f6",
  "Связь и интернет": "#8b5cf6",
  "Учёба": "#10b981",
  "Развлечения": "#ef4444",
  "Другое": "#6b7280"
};

// Цвет категории; для категории без своего цвета — серый, чтобы диаграмма не ломалась.
function getCategoryColor(category) {
  return CATEGORY_COLORS[category] || "#9ca3af";
}

// Все операции. Загружаем из localStorage при старте.
let operations = loadOperations();

// id операции, которую сейчас редактируем; null — режим добавления (О4)
let editingId = null;

// Элементы страницы (id из контракта в AGENTS.md)
const form = document.getElementById("op-form");
const typeSelect = document.getElementById("op-type");
const amountInput = document.getElementById("op-amount");
const amountError = document.getElementById("amount-error");
const categorySelect = document.getElementById("op-category");
const categoryTiles = document.getElementById("category-tiles");
const dateInput = document.getElementById("op-date");
const noteInput = document.getElementById("op-note");
const submitButton = document.getElementById("op-submit");
const cancelButton = document.getElementById("op-cancel");
const formTitle = document.getElementById("form-title");
const formTitleText = formTitle.textContent;
const opList = document.getElementById("op-list");
const listEmpty = document.getElementById("list-empty");
const summary = document.getElementById("summary");
const totalBalance = document.getElementById("total-balance");
const totalIncome = document.getElementById("total-income");
const totalExpense = document.getElementById("total-expense");
const monthFilter = document.getElementById("month-filter");
const limitInput = document.getElementById("limit-input");
const limitRest = document.getElementById("limit-rest");
const limitWarning = document.getElementById("limit-warning");
const catList = document.getElementById("cat-list");
const pie = document.getElementById("pie");
const pieLegend = document.getElementById("pie-legend");
const pieEmpty = document.getElementById("pie-empty");
const pieTotal = document.getElementById("pie-total");
const insightsList = document.getElementById("insights");
const quickButtons = document.getElementById("quick-buttons");
const templateForm = document.getElementById("template-form");
const templateName = document.getElementById("template-name");
const templateAmount = document.getElementById("template-amount");
const templateCategory = document.getElementById("template-category");
const templateError = document.getElementById("template-error");
const themeToggle = document.getElementById("theme-toggle");
const exportButton = document.getElementById("export-csv");
const planIncomes = document.getElementById("plan-incomes");
const planBills = document.getElementById("plan-bills");
const planPresets = document.getElementById("plan-presets");
const paydayBalance = document.getElementById("payday-balance");
const planSummary = document.getElementById("plan-summary");
const demoButton = document.getElementById("demo-fill");

// Пример данных для показа: [день месяца, тип, сумма, категория, комментарий].
// Студент: стипендия 50 000 ₸ (5-го) и работа 200 000 ₸ (15-го), квартплата, подписки, связь.
// Прошлый месяц — спокойный, текущий — с перерасходом на развлечения.
const DEMO_PREVIOUS_MONTH = [
  [5, "income", 50000, "Стипендия", ""],
  [15, "income", 200000, "Подработка", "зарплата"],
  [1, "expense", 80000, "Другое", "квартплата"],
  [3, "expense", 5000, "Связь и интернет", "мобильная связь"],
  [10, "expense", 10000, "Другое", "подписки"],
  [4, "expense", 12000, "Еда", "продукты"],
  [6, "expense", 7000, "Транспорт", "проездной"],
  [9, "expense", 15000, "Еда", "продукты"],
  [11, "expense", 10000, "Учёба", "книги"],
  [14, "expense", 10000, "Еда", "обеды"],
  [18, "expense", 8000, "Транспорт", "такси"],
  [19, "expense", 13000, "Еда", "продукты"],
  [21, "expense", 10000, "Развлечения", "кино"],
  [25, "expense", 10000, "Еда", "доставка"]
];
const DEMO_CURRENT_MONTH = [
  [5, "income", 50000, "Стипендия", ""],
  [15, "income", 200000, "Подработка", "зарплата"],
  [1, "expense", 80000, "Другое", "квартплата"],
  [3, "expense", 5000, "Связь и интернет", "мобильная связь"],
  [10, "expense", 10000, "Другое", "подписки"],
  [4, "expense", 11000, "Еда", "продукты"],
  [6, "expense", 7000, "Транспорт", "проездной"],
  [8, "expense", 8000, "Развлечения", "концерт"],
  [9, "expense", 12000, "Еда", "продукты"],
  [11, "expense", 5000, "Учёба", "печать курсовой"],
  [13, "expense", 9000, "Еда", "обеды"],
  [16, "expense", 12000, "Развлечения", "кафе"],
  [19, "expense", 13000, "Еда", "продукты"],
  [22, "expense", 8000, "Транспорт", "такси"],
  [23, "expense", 10000, "Развлечения", "день рождения друга"],
  [26, "expense", 10000, "Еда", "доставка"]
];

// План месяца для примера: те же доходы и обязательные расходы
const DEMO_PLAN = [
  { id: "income-stipend", kind: "income", name: "Стипендия", amount: 50000, day: 5 },
  { id: "income-salary", kind: "income", name: "Работа", amount: 200000, day: 15 },
  { id: "demo-rent", kind: "bill", name: "Квартплата", amount: 80000, day: 1, quick: true },
  { id: "demo-mobile", kind: "bill", name: "Мобильная связь", amount: 5000, day: 3, quick: true },
  { id: "demo-subs", kind: "bill", name: "Подписки", amount: 10000, day: 10, quick: true }
];
const paydayBlock = document.getElementById("payday-block");
const safeToday = document.getElementById("safe-today");
const paydayForecast = document.getElementById("payday-forecast");
const paydayDays = document.getElementById("payday-days");
const paydayReserved = document.getElementById("payday-reserved");
const paydayFree = document.getElementById("payday-free");
const paydayRoad = document.getElementById("payday-road");
const roadList = document.getElementById("road-list");
const toast = document.getElementById("toast");

// Читает операции из localStorage. Если данных нет или они испорчены — пустой массив.
function loadOperations() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

// Сообщает auth.js, что данные изменились, — он отправит их в облако (если пользователь вошёл).
function notifyChange() {
  document.dispatchEvent(new CustomEvent("budget-changed"));
}

// Сохраняет операции в localStorage строкой JSON.
function saveOperations() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(operations));
  notifyChange();
}

// Сегодняшняя дата в формате ГГГГ-ММ-ДД (как у поля type="date").
function getToday() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return now.getFullYear() + "-" + month + "-" + day;
}

// Текущий месяц в формате ГГГГ-ММ (как у поля type="month").
function getCurrentMonth() {
  return getToday().slice(0, 7);
}

// Сдвигает месяц ГГГГ-ММ на delta месяцев: ("2026-01", -1) → "2025-12".
function shiftMonth(month, delta) {
  const [year, monthNumber] = month.split("-").map(Number);
  const date = new Date(year, monthNumber - 1 + delta, 1);
  return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0");
}

// Операции одного месяца ГГГГ-ММ.
function getMonthOperations(month) {
  return operations.filter((op) => op.date.slice(0, 7) === month);
}

// 42000 → "42 000 ₸" (Б7)
function formatMoney(amount) {
  return amount.toLocaleString("ru-RU") + " ₸";
}

// "2026-11-29" → "29.11.2026" для вывода в списке.
function formatDate(date) {
  const [year, month, day] = date.split("-");
  return day + "." + month + "." + year;
}

// 40.4545 → "40,5 %"
function formatPercent(percent) {
  return percent.toLocaleString("ru-RU", { maximumFractionDigits: 1 }) + " %";
}

// Заполняет выпадающий список категориями выбранного типа (Б2).
function fillCategories() {
  categorySelect.innerHTML = "";
  for (const name of CATEGORIES[typeSelect.value]) {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    categorySelect.appendChild(option);
  }
  renderCategoryTiles();
}

// Плитки категорий: радиокнопки по пунктам списка. Выбор плитки меняет значение списка,
// поэтому readForm и проверки работают как раньше. Значок рисует style.css по data-category.
function renderCategoryTiles() {
  categoryTiles.innerHTML = "";
  for (const option of categorySelect.options) {
    const tile = document.createElement("label");
    tile.className = "cat-tile";
    tile.dataset.category = option.value;
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "op-category-tile";
    radio.value = option.value;
    radio.checked = option.value === categorySelect.value;
    radio.addEventListener("change", () => {
      categorySelect.value = radio.value;
    });
    tile.appendChild(radio);
    tile.appendChild(createCell("span", "cat-tile-name", option.value));
    categoryTiles.appendChild(tile);
  }
}

// Проверяет сумму (Б3). Возвращает текст ошибки или пустую строку.
// Пустое поле, буквы, 0 и отрицательные числа — ошибка.
function validateAmount(text) {
  const amount = Number(text);
  if (text.trim() === "" || Number.isNaN(amount) || amount <= 0) {
    return "Введите сумму больше нуля";
  }
  return "";
}

// Уникальный id: Date.now(), а если такой уже есть (две операции за 1 мс) — следующее число.
function createId() {
  let id = Date.now();
  while (operations.some((op) => op.id === id)) {
    id++;
  }
  return id;
}

// Собирает данные операции из полей формы.
function readForm() {
  return {
    type: typeSelect.value,
    amount: Number(amountInput.value), // число, а не строка (п. 4.4)
    category: categorySelect.value,
    date: dateInput.value || getToday(),
    note: noteInput.value.trim()
  };
}

// Добавляет новую операцию (Б1).
function addOperation(data) {
  operations.push({ id: createId(), ...data });
}

// Меняет существующую операцию, новая не появляется (О4).
function updateOperation(id, data) {
  const op = operations.find((item) => item.id === id);
  Object.assign(op, data);
}

// Обработчик формы: проверка суммы, затем добавление или сохранение изменений.
function handleSubmit(event) {
  event.preventDefault();

  const error = validateAmount(amountInput.value);
  amountError.textContent = error;
  if (error) {
    return;
  }

  if (editingId === null) {
    addOperation(readForm());
  } else {
    updateOperation(editingId, readForm());
  }

  saveOperations();
  resetForm();
  render();
}

// Загружает операцию в форму для редактирования (О4).
function startEdit(op) {
  editingId = op.id;
  typeSelect.value = op.type;
  fillCategories();
  categorySelect.value = op.category;
  renderCategoryTiles();
  amountInput.value = op.amount;
  dateInput.value = op.date;
  noteInput.value = op.note;
  submitButton.textContent = "Сохранить";
  formTitle.textContent = "Редактирование";
  cancelButton.hidden = false;
  amountError.textContent = "";
  amountInput.focus();
}

// Очищает форму и возвращает режим добавления.
function resetForm() {
  editingId = null;
  amountInput.value = "";
  noteInput.value = "";
  dateInput.value = getToday();
  amountError.textContent = "";
  submitButton.textContent = "Добавить";
  formTitle.textContent = formTitleText;
  cancelButton.hidden = true;
}

// Удаляет операцию по id (Б6).
function deleteOperation(id) {
  operations = operations.filter((op) => op.id !== id);
  if (editingId === id) {
    resetForm();
  }
  saveOperations();
  render();
}

// Операции выбранного месяца; если месяц не выбран — все (О3).
function getFilteredOperations() {
  const month = monthFilter.value;
  if (!month) {
    return operations;
  }
  return operations.filter((op) => op.date.slice(0, 7) === month);
}

// Считает доходы, расходы и баланс по списку операций.
function calcTotals(list) {
  let income = 0;
  let expense = 0;
  for (const op of list) {
    if (op.type === "income") {
      income += op.amount;
    } else {
      expense += op.amount;
    }
  }
  return { income, expense, balance: income - expense };
}

// Выводит итоги (Б5).
function renderTotals(list) {
  const totals = calcTotals(list);
  totalIncome.textContent = formatMoney(totals.income);
  totalExpense.textContent = formatMoney(totals.expense);
  totalBalance.textContent = formatMoney(totals.balance);
}

// Создаёт элемент с текстом. Текст — только через textContent (п. 4.5).
function createCell(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

// Создаёт кнопку-значок в строке списка; label — подпись для экранных дикторов.
function createButton(className, icon, label, onClick) {
  const button = createCell("button", className, icon);
  button.type = "button";
  button.setAttribute("aria-label", label);
  button.addEventListener("click", onClick);
  return button;
}

// Выводит список операций, новые сверху (Б4, Б6, О4, О6).
function renderList(list) {
  opList.innerHTML = "";
  listEmpty.hidden = list.length > 0;

  const sorted = [...list].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);

  let currentDay = null;
  for (const op of sorted) {
    // Новый день — заголовок «Сегодня, 29 ноября» и итог дня, как в приложениях учёта
    if (op.date !== currentDay) {
      currentDay = op.date;
      opList.appendChild(createDayHeader(op.date, sorted));
    }

    const row = document.createElement("li");
    row.className = "op-row " + op.type;
    row.dataset.category = op.category; // по категории style.css рисует значок слева

    const sign = op.type === "income" ? "+" : "−";
    row.appendChild(createCell("span", "op-date", formatDate(op.date)));
    row.appendChild(createCell("span", "op-category", op.category));
    row.appendChild(createCell("span", "op-note", op.note));
    row.appendChild(createCell("span", "op-amount", sign + formatMoney(op.amount)));
    row.appendChild(createButton("op-edit", "✎", "Изменить", () => startEdit(op)));
    row.appendChild(createButton("op-delete", "✕", "Удалить", () => deleteOperation(op.id)));

    opList.appendChild(row);
  }
}

// Заголовок дня в списке: «Сегодня, 29 ноября» / «Вчера, 28 ноября» / «26 ноября» и итог дня со знаком.
function createDayHeader(date, list) {
  const header = document.createElement("li");
  header.className = "op-day";
  const total = list
    .filter((op) => op.date === date)
    .reduce((sum, op) => sum + (op.type === "income" ? op.amount : -op.amount), 0);
  header.appendChild(createCell("span", "op-day-title", formatDayTitle(date)));
  header.appendChild(createCell("span", "op-day-total", (total >= 0 ? "+" : "−") + formatMoney(Math.abs(total))));
  return header;
}

function formatDayTitle(date) {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayText = yesterday.getFullYear() + "-" + String(yesterday.getMonth() + 1).padStart(2, "0") + "-" + String(yesterday.getDate()).padStart(2, "0");
  let title = formatDayMonth(date);
  if (date.slice(0, 4) !== getToday().slice(0, 4)) {
    title += " " + date.slice(0, 4);
  }
  if (date === getToday()) {
    return "Сегодня, " + title;
  }
  if (date === yesterdayText) {
    return "Вчера, " + title;
  }
  return title;
}

// Расходы по категориям: сумма и доля в %, по убыванию суммы (О1).
function calcCategoryStats(list) {
  const sums = {};
  let total = 0;
  for (const op of list) {
    if (op.type === "expense") {
      sums[op.category] = (sums[op.category] || 0) + op.amount;
      total += op.amount;
    }
  }

  const stats = [];
  for (const category in sums) {
    stats.push({ category, sum: sums[category], percent: (sums[category] / total) * 100 });
  }
  return stats.sort((a, b) => b.sum - a.sum);
}

// Изменение расходов категории к прошлому месяцу (Д4): текст и класс для цвета.
function describeChange(current, previous) {
  if (!previous) {
    return { text: "новое", className: "cat-change new" };
  }
  const change = Math.round(((current - previous) / previous) * 100);
  if (change > 0) {
    return { text: "↑ " + change + " %", className: "cat-change up" };
  }
  if (change < 0) {
    return { text: "↓ " + Math.abs(change) + " %", className: "cat-change down" };
  }
  return { text: "= 0 %", className: "cat-change same" };
}

// Выводит блок «Расходы по категориям» (О1) и сравнение с прошлым месяцем (Д4).
function renderCategories(stats, previousStats) {
  catList.innerHTML = "";

  // Д4 «по каждой категории»: категории, на которые тратили в прошлом месяце,
  // а в этом нет, добавляем в конец с суммой 0 — у них будет «↓ 100 %».
  const rows = [...stats];
  if (previousStats) {
    for (const prev of previousStats) {
      if (!stats.some((item) => item.category === prev.category)) {
        rows.push({ category: prev.category, sum: 0, percent: 0 });
      }
    }
  }

  for (const item of rows) {
    const row = document.createElement("li");
    row.className = "cat-row";
    // Цвет и доля для полоски под строкой (style.css): та же краска, что у сектора в кольце
    row.style.setProperty("--cat-color", getCategoryColor(item.category));
    row.style.setProperty("--share", item.percent + "%");
    row.appendChild(createCell("span", "cat-name", item.category));
    row.appendChild(createCell("span", "cat-sum", formatMoney(item.sum)));
    row.appendChild(createCell("span", "cat-percent", formatPercent(item.percent)));

    // Сравнение показываем, только если выбран месяц (previousStats не null).
    if (previousStats) {
      const previous = previousStats.find((prev) => prev.category === item.category);
      const change = describeChange(item.sum, previous ? previous.sum : 0);
      const changeCell = createCell("span", change.className, change.text);
      changeCell.title = "К прошлому месяцу";
      row.appendChild(changeCell);
    }

    catList.appendChild(row);
  }
}

// Круговая диаграмма на conic-gradient и легенда (О2, О6).
// Секторы идут друг за другом: границы считаются нарастающим итогом.
function renderPie(stats) {
  pieLegend.innerHTML = "";
  const hasExpenses = stats.length > 0;
  pie.hidden = !hasExpenses;
  pieEmpty.hidden = hasExpenses;
  if (!hasExpenses) {
    return;
  }

  const parts = [];
  let start = 0;
  for (const item of stats) {
    const end = start + item.percent;
    parts.push(getCategoryColor(item.category) + " " + start + "% " + end + "%");
    start = end;

    // Легенда: цветной квадратик и название категории (append со строкой создаёт текст, не HTML)
    const row = document.createElement("li");
    row.className = "legend-item";
    const color = createCell("span", "legend-color", "");
    color.style.background = getCategoryColor(item.category);
    row.append(color, item.category);
    pieLegend.appendChild(row);
  }
  pie.style.background = "conic-gradient(" + parts.join(", ") + ")";
  pieTotal.textContent = formatMoney(stats.reduce((total, item) => total + item.sum, 0));
}

// Читает лимит из localStorage; 0 — лимит не задан.
function loadLimit() {
  return Number(localStorage.getItem(LIMIT_KEY)) || 0;
}

// Сохраняет лимит при вводе в поле (О5).
function handleLimitInput() {
  const limit = Number(limitInput.value);
  if (limit > 0) {
    localStorage.setItem(LIMIT_KEY, String(limit));
  } else {
    localStorage.removeItem(LIMIT_KEY);
  }
  notifyChange();
  renderLimit();
}

// Остаток лимита за выбранный месяц (если фильтра нет — за текущий) и предупреждение (О5).
function renderLimit() {
  const limit = loadLimit();
  const month = monthFilter.value || getCurrentMonth();
  const monthExpenses = calcTotals(operations.filter((op) => op.date.slice(0, 7) === month)).expense;

  if (limit === 0) {
    limitRest.textContent = "—";
    limitWarning.hidden = true;
    summary.classList.remove("over-limit");
    return;
  }

  // Округляем до тиынов: иначе 0.1 + 0.2 даёт 0.30000000000000004 и ложное превышение.
  // «+ 0» превращает −0 в 0, чтобы не выводилось «-0 ₸».
  const rest = Math.round((limit - monthExpenses) * 100) / 100 + 0;
  const isOver = rest < 0;
  limitRest.textContent = formatMoney(rest);
  limitWarning.hidden = !isOver;
  summary.classList.toggle("over-limit", isOver);
}

// Шаблоны быстрых кнопок: свои из localStorage, при первом запуске — по умолчанию.
let templates = loadTemplates();

// План на месяц: постоянные доходы (стипендия, работа) и обязательные расходы (подписки, тариф).
// Каждый пункт: { id, kind: "income" | "bill", name, amount, day } — day = число месяца 1–31.
let plan = loadPlan();

function loadPlan() {
  try {
    const saved = JSON.parse(localStorage.getItem(PLAN_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function savePlan() {
  localStorage.setItem(PLAN_KEY, JSON.stringify(plan));
  notifyChange();
}

// Пункт плана учитывается, только когда заполнены сумма (> 0) и число месяца.
function isPlanItemReady(item) {
  return item.amount > 0 && Boolean(parsePaydayDay(item.day));
}

// Сумма заполненных пунктов плана одного вида.
function sumPlan(kind) {
  return plan.filter((item) => item.kind === kind && isPlanItemReady(item)).reduce((sum, item) => sum + item.amount, 0);
}

// Строка плана: название, поле суммы и поле числа. Изменения сохраняются сразу.
function createPlanRow(item, removable) {
  const row = document.createElement("li");
  row.className = "plan-row " + item.kind;
  row.appendChild(createCell("span", "plan-name", item.name));

  const amount = document.createElement("input");
  amount.type = "number";
  amount.min = "0";
  amount.step = "any";
  amount.placeholder = "сумма ₸";
  amount.value = item.amount || "";
  amount.setAttribute("aria-label", item.name + ": сумма в месяц");
  amount.addEventListener("input", () => updatePlanItem(item, "amount", amount.value));

  const day = document.createElement("input");
  day.type = "number";
  day.min = "1";
  day.max = "31";
  day.placeholder = "число";
  day.value = item.day || "";
  day.setAttribute("aria-label", item.name + ": какого числа");
  day.addEventListener("input", () => updatePlanItem(item, "day", day.value));

  row.append(amount, day);
  // Галочка «Кнопкой»: обязательный расход появляется кнопкой в «Быстрый расход» — оплатить в один клик
  if (item.kind === "bill") {
    const quick = document.createElement("label");
    quick.className = "plan-quick";
    quick.title = "Показать кнопкой в «Быстрый расход»";
    const check = document.createElement("input");
    check.type = "checkbox";
    check.checked = Boolean(item.quick);
    check.addEventListener("change", () => updatePlanItem(item, "quick", check.checked));
    quick.append(check, createCell("span", "", "Кнопкой"));
    row.appendChild(quick);
  }
  if (removable) {
    row.appendChild(createButton("plan-delete", "✕", "Удалить " + item.name, () => deletePlanItem(item.id)));
  }
  return row;
}

// Доходы — всегда две строки (стипендия и работа); обязательные расходы — те, что добавлены кнопками.
function renderPlan() {
  if (!planIncomes) {
    return;
  }
  planIncomes.innerHTML = "";
  for (const preset of INCOME_PRESETS) {
    const item = plan.find((entry) => entry.id === preset.id) || { id: preset.id, kind: "income", name: preset.name, amount: 0, day: null };
    planIncomes.appendChild(createPlanRow(item, false));
  }
  planBills.innerHTML = "";
  for (const item of plan.filter((entry) => entry.kind === "bill")) {
    planBills.appendChild(createPlanRow(item, true));
  }
  renderPlanSummary();
}

// Итог плана: доход − обязательные = свободно, и примерно сколько это в день.
function renderPlanSummary() {
  const income = sumPlan("income");
  const bills = sumPlan("bill");
  if (income === 0 && bills === 0) {
    planSummary.textContent = "Укажите доходы в месяц и выберите обязательные расходы";
    return;
  }
  const free = income - bills;
  const [year, month] = getCurrentMonth().split("-").map(Number);
  const daysInMonth = new Date(year, month, 0).getDate();
  planSummary.textContent = "Доход " + formatMoney(income) + " − обязательные " + formatMoney(bills) +
    " = свободно " + formatMoney(free) + (free > 0 ? " (≈ " + formatMoney(Math.floor(free / daysInMonth)) + " в день в среднем по плану)" : "");
}

// Меняет сумму или число пункта; пункта дохода ещё может не быть в плане — тогда добавляем.
function updatePlanItem(item, field, value) {
  if (!plan.includes(item)) {
    plan.push(item);
  }
  if (field === "quick") {
    item.quick = value;
  } else {
    item[field] = field === "amount" ? Math.max(0, Number(value) || 0) : parsePaydayDay(value);
  }
  savePlan();
  renderPlanSummary();
  renderPayday();
  renderQuickButtons();
}

// Кнопка обязательного расхода: добавляет строку с этим названием, сумму и число вписывает пользователь.
function addBill(name) {
  plan.push({ id: Date.now(), kind: "bill", name, amount: 0, day: null });
  savePlan();
  renderPlan();
  // Фокус в поле суммы новой строки
  planBills.lastElementChild.querySelector("input[type=number]").focus();
}

function deletePlanItem(id) {
  plan = plan.filter((item) => item.id !== id);
  savePlan();
  renderPlan();
  renderPayday();
  renderQuickButtons();
}

function renderBillPresets() {
  for (const name of BILL_PRESETS) {
    const button = createCell("button", "btn btn-quick plan-preset", "+ " + name);
    button.type = "button";
    button.addEventListener("click", () => addBill(name));
    planPresets.appendChild(button);
  }
}

function loadTemplates() {
  try {
    const saved = JSON.parse(localStorage.getItem(TEMPLATES_KEY));
    return Array.isArray(saved) ? saved : [...DEFAULT_TEMPLATES];
  } catch {
    return [...DEFAULT_TEMPLATES];
  }
}

function saveTemplates() {
  localStorage.setItem(TEMPLATES_KEY, JSON.stringify(templates));
  notifyChange();
}

// Рисует кнопки быстрого добавления и крестик удаления у каждой (Д3).
function renderQuickButtons() {
  quickButtons.innerHTML = "";
  templates.forEach((template, index) => {
    const item = createCell("span", "quick-item", "");

    const addButton = createCell("button", "btn btn-quick", template.name + " · " + formatMoney(template.amount));
    addButton.type = "button";
    addButton.dataset.index = index;

    const removeButton = createButton("quick-delete", "✕", "Удалить кнопку " + template.name, () => deleteTemplate(index));

    item.append(addButton, removeButton);
    quickButtons.appendChild(item);
  });

  // Обязательные расходы с галочкой «Кнопкой»: уже оплаченный в этом периоде — неактивен, с пометкой
  const today = getToday();
  for (const bill of plan) {
    if (bill.kind !== "bill" || !bill.quick || !isPlanItemReady(bill)) {
      continue;
    }
    const paid = isBillPaid(bill, getNextPayday(bill.day, today));
    const text = bill.name + " · " + formatMoney(bill.amount) + (paid ? " ✓ оплачено" : "");
    const billButton = createCell("button", "btn btn-quick btn-bill", text);
    billButton.type = "button";
    billButton.dataset.bill = bill.id;
    billButton.disabled = paid;
    quickButtons.appendChild(createCell("span", "quick-item", "")).appendChild(billButton);
  }
}

// Оплачен ли обязательный расход за месяц срока due: есть расход по сегодня, записанный его кнопкой
// в этом же месяце (сравниваем месяц — если поменяли число, оплата не теряется).
// Удалили операцию или сделали её доходом — расход снова «не оплачен» и снова откладывается.
function isBillPaid(bill, due) {
  const today = getToday();
  return operations.some((op) => op.billId === bill.id && op.type === "expense" && op.date <= today &&
    typeof op.billDue === "string" && op.billDue.slice(0, 7) === due.slice(0, 7));
}

// Короткое сообщение внизу экрана на 3 секунды
let toastTimer = null;
function showToast(text) {
  if (!toast) {
    return;
  }
  toast.textContent = text;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.textContent = "";
  }, 3000);
}

// Нажатие на кнопку шаблона добавляет расход с сегодняшней датой (Д3).
function handleQuickAdd(event) {
  const billButton = event.target.closest("button[data-bill]");
  if (billButton) {
    payBill(billButton.dataset.bill);
    return;
  }
  const button = event.target.closest("button[data-index]");
  if (!button) {
    return;
  }
  const template = templates[Number(button.dataset.index)];
  addOperation({
    type: "expense",
    amount: template.amount,
    category: template.category,
    date: getToday(),
    note: template.name
  });
  saveOperations();
  render();
  showToast("Записано: " + template.name + " · " + formatMoney(template.amount));
}

// Оплата обязательного расхода кнопкой: расход на сегодня с пометкой, за какой срок он оплачен.
// Оплаченный расход больше не откладывается из «можно тратить в день» (calcBillsBefore).
function payBill(id) {
  const bill = plan.find((item) => String(item.id) === id);
  if (!bill || !isPlanItemReady(bill)) {
    return;
  }
  const today = getToday();
  const due = getNextPayday(bill.day, today);
  if (isBillPaid(bill, due)) {
    return;
  }
  addOperation({
    type: "expense",
    amount: bill.amount,
    category: BILL_CATEGORIES[bill.name] || "Другое",
    date: today,
    note: bill.name,
    billId: bill.id,
    billDue: due
  });
  saveOperations();
  render();
  showToast("Записано: " + bill.name + " · " + formatMoney(bill.amount));
}

// Удаляет шаблон по номеру в списке.
function deleteTemplate(index) {
  templates.splice(index, 1);
  saveTemplates();
  renderQuickButtons();
}

// Заполняет категории в форме шаблона (только расходы).
function fillTemplateCategories() {
  for (const name of CATEGORIES.expense) {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    templateCategory.appendChild(option);
  }
}

// Добавляет свой шаблон из формы: название обязательно, сумма — как в основной форме.
function handleTemplateSubmit(event) {
  event.preventDefault();

  const name = templateName.value.trim();
  const error = name === "" ? "Введите название кнопки" : validateAmount(templateAmount.value);
  templateError.textContent = error;
  if (error) {
    return;
  }

  templates.push({ name, amount: Number(templateAmount.value), category: templateCategory.value });
  saveTemplates();
  renderQuickButtons();
  templateName.value = "";
  templateAmount.value = "";
}

// Сколько полных дней от одной даты ГГГГ-ММ-ДД до другой.
function daysBetween(from, to) {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86400000);
}

// День стипендии (1–31) из строки: "5" или полная дата "2026-12-05" (берём число месяца).
// Всё остальное ("105", "5.5", "abc") — null.
function parsePaydayDay(value) {
  const text = String(value || "").trim();
  const day = /^\d{4}-\d{2}-\d{2}$/.test(text) ? Number(text.slice(8, 10)) : Number(text);
  return Number.isInteger(day) && day >= 1 && day <= 31 ? day : null;
}

// Дата стипендии в месяце ГГГГ-ММ. Если такого числа нет (31 февраля) — последний день месяца.
function getPaydayInMonth(month, day) {
  const [year, monthNumber] = month.split("-").map(Number);
  const lastDay = new Date(year, monthNumber, 0).getDate();
  return month + "-" + String(Math.min(day, lastDay)).padStart(2, "0");
}

// Ближайшая стипендия: в этом месяце, если её день сегодня или ещё впереди, иначе в следующем.
function getNextPayday(day, today) {
  const month = today.slice(0, 7);
  const thisMonth = getPaydayInMonth(month, day);
  return thisMonth >= today ? thisMonth : getPaydayInMonth(shiftMonth(month, 1), day);
}

// "2026-12-05" → "5 декабря"
function formatDayMonth(date) {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
}

// Выводит текст прогноза и цвет блока «До стипендии».
function showForecast(text, state) {
  paydayForecast.textContent = text;
  paydayBlock.classList.remove("ok", "danger");
  if (state) {
    paydayBlock.classList.add(state);
  }
}

// Главная фишка «До стипендии»: сколько можно тратить в день и хватит ли денег.
// Ближайший доход из плана (самый ранний из заполненных). Возвращает { date, label } или null.
function getNextIncome(today) {
  let next = null;
  for (const item of plan) {
    if (item.kind === "income" && isPlanItemReady(item)) {
      const date = getNextPayday(item.day, today);
      if (!next || date < next.date) {
        next = { date, name: item.name, amount: item.amount, label: item.name + " " + formatDayMonth(date) + ". " };
      }
    }
  }
  return next;
}

// Деньги на руках сейчас: операции по сегодняшний день (запланированные на будущее ещё не пришли/не ушли).
function getCashNow(today) {
  return calcTotals(operations.filter((op) => op.date <= today)).balance;
}

// Сумма обязательных расходов, которые нужно оплатить с сегодняшнего дня и до следующего дохода.
function calcBillsBefore(today, incomeDate) {
  let sum = 0;
  for (const item of plan) {
    if (item.kind === "bill" && isPlanItemReady(item)) {
      const date = getNextPayday(item.day, today);
      if (date >= today && date < incomeDate && !isBillPaid(item, date)) {
        sum += item.amount;
      }
    }
  }
  return sum;
}

// Строка «до следующего дохода — N дн.» и карточка баланса справа (отложено / свободно).
function setPaydayDetails(daysText, reserved, free) {
  if (!paydayDays) {
    return;
  }
  paydayDays.textContent = daysText;
  paydayReserved.textContent = reserved === null ? "—" : (reserved > 0 ? "− " : "") + formatMoney(reserved);
  paydayFree.textContent = free === null ? "—" : formatMoney(Math.max(0, free));
}

// Дорога до дохода: сегодня → обязательные платежи по датам → ближайший доход.
function renderRoad(today, nextIncome) {
  if (!paydayRoad) {
    return;
  }
  roadList.innerHTML = "";
  paydayRoad.hidden = !nextIncome;
  if (!nextIncome) {
    return;
  }
  const events = [];
  for (const item of plan) {
    if (item.kind === "bill" && isPlanItemReady(item)) {
      const date = getNextPayday(item.day, today);
      if (date < nextIncome.date) {
        events.push({ date, kind: "bill", name: item.name, sum: "− " + formatMoney(item.amount), paid: isBillPaid(item, date) });
      }
    }
  }
  events.sort((a, b) => a.date.localeCompare(b.date));
  events.unshift({ date: today, kind: "today", name: "Сегодня", sum: formatMoney(getCashNow(today)), paid: false });
  events.push({ date: nextIncome.date, kind: "income", name: nextIncome.name, sum: "+ " + formatMoney(nextIncome.amount), paid: false });
  for (const event of events) {
    const item = createCell("li", "road-item " + event.kind + (event.paid ? " paid" : ""), "");
    item.append(
      createCell("span", "road-date", formatDayMonth(event.date)),
      createCell("span", "road-name", event.name + (event.paid ? " ✓ оплачено" : "")),
      createCell("span", "road-sum", event.sum)
    );
    roadList.appendChild(item);
  }
}

function renderPayday() {
  const today = getToday();
  const nextIncome = getNextIncome(today);
  // Текущий баланс (все доходы минус все расходы) — рядом с «можно тратить в день»
  if (paydayBalance) {
    paydayBalance.textContent = formatMoney(getCashNow(today));
  }
  renderRoad(today, nextIncome);

  // Без дохода в плане считать нечего: вместо огромного «—» — понятная надпись обычного размера
  safeToday.classList.toggle("is-empty", !nextIncome);
  if (!nextIncome) {
    safeToday.textContent = "Нет данных";
    setPaydayDetails("", null, null);
    showForecast("Нажмите «Заполнить примером» или укажите доходы в «Мой месяц»: сумму и число, когда приходят", "");
    return;
  }

  // Ближайшая дата считается сама каждый месяц, поэтому «прошедшей» даты не бывает.
  const payday = nextIncome.date;
  const daysToPayday = daysBetween(today, payday);

  // Деньги сейчас (баланс за всё время) минус обязательные платежи до дохода — их тратить нельзя.
  const bills = calcBillsBefore(today, payday);
  const cash = getCashNow(today);
  const daysLeft = Math.max(1, daysToPayday);
  // Формула прямо под суммой: (на руках − отложено) ÷ дней до дохода
  const formula = "(" + formatMoney(cash) + (bills > 0 ? " − " + formatMoney(bills) : "") + ") ÷ " + daysLeft + " дн. ";
  const paydayText = formula;
  const balance = cash - bills;
  setPaydayDetails("до следующего дохода — " + daysLeft + " дн. · " + nextIncome.name + ", " + formatDayMonth(payday), bills, balance);
  if (balance <= 0) {
    safeToday.textContent = formatMoney(0);
    showForecast(paydayText + (bills > 0 ? "Денег не хватает даже на обязательные платежи" : "Деньги закончились"), "danger");
    return;
  }

  safeToday.textContent = formatMoney(Math.floor(balance / daysLeft));

  // Средний расход в день за текущий месяц.
  const monthOps = operations.filter((op) => op.date.slice(0, 7) === getCurrentMonth());
  const monthExpense = calcTotals(monthOps).expense;
  if (monthExpense === 0) {
    showForecast(paydayText, "");
    return;
  }

  const dayOfMonth = Number(today.slice(8, 10));
  // На сколько дней хватит денег = баланс ÷ (расходы месяца ÷ число дней).
  // Сначала умножаем, потом делим — так дробные ошибки не съедают целый день.
  const daysMoneyLasts = Math.floor((balance * dayOfMonth) / monthExpense);

  // Сравниваем с реальным числом дней до стипендии: если она сегодня — денег хватает.
  if (daysMoneyLasts < daysToPayday) {
    const shortage = daysToPayday - daysMoneyLasts;
    showForecast(paydayText + "При таких тратах денег не хватит на " + shortage + " дн.", "danger");
  } else {
    showForecast(paydayText + "При таких тратах денег хватит", "ok");
  }
}

// Включает или выключает тёмную тему: класс dark на body и подпись кнопки (Д6).
function applyTheme(isDark) {
  document.body.classList.toggle("dark", isDark);
  themeToggle.textContent = isDark ? "Светлая тема" : "Тёмная тема";
  themeToggle.setAttribute("aria-pressed", String(isDark));
}

// Переключает тему и запоминает выбор, чтобы он сохранился после перезагрузки (Д6).
function toggleTheme() {
  const isDark = !document.body.classList.contains("dark");
  localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
  applyTheme(isDark);
}

// Одна ячейка CSV: в кавычках, кавычки внутри удваиваются.
// Текст, начинающийся с = + - @ (или табуляции/перевода строки), Excel принял бы за формулу — ставим апостроф.
function toCsvCell(value) {
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) {
    text = "'" + text;
  }
  return '"' + text.replace(/"/g, '""') + '"';
}

// Экспорт всех операций в CSV для Excel (Д1).
// Разделитель «;» — так Excel с русскими настройками сам делит колонки.
// В начале BOM (﻿) — по нему Excel понимает, что файл в UTF-8, и не портит кириллицу.
function exportCsv() {
  const rows = [["Дата", "Тип", "Категория", "Комментарий", "Сумма, ₸"]];
  const sorted = [...operations].sort((a, b) => a.date.localeCompare(b.date));
  for (const op of sorted) {
    const type = op.type === "income" ? "Доход" : "Расход";
    // Русский Excel ждёт десятичную запятую: 12.5 → "12,5", иначе примет за текст или дату.
    rows.push([formatDate(op.date), type, op.category, op.note, String(op.amount).replace(".", ",")]);
  }

  const csv = "﻿" + rows.map((row) => row.map(toCsvCell).join(";")).join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });

  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "budget_" + getToday() + ".csv";
  link.click();
  URL.revokeObjectURL(link.href);
}

// Превращает строки примера в операции месяца; дни позже сегодняшнего пропускаем.
function buildDemoMonth(month, rows, lastDay) {
  return rows
    .filter((row) => row[0] <= lastDay)
    .map(([day, type, amount, category, note]) => ({
      type,
      amount,
      category,
      date: month + "-" + String(day).padStart(2, "0"),
      note
    }));
}

// Перевод для текстов вне страницы (confirm): i18n.js подключается после script.js
function translateText(text) {
  return window.UniTengeI18n ? window.UniTengeI18n.translate(text) : text;
}

// Заполняет приложение примером за два месяца, чтобы сразу показать все возможности.
function fillDemo() {
  const hasData = operations.length > 0 || plan.length > 0 || loadLimit() > 0;
  if (hasData && !confirm(translateText("Заменить операции, план месяца и лимит примером?"))) {
    return;
  }

  const currentMonth = getCurrentMonth();
  const today = Number(getToday().slice(8, 10));
  // id по порядку от текущего времени — так все id примера разные.
  const firstId = Date.now();
  operations = [
    ...buildDemoMonth(shiftMonth(currentMonth, -1), DEMO_PREVIOUS_MONTH, 31),
    ...buildDemoMonth(currentMonth, DEMO_CURRENT_MONTH, today)
  ].map((op, index) => ({ id: firstId + index, ...op }));
  saveOperations();

  // План месяца из примера (копия, чтобы правки пользователя не меняли константу)
  plan = DEMO_PLAN.map((item) => ({ ...item }));
  savePlan();
  renderPlan();

  localStorage.setItem(LIMIT_KEY, "250000");
  limitInput.value = 250000;

  resetForm();
  monthFilter.value = currentMonth;
  render();
}

// «Обнулить всё»: стирает операции, план месяца, лимит и свои кнопки (кнопки — снова по умолчанию).
// Тема и язык остаются. Сначала спрашиваем — действие не отменить.
function resetAll() {
  if (!confirm(translateText("Удалить все операции, план месяца, лимит и свои кнопки? Это нельзя отменить."))) {
    return;
  }
  operations = [];
  saveOperations();
  plan = [];
  savePlan();
  renderPlan();
  localStorage.removeItem(LIMIT_KEY);
  limitInput.value = "";
  templates = [...DEFAULT_TEMPLATES];
  saveTemplates();
  resetForm();
  monthFilter.value = getCurrentMonth();
  render();
}

// «Куда утекают деньги»: 1–3 подсказки по расходам выбранного месяца (идея 2).
function renderInsights(stats, previousStats) {
  insightsList.innerHTML = "";
  if (stats.length === 0) {
    return;
  }

  const tips = [];
  // «Другое» — обычно квартплата и подписки, советовать урезать их бессмысленно; берём самую большую понятную категорию
  const top = stats.find((item) => item.category !== "Другое") || stats[0];
  const topPrefix = top.category === stats[0].category ? "Больше всего уходит на «" : "Из повседневных трат больше всего уходит на «";
  tips.push(topPrefix + top.category + "»: " + formatMoney(top.sum) +
    " — " + formatPercent(top.percent) + " всех расходов.");

  // Категория с самым большим ростом к прошлому месяцу (рост 20 % и больше).
  // Сравниваем точные значения, округляем только для текста. Без выбранного месяца сравнения нет.
  let biggestGrowth = null;
  for (const item of stats) {
    const previous = previousStats ? previousStats.find((prev) => prev.category === item.category) : null;
    if (previous) {
      const growth = ((item.sum - previous.sum) / previous.sum) * 100;
      if (growth >= 20 && (!biggestGrowth || growth > biggestGrowth.growth)) {
        biggestGrowth = { category: item.category, growth };
      }
    }
  }
  if (biggestGrowth) {
    tips.push("Расходы на «" + biggestGrowth.category + "» выросли на " + Math.round(biggestGrowth.growth) + " % к прошлому месяцу.");
  }

  // Сколько можно сэкономить, если тратить на главную категорию на 20 % меньше.
  // Без выбранного месяца суммы — за всё время, поэтому «в месяц» не пишем.
  const period = previousStats ? " в месяц" : "";
  tips.push("Если тратить на «" + top.category + "» на 20 % меньше, останется ещё " + formatMoney(top.sum * 0.2) + period + ".");

  for (const tip of tips) {
    insightsList.appendChild(createCell("li", "insight", tip));
  }
}

// Перерисовывает всё. Вызывается после любого изменения.
function render() {
  const list = getFilteredOperations();
  renderList(list);
  renderTotals(list);
  const stats = calcCategoryStats(list);
  // Прошлый месяц для сравнения (Д4, подсказки). Если месяц не выбран — сравнивать не с чем.
  const previousStats = monthFilter.value
    ? calcCategoryStats(getMonthOperations(shiftMonth(monthFilter.value, -1)))
    : null;
  renderCategories(stats, previousStats);
  renderInsights(stats, previousStats);
  renderPie(stats);
  renderLimit();
  renderPayday();
  // Кнопки оплаченных обязательных расходов зависят от операций — перерисовываем вместе со всем
  renderQuickButtons();
}

typeSelect.addEventListener("change", fillCategories);
form.addEventListener("submit", handleSubmit);
cancelButton.addEventListener("click", resetForm);
monthFilter.addEventListener("change", render);
limitInput.addEventListener("input", handleLimitInput);
quickButtons.addEventListener("click", handleQuickAdd);
themeToggle.addEventListener("click", toggleTheme);

fillCategories();
dateInput.value = getToday();
monthFilter.value = getCurrentMonth();
limitInput.value = loadLimit() || "";
applyTheme(localStorage.getItem(THEME_KEY) === "dark");
render();

// Форма своих шаблонов есть не на каждой версии страницы — подключаем, только если она есть.
if (exportButton) {
  exportButton.addEventListener("click", exportCsv);
}

// Свернуть / развернуть список операций
const opsToggle = document.getElementById("ops-toggle");
if (opsToggle) {
  opsToggle.addEventListener("click", () => {
    const expanded = opsToggle.getAttribute("aria-expanded") === "true";
    opsToggle.setAttribute("aria-expanded", String(!expanded));
    opsToggle.textContent = expanded ? "Развернуть" : "Свернуть";
    opList.classList.toggle("is-collapsed", expanded);
    listEmpty.classList.toggle("is-collapsed", expanded);
  });
}

if (demoButton) {
  demoButton.addEventListener("click", fillDemo);
}

// Полоса с примером: «Обнулить всё» и крестик. Крестик прячет полосу, пока открыта вкладка
// (sessionStorage) — в новой вкладке полоса вернётся.
const resetButton = document.getElementById("reset-all");
const introBox = document.getElementById("payday-intro");
const introClose = document.getElementById("intro-close");
if (resetButton) {
  resetButton.addEventListener("click", resetAll);
}
if (introBox && introClose) {
  introBox.hidden = sessionStorage.getItem("intro_hidden") === "1";
  introClose.addEventListener("click", () => {
    introBox.hidden = true;
    sessionStorage.setItem("intro_hidden", "1");
  });
}

if (templateForm) {
  fillTemplateCategories();
  templateForm.addEventListener("submit", handleTemplateSubmit);
}

if (planIncomes) {
  renderBillPresets();
  renderPlan();
}

// Сводка бюджета для ИИ-ассистента. Комментарии операций не передаём — только цифры и категории.
function getBudgetSummary() {
  const today = getToday();
  const month = getCurrentMonth();
  const monthTotals = calcTotals(getMonthOperations(month));
  const balance = getCashNow(today);
  const nextIncome = getNextIncome(today);
  const payday = nextIncome ? nextIncome.date : null;
  const daysToPayday = payday ? daysBetween(today, payday) : null;
  const billsBeforePayday = payday ? calcBillsBefore(today, payday) : 0;
  const available = balance - billsBeforePayday;
  const limit = loadLimit();

  return {
    today,
    balance,
    monthIncome: monthTotals.income,
    monthExpense: monthTotals.expense,
    payday,
    daysToPayday,
    billsBeforePayday,
    safeToday: payday && available > 0 ? Math.floor(available / Math.max(1, daysToPayday)) : 0,
    plannedMonthlyIncome: sumPlan("income"),
    mandatoryMonthlyExpenses: sumPlan("bill"),
    plan: plan.map((item) => ({ kind: item.kind, name: item.name, amount: item.amount, day: item.day })),
    forecast: paydayForecast.textContent,
    limit: limit || null,
    limitRest: limit ? limit - monthTotals.expense : null,
    categories: calcCategoryStats(getMonthOperations(month)).map((item) => ({
      category: item.category,
      sum: item.sum,
      percent: Math.round(item.percent)
    }))
  };
}

// Операция, предложенная ассистентом: проверяем тип, сумму и категорию так же строго, как форму.
function addOperationFromAssistant(action) {
  if (!action || !CATEGORIES[action.type]) {
    return { ok: false, error: "Непонятный тип операции" };
  }
  const error = validateAmount(String(action.amount));
  if (error) {
    return { ok: false, error };
  }
  if (!CATEGORIES[action.type].includes(action.category)) {
    return { ok: false, error: "Неизвестная категория: " + String(action.category) };
  }

  addOperation({
    type: action.type,
    amount: Number(action.amount),
    category: action.category,
    date: getToday(),
    note: typeof action.note === "string" ? action.note.trim().slice(0, 100) : ""
  });
  saveOperations();
  render();
  return { ok: true };
}

// Контракт для assistant.js и auth.js (они дополняют этот же объект).
window.UniTenge = Object.assign(window.UniTenge || {}, { getBudgetSummary, addOperationFromAssistant });
