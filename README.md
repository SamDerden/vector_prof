# Вектор

**Интеллектуальный региональный навигатор профориентационных возможностей школьников Свердловской области.**

От интересов — к профессиональным гипотезам, от гипотез — к проверяемым действиям и индивидуальному образовательному маршруту.

![Фирменная иллюстрация Вектора](public/assets/hero-clean.png)

**[Открыть Вектор из России без VPN](https://vector-production-app.up.railway.app/)** · [Основной сайт](https://vector-app.up.railway.app/) · [Как работает Вектор](https://vector-production-app.up.railway.app/how-it-works) · [О проекте](https://vector-production-app.up.railway.app/about)

[Документация](docs/README.md) · [Архитектура](docs/architecture-handover.md) · [API](backend/docs/API.md) · [Дизайн-система](docs/frontend/design-system.md) · [GitHub Actions](https://github.com/SamDerden/vector_prof/actions)

Актуализация 15.12.2026. Исходный срез [74e783f](https://github.com/SamDerden/vector_prof/commit/74e783f6f9b30d0e6de94f75c24550582c8c8972); десять завершённых успешных push-workflow на этом SHA. Это не сертификат полной production-приёмки.

## Навигация

[Попробовать](#попробовать-вектор) · [Продукт](#продукт) · [Сценарии](#пользовательские-сценарии) · [Архитектура](#архитектура) · [AI](#искусственный-интеллект) · [Мастерская](#мастерская-профессий) · [Данные](#данные-и-аналитика) · [Документы](#документация) · [Запуск](#быстрый-старт) · [Приёмка](#проверки-и-статус) · [Команда](#команда-и-развитие)

## Попробовать Вектор

| Точка входа | Адрес | Размещение и назначение |
| --- | --- | --- |
| Для России без VPN | [vector-production-app.up.railway.app](https://vector-production-app.up.railway.app/) | Альтернативный домен nginx-сервиса; доступность без VPN подтверждена владельцем 15.12 |
| Основная | [vector-app.up.railway.app](https://vector-app.up.railway.app/) | Frontend, Railway Amsterdam (ams) |
| Панель команды | [Railway production](https://railway.com/project/bf64a566-9e8c-4e05-8181-17f635d3084c) | Требуется доступ к проекту |

Railway на дату сверки показывает все шесть сервисов в регионе ams, в том числе nginx. Сингапур не подтверждён; альтернативный домен не является доказательством независимого регионального контура. В инвентаре один Backend, Worker, OOD и PostgreSQL. HTTP-проверка извне в ходе документационной сверки недоступна, поэтому доступность из всех российских сетей не гарантируется. [Развёртывание](backend/RAILWAY_DEPLOY.md).

## Продукт

Вектор связывает результаты профориентационной диагностики с региональными образовательными возможностями. Вместо единственного «правильного» выбора профессии система предлагает объяснимые гипотезы, знакомство с профессиями, практику, обучение и сохранение выбранных действий. Для младших школьников приоритетом остаются интересы и безопасные занятия. Для старших — самостоятельное исследование профессий и образовательных траекторий. Импорт «Билет в будущее» позволяет повторно использовать результаты диагностики; федеральный обмен требует отдельного согласования.

### Карта возможностей

| Раздел | Как открыть / возраст | Описание и контракт |
| --- | --- | --- |
| Главная | [Открыть](https://vector-production-app.up.railway.app/) | Выбор класса и способа старта |
| Как работает | [Открыть](https://vector-production-app.up.railway.app/how-it-works) | Карта пути и пояснения |
| О проекте | [Открыть](https://vector-production-app.up.railway.app/about) | Архитектура, данные, команда и исследования |
| Диагностика | Главная → класс → анкета | [SA-01/02](docs/system-analysis/SA-01-02-v1.1.md) |
| Демо | Главная → демо | 15 синтетических профилей, [интерфейс](docs/frontend/README.md) |
| Импорт БвБ | Главная → PDF, 6–11 | [Контракт импорта](docs/BVB_IMPORT_REVIEW.md) |
| Уточнения и профиль | После диагностики, по сценарию | Шесть уточнений, возрастная интерпретация |
| Гипотезы | Результат, 6–11 | Цель 3 основных + 2 альтернативных при достаточных основаниях |
| Исследование профессии и каталог | Гипотезы → карточка, 6–11 | Связанные навыки и возможности; [каталог](backend/data/export/navigator.json) |
| Профпробы, кружки, курсы | Профессия → возможности; младшим — занятия | [Интерфейс](docs/frontend/README.md) |
| Колледжи, вузы, программы | Профессия → возможности, 9–11 | Фильтры и переходы по организациям |
| Самостоятельные задания | Профессия / маршрут, согласно возрасту | [AN-05](docs/source/an05/iteration-5.1/README.md) |
| Мастерская | Профессия, 6–11 при действующем допуске | [SA-03](docs/system-analysis/SA-03-v1.0.md), [условия показа](docs/WORKSHOP-SHOWCASE-2026-12-15.md) |
| Единый маршрут | Из возможностей / профиля | [SA-04](docs/system-analysis/SA-04-v1.0.md): действия, прогресс и возврат |
| Сохранение и восстановление | Вернуться в том же браузере или аккаунте | [Контракты API](docs/API_ROUTE_INVENTORY.md) |
| PDF и отправка | Маршрут → отчёт | [SA-05](docs/system-analysis/SA-05-v1.0.md); доставка требует отдельного подтверждения |
| Личный кабинет | [/account](https://vector-production-app.up.railway.app/account) | Вход, восстановление и данные аккаунта |
| Обратная связь | Маршрут / результат | Оценка и рефлексия; [приёмка](docs/release-2026-12-01/PM-ACCEPTANCE.md) |

Таблица описывает реализацию и предусмотренные переходы, а не утверждает успешную живую приёмку каждого сценария.

## Пользовательские сценарии

| Классы / вход | Путь |
| --- | --- |
| 1–4 | Временная анкета младшей группы, уточнения, интересы, занятия, дневник / маршрут; без профессий |
| 5 | Интерфейс выделяет пятый класс, но конфигурация пока использует ту же временную форму 1–5; отдельная утверждённая анкета не подтверждена |
| 6–8 | Анкета класса, трек и уточнения → краткие гипотезы → профессии, пробы и кружки; без зарплат и профессиональных программ |
| 9–11 | Анкета класса, трек и уточнения → гипотезы → профессии, пробы, колледжи, вузы и программы → маршрут |
| PDF БвБ | 6–11: импорт, подтверждение класса при необходимости, уточнения; при недостатке данных — обычная анкета |
| Демо | Синтетический профиль → уточнения и возрастной сценарий |
| Гость / аккаунт | Гость сохраняет контекст сессии; аккаунт объединяет привязанные диагностики и маршрут при соблюдении владения |

[Возрастная политика](backend/config/age_policy.json) · [Конфигурация анкет](backend/config/questionnaire_by_grade.json) · [Сценарии интерфейса](docs/frontend/README.md).

~~~mermaid
flowchart TD
 A["Анкета / демо / импорт"] --> B["Профиль и уточнения"]
 B --> C["Возрастная обработка"]
 C -->|1–5| D["Интересы и занятия"]
 C -->|6–11| E["Гипотезы"]
 E <--> F["Исследование профессии"]
 F <--> G["Пробы, кружки, программы по возрасту"]
 F <--> H["Мастерская при допуске"]
 F <--> I["Самостоятельные задания"]
 D --> J["Единый маршрут"]
 G --> J
 I --> J
 J <--> F
 J --> K["Прогресс, PDF, обратная связь"]
~~~

## Архитектура

Frontend и Backend — отдельные Next.js 15.5.29 приложения, React 19 и TypeScript 5.9 (диапазоны в package.json). PostgreSQL 18.7 — сессии, диагностики, очередь, рекомендации, маршрут. Generation Worker обрабатывает задачи отдельно от HTTP. OOD — отдельный Python-сервис, его режим определяется политикой. PDF формируется серверной логикой с pdf-lib, SMTP обслуживает аккаунт и отчёт. Каталог и семантический индекс — версионированные данные. GitHub Actions проверяет контракты, сборку, регрессии, браузер и переносимость; Docker Compose описывает независимое окружение.

[Шесть архитектурных и sequence-диаграмм](docs/architecture-handover.md) · [Frontend](docs/frontend/README.md) · [Backend](backend/README.md) · [API](backend/docs/API.md) · [Compose](compose.yml) · [Frontend package](package.json) · [Backend package](backend/package.json).

## Искусственный интеллект

Профиль формируется из диагностических ответов и уточнений. Поисковые запросы сопоставляются с индексом EmbeddingsGigaR; метаданные связывают кандидатов с каталогом. Ranking, возрастные ограничения и доступные факты ограничивают контекст GigaChat-3-Lightning. Структурированный результат проверяется перед сохранением. При недоступности embeddings предусмотрен lexical fallback; retrieval-only и полноценная генерация различаются. Некорректный результат не должен маскироваться успешной генерацией: предусмотрены проверка, обработка ошибки и допустимый резерв. Не синтезируем отсутствующие психометрические показатели: RIASEC профессии не эквивалентен измеренному профилю ребёнка.

Gateway использует базовый URL https://litellmru.ds-hub-cf.ru без /v1, endpoint формирует клиент. Ключ — только серверный секрет. Compose задаёт 20 активных и 180 ожидающих заданий по умолчанию; это конфигурация, не доказательство production-ёмкости. Исторический дедлайн LLM 60 с; действующие runtime-параметры сверяются с оператором. Worker, rate limits, дневной бюджет и оценка ожидания контролируют расход и отказ при перегрузке.

[Интеграция AI](docs/ai_integration.md) · [Пайплайн](backend/lib/sofi-pipeline.ts) · [Промпты](backend/prompts/) · [Покрытие индекса](backend/docs/semantic-index-coverage.md) · [Аудит гипотез](backend/docs/hypothesis-quality-audit.md) · [Повторные эксперименты](backend/docs/hypothesis-quality-followup.md) · [Переменные](docs/deployment-variables.md) · [Расходы](docs/COST_OPTIMIZATION.md).

## Мастерская профессий

![Как работает мастерская — проектная схема](public/assets/howitworks/AA7F3383-44D0-4A5D-BD57-CFDFEF19F9C5.png)

Вопрос относится к выбранной профессии. Backend проверяет владение сессией, возраст, допустимость темы и квоты; RAG ограничивает контекст проверенными фактами каталога. GigaChat формирует ответ, Answer Guard проверяет его до выдачи. История сохраняется по владельцу и профессии; при обновлении вопрос не отправляется повторно. При блокировке безопасности не подменяем отказ выдуманным ответом. Внешний поиск требует отдельного допуска.

Документированный режим showcase: пять вопросов на профессию, пять профессий на сессию, демопрофили с 6 класса, дополнительные аккаунтные и суточные ограничения. Это не подтверждение текущих runtime-флагов. Владелец подтвердил бюджет и согласование безопасного подмножества AN-04; точный опубликованный состав и публичная приёмка не подтверждены этой сверкой. Исходный манифест AN-04 остаётся не разрешённым целиком к школьной выдаче.

[SA-03](docs/system-analysis/SA-03-v1.0.md) · [Showcase](docs/WORKSHOP-SHOWCASE-2026-12-15.md) · [Допуск владельца](docs/WORKSHOP-OWNER-APPROVAL-2026-12-15.md) · [Матрица live-handler](docs/WORKSHOP-LIVE-ACCEPTANCE-2026-12-15.md) · [AN-04](docs/source/an04/manifest.json) · [OOD gates](docs/ood-release-gates.md).

<details>
<summary>OOD: исследования и ограничения</summary>

Исторический базовый синтетический эксперимент: 50 000 примеров; mixed — 100 000 (50 000 внешних текстов со слабыми метками). Это не данные школьников и не независимая экспертная разметка. Исторические результаты base → candidate: macro-F1 0,950 → 0,969, recall OOD 86,0% → 90,7%, hard OOD 18,9% → 46,4%, false rejection 0% в указанном тесте. Сравнение ретроспективное; экспериментальные модели не считаются принятыми для enforce. Независимая разметка, challenge test и допуск остаются отдельными этапами.

[OOD README](ml/ood/README.md) · [Mixed manifest](ml/ood/research/mixed/manifest.json) · [Hard OOD](ml/ood/research/results/hard-ood.json) · [Context v3](ml/ood/research/CONTEXT_V3_EXPERIMENT.md) · [Balanced v4](ml/ood/research/BALANCED_V4.md) · [Release evidence](ml/ood/research/release_evidence.md).

</details>

## Данные и аналитика

| Показатель | Срез / количество | Источник и ограничение |
| --- | ---: | --- |
| Профессии | 152 | JSON Freeze |
| Отрасли | 16 | JSON Freeze |
| Навыки | 193 | JSON Freeze |
| Связи профессия–навык | 677 | Датированный отчёт индекса, 588 допущено в текст поиска |
| Организации | 151 | JSON Freeze |
| Программы | 337 | JSON Freeze |
| Профпробы / активности | 184 | JSON Freeze; не гарантия регистрации |
| Кружки и курсы | Не выделены отдельным счётчиком в экспорте | Категории возможностей |
| Самостоятельные задания | 42 | JSON Freeze |
| AN-05 расширение | 152 (42 + 110) | Кандидат, publication_allowed=false |
| Демопрофили | 15 | Релизная документация |
| AN-04 | 2 834 факта, 760 стартовых ответов | Манифест внутреннего пакета |
| OOD | 50 000 / 100 000 | Исторические базовый / mixed наборы, не суммировать |
| Индекс | 168 × 2560 | 152 профессии + 16 отраслей, отчёт от 27.11 |

Числа JSON проверены чтением массива из исходника на 74e783f. Это не прямой подсчёт production PostgreSQL; актуальную рабочую БД сверяют отдельно. [Freeze](backend/data/export/navigator.json) · [AN-05 manifest](docs/source/an05/iteration-5.1/manifest.json) · [AN-04 manifest](docs/source/an04/manifest.json) · [Методология](docs/methodology.xlsx).

## Документация

**[Полный каталог документов и артефактов](docs/README.md)** — 145 существующих файлов, сгруппированных по назначению.

| Направление | Быстрые ссылки |
| --- | --- |
| Системный анализ | [SA-01/02](docs/system-analysis/SA-01-02-v1.1.md) · [SA-03](docs/system-analysis/SA-03-v1.0.md) · [SA-04](docs/system-analysis/SA-04-v1.0.md) · [SA-05](docs/system-analysis/SA-05-v1.0.md) · [SA-06/07 draft](docs/system-analysis/SA-06-07-draft.md) |
| Аналитика | [AN-04](docs/source/an04/) · [AN-05](docs/source/an05/) · [AN-06](docs/AN-06-profession-images.md) |
| Архитектура и API | [Схемы](docs/architecture-handover.md) · [API inventory](docs/API_ROUTE_INVENTORY.md) · [Backend](backend/README.md) |
| AI/ML | [Интеграция](docs/ai_integration.md) · [Исследования](backend/docs/) · [OOD](ml/ood/) |
| UX/UI | [Интерфейс](docs/frontend/README.md) · [Дизайн](docs/frontend/design-system.md) · [Иллюстрации](docs/frontend/illustrations.md) |
| QA и безопасность | [Нагрузочный план](backend/docs/LOAD_TEST_PLAN.md) · [Приёмка](docs/release-preflight.md) · [OOD gates](docs/ood-release-gates.md) |
| DevOps | [Deploy](backend/docs/DEPLOY.md) · [Migration](docs/MIGRATION.md) · [Disaster Recovery](docs/DISASTER_RECOVERY.md) · [Переменные](docs/deployment-variables.md) |
| Управление | [Релизный контроль](docs/PRODUCTION-RELEASE-CONTROL-2026-12-15.md) · [Пилот](docs/release-2026-11-30/PILOT.md) · [Исторический README](https://github.com/SamDerden/vector_prof/blob/74e783f6f9b30d0e6de94f75c24550582c8c8972/README.md) |

## Быстрый старт

Node.js 22+, npm, Docker Compose ≥2.24, отдельная локальная PostgreSQL. Для Docker задайте защищённый env-файл вне Git: POSTGRES_PASSWORD в URI-safe формате, SESSION_PROOF_SECRET, ASSISTANT_OOD_TOKEN, разрешённые параметры шлюза и SMTP. Не используйте production DATABASE_URL.

~~~bash
git clone https://github.com/SamDerden/vector_prof.git
cd vector_prof
# VECTOR_ENV_FILE — путь к подготовленному защищённому env-файлу
docker compose --env-file "$VECTOR_ENV_FILE" up -d --build
docker compose --env-file "$VECTOR_ENV_FILE" ps
~~~

Compose поднимает PostgreSQL, одноразовую миграцию, OOD, Backend, Worker и Frontend. Для новой лабораторной БД требуется отдельное наполнение Freeze согласно [Deploy](backend/docs/DEPLOY.md). Frontend доступен на localhost:3001, health — /api/health. Для ручного запуска после настройки локальной БД:

~~~bash
cd backend
cp .env.example .env.local
npm ci
npm run db:migrate
npm run db:seed
npm run dev
# в отдельном терминале backend/
npm run worker:generation
# в отдельном терминале из корня
npm ci
npm run dev
~~~

Frontend использует BACKEND_INTERNAL_URL, Backend слушает 3000. OOD запускайте через Compose согласно [DEPLOY](backend/docs/DEPLOY.md); рабочий шлюз требует разрешённых ключей. Для тестов: в корне npm run typecheck, npm run build, npm run test:e2e; в backend npm run typecheck, npm run lint, npm test, npm run test:pm, npm run build. Интеграционные тесты — только в изолированной среде. При ошибках проверьте health, состояние миграций, логи Worker, доступность Gateway, правильный URL без /v1 и действующие флаги; не обходите возрастную политику и guard.

### Структура репозитория

| Путь | Назначение |
| --- | --- |
| app/, lib/, public/ | Frontend, состояние, фирменные материалы |
| backend/app/api/ | API |
| backend/lib/ | Бизнес-логика, AI и интеграции |
| backend/config/, backend/prompts/ | Политики и промпты |
| backend/data/, backend/migrations/ | Каталог и SQL |
| ml/ood/ | Исследования и OOD-сервис |
| backend/tests/, tests/ | Автоматические проверки |
| docs/, backend/docs/ | Документация |
| .github/workflows/, infrastructure/, .railway/ | CI/CD, переносимость и IaC |

[Логотип в исходном компоненте](app/VectorLogo.tsx) · [Фирменные материалы](public/assets/howitworks/) · [Исторические макеты](docs/source/design-archive/screens/).

## Проверки и статус

| Контур | Доказательство / ограничение |
| --- | --- |
| GitHub | На исходном SHA 74e783f нет открытых PR до документационной ветки; 10 успешных push workflow |
| Railway | Frontend, Backend, Worker, OOD, PostgreSQL и nginx: последнее развёртывание SUCCESS, регион ams; метаданные последних успешных деплоев всех четырёх приложений (Frontend, Backend, Worker, OOD) совпадают с исходным SHA 74e783f6f9b30d0e6de94f75c24550582c8c8972; HTTP не подтверждён в этой сверке |
| Мастерская | В исторической матрице 11/15 ожидаемых исходов, все 25 provider calls HTTP 200; это не подтверждает 15/15 или публичный GO |
| SMTP / PDF | Контракты и изолированные тесты существуют; фактическое получение письма и полный сквозной прогон текущей версии не проверены |
| Нагрузка | Цель 500 одновременных пользователей; исторический read-only тест 2 000 запросов HTTP 200, p95 1,32 с; не нагрузка живой LLM |
| Школьный пилот | Владелец сообщил о согласовании безопасности и пилота; дата фактического старта и полный технический GO не установлены |
| Защита | Запланирована 15.12; итог комиссии не подтверждён документом |

### CI на исходном SHA

| Проверка | Результат |
| --- | --- |
| Frontend | [success](https://github.com/SamDerden/vector_prof/actions/runs/49563031792) |
| Backend | [success](https://github.com/SamDerden/vector_prof/actions/runs/49563032109) |
| Backend regression | [success](https://github.com/SamDerden/vector_prof/actions/runs/49563031762) |
| E2E account + journey | [success](https://github.com/SamDerden/vector_prof/actions/runs/49563031969) |
| PostgreSQL isolated | [success](https://github.com/SamDerden/vector_prof/actions/runs/49563031812) |
| Portability | [success](https://github.com/SamDerden/vector_prof/actions/runs/49563031781) |
| Navigation smoke | [success](https://github.com/SamDerden/vector_prof/actions/runs/49563032091) |
| Responsive smoke | [success](https://github.com/SamDerden/vector_prof/actions/runs/49563031824) |
| Public design | [success](https://github.com/SamDerden/vector_prof/actions/runs/49563031898) |
| Gateway URL contract | [success](https://github.com/SamDerden/vector_prof/actions/runs/49563031963) |

Railway deployment IDs от 15.12.2026: Frontend bfc32512-4451-43d9-9753-2a022e065cfc, Backend 9324d8a2-1bfe-4397-b908-a4a5dad0a093, Worker aa8224cf-32cd-4fe3-a3f3-e6e30bcb3ddd, OOD 3b6ba36c-9cfb-4bbe-a609-60170d4e51aa. Backend следует main с checkSuites=false; документационный merge может запустить deployment, поэтому обязательные release gates действуют и для него.

Данные относятся к конкретному SHA и не означают, что все живые провайдерские или школьные критерии приняты. [Релизный контроль](docs/PRODUCTION-RELEASE-CONTROL-2026-12-15.md) · [Приёмка мастерской](docs/WORKSHOP-LIVE-ACCEPTANCE-2026-12-15.md).

### Надёжность и безопасность

Асинхронная очередь, идемпотентность, контроль владельца сессии, возрастные правила, серверные лимиты, восстановление маршрута, версии сохранений и проверка ответов снижают риск ошибок. Секреты хранятся вне Git, данные несовершеннолетних требуют согласованного доступа, сроков хранения и удаления. Отдельные проверяемые условия — независимая OOD-оценка, prompt-injection / Answer Guard, фактические задержки и резервное восстановление. Не заменять рабочую БД при испытаниях. [Recovery](docs/DISASTER_RECOVERY.md) · [Migration](docs/MIGRATION.md) · [Performance](docs/performance-2026-12-01/README.md).

## Команда и развитие

Проект объединяет PM и владельца продукта, системный анализ, аналитику данных и методологию, Frontend, Backend, AI/ML и OOD, QA, эксплуатацию и кураторское сопровождение. Ответственность за критерии приведена в [релизных протоколах](docs/release-2026-11-30/README.md) и [PM acceptance](docs/release-2026-12-01/PM-ACCEPTANCE.md). Имена и внешние контакты публикуются только при подтверждённом согласии.

Следующие этапы: ограниченный школьный пилот примерно на 50 участниках, измерение качества рекомендаций и удобства маршрута, расширение утверждённого каталога и базы знаний, независимая оценка OOD, проверка 500 одновременных пользователей с реальным Gateway и масштабирование в регионе. Переносимость через Compose позволяет рассматривать другие площадки и регионы после приёмки.

Исторические отчёты сохранены в Git и [каталоге](docs/README.md). При изменениях требований, данных, архитектуры, моделей или пользовательского пути обновляйте соответствующий документ вместе с кодом.
