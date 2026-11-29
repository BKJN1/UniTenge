// Вход через Supabase Auth и синхронизация бюджета с облаком.
// Вход необязательный: без него приложение работает на этом устройстве (localStorage, как требует ТЗ).
// Безопасность:
// - в коде только публичный ключ проекта (anon). Доступ к данным закрывают RLS-политики в базе:
//   каждый пользователь читает и меняет только свою строку таблицы budgets;
// - пароль уходит только в Supabase по https и нигде не сохраняется;
// - ошибки показываем через textContent; при выходе стираем данные с устройства.

const SUPABASE_URL = "https://wpjecnsilpkcqlouwzds.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndwamVjbnNpbHBrY3Fsb3V3emRzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU5MzE4MDAsImV4cCI6MjExMTUwNzgwMH0.nkwNHVZzltFubCRgX0yq5nNbNUWIZ4p7HVlAz3gtobg";
const SESSION_KEY = "session_argin_amanzhol";
const SYNC_FLAG = "unitenge_synced";

// Какие ключи localStorage храним в облаке (константы объявлены в script.js)
const SYNCED_KEYS = [STORAGE_KEY, LIMIT_KEY, PAYDAY_KEY, TEMPLATES_KEY, PLAN_KEY];

const authScreen = document.getElementById("auth-screen");
const authForm = document.getElementById("auth-form");
const authEmail = document.getElementById("auth-email");
const authPassword = document.getElementById("auth-password");
const authError = document.getElementById("auth-error");
const authSignup = document.getElementById("auth-signup");
const authUser = document.getElementById("auth-user");
const authLogout = document.getElementById("auth-logout");

let uploadTimer = null;
// true, когда данные устройства и облака уже сверены — только после этого отправляем изменения
let cloudReady = false;

function loadSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY));
  } catch {
    return null;
  }
}

function saveSession(data) {
  const session = {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt: data.expires_at,
    userId: data.user.id,
    email: data.user.email
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

// Запрос к Supabase. Публичный ключ идёт в apikey, токен пользователя — в Authorization.
async function supabaseFetch(path, options = {}, token = null) {
  const headers = { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json", ...options.headers };
  if (token) {
    headers.Authorization = "Bearer " + token;
  }
  const response = await fetch(SUPABASE_URL + path, { ...options, headers });
  const text = await response.text();
  const body = text ? JSON.parse(text) : null;
  if (!response.ok) {
    const error = new Error((body && (body.msg || body.message || body.error_description)) || "Ошибка " + response.status);
    error.status = response.status;
    throw error;
  }
  return body;
}

// Действующий токен сессии; если истёк — обновляем. Нет сессии или не удалось обновить — null.
async function getAccessToken() {
  const session = loadSession();
  if (!session) {
    return null;
  }
  const secondsLeft = session.expiresAt - Date.now() / 1000;
  if (secondsLeft > 60) {
    return session.accessToken;
  }
  try {
    const data = await supabaseFetch("/auth/v1/token?grant_type=refresh_token", {
      method: "POST",
      body: JSON.stringify({ refresh_token: session.refreshToken })
    });
    return saveSession(data).accessToken;
  } catch (error) {
    // Сервер отклонил сессию (истекла или отозвана) — выходим и стираем данные этого пользователя,
    // чтобы следующий вошедший не увидел их и не загрузил к себе. Без сети (нет status) — сессию не трогаем.
    if (error.status) {
      clearLocalAccount();
      location.reload();
    }
    return null;
  }
}

// Стирает с устройства сессию и данные бюджета.
function clearLocalAccount() {
  localStorage.removeItem(SESSION_KEY);
  for (const key of SYNCED_KEYS) {
    localStorage.removeItem(key);
  }
}

// Данные бюджета с устройства — для отправки в облако.
function collectLocalData() {
  const data = {};
  for (const key of SYNCED_KEYS) {
    data[key] = localStorage.getItem(key);
  }
  return data;
}

// Отправляет бюджет в облако (одна строка на пользователя, RLS пускает только к своей).
async function uploadToCloud() {
  const session = loadSession();
  const token = await getAccessToken();
  if (!session || !token) {
    return;
  }
  await supabaseFetch("/rest/v1/budgets?on_conflict=user_id", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ user_id: session.userId, data: collectLocalData(), updated_at: new Date().toISOString() })
  }, token);
}

// После изменения данных ждём немного и отправляем одним запросом.
// Пока не загрузили данные из облака (cloudReady), не отправляем — иначе можно затереть облако старыми данными.
function scheduleUpload() {
  if (!loadSession() || !cloudReady) {
    return;
  }
  clearTimeout(uploadTimer);
  uploadTimer = setTimeout(() => {
    uploadToCloud().catch(() => {
      authError.textContent = "Не удалось сохранить в облако — данные остались на устройстве";
    });
  }, 800);
}

// Загружает бюджет из облака. Если там есть данные и они отличаются — записывает их и перезагружает страницу.
// Если в облаке пусто (первый вход) — отправляет туда данные с устройства.
async function syncFromCloud() {
  const userId = loadSession() ? loadSession().userId : null;
  const token = await getAccessToken();
  if (!token) {
    return;
  }
  const rows = await supabaseFetch("/rest/v1/budgets?select=data", { method: "GET" }, token);
  // Пока шёл запрос, пользователь мог выйти или войти под другим аккаунтом — тогда ответ уже не наш.
  if (!loadSession() || loadSession().userId !== userId) {
    return;
  }
  if (!rows || rows.length === 0) {
    await uploadToCloud();
    cloudReady = true;
    return;
  }

  const cloud = rows[0].data || {};
  const changed = SYNCED_KEYS.some((key) => (cloud[key] ?? null) !== localStorage.getItem(key));
  if (!changed) {
    cloudReady = true;
    return;
  }
  for (const key of SYNCED_KEYS) {
    if (typeof cloud[key] === "string") {
      localStorage.setItem(key, cloud[key]);
    } else {
      localStorage.removeItem(key);
    }
  }
  // Флаг защищает от повторной перезагрузки по кругу
  sessionStorage.setItem(SYNC_FLAG, "1");
  location.reload();
}

// Показывает форму входа или почту пользователя с кнопкой «Выйти».
function updateAuthUi() {
  const session = loadSession();
  authScreen.hidden = Boolean(session);
  authUser.hidden = !session;
  authLogout.hidden = !session;
  authUser.textContent = session ? session.email : "";
}

// Проверка полей до отправки: почта с «@», пароль не короче 6 символов.
function readCredentials() {
  const email = authEmail.value.trim();
  const password = authPassword.value;
  if (!email.includes("@")) {
    authError.textContent = "Введите почту";
    return null;
  }
  if (password.length < 6) {
    authError.textContent = "Пароль — не меньше 6 символов";
    return null;
  }
  authError.textContent = "";
  return { email, password };
}

// Понятные сообщения вместо технических ошибок сервера
function describeAuthError(error) {
  if (error.status === 400 || error.status === 401) {
    return "Неверная почта или пароль";
  }
  if (error.status === 422) {
    return "Такая почта уже зарегистрирована или пароль слишком простой";
  }
  if (error.status === 429) {
    return "Слишком много попыток, подождите минуту";
  }
  return "Не удалось связаться с сервером — проверьте интернет";
}

async function finishLogin(data) {
  saveSession(data);
  authPassword.value = "";
  authScreen.open = false;
  updateAuthUi();
  await syncFromCloud();
}

async function handleLogin(event) {
  event.preventDefault();
  const credentials = readCredentials();
  if (!credentials) {
    return;
  }
  try {
    const data = await supabaseFetch("/auth/v1/token?grant_type=password", {
      method: "POST",
      body: JSON.stringify(credentials)
    });
    await finishLogin(data);
  } catch (error) {
    authError.textContent = describeAuthError(error);
  }
}

async function handleSignup() {
  const credentials = readCredentials();
  if (!credentials) {
    return;
  }
  try {
    const data = await supabaseFetch("/auth/v1/signup", { method: "POST", body: JSON.stringify(credentials) });
    if (data && data.access_token) {
      await finishLogin(data);
    } else {
      authError.textContent = "Готово! Подтвердите почту по ссылке из письма и войдите";
    }
  } catch (error) {
    authError.textContent = describeAuthError(error);
  }
}

// Выход: завершаем сессию на сервере и стираем данные с устройства (оно может быть чужим).
async function handleLogout() {
  // Сначала отправляем несохранённые изменения, чтобы они не пропали
  clearTimeout(uploadTimer);
  if (cloudReady) {
    await uploadToCloud().catch(() => null);
  }
  const token = await getAccessToken();
  if (token) {
    await supabaseFetch("/auth/v1/logout", { method: "POST" }, token).catch(() => null);
  }
  clearLocalAccount();
  location.reload();
}

authForm.addEventListener("submit", handleLogin);
authSignup.addEventListener("click", handleSignup);
authLogout.addEventListener("click", handleLogout);
document.addEventListener("budget-changed", scheduleUpload);

updateAuthUi();

// При открытии страницы подтягиваем свежие данные из облака (кроме перезагрузки сразу после синхронизации)
if (sessionStorage.getItem(SYNC_FLAG)) {
  // Данные только что пришли из облака — они уже сверены
  sessionStorage.removeItem(SYNC_FLAG);
  cloudReady = true;
} else if (loadSession()) {
  syncFromCloud().catch(() => null);
}

// Контракт для assistant.js
window.UniTenge = Object.assign(window.UniTenge || {}, {
  ASSISTANT_URL: SUPABASE_URL + "/functions/v1/assistant",
  getAccessToken
});
