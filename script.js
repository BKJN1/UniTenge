// Ключ localStorage: в имени фамилии авторов (п. 4.3 ТЗ)
const STORAGE_KEY = "budget_argin_amanzhol";

// Категории хранятся в коде (п. 2.3 ТЗ)
const CATEGORIES = {
  income: ["Стипендия", "Подработка", "Помощь семьи", "Другое"],
  expense: ["Еда", "Транспорт", "Связь и интернет", "Учёба", "Развлечения", "Другое"]
};

// Все операции. Загружаем из localStorage при старте.
let operations = loadOperations();

// Элементы страницы (id из контракта в AGENTS.md)
const form = document.getElementById("op-form");
const typeSelect = document.getElementById("op-type");
const amountInput = document.getElementById("op-amount");
const amountError = document.getElementById("amount-error");
const categorySelect = document.getElementById("op-category");
const dateInput = document.getElementById("op-date");
const noteInput = document.getElementById("op-note");
const opList = document.getElementById("op-list");
const listEmpty = document.getElementById("list-empty");
const totalBalance = document.getElementById("total-balance");
const totalIncome = document.getElementById("total-income");
const totalExpense = document.getElementById("total-expense");

// Читает операции из localStorage. Если данных нет — пустой массив.
function loadOperations() {
  const saved = localStorage.getItem(STORAGE_KEY);
  return saved ? JSON.parse(saved) : [];
}

// Сохраняет операции в localStorage строкой JSON.
function saveOperations() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(operations));
}

// Сегодняшняя дата в формате ГГГГ-ММ-ДД (как у поля type="date").
function getToday() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return now.getFullYear() + "-" + month + "-" + day;
}

// 42000 → "42 000 ₸" (Б7)
function formatMoney(amount) {
  return amount.toLocaleString("ru-RU") + " ₸";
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

// Добавляет операцию из формы (Б1, Б3).
function addOperation(event) {
  event.preventDefault();

  const error = validateAmount(amountInput.value);
  amountError.textContent = error;
  if (error) {
    return;
  }

  operations.push({
    id: createId(),
    type: typeSelect.value,
    amount: Number(amountInput.value), // число, а не строка (п. 4.4)
    category: categorySelect.value,
    date: dateInput.value || getToday(),
    note: noteInput.value.trim()
  });

  saveOperations();
  amountInput.value = "";
  noteInput.value = "";
  render();
}

// Удаляет операцию по id (Б6).
function deleteOperation(id) {
  operations = operations.filter((op) => op.id !== id);
  saveOperations();
  render();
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

// Выводит список операций, новые сверху (Б4, Б6).
function renderList(list) {
  opList.innerHTML = "";
  listEmpty.hidden = list.length > 0;

  const sorted = [...list].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);

  for (const op of sorted) {
    const row = document.createElement("li");
    row.className = "op-row " + op.type;

    const sign = op.type === "income" ? "+" : "−";
    row.appendChild(createCell("span", "op-date", op.date));
    row.appendChild(createCell("span", "op-category", op.category));
    row.appendChild(createCell("span", "op-note", op.note));
    row.appendChild(createCell("span", "op-amount " + op.type, sign + formatMoney(op.amount)));

    const deleteButton = createCell("button", "op-delete", "Удалить");
    deleteButton.type = "button";
    deleteButton.addEventListener("click", () => deleteOperation(op.id));
    row.appendChild(deleteButton);

    opList.appendChild(row);
  }
}

// Перерисовывает всё. Вызывается после любого изменения операций.
function render() {
  renderList(operations);
  renderTotals(operations);
}

typeSelect.addEventListener("change", fillCategories);
form.addEventListener("submit", addOperation);

fillCategories();
dateInput.value = getToday();
render();
