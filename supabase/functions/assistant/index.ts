// Supabase Edge Function «assistant» — сервер ИИ-ассистента UniTenge.
// Безопасность:
// - ключ модели только в секретах функции (ANTHROPIC_API_KEY), в коде сайта и в репо его нет;
// - отвечаем только вошедшему пользователю: токен сессии проверяем через Supabase Auth;
// - лимиты: длина вопроса, частота запросов на пользователя, размер ответа модели;
// - ответ модели строго по JSON-схеме, операцию ещё раз проверяем здесь,
//   а добавит её только приложение после «Да» пользователя.
import Anthropic from "npm:@anthropic-ai/sdk";
import {
  buildUserMessage,
  cleanQuestion,
  cleanSummary,
  createRateLimiter,
  parseModelText,
  RESPONSE_SCHEMA,
  SYSTEM_PROMPT,
} from "./logic.ts";

const MODEL = "claude-haiku-5-5";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? "";

const anthropic = new Anthropic({ apiKey: Deno.env.get("ANTHROPIC_API_KEY") });
const isAllowed = createRateLimiter(10, 60_000);

// CORS: страница может быть открыта с диска (origin null) или с GitHub Pages.
// Доступ защищает токен в заголовке Authorization, а не cookie, поэтому «*» безопасен.
const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
  });
}

// Проверяет токен сессии в Supabase Auth и возвращает id пользователя или null
async function getUserId(request: Request): Promise<string | null> {
  const header = request.headers.get("Authorization") ?? "";
  if (!header.startsWith("Bearer ")) {
    return null;
  }
  const response = await fetch(SUPABASE_URL + "/auth/v1/user", {
    headers: { Authorization: header, apikey: SUPABASE_ANON_KEY },
  });
  if (!response.ok) {
    return null;
  }
  const user = await response.json();
  return typeof user.id === "string" ? user.id : null;
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (request.method !== "POST") {
    return json({ error: "Метод не поддерживается" }, 405);
  }

  const userId = await getUserId(request);
  if (!userId) {
    return json({ error: "Войдите, чтобы пользоваться ассистентом" }, 401);
  }
  if (!isAllowed(userId, Date.now())) {
    return json({ error: "Слишком много вопросов подряд — подождите минуту" }, 429);
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Не удалось прочитать запрос" }, 400);
  }
  const question = cleanQuestion(body.question);
  if (!question) {
    return json({ error: "Вопрос должен быть от 1 до 300 символов" }, 400);
  }
  const summary = cleanSummary(body.summary);

  try {
    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 2048,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: buildUserMessage(question, summary) }],
      output_config: { effort: "low", format: { type: "json_schema", schema: RESPONSE_SCHEMA } },
    });

    // Отказ модели или обрезанный ответ — безопасный запасной ответ, без действий
    if (response.stop_reason === "refusal" || response.stop_reason === "max_tokens") {
      return json({ reply: "Не получилось ответить — спросите иначе.", action: null });
    }
    const textBlock = response.content.find((block) => block.type === "text");
    return json(parseModelText(textBlock && textBlock.type === "text" ? textBlock.text : undefined));
  } catch (error) {
    // Подробности ошибки — только в логи функции, пользователю — короткое сообщение
    if (error instanceof Anthropic.RateLimitError) {
      console.error("anthropic rate limit", error.status);
      return json({ error: "Ассистент перегружен — попробуйте через минуту" }, 503);
    }
    if (error instanceof Anthropic.APIError) {
      console.error("anthropic api error", error.status, error.message);
      return json({ error: "Ассистент сейчас недоступен" }, 502);
    }
    console.error("assistant error", error);
    return json({ error: "Ассистент сейчас недоступен" }, 500);
  }
});
