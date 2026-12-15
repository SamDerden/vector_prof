# Документация «Вектора»

[← Главная проекта](../README.md) · [Архитектурные схемы](architecture-handover.md)

Инвентаризация дерева Git на 15.12.2026: [74e783f](https://github.com/SamDerden/vector_prof/commit/74e783f6f9b30d0e6de94f75c24550582c8c8972). Ниже 145 существующих файлов документации, источников и исследовательских артефактов. Названия взяты из путей Git; статус является навигационной классификацией, а не новым решением о приёмке. Даты в именах означают дату среза. При конфликте используйте утверждённые спецификации, более поздние решения и точный SHA реализации; исторический отчёт не является текущим статусом.

Быстрые входы: [SA-01/02 v1.1](system-analysis/SA-01-02-v1.1.md) · [Frontend](frontend/README.md) · [Backend](../backend/README.md) · [API](../backend/docs/API.md) · [AI](ai_integration.md) · [OOD](../ml/ood/README.md) · [Deploy](../backend/docs/DEPLOY.md) · [Релизный контроль](PRODUCTION-RELEASE-CONTROL-2026-12-15.md).

## Продукт, архитектура и API

| Документ / артефакт | Назначение | Статус |
| --- | --- | --- |
| [ACCOUNT_FRONTEND_RU.md](../ACCOUNT_FRONTEND_RU.md) | Техническое или проектное описание | Справочный документ; сверять с кодом |
| [INTEGRATION_STATUS.md](../INTEGRATION_STATUS.md) | Техническое или проектное описание | Справочный документ; сверять с кодом |
| [V6_CHANGELOG_RU.md](../V6_CHANGELOG_RU.md) | Техническое или проектное описание | Справочный документ; сверять с кодом |
| [backend/README.md](../backend/README.md) | Вход в раздел | Справочный документ; сверять с кодом |
| [backend/docs/API.md](../backend/docs/API.md) | Техническое или проектное описание | Справочный документ; сверять с кодом |
| [backend/docs/BACKEND_HANDOFF.md](../backend/docs/BACKEND_HANDOFF.md) | Релиз, решения и передача | Справочный документ; сверять с кодом |
| [backend/docs/FRONTEND_API_ADDITIONS.md](../backend/docs/FRONTEND_API_ADDITIONS.md) | Техническое или проектное описание | Справочный документ; сверять с кодом |
| [backend/docs/FRONTEND_HANDOFF.md](../backend/docs/FRONTEND_HANDOFF.md) | Релиз, решения и передача | Справочный документ; сверять с кодом |
| [backend/docs/LOGIN_CODE_API.md](../backend/docs/LOGIN_CODE_API.md) | Техническое или проектное описание | Справочный документ; сверять с кодом |
| [backend/prompts/common/1.0.2.md](../backend/prompts/common/1.0.2.md) | Техническое или проектное описание | Справочный документ; сверять с кодом |
| [backend/prompts/common/1.0.3.md](../backend/prompts/common/1.0.3.md) | Техническое или проектное описание | Справочный документ; сверять с кодом |
| [backend/prompts/nav-1-4/1.0.11.md](../backend/prompts/nav-1-4/1.0.11.md) | Техническое или проектное описание | Справочный документ; сверять с кодом |
| [backend/prompts/nav-1-4/1.0.12.md](../backend/prompts/nav-1-4/1.0.12.md) | Техническое или проектное описание | Справочный документ; сверять с кодом |
| [backend/prompts/nav-1-4/1.0.13.md](../backend/prompts/nav-1-4/1.0.13.md) | Техническое или проектное описание | Справочный документ; сверять с кодом |
| [backend/prompts/nav-1-4/1.0.2.md](../backend/prompts/nav-1-4/1.0.2.md) | Техническое или проектное описание | Справочный документ; сверять с кодом |
| [backend/prompts/nav-5-8/1.0.2.md](../backend/prompts/nav-5-8/1.0.2.md) | Техническое или проектное описание | Справочный документ; сверять с кодом |
| [backend/prompts/nav-5-8/1.0.3.md](../backend/prompts/nav-5-8/1.0.3.md) | Техническое или проектное описание | Справочный документ; сверять с кодом |
| [backend/prompts/nav-5-8/1.0.5.md](../backend/prompts/nav-5-8/1.0.5.md) | Техническое или проектное описание | Справочный документ; сверять с кодом |
| [backend/prompts/nav-5-8/1.0.6.md](../backend/prompts/nav-5-8/1.0.6.md) | Техническое или проектное описание | Справочный документ; сверять с кодом |
| [backend/prompts/nav-9-11/1.0.2.md](../backend/prompts/nav-9-11/1.0.2.md) | Техническое или проектное описание | Справочный документ; сверять с кодом |
| [backend/prompts/nav-9-11/1.0.3.md](../backend/prompts/nav-9-11/1.0.3.md) | Техническое или проектное описание | Справочный документ; сверять с кодом |
| [backend/prompts/nav-9-11/1.0.5.md](../backend/prompts/nav-9-11/1.0.5.md) | Техническое или проектное описание | Справочный документ; сверять с кодом |
| [backend/prompts/nav-9-11/1.0.6.md](../backend/prompts/nav-9-11/1.0.6.md) | Техническое или проектное описание | Справочный документ; сверять с кодом |
| [docs/API_ROUTE_INVENTORY.md](API_ROUTE_INVENTORY.md) | Техническое или проектное описание | Справочный документ; сверять с кодом |
| [docs/BVB_IMPORT_REVIEW.md](BVB_IMPORT_REVIEW.md) | Проверки, ограничения и доказательства | Справочный документ; сверять с кодом |

## Системный анализ

| Документ / артефакт | Назначение | Статус |
| --- | --- | --- |
| [docs/system-analysis/SA-01-02-v1.0.md](system-analysis/SA-01-02-v1.0.md) | Системная спецификация | Справочный документ; сверять с кодом |
| [docs/system-analysis/SA-01-02-v1.1.md](system-analysis/SA-01-02-v1.1.md) | Системная спецификация | Справочный документ; сверять с кодом |
| [docs/system-analysis/SA-03-v1.0.md](system-analysis/SA-03-v1.0.md) | Системная спецификация | Справочный документ; сверять с кодом |
| [docs/system-analysis/SA-04-v1.0.md](system-analysis/SA-04-v1.0.md) | Системная спецификация | Справочный документ; сверять с кодом |
| [docs/system-analysis/SA-05-v1.0.md](system-analysis/SA-05-v1.0.md) | Системная спецификация | Справочный документ; сверять с кодом |
| [docs/system-analysis/SA-06-07-draft.md](system-analysis/SA-06-07-draft.md) | Системная спецификация | Черновик / кандидат |

## Аналитика и исходные данные

| Документ / артефакт | Назначение | Статус |
| --- | --- | --- |
| [backend/data/source/navigator_master.xlsx](../backend/data/source/navigator_master.xlsx) | Исходный набор / пакет | Источник / артефакт |
| [backend/data/Навигатор ЕКБ v1.xlsx](../backend/data/%D0%9D%D0%B0%D0%B2%D0%B8%D0%B3%D0%B0%D1%82%D0%BE%D1%80%20%D0%95%D0%9A%D0%91%20v1.xlsx) | Исходный набор / пакет | Источник / артефакт |
| [backend/data/Навигатор Екб v3.xlsx](../backend/data/%D0%9D%D0%B0%D0%B2%D0%B8%D0%B3%D0%B0%D1%82%D0%BE%D1%80%20%D0%95%D0%BA%D0%B1%20v3.xlsx) | Исходный набор / пакет | Источник / артефакт |
| [docs/AN-06-profession-images.md](AN-06-profession-images.md) | Техническое или проектное описание | Справочный документ; сверять с кодом |
| [docs/data_changelog.xlsx](data_changelog.xlsx) | Исходный набор / пакет | Источник / артефакт |
| [docs/methodology.xlsx](methodology.xlsx) | Исходный набор / пакет | Источник / артефакт |
| [docs/source/an04/an04-v7-originals.zip](source/an04/an04-v7-originals.zip) | Исходный набор / пакет | Источник / артефакт |
| [docs/source/an04/manifest.json](source/an04/manifest.json) | Версия, происхождение и состав | Источник / артефакт |
| [docs/source/an05/an05-v16-candidate.zip](source/an05/an05-v16-candidate.zip) | Исходный набор / пакет | Черновик / кандидат |
| [docs/source/an05/archive/README.md](source/an05/archive/README.md) | Вход в раздел | Исторический срез |
| [docs/source/an05/archive/pr-20-navigator-master.xlsx](source/an05/archive/pr-20-navigator-master.xlsx) | Исходный набор / пакет | Исторический срез |
| [docs/source/an05/iteration-5.1/README.md](source/an05/iteration-5.1/README.md) | Вход в раздел | Черновик / кандидат |
| [docs/source/an05/iteration-5.1/candidate-overlay.json](source/an05/iteration-5.1/candidate-overlay.json) | Машиночитаемые результаты или данные | Черновик / кандидат |
| [docs/source/an05/iteration-5.1/manifest.json](source/an05/iteration-5.1/manifest.json) | Версия, происхождение и состав | Черновик / кандидат |
| [docs/source/an05/iteration-5.1/reviewed-patch.json](source/an05/iteration-5.1/reviewed-patch.json) | Машиночитаемые результаты или данные | Черновик / кандидат |
| [docs/source/an05/manifest.json](source/an05/manifest.json) | Версия, происхождение и состав | Источник / артефакт |

## AI/ML и мастерская

| Документ / артефакт | Назначение | Статус |
| --- | --- | --- |
| [backend/docs/ai-02/experiment-manifest.json](../backend/docs/ai-02/experiment-manifest.json) | Версия, происхождение и состав | Исследование / свидетельство |
| [backend/docs/ai-02/explanation-examples.md](../backend/docs/ai-02/explanation-examples.md) | Техническое или проектное описание | Исследование / свидетельство |
| [backend/docs/ai-02/followup/manifest.json](../backend/docs/ai-02/followup/manifest.json) | Версия, происхождение и состав | Исследование / свидетельство |
| [backend/docs/ai-02/legacy-mapping.json](../backend/docs/ai-02/legacy-mapping.json) | Машиночитаемые результаты или данные | Исследование / свидетельство |
| [backend/docs/ai-how-it-works.md](../backend/docs/ai-how-it-works.md) | Техническое или проектное описание | Справочный документ; сверять с кодом |
| [backend/docs/hypothesis-quality-audit.md](../backend/docs/hypothesis-quality-audit.md) | Проверки, ограничения и доказательства | Исторический срез |
| [backend/docs/hypothesis-quality-followup.md](../backend/docs/hypothesis-quality-followup.md) | Техническое или проектное описание | Исследование / свидетельство |
| [backend/docs/semantic-index-coverage.md](../backend/docs/semantic-index-coverage.md) | Техническое или проектное описание | Исследование / свидетельство |
| [docs/P0-AI-RECOVERY-2026-12-14.md](P0-AI-RECOVERY-2026-12-14.md) | Эксплуатационная инструкция | Датированный документ |
| [docs/WORKSHOP-LIVE-ACCEPTANCE-2026-12-15.md](WORKSHOP-LIVE-ACCEPTANCE-2026-12-15.md) | Проверки, ограничения и доказательства | Исследование / свидетельство |
| [docs/WORKSHOP-OWNER-APPROVAL-2026-12-15.md](WORKSHOP-OWNER-APPROVAL-2026-12-15.md) | Техническое или проектное описание | Датированный документ |
| [docs/WORKSHOP-RELEASE-DECISION-2026-12-15.md](WORKSHOP-RELEASE-DECISION-2026-12-15.md) | Релиз, решения и передача | Датированный документ |
| [docs/WORKSHOP-SHOWCASE-2026-12-15.md](WORKSHOP-SHOWCASE-2026-12-15.md) | Техническое или проектное описание | Датированный документ |
| [docs/ai_integration.md](ai_integration.md) | Техническое или проектное описание | Справочный документ; сверять с кодом |
| [docs/ood-hardening-2026-12-03.md](ood-hardening-2026-12-03.md) | Техническое или проектное описание | Исторический срез |
| [docs/ood-release-gates.md](ood-release-gates.md) | Релиз, решения и передача | Исследование / свидетельство |
| [ml/ood/DELIVERY.md](../ml/ood/DELIVERY.md) | Техническое или проектное описание | Справочный документ; сверять с кодом |
| [ml/ood/README.md](../ml/ood/README.md) | Вход в раздел | Справочный документ; сверять с кодом |
| [ml/ood/artifacts/manifest.json](../ml/ood/artifacts/manifest.json) | Версия, происхождение и состав | Источник / артефакт |
| [ml/ood/research/BALANCED_V4.md](../ml/ood/research/BALANCED_V4.md) | Техническое или проектное описание | Исследование / свидетельство |
| [ml/ood/research/CARDS.md](../ml/ood/research/CARDS.md) | Техническое или проектное описание | Исследование / свидетельство |
| [ml/ood/research/CONTEXT_V3_EXPERIMENT.md](../ml/ood/research/CONTEXT_V3_EXPERIMENT.md) | Техническое или проектное описание | Исследование / свидетельство |
| [ml/ood/research/REVIEW_GUIDE.md](../ml/ood/research/REVIEW_GUIDE.md) | Проверки, ограничения и доказательства | Исследование / свидетельство |
| [ml/ood/research/audit.json](../ml/ood/research/audit.json) | Машиночитаемые результаты или данные | Исторический срез |
| [ml/ood/research/corpus.jsonl.gz](../ml/ood/research/corpus.jsonl.gz) | Исходный набор / пакет | Исследование / свидетельство |
| [ml/ood/research/corpus.jsonl.manifest.json](../ml/ood/research/corpus.jsonl.manifest.json) | Версия, происхождение и состав | Исследование / свидетельство |
| [ml/ood/research/experiment.ipynb](../ml/ood/research/experiment.ipynb) | Воспроизводимый эксперимент | Исследование / свидетельство |
| [ml/ood/research/mixed/NOTICE.md](../ml/ood/research/mixed/NOTICE.md) | Лицензия и происхождение | Исследование / свидетельство |
| [ml/ood/research/mixed/README.md](../ml/ood/research/mixed/README.md) | Вход в раздел | Исследование / свидетельство |
| [ml/ood/research/mixed/external.jsonl.gz](../ml/ood/research/mixed/external.jsonl.gz) | Исходный набор / пакет | Исследование / свидетельство |
| [ml/ood/research/mixed/licenses/MASSIVE-NOTICE.md](../ml/ood/research/mixed/licenses/MASSIVE-NOTICE.md) | Лицензия и происхождение | Исследование / свидетельство |
| [ml/ood/research/mixed/licenses/OpenAssistant-LICENSE.txt](../ml/ood/research/mixed/licenses/OpenAssistant-LICENSE.txt) | Лицензия и происхождение | Исследование / свидетельство |
| [ml/ood/research/mixed/licenses/RuBQ-LICENSE.txt](../ml/ood/research/mixed/licenses/RuBQ-LICENSE.txt) | Лицензия и происхождение | Исследование / свидетельство |
| [ml/ood/research/mixed/manifest.json](../ml/ood/research/mixed/manifest.json) | Версия, происхождение и состав | Исследование / свидетельство |
| [ml/ood/research/mixed/results/evaluation.json](../ml/ood/research/mixed/results/evaluation.json) | Машиночитаемые результаты или данные | Исследование / свидетельство |
| [ml/ood/research/mixed/results/model.manifest.json](../ml/ood/research/mixed/results/model.manifest.json) | Версия, происхождение и состав | Исследование / свидетельство |
| [ml/ood/research/mixed/sources.json](../ml/ood/research/mixed/sources.json) | Машиночитаемые результаты или данные | Исследование / свидетельство |
| [ml/ood/research/release_evidence.md](../ml/ood/research/release_evidence.md) | Релиз, решения и передача | Исследование / свидетельство |
| [ml/ood/research/requirements.txt](../ml/ood/research/requirements.txt) | Техническое или проектное описание | Исследование / свидетельство |
| [ml/ood/research/results/acceptance.json](../ml/ood/research/results/acceptance.json) | Машиночитаемые результаты или данные | Исследование / свидетельство |
| [ml/ood/research/results/hard-ood.json](../ml/ood/research/results/hard-ood.json) | Машиночитаемые результаты или данные | Исследование / свидетельство |
| [ml/ood/research/results/http-check.json](../ml/ood/research/results/http-check.json) | Машиночитаемые результаты или данные | Исследование / свидетельство |
| [ml/ood/research/results/metrics.json](../ml/ood/research/results/metrics.json) | Машиночитаемые результаты или данные | Исследование / свидетельство |
| [ml/ood/research/results/model.manifest.json](../ml/ood/research/results/model.manifest.json) | Версия, происхождение и состав | Исследование / свидетельство |
| [ml/ood/research/results/provider.json](../ml/ood/research/results/provider.json) | Машиночитаемые результаты или данные | Исследование / свидетельство |
| [ml/ood/research/schema.json](../ml/ood/research/schema.json) | Машиночитаемые результаты или данные | Исследование / свидетельство |

## UX/UI

| Документ / артефакт | Назначение | Статус |
| --- | --- | --- |
| [ASSET_UPDATE_README_RU.md](../ASSET_UPDATE_README_RU.md) | Вход в раздел | Справочный документ; сверять с кодом |
| [docs/design-brand-restoration-2026-12-14.md](design-brand-restoration-2026-12-14.md) | Интерфейсы и визуальные материалы | Датированный документ |
| [docs/design-refinement-2026-12-06.md](design-refinement-2026-12-06.md) | Интерфейсы и визуальные материалы | Исторический срез |
| [docs/frontend-tasks-08.md](frontend-tasks-08.md) | Техническое или проектное описание | Справочный документ; сверять с кодом |
| [docs/frontend/README.md](frontend/README.md) | Вход в раздел | Справочный документ; сверять с кодом |
| [docs/frontend/design-system.md](frontend/design-system.md) | Интерфейсы и визуальные материалы | Справочный документ; сверять с кодом |
| [docs/frontend/illustrations.md](frontend/illustrations.md) | Интерфейсы и визуальные материалы | Справочный документ; сверять с кодом |

## QA и производительность

| Документ / артефакт | Назначение | Статус |
| --- | --- | --- |
| [backend/docs/BACKEND_AUDIT_DB_SESSIONS_QUEUE.md](../backend/docs/BACKEND_AUDIT_DB_SESSIONS_QUEUE.md) | Проверки, ограничения и доказательства | Исторический срез |
| [backend/docs/LOAD_TEST_PLAN.md](../backend/docs/LOAD_TEST_PLAN.md) | Проверки, ограничения и доказательства | Справочный документ; сверять с кодом |
| [docs/performance-2026-12-01/README.md](performance-2026-12-01/README.md) | Вход в раздел | Исторический срез |
| [docs/route_tests.xlsx](route_tests.xlsx) | Исходный набор / пакет | Источник / артефакт |

## DevOps и эксплуатация

| Документ / артефакт | Назначение | Статус |
| --- | --- | --- |
| [backend/RAILWAY_DEPLOY.md](../backend/RAILWAY_DEPLOY.md) | Эксплуатационная инструкция | Справочный документ; сверять с кодом |
| [backend/docs/DEPLOY.md](../backend/docs/DEPLOY.md) | Эксплуатационная инструкция | Справочный документ; сверять с кодом |
| [backend/docs/OPERATIONS_READINESS.md](../backend/docs/OPERATIONS_READINESS.md) | Техническое или проектное описание | Справочный документ; сверять с кодом |
| [docs/COST_OPTIMIZATION.md](COST_OPTIMIZATION.md) | Техническое или проектное описание | Справочный документ; сверять с кодом |
| [docs/DISASTER_RECOVERY.md](DISASTER_RECOVERY.md) | Эксплуатационная инструкция | Справочный документ; сверять с кодом |
| [docs/MIGRATION.md](MIGRATION.md) | Эксплуатационная инструкция | Справочный документ; сверять с кодом |
| [docs/VECTOR-DEPLOYMENT-READINESS.md](VECTOR-DEPLOYMENT-READINESS.md) | Эксплуатационная инструкция | Справочный документ; сверять с кодом |
| [docs/VECTOR-MIGRATION-ACCEPTANCE.md](VECTOR-MIGRATION-ACCEPTANCE.md) | Проверки, ограничения и доказательства | Справочный документ; сверять с кодом |
| [docs/VECTOR-RAILWAY-2026-12-14.md](VECTOR-RAILWAY-2026-12-14.md) | Техническое или проектное описание | Датированный документ |
| [docs/deployment-variables.md](deployment-variables.md) | Эксплуатационная инструкция | Справочный документ; сверять с кодом |
| [infrastructure/release/README-DEPLOY.md](../infrastructure/release/README-DEPLOY.md) | Вход в раздел | Справочный документ; сверять с кодом |

## Управление, приёмка и архив

| Документ / артефакт | Назначение | Статус |
| --- | --- | --- |
| [backend/docs/MVP_STATUS.md](../backend/docs/MVP_STATUS.md) | Техническое или проектное описание | Исторический срез |
| [backend/docs/SAFE_CORRECTION_PLAN.md](../backend/docs/SAFE_CORRECTION_PLAN.md) | Техническое или проектное описание | Справочный документ; сверять с кодом |
| [backend/docs/SBER_RELEASE_2026-11-11.md](../backend/docs/SBER_RELEASE_2026-11-11.md) | Релиз, решения и передача | Исторический срез |
| [docs/FINAL_AUDIT_AND_FIXES_2026-12-14.md](FINAL_AUDIT_AND_FIXES_2026-12-14.md) | Проверки, ограничения и доказательства | Исторический срез |
| [docs/PRODUCTION-RELEASE-CONTROL-2026-12-15.md](PRODUCTION-RELEASE-CONTROL-2026-12-15.md) | Релиз, решения и передача | Датированный документ |
| [docs/RELEASE-BLOCKERS-2026-12-12.md](RELEASE-BLOCKERS-2026-12-12.md) | Релиз, решения и передача | Исторический срез |
| [docs/RELEASE-BLOCKERS-2026-12-13.md](RELEASE-BLOCKERS-2026-12-13.md) | Релиз, решения и передача | Исторический срез |
| [docs/VECTOR-FINAL-ACCEPTANCE-2026-12-13.md](VECTOR-FINAL-ACCEPTANCE-2026-12-13.md) | Проверки, ограничения и доказательства | Исторический срез |
| [docs/VECTOR-FINAL-ACCEPTANCE.md](VECTOR-FINAL-ACCEPTANCE.md) | Проверки, ограничения и доказательства | Исторический срез |
| [docs/VECTOR-FINAL-BLOCKERS-CLOSURE.md](VECTOR-FINAL-BLOCKERS-CLOSURE.md) | Релиз, решения и передача | Исторический срез |
| [docs/archive/2026-12-03/BRANCH_AUDIT.md](archive/2026-12-03/BRANCH_AUDIT.md) | Проверки, ограничения и доказательства | Исторический срез |
| [docs/archive/2026-12-03/BRANCH_CLEANUP_FINAL.md](archive/2026-12-03/BRANCH_CLEANUP_FINAL.md) | Техническое или проектное описание | Исторический срез |
| [docs/archive/2026-12-03/project-structure-pr14.txt](archive/2026-12-03/project-structure-pr14.txt) | Техническое или проектное описание | Исторический срез |
| [docs/archive/readme-before-2026-11-30.md](archive/readme-before-2026-11-30.md) | Вход в раздел | Исторический срез |
| [docs/audit-2026-11-29/REPORT.md](audit-2026-11-29/REPORT.md) | Проверки, ограничения и доказательства | Исторический срез |
| [docs/audit-2026-11-29/branches.json](audit-2026-11-29/branches.json) | Машиночитаемые результаты или данные | Исторический срез |
| [docs/audit-2026-11-29/sofi-file-comparison.json](audit-2026-11-29/sofi-file-comparison.json) | Машиночитаемые результаты или данные | Исторический срез |
| [docs/document-inventory-2026-11-30.md](document-inventory-2026-11-30.md) | Техническое или проектное описание | Исторический срез |
| [docs/release-2026-11-26/ACCEPTANCE.md](release-2026-11-26/ACCEPTANCE.md) | Проверки, ограничения и доказательства | Исторический срез |
| [docs/release-2026-11-26/API.md](release-2026-11-26/API.md) | Релиз, решения и передача | Исторический срез |
| [docs/release-2026-11-26/OPEN-DECISIONS.md](release-2026-11-26/OPEN-DECISIONS.md) | Релиз, решения и передача | Исторический срез |
| [docs/release-2026-11-26/REGISTER.md](release-2026-11-26/REGISTER.md) | Релиз, решения и передача | Исторический срез |
| [docs/release-2026-11-26/RUNBOOK.md](release-2026-11-26/RUNBOOK.md) | Релиз, решения и передача | Исторический срез |
| [docs/release-2026-11-26/read-probe.json](release-2026-11-26/read-probe.json) | Машиночитаемые результаты или данные | Исторический срез |
| [docs/release-2026-11-27.md](release-2026-11-27.md) | Релиз, решения и передача | Исторический срез |
| [docs/release-2026-11-30/PILOT.md](release-2026-11-30/PILOT.md) | Релиз, решения и передача | Исторический срез |
| [docs/release-2026-11-30/PM-UPDATE.md](release-2026-11-30/PM-UPDATE.md) | Релиз, решения и передача | Исторический срез |
| [docs/release-2026-11-30/README.md](release-2026-11-30/README.md) | Вход в раздел | Исторический срез |
| [docs/release-2026-12-01/PM-ACCEPTANCE.md](release-2026-12-01/PM-ACCEPTANCE.md) | Проверки, ограничения и доказательства | Исторический срез |
| [docs/release-preflight.md](release-preflight.md) | Релиз, решения и передача | Справочный документ; сверять с кодом |

## Дополнительные материалы в исходном коде

[Возрастная политика](../backend/config/age_policy.json) · [Анкеты](../backend/config/questionnaire_by_grade.json) · [Промпты](../backend/prompts/) · [Миграции](../backend/migrations/) · [Каталог Freeze](../backend/data/export/navigator.json) · [Тесты Backend](../backend/tests/) · [Тесты интерфейса](../tests/) · [CI/CD](../.github/workflows/) · [Compose](../compose.yml) · [Фирменные материалы](../public/assets/howitworks/) · [Исходники дизайна](source/design-archive/).

Отдельный утверждённый мастер-файл анкеты 1–4/5 и окончательный школьный допуск нельзя выводить из наличия черновиков. SA-06/07 в дереве обозначены как draft; точное одобренное подмножество AN-04 и практическая приёмка AN-05 требуют сверки с владельцами. Не публикуйте содержимое защищённых сред, школьные данные или секреты.
