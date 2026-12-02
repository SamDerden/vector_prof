# Railway backend deployment

The backend service builds from `/backend` and runs `npm run db:migrate` before startup. Health endpoint: `/api/health`.

## Синхронизация каталога PostgreSQL

Канонический источник: `backend/data/export/navigator.json`, версия `data_freeze_1_json_v1`. Старый граф не используется для импорта.

Из каталога backend:

```bash
npm run db:seed
node scripts/sync-hybrid-catalog.mjs
````

Обе команды проверяют источник без записи. После проверенной резервной копии и сверки целевой DATABASE_URL:

```bash
CONFIRM_CATALOG_SYNC=data_freeze_1_json_v1 npm run db:sync
npm run db:audit:freeze
````

Импортирует 16 отраслей, 152 профессии, 193 навыка, 151 организацию, 337 программ, 184 пробы и связи (677/624/252). Самостоятельные задания и история вакансий не импортируются этим скриптом. Прошедшие пробы деактивируются; остальные статусы не являются подтверждением доступности. Старые строки не удаляются. Повторный импорт и сохранение UUID требуют фактической проверки БД. Миграции выполняются отдельно от транзакции импорта. Не запускайте автоматически на production без резервной копии.
