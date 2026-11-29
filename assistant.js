// ИИ-ассистент UniTenge: вопрос голосом или текстом → ответ текстом и голосом.
// Безопасность:
// - ключа модели здесь нет: вопрос уходит на сервер (Supabase Edge Function), ключ хранится только там;
// - сервер принимает только вошедшего пользователя (токен сессии в заголовке Authorization);
// - модели отправляем сводку бюджета без комментариев к операциям;
// - ответ модели — это данные: выводим его только через textContent,
//   а операцию добавляем только после «Да» пользователя и через проверку в script.js.

// Контракт, который даёт script.js / auth.js (см. README):
// window.UniTenge.ASSISTANT_URL, getAccessToken(), getBudgetSummary(), addOperationFromAssistant(action)

const MAX_QUESTION_LENGTH = 300;

const assistantCard = document.getElementById("assistant");
const assistantForm = document.getElementById("assistant-form");
const assistantInput = document.getElementById("assistant-input");
const assistantMic = document.getElementById("assistant-mic");
const assistantSend = document.getElementById("assistant-send");
const assistantHeard = document.getElementById("assistant-heard");
const assistantTimer = document.getElementById("assistant-timer");
const assistantReply = document.getElementById("assistant-reply");
const assistantConfirm = document.getElementById("assistant-confirm");
const assistantYes = document.getElementById("assistant-yes");
const assistantNo = document.getElementById("assistant-no");
const assistantStatus = document.getElementById("assistant-status");
const assistantOpenButton = document.getElementById("assistant-open");
const assistantCloseButton = document.getElementById("assistant-close");
const assistantBackdrop = document.getElementById("assistant-backdrop");

// Операция, которую ассистент предложил добавить; ждёт «Да» или «Нет»
let pendingAction = null;

// Распознавание речи (в Chrome и Edge есть, в Firefox нет — тогда только текст)
const SpeechRecognitionApi = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;
let recognizedText = ""; // окончательно распознанная фраза
let speechFailed = false; // была ошибка — после конца записи вопрос не отправляем
let timerId = null;

// Понятные тексты ошибок распознавания
const SPEECH_ERRORS = {
  "no-speech": "Ничего не услышал. Нажмите микрофон и говорите сразу",
  "not-allowed": "Нет доступа к микрофону. Разрешите его в браузере или напишите вопрос текстом",
  "service-not-allowed": "Нет доступа к микрофону. Разрешите его в браузере или напишите вопрос текстом",
  "audio-capture": "Микрофон не найден. Напишите вопрос текстом",
  "network": "Для распознавания речи нужен интернет. Напишите вопрос текстом"
};

function setStatus(text) {
  assistantStatus.textContent = text;
}

// Озвучивает ответ по-русски, если браузер умеет
function speak(text) {
  if (!text || !("speechSynthesis" in window)) {
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "ru-RU";
  window.speechSynthesis.speak(utterance);
}

// Предложенная операция — только с понятным типом и положительной суммой.
// Категорию и сумму ещё раз проверит addOperationFromAssistant в script.js.
function isValidAction(action) {
  return Boolean(action) &&
    (action.type === "income" || action.type === "expense") &&
    Number.isFinite(Number(action.amount)) && Number(action.amount) > 0 &&
    typeof action.category === "string";
}

function showConfirm(action) {
  pendingAction = action;
  assistantConfirm.hidden = action === null;
}

// Открывает панель входа, если пользователь не вошёл
function openLogin() {
  closeSheet();
  const authScreen = document.getElementById("auth-screen");
  if (authScreen && !authScreen.hidden) {
    authScreen.open = true;
    document.getElementById("auth-email").focus();
  }
}

// Отправляет вопрос на сервер ассистента и показывает ответ
async function askAssistant(question) {
  const text = question.trim();
  if (text === "") {
    setStatus("Напишите или скажите вопрос");
    return;
  }
  if (text.length > MAX_QUESTION_LENGTH) {
    setStatus("Вопрос длиннее " + MAX_QUESTION_LENGTH + " символов");
    return;
  }

  const api = window.UniTenge;
  const token = await api.getAccessToken();
  if (!token) {
    setStatus("Войдите, чтобы пользоваться ассистентом");
    openLogin();
    return;
  }

  showConfirm(null);
  assistantReply.textContent = "";
  assistantInput.value = ""; // вопрос уже в переписке, поле — для следующего
  assistantSend.disabled = true;
  setStatus("Думаю…");

  try {
    const response = await fetch(api.ASSISTANT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token
      },
      body: JSON.stringify({ question: text, summary: api.getBudgetSummary() })
    });
    const data = await response.json();
    if (!response.ok) {
      // Сервер отвечает понятным текстом ошибки (например, «Слишком много вопросов подряд»)
      setStatus(typeof data.error === "string" ? data.error : "Ассистент сейчас недоступен");
      return;
    }

    const reply = typeof data.reply === "string" ? data.reply : "";
    assistantReply.textContent = reply || "Ассистент не ответил — попробуйте спросить иначе.";
    speak(reply);
    showConfirm(isValidAction(data.action) ? data.action : null);
    setStatus("");
  } catch {
    // Нет сети или сервер упал — приложение продолжает работать без ассистента
    setStatus("Ассистент сейчас недоступен. Всё остальное работает как обычно.");
  } finally {
    assistantSend.disabled = false;
  }
}

// «Да»: добавляем операцию через проверку в script.js
function confirmAction() {
  if (!pendingAction) {
    return;
  }
  const result = window.UniTenge.addOperationFromAssistant(pendingAction);
  setStatus(result.ok ? "Готово, операция добавлена" : result.error);
  showConfirm(null);
}

function cancelAction() {
  showConfirm(null);
  setStatus("Хорошо, ничего не добавляю");
}

// Вопрос текстом: показываем его в переписке справа, как в чате
function handleAssistantSubmit(event) {
  event.preventDefault();
  const question = assistantInput.value.trim();
  assistantHeard.textContent = question;
  assistantHeard.hidden = question === "";
  askAssistant(question);
}

// Голос. Таймер записи: 0:00, 0:01, …
function formatSeconds(seconds) {
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}

function startTimer() {
  const startedAt = Date.now();
  assistantTimer.textContent = "0:00";
  assistantTimer.hidden = false;
  timerId = setInterval(() => {
    assistantTimer.textContent = formatSeconds(Math.floor((Date.now() - startedAt) / 1000));
  }, 1000);
}

function stopTimer() {
  clearInterval(timerId);
  timerId = null;
  assistantTimer.hidden = true;
}

// Состояние записи: aria-pressed="true" делает кнопку красной с пульсирующим кольцом (style.css)
function setListening(isListening) {
  assistantMic.setAttribute("aria-pressed", String(isListening));
  if (isListening) {
    startTimer();
    setStatus("Слушаю… говорите. Нажмите ■, чтобы остановить");
  } else {
    stopTimer();
  }
}

// Текст появляется вживую, пока человек говорит; окончательный — запоминаем
function handleSpeechResult(event) {
  const result = event.results[event.results.length - 1];
  const text = result[0].transcript.trim();
  if (result.isFinal) {
    recognizedText = text;
    assistantHeard.textContent = "Вы сказали: «" + text + "»";
  } else {
    assistantHeard.textContent = "Слышу: «" + text + "…»";
  }
  assistantHeard.hidden = false;
  assistantInput.value = text;
}

function handleSpeechError(event) {
  speechFailed = true;
  setListening(false);
  if (event.error !== "aborted") {
    setStatus(SPEECH_ERRORS[event.error] || "Не расслышал. Повторите или напишите вопрос");
  }
}

// Запись закончилась сама (после паузы) или по кнопке ■: кнопка в обычный вид, вопрос — ассистенту
function handleSpeechEnd() {
  setListening(false);
  if (speechFailed) {
    return;
  }
  if (recognizedText) {
    setStatus("Думаю…");
    askAssistant(recognizedText);
  } else {
    setStatus(SPEECH_ERRORS["no-speech"]);
  }
}

function toggleListening() {
  if (assistantMic.getAttribute("aria-pressed") === "true") {
    recognition.stop();
    return;
  }
  // Новая запись — убираем прошлый ответ и кнопки «Да / Нет», чтобы не путать
  recognizedText = "";
  speechFailed = false;
  assistantHeard.hidden = true;
  assistantReply.textContent = "";
  showConfirm(null);
  try {
    recognition.start();
    setListening(true);
  } catch {
    setStatus("Микрофон ещё занят — нажмите через секунду");
  }
}

function setupVoice() {
  if (!SpeechRecognitionApi) {
    assistantMic.hidden = true;
    return;
  }
  recognition = new SpeechRecognitionApi();
  recognition.lang = "ru-RU";
  recognition.continuous = false; // запись останавливается сама после паузы
  recognition.interimResults = true; // текст виден, пока человек говорит
  recognition.maxAlternatives = 1;
  recognition.addEventListener("result", handleSpeechResult);
  recognition.addEventListener("error", handleSpeechError);
  recognition.addEventListener("end", handleSpeechEnd);
  assistantMic.addEventListener("click", toggleListening);
}

// Шторка на телефоне: та же карточка #assistant, класс is-open показывает её снизу (style.css)
function isListening() {
  return assistantMic.getAttribute("aria-pressed") === "true";
}

async function openSheet() {
  const token = await window.UniTenge.getAccessToken();
  if (!token) {
    // Без входа ассистент не работает — сразу предлагаем войти
    openLogin();
    return;
  }
  assistantCard.classList.add("is-open");
  assistantBackdrop.hidden = false;
  assistantOpenButton.setAttribute("aria-expanded", "true");
  assistantCloseButton.focus();
  // Сразу включаем запись; если браузер не умеет распознавать речь — курсор в поле вопроса
  if (recognition && !isListening()) {
    toggleListening();
  } else if (!recognition) {
    assistantInput.focus();
  }
}

function closeSheet() {
  if (!assistantCard.classList.contains("is-open")) {
    return;
  }
  // Закрыли посреди записи — останавливаем без отправки вопроса
  if (recognition && isListening()) {
    speechFailed = true;
    recognition.abort();
    setStatus("");
  }
  assistantCard.classList.remove("is-open");
  assistantBackdrop.hidden = true;
  assistantOpenButton.setAttribute("aria-expanded", "false");
  assistantOpenButton.focus();
}

function handleSheetKeydown(event) {
  if (event.key === "Escape") {
    closeSheet();
  }
}

// Карточка появляется, только если сервер ассистента подключён
function initAssistant() {
  const api = window.UniTenge;
  if (!api || !api.ASSISTANT_URL) {
    return;
  }
  assistantCard.hidden = false;
  assistantOpenButton.hidden = false;
  setupVoice();
  assistantOpenButton.addEventListener("click", openSheet);
  assistantCloseButton.addEventListener("click", closeSheet);
  assistantBackdrop.addEventListener("click", closeSheet);
  document.addEventListener("keydown", handleSheetKeydown);
  assistantForm.addEventListener("submit", handleAssistantSubmit);
  assistantYes.addEventListener("click", confirmAction);
  assistantNo.addEventListener("click", cancelAction);
}

initAssistant();
