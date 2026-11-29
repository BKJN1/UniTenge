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
const assistantReply = document.getElementById("assistant-reply");
const assistantConfirm = document.getElementById("assistant-confirm");
const assistantYes = document.getElementById("assistant-yes");
const assistantNo = document.getElementById("assistant-no");
const assistantStatus = document.getElementById("assistant-status");

// Операция, которую ассистент предложил добавить; ждёт «Да» или «Нет»
let pendingAction = null;

// Распознавание речи (в Chrome и Edge есть, в Firefox нет — тогда только текст)
const SpeechRecognitionApi = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;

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

function handleAssistantSubmit(event) {
  event.preventDefault();
  assistantHeard.hidden = true;
  askAssistant(assistantInput.value);
}

// Голос: кнопка микрофона включает и выключает запись
function setListening(isListening) {
  assistantMic.setAttribute("aria-pressed", String(isListening));
  if (isListening) {
    setStatus("Слушаю…");
  }
}

function handleSpeechResult(event) {
  const heard = event.results[0][0].transcript;
  assistantHeard.textContent = "Вы сказали: «" + heard + "»";
  assistantHeard.hidden = false;
  assistantInput.value = heard;
  askAssistant(heard);
}

function handleSpeechError(event) {
  setListening(false);
  setStatus(event.error === "not-allowed"
    ? "Нет доступа к микрофону — напишите вопрос текстом"
    : "Не расслышал — повторите или напишите вопрос");
}

function toggleListening() {
  if (assistantMic.getAttribute("aria-pressed") === "true") {
    recognition.stop();
    return;
  }
  recognition.start();
  setListening(true);
}

function setupVoice() {
  if (!SpeechRecognitionApi) {
    assistantMic.hidden = true;
    return;
  }
  recognition = new SpeechRecognitionApi();
  recognition.lang = "ru-RU";
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  recognition.addEventListener("result", handleSpeechResult);
  recognition.addEventListener("error", handleSpeechError);
  recognition.addEventListener("end", () => setListening(false));
  assistantMic.addEventListener("click", toggleListening);
}

// Карточка появляется, только если сервер ассистента подключён
function initAssistant() {
  const api = window.UniTenge;
  if (!api || !api.ASSISTANT_URL) {
    return;
  }
  assistantCard.hidden = false;
  setupVoice();
  assistantForm.addEventListener("submit", handleAssistantSubmit);
  assistantYes.addEventListener("click", confirmAction);
  assistantNo.addEventListener("click", cancelAction);
}

initAssistant();
