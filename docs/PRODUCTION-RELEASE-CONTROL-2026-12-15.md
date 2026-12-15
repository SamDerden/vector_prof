# Production release control checkpoint — 15.12.2026

## Передача смены, 15 декабря

Владелец сделал мастерскую обязательной частью текущего релиза. [Решение владельца](WORKSHOP-RELEASE-DECISION-2026-12-15.md) заменяет прежнее исключение мастерской из показа. Исторический отчёт по b06bba4 и архив прежних тестов остаются свидетельствами своего среза.

На момент сверки [main на efacfebe](https://github.com/SamDerden/vector_prof/commit/efacfebe4834d0336e9543473cbb4d7522fdbe6f) включает PR 74–77. [PR 73](https://github.com/SamDerden/vector_prof/pull/73) перенёс эти изменения в кандидат. На публичном сайте Backend назвал efacfebe, открытие беседы по prof_050 после выбора трека вернуло HTTP 503 `assistant_policy_not_configured`. В журнале более раннего запуска 3b176ca зафиксированы выключенная функция, ограниченный доступ и отсутствие допуска проверяющего. Переменные проверяют по журналу старта каждой новой версии. SMTP обслуживает аккаунт и отчёт, прямого вызова SMTP в пути генерации реплики нет.

### Проверки кандидата

- [Стенд очереди](https://github.com/SamDerden/vector_prof/actions/runs/49474643887) на 70553ee принял 50 входов через тестовый доверенный адрес. При 20 занятых местах и 180 ожидающих проверены 500 одновременных чтений. 39 из 50 параллельных обращений в мастерскую получили 429. Вместо внешней модели использован тестовый обработчик. Для учебного заведения нужно подтвердить реальный адрес выхода, лимит и поведение повторных попыток на пилотном стенде.
- [Изолированная БД](https://github.com/SamDerden/vector_prof/actions/runs/49474643845) и [браузер](https://github.com/SamDerden/vector_prof/actions/runs/49474644150) на том же SHA проверяют синтетические данные. Для каждой следующей версии проверяют обязательные результаты по точному SHA. В зелёном workflow мастерской на PR выполняется только проверка контракта.
- В кандидат добавлена привязка формулировок к исходной анкете демопрофиля. На efacfebe из 460 ответов 12 показывали текст другого класса. Для новых собственных диагностик сервер записывает источник вопросов в существующее поле миграции 004. Старые ответы не обновляет.
- После получения утверждённых источников сверяют название, классы, идентификаторы, порядок и варианты с оригиналом. В master сохраняют исходные формы демопрофилей, добавляют версионную форму с явными `school_grades` и `provisional: false`. Проверки в `backend/tests/schemas.test.ts` и `mock-students.test.ts` выявляют пересечения и потерю источника. Пока в Git лежит временная анкета для 1–5. Отдельная политика 5 класса сохраняется.
- AN-05 нормализует только CRLF перед сравнением с эталонной SHA-256. Файлы источников и решение о публикации не менялись. В каталоге остаются 42 задания. В дополнительном материале проверяют все 152 соответствия, включая step_029. Для выдачи сверяют подписанную версию, практическую проверку и манифест.

### Показ на защите

На публичном сайте доступны стартовый экран, выбор возрастного трека и 15 демонстрационных профилей. Для пятого класса назвать анкету временной. В разделе демо проверить фильтр 9–11 классов и показать исходный профиль. До выпуска исправления не использовать для разбора подписей профили 3, 4, 7–11.

На изолированном стенде с синтетическими сессиями можно показать путь старшего класса через анкету, шесть уточнений, профиль интересов, исследование профессии, пробу, программу, маршрут и повторное открытие результата. Показать выбранное задание в маршруте после обновления. Альтернатива для младших — сферы интересов и маршрут без списка профессий. Для мобильного интерфейса использовать ширину 390 px и возвращаться к гипотезам из карточки профессии. При недоступности сайта использовать только уже подготовленный стенд и прямо обозначить его режим.

Обязательная живая часть показа остаётся не принятой. После допуска проверить в браузере три профессии, включая «Социальный работник», содержательный вопрос, уточнение и восстановление после перезагрузки. Сверить вызовы модели и проверяющего, сохранённый диалог, источники и выбранную профессию. Не представлять заготовленное демо как результат GigaChat.

## Production safeguards

- Four app services follow main. Backend source checkSuites=false; GitHub main protection read reports protected=false and the detailed admin endpoint returns 403 to the integration. No supported action has been found to set the CI gate. Do not merge while automatic rollout and mandatory release gates remain unresolved. Repository/Railway admin must enable required checks for the exact tested SHA or arrange an approved manual rollout. Check all four services and final merge SHA, not only Backend health.
- Fresh production volume backup: dc9b6757-5f66-4747-b088-bd6aa42da85c, 122 MB, observed 2026-12-15 00:11 UTC. A snapshot is NOT a restore rehearsal. Never stage or accept restore on the running PostgreSQL volume for a test. Use the existing encrypted logical backup/restore scripts within an approved isolated environment. Verify RPO/RTO and compatibility with new writes. No permission to transfer school data outside its approved environment is inferred from this report.
- The live AI test now requires explicit test and Gateway budget confirmation, a full expected Backend revision, an unchanged revision before each synthetic profile and after the batch, and saved-result verification after reload. Default diagnostics-only scope does not activate or test a blocked workshop. Full scope requires the public gates and is not sufficient alone for the complete multi-profession acceptance. Record actual Frontend, Worker and OOD deployment IDs/SHAs before and after the batch independently; the health API proves Backend revision and configuration, not Worker version or actual provider response identity.
- Do not use any existing failed live workflow rerun with a historical checkout as acceptance of a different SHA. No new live provider calls are authorized solely by the presence of a key; prior key-info HTTP 403 leaves the remaining verifier budget unconfirmed.

## Outstanding external decisions

Independent OOD issue #32, AN-04 school approval, 1–4/5 grade master questionnaire, AN-05 (including prof_127), Gateway provider budget/capacity, approved production-data recovery environment, and delivered SMTP headers from the authorized test mailbox. The owner has authorized the recipient. Never store the address or login codes in this repository. The owner's product-scope approval is already recorded; do not request it again. The technical gates remain in force. No new public feature flag, paid permanent service, or production data restore is authorized by this checkpoint.

Keep the original design and canonical production URL https://vector-app.up.railway.app/.
