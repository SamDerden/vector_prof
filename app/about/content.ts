// This evidence belongs to a pinned, publicly readable candidate, not the current deployment.
const verifiedCommit = "23a436a8bd31a5cec7dcee7adbae796b3dc3a760";
const github = "https://github.com/SamDerden/vector_prof";
const source = `${github}/blob/${verifiedCommit}`;

export const demoHref = "/?demo=1&from=about";
export const demoReturnHref = "/about#user-journey";

export const evidence = {
  date: "15 декабря 2026 года",
  sha: verifiedCommit.slice(0, 7),
  commit: `${github}/commit/${verifiedCommit}`,
  review: `${github}/pull/73/checks`,
  e2e: `${github}/actions/runs/49500359241`,
  portability: `${github}/actions/runs/49506455857`,
  postgres: `${github}/actions/runs/49506455884`,
  publicCheck: `${github}/actions/runs/49108127073`,
  latestReview: `${source}/docs/PRODUCTION-RELEASE-CONTROL-2026-12-15.md`,
  backend: `${github}/actions/runs/49500359455`,
  index: `${source}/backend/docs/semantic-index-coverage.md`,
  quality: `${source}/backend/docs/hypothesis-quality-audit.md`,
  methodology: `${source}/docs/system-analysis/SA-01-02-v1.1.md`,
  design: `${source}/docs/frontend/design-system.md`,
  integration: `${source}/docs/ai_integration.md`,
  releaseControl: `${source}/docs/PRODUCTION-RELEASE-CONTROL-2026-12-15.md`,
  catalog: `${source}/backend/data/export/navigator.json`,
  diagnostics: `${source}/app/how-it-works/diagnostic-bands.ts`,
  ages: `${source}/lib/age-view.ts`,
  capacity: `${source}/docs/performance-2026-12-01/README.md`,
  report: `${source}/docs/RELEASE-BLOCKERS-2026-12-13.md`,
  architecture: `${source}/compose.yml`,
  pipeline: `${source}/backend/lib/sofi-pipeline.ts`,
  route: `${source}/backend/migrations/025_personal_route_owners.sql`,
  safety: `${source}/docs/ood-release-gates.md`,
};

export const sections = {
  purpose: "Задача проекта",
  "user-journey": "Путь школьника",
  architecture: "Архитектура",
  development: "Как мы разрабатывали",
  recommendations: "Как работает ИИ",
  data: "Каталог и маршрут",
  safety: "Мастерская и безопасность",
  testing: "Испытания и готовность",
  team: "Команда и вопросы",
};

export const questions = [
  {
    question: "Какую задачу заказчика решает сервис?",
    answer: "Школьник получает конкретные следующие шаги в регионе. Результат диагностики связан с занятиями, пробами и программами, которые можно изучить и сохранить в маршрут.",
    href: "#purpose",
    link: "Задача проекта",
  },
  {
    question: "Зачем нужна очередь и сколько пользователей поддерживает система?",
    answer: "Очередь освобождает браузер от ожидания одного длинного запроса и позволяет восстановить задачу. На стенде проверены 20 выполняемых задач и 180 ожидающих. Отдельный замер на 500 клиентах охватывал чтение API. Ёмкость рабочего шлюза и полного пользовательского сценария требует отдельного прогона.",
    href: "#testing",
    link: "Условия и результаты замеров",
  },
  {
    question: "Откуда берутся профессии и образовательные возможности?",
    answer: "Их связывает версионированный региональный каталог. У записи есть источник и место в справочнике. Кандидаты на публикацию проходят проверку отдельно от действующей версии каталога.",
    href: "#data",
    link: "Связи каталога",
  },
  {
    question: "Что происходит при недоступности ИИ?",
    answer: "Если доступен резервный режим, сервис показывает подбор по каталогу и обозначает режим работы. В мастерской при сбое сервис сообщает, что ответ недоступен, и предлагает повторить действие. Демо проходит по отдельному сценарию с учебными профилями.",
    href: "#recommendations",
    link: "Режимы рекомендаций",
  },
  {
    question: "Что сохраняется после обновления и повторного входа?",
    answer: "Можно продолжить сохранённую диагностику или генерацию. Аккаунт объединяет сохранения и прогресс из привязанных диагностик. В PDF общий план сочетается с результатами той диагностики, из которой открыт отчёт.",
    href: "#data",
    link: "Как хранится маршрут",
  },
  {
    question: "Как проверяется безопасность для школьников?",
    answer: "На стенде проверены возрастные правила, разделение данных аккаунтов и реакции мастерской на вопросы вне темы. Для применения экспериментального классификатора как обязательного фильтра требуется отдельная приёмка.",
    href: "#safety",
    link: "Что проверяет мастерская",
  },
  {
    question: "Что можно показать сейчас и когда возможен пилот?",
    answer: "Сценарий защиты доступен в изолированной сборке с синтетическими данными. Для школьного пилота и эксплуатации нужны доступная площадка и сквозные проверки рабочих интеграций.",
    href: "#testing",
    link: "Критерии готовности",
  },
];
