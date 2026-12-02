# Импорт «Билет в будущее» — V3.1

Дата: 02.12.2026. Ветка `feature/be-07-08-bvb-import`.

Рабочий контракт: `schema_version` `0.3.1`, `$id` `urn:vector:bvb:import:v3.1:2026-11-27`. Исходная JSON Schema REVIEW V2 лежит в `backend/data/contracts/bvb-import-review-v2.json` и не переписывается. Патч V3.1 — SA-01/02 v1.1.

AI-интерпретация, промпт и эталоны Софьи не заменяются. Backend передаёт ей снятые поля в форме V3.1.

## Для Димы

Загрузка — `POST /api/diagnostics/import`.

- Заголовок `X-Session-ID` (UUID). В production или при `SESSION_PROOF_ENFORCED` нужна cookie proof.
- Тело `multipart/form-data`: поле `file`, поле `grade` (целое 6–11), необязательное `gradeProvenance` = `confirmed_by_user` | `school_system`.
- Размер файла до 10 МБ, до 20 страниц. Другой MIME, пустой файл, битый PDF, PDF с паролем, скан без текстового слоя и документ не БвБ возвращают машиночитаемый `code` и понятное сообщение. OCR нет: нужен исходный PDF.
- Класс подтверждает пользователь или система. Имя файла не используется как класс. Если в профиле сессии уже записан другой класс, ответ `409 grade_conflict`. Класс 5 через PDF не принимается (`422 grade_invalid`).
- Успех `201`: `importId`, `status: "completed"`, `extractionStatus`, `profileReadiness`, `profile`.
- `extractionStatus`: `parsed` — 9 сред, 10 интересов, 8 профилей и 7 УГСН сняты; `partial` — не хватает части баллов, в том числе одного непрочитанного профиля; `failed` — нет ни сред, ни интересов.
- `profileReadiness` (V3.1): до шести ответов `needs_clarification`; после них `ready`, если блок интересов полный (даже при одном `null` в профилях обучения); `ready_limited`, если интересы неполны, но полны среды или профили; иначе `insufficient_data` / `needs_grade`.
- Повторное чтение — `GET /api/diagnostics/import/{importId}`. Чужая сессия получает `404`.
- `POST .../retry` всегда `409 source_file_expired`: PDF не хранится.
- `DELETE` удаляет только свой импорт.
- Шесть уточнений — `POST .../clarifications`, JSON `{ "answers": [...] }` из `backend/data/agent_clarification.json`. `no_constraints` у q6 допустим и в V3.1 несовместим с другими ограничениями.
- В `profile.clarification_answers` для Софьи: `{ question_id, values, custom_text }`. Живая форма `{ questionId, answer }` на входе API сохраняется.
- Запуск рекомендации — существующий `POST /api/recommendations/generate`. Если у сессии нет обычной диагностики, берётся последний импорт БвБ. До шести ответов — `409 clarifications_incomplete`. Обычная диагностика не заменяется импортом.

## Для Софьи

Импортированный профиль — объект `profile`. Источник: `source.system = bilet_v_budushchee`.

В генерацию уходят только снятые числа, ответы `bvb_*`. Шкала 1–10, similarity 0–1. Пустое значение не становится 0. RIASEC, навыки, успеваемость, диагнозы и вероятность успеха всегда `null`.

Промпты не переписывались. Адаптер не вызывает LLM.

Ограничения снятия:

- Баллы восьми профилей лежат в кружках растровой диаграммы. Неоднозначная цифра остаётся `null`.
- 10 класс: гуманитарный профиль остаётся `null` по решению Илоны. При полном блоке интересов это не блокирует `ready`.
- 8 класс: PDF и QA-03 — универсальный класс, `profile_recommendation_status = undifferentiated`. В золотом примере записано `recommended`. Парсер следует PDF, эталон не переписывается.
- Дополнительное образование 11 класса сохраняется как напечатанные названия.

`ready_limited` не достраивает RIASEC.

## Открытые вопросы

1. Статус профиля 8 класса: PDF/QA-03 `undifferentiated` против золотого `recommended` — нужна фиксация Алисы.
2. Полная пилотная приёмка AI-03 у Софьи ещё не закрыта; backend не закрывает её OOD и внешний поиск.
