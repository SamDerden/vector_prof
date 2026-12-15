# Архитектурный паспорт «Вектора»

[← README](../README.md) · [Каталог документов](README.md) · [Compose](../compose.yml) · [API](../backend/docs/API.md) · [AI integration](ai_integration.md)

Срез исходников 74e783f и конфигурации Railway от 15.12.2026. Схемы описывают логические связи, не доказывают живую приёмку.

## 1. System Context

~~~mermaid
flowchart LR
  U["Школьник"] --> V["Вектор"]
  V --> G["Корпоративный AI Gateway"]
  V --> M["SMTP"]
  C["Региональный каталог"] --> V
  U -->|PDF БвБ| V
  V -->|Профиль, гипотезы, маршрут, PDF| U
~~~

## 2. Containers

~~~mermaid
flowchart LR
  B["Браузер"] --> F["Frontend Next.js"]
  F --> A["Backend Next.js / API"]
  A --> P[("PostgreSQL")]
  A --> O["OOD / rules"]
  A --> G["AI Gateway"]
  W["Generation worker"] --> P
  W --> G
  W --> I["Freeze и индекс"]
  A --> I
  A --> S["SMTP"]
~~~

## 3. Data Flow

~~~mermaid
flowchart TD
  X["Анкета / демо / импорт"] --> Y["Возрастная политика и уточнения"]
  Y --> P["Профиль интересов"]
  P --> R["Semantic retrieval / lexical fallback"]
  C["Версионированный каталог и индекс"] --> R
  R --> H["Кандидаты, ranking, генерация и валидация"]
  H --> D["Сохранённые гипотезы"]
  D --> T["Исследование и выбранные возможности"]
  T --> M["Единый маршрут и PDF"]
~~~

## 4. Deployment

~~~mermaid
flowchart TD
  U["Пользователь"] --> D["vector-app.up.railway.app"]
  U --> Q["vector-production-app.up.railway.app"]
  subgraph AMS["Railway production · ams"]
    Q --> N["nginx proxy"]
    D --> F["Frontend"]
    N -. "альтернативная точка входа; upstream сверяется" .-> F
    F --> A["Backend"]
    A --> P[("PostgreSQL 18.7")]
    A --> O["OOD"]
    W["Worker"] --> P
  end
  A --> G["Gateway / SMTP"]
  W --> G
~~~

Railway показывает шесть сервисов в ams, включая nginx. Отдельная база данных или Singapore replica в доступном инвентаре отсутствует. Для независимого развёртывания предусмотрен Docker Compose с одноразовым migrate.

## 5. Генерация рекомендаций

~~~mermaid
sequenceDiagram
  participant U as Frontend
  participant A as API
  participant P as PostgreSQL
  participant W as Worker
  participant G as Gateway
  U->>A: Диагностика и уточнения
  A->>P: Сессия и задача
  A-->>U: Идентификатор / ожидание
  W->>P: Забрать задачу
  W->>G: EmbeddingsGigaR при доступности
  W->>W: Retrieval, ranking, возрастные ограничения
  W->>G: GigaChat при разрешённом режиме
  W->>W: Проверка результата или допустимый fallback
  W->>P: Результат и состояние
  U->>A: Проверка статуса / восстановление
  A-->>U: Сохранённый результат
~~~

## 6. Мастерская

~~~mermaid
sequenceDiagram
  participant U as Школьник
  participant A as Backend
  participant O as OOD / rules
  participant K as Каталог
  participant G as Gateway
  participant P as PostgreSQL
  U->>A: Вопрос по профессии
  A->>A: Владение, возраст, scope, квота
  A->>O: Проверка темы по политике
  A->>K: Разрешённый контекст
  A->>G: Генерация при допуске
  A->>G: Answer Guard при требуемом режиме
  alt Ответ прошёл проверки
    A->>P: Сохранить историю
    A-->>U: Ответ, источник, остаток
  else Запрос или ответ отклонён
    A-->>U: Безопасный отказ / разрешённый резерв
  end
~~~

[Условия мастерской](WORKSHOP-SHOWCASE-2026-12-15.md) · [Независимые OOD gates](ood-release-gates.md) · [Зафиксированные живые проверки](WORKSHOP-LIVE-ACCEPTANCE-2026-12-15.md).
