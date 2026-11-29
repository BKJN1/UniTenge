# Hackathon kit — Claude Code (оркестратор) + Codex (исполнитель/ревьюер)

## Что уже установлено (проверено 2026-11-27)
- Скиллы `/hack-start /hack-spec /hack-build /hack-verify /hack-demo /hack-freeze` — в `~/.claude/skills` и `~/.codex/skills`.
- Плагин `codex@openai-codex` (официальный OpenAI) — установлен в Claude Code (scope user). Codex залогинен через ChatGPT.
- Шаблон проекта: `template/` (AGENTS.md — единый источник правил, CLAUDE.md импортирует его; docs/BRIEF, SPEC, TASKS, DECISIONS; сабагенты `reviewer`, `demo-qa`; `scripts/secret-scan.sh`, `scripts/wt.sh`).
- В `~/.codex/config.toml` уже есть fallback на CLAUDE.md.

## Вечер перед хакатоном (15 минут)
1. В Claude Code: `/reload-plugins`, затем `/codex:setup` (должен показать, что Codex готов). Не включать `--enable-review-gate`.
2. Тест связки на любом мусорном репо: `/codex:rescue --background напиши hello.txt`, `/codex:status`, `/codex:result`; `/codex:adversarial-review --background`. Если на Windows что-то не работает — запасной вариант: `codex exec "<задача>"` во втором терминале (проверено, работает).
3. Тест скилла: открыть новую сессию, ввести `/hack-start`, убедиться, что скилл виден.
4. Заранее создать аккаунты/ключи: Vercel (или другой деплой), Supabase, ключ Anthropic, GitHub-репо для команды; `gh auth status`.
5. Заранее решить, кто в команде за что (BRIEF.md → Team). Проверить зарядку, зарядки, Wi-Fi-хотспот.
6. Спать. Не жечь лимит Claude до старта: 5-часовое окно считается от первого запроса (по сторонним источникам).

## Утро
1. Перед стартом: `cp -r hackathon-kit/template <папка-проекта>; cd <папка>; git init`.
2. `/hack-start`: сначала спрашивает реальный старт, дедлайн, формат питча, команду; считает расписание и согласует его с тобой. Затем бриф, идеи, выбор идеи тобой.
3. `/hack-spec`: спека, стек (2 варианта, выбираешь ты), задачи, hello-world.
4. `/hack-build`: перед каждой волной спрашивает «ок?», чекпойнты с вопросом что резать, FEATURE FREEZE.
5. `/hack-verify`: проверка, список проблем, ты решаешь что чинить.
6. `/hack-demo`: питч, Q&A, страховка, README.
7. `/hack-freeze`: сабмит нажимаешь ты.

Расписание считается пропорциями от (дедлайн − старт): спека 15%, деплой 7%, сборка 43%, полировка 13%, питч 12%, сабмит и буфер 10%. Пример 11:00–16:00: freeze ~14:15. Во всех скиллах агент спрашивает и согласует, а не решает сам.

## Разделение труда
| Кто | Что |
|---|---|
| Claude Code | оркестрация, спека, UI/фронт, интеграция, неоднозначное, питч |
| Codex | чётко заданный бэкенд/API/данные/тесты; adversarial-review кода Claude |
| Claude-сабагент `reviewer` | ревью кода Codex |
| Claude-сабагент `demo-qa` | прогон демо на живом URL как судья |
| Люди | выбор идеи, текст питча, вкус, нажатие «Submit» |

## Что НЕ проверялось
- `/codex:*` команды внутри Claude Code на Windows (плагин установлен, в сессии не запускал).
- Работа скиллов `/hack-*` в живой сессии (файлы на месте, формат как у твоих существующих скиллов).
- Лимиты Codex на твоей подписке; детали 5-часового окна Claude — из сторонних источников.
- Часть исследования: статья Medium (403), DeepWiki (429) не прочитаны; Reddit/YouTube не охвачены (поиск их не выдал).

## Источники, на чём построено
- hackathon-playbook (фазы, kill-test, «фича вне видео не существует»): https://github.com/SidTheKid-dotcom/hackathon-playbook
- Codex-плагин для Claude Code (команды, review gate): https://github.com/openai/codex-plugin-cc , https://www.datanovia.com/blog/codex-inside-claude-code.html
- Победители/практики: https://www.claude.com/blog/meet-the-winners-of-built-with-opus-4-7-claude-code-hackathon , https://inbarshirizly.substack.com/p/coming-soon (6-часовой хакатон, 2-е место: параллельные сессии, один владелец на файл, AGENTS.md)
- Everything Claude Code (хуки/правила/MCP): https://cdn.jsdelivr.net/gh/affaan-m/ECC@main/the-shortform-guide.md
- Claude vs Codex разделение: https://dev.to/sebastian_chedal/claude-code-and-codex-together-driverworker-orchestration-in-production-20ml
  (большинство — блоги самих авторов, доказательства слабые.)
