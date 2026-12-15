import Image from "next/image";
import { imageSize } from "@/lib/image-sizes";
import styles from "./about.module.css";

type Story = readonly [string, string, string, string];
export function Stories({items}: {items: readonly Story[]}) {
  return <div className={styles.stories}>{items.map(([src, eyebrow, title, copy]) => {
    const path = "/assets/vector-stories/" + src + ".webp";
    return <article className={styles.story} key={src}>
      <Image src={path} alt="" {...imageSize(path)} sizes="(max-width: 600px) 85vw, (max-width: 1020px) 40vw, 25vw" />
      <div className={styles.storyCopy}><span className={styles.eyebrow}>{eyebrow}</span><h3>{title}</h3><p>{copy}</p></div>
    </article>;
  })}</div>;
}

function Node({x,y,w=170,h=76,title,sub,kind="plain"}: {x:number;y:number;w?:number;h?:number;title:string;sub:string;kind?:"plain"|"accent"|"data"|"external"}) {
  const palette={plain:["#fff","#a7d7d4","#183b48"],accent:["#dceff5","#7eb8c6","#164b5b"],data:["#e6f4ea","#8dc4a5","#22533e"],external:["#eeeafd","#b8b0dc","#443b70"]}[kind];
  return <g><rect x={x} y={y} width={w} height={h} rx="14" fill={palette[0]} stroke={palette[1]} strokeWidth="1.5"/><text x={x+w/2} y={y+29} textAnchor="middle" fill={palette[2]} fontSize="17" fontWeight="700">{title}</text><text x={x+w/2} y={y+50} textAnchor="middle" fill={palette[2]} fontSize="12.5">{sub}</text></g>;
}
function Arrow({d,dashed=false}: {d:string;dashed?:boolean}) {
  return <path d={d} fill="none" stroke="#54858f" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dashed?"6 5":undefined} markerEnd="url(#vx-about-arrow)"/>;
}

export function ArchitectureMap() {
  return <figure className={styles.diagram}>
    <figcaption>Карта системы · от интерфейса до моделей</figcaption>
    <svg className={styles.archMap} viewBox="0 0 760 530" role="img" aria-labelledby="vx-arch-title vx-arch-desc">
      <title id="vx-arch-title">Архитектура платформы Вектор</title>
      <desc id="vx-arch-desc">Браузер обращается к Frontend и Backend. Backend и Worker используют PostgreSQL. Worker обращается к каталогу и AI Gateway. Backend использует OOD и SMTP. AI Gateway предоставляет GigaChat и EmbeddingsGigaR.</desc>
      <defs><marker id="vx-about-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L8 4L0 8Z" fill="#54858f"/></marker></defs>
      <rect x="3" y="3" width="754" height="524" rx="20" fill="#f3f8fa" stroke="#d3e6e9"/>
      <text x="20" y="26" fill="#49727e" fontSize="12" fontWeight="700" letterSpacing="1.2">ПОЛЬЗОВАТЕЛЬСКИЙ КОНТУР</text>
      <Node x={24} y={42} w={200} title="Браузер" sub="Школьник / аккаунт"/>
      <Node x={280} y={42} w={200} title="Frontend" sub="Next.js · React" kind="accent"/>
      <Node x={536} y={42} w={200} title="Backend API" sub="Доступ · сессии · API" kind="accent"/>
      <Arrow d="M224 80 H280"/><Arrow d="M480 80 H536"/>
      <text x="20" y="157" fill="#49727e" fontSize="12" fontWeight="700" letterSpacing="1.2">ДАННЫЕ И ФОНОВЫЕ ЗАДАЧИ</text>
      <Node x={24} y={178} w={200} title="Каталог / индекс" sub="Data Freeze · RAG" kind="data"/>
      <Node x={280} y={178} w={200} title="Worker" sub="Очередь · генерация" kind="accent"/>
      <Node x={536} y={178} w={200} title="PostgreSQL" sub="Задачи · план · прогресс" kind="data"/>
      <Arrow d="M636 118 V178"/><Arrow d="M536 216 H480"/><Arrow d="M280 216 H224"/>
      <Arrow d="M380 254 V270 H636 V254" dashed/>
      <text x="20" y="307" fill="#49727e" fontSize="12" fontWeight="700" letterSpacing="1.2">ИНТЕГРАЦИИ</text>
      <Node x={24} y={325} w={200} title="AI Gateway" sub="LiteLLM" kind="external"/>
      <Node x={280} y={325} w={200} title="OOD" sub="Правила · исслед. модель" kind="external"/>
      <Node x={536} y={325} w={200} title="SMTP" sub="Коды · PDF" kind="external"/>
      <Arrow d="M320 254 V288 H124 V325"/>
      <Arrow d="M736 80 H747 V363 H736"/>
      <Arrow d="M536 100 H508 V293 H380 V325"/>
      <Node x={24} y={431} w={200} title="GigaChat" sub="Генерация текста" kind="external"/>
      <Node x={280} y={431} w={200} title="EmbeddingsGigaR" sub="Векторный поиск" kind="external"/>
      <Arrow d="M124 401 V431"/><Arrow d="M224 363 H250 V469 H280"/>
      <text x="630" y="464" fill="#49727e" fontSize="12" textAnchor="middle">Секреты остаются</text><text x="630" y="482" fill="#49727e" fontSize="12" textAnchor="middle">на сервере</text>
    </svg>
    <div className={styles.archMobile} role="group" aria-label="Архитектура платформы на мобильном экране">
      <div className={styles.pipelineNode}><span className={styles.eyebrow}>ИНТЕРФЕЙС</span><strong>Браузер → Frontend</strong><span>Диагностика, рекомендации, маршрут</span></div>
      <div className={styles.down} aria-hidden="true">↓</div>
      <div className={styles.pipelineNode}><span className={styles.eyebrow}>API</span><strong>Backend</strong><span>Сессии, доступ, постановка задач</span></div>
      <div className={styles.down} aria-hidden="true">↓</div>
      <div className={styles.archMobilePair}><div><strong>PostgreSQL</strong><span>Очередь и данные</span></div><div><strong>Worker</strong><span>Генерация</span></div></div>
      <div className={styles.down} aria-hidden="true">↓</div>
      <div className={styles.archMobilePair}><div><strong>Каталог / индекс</strong><span>Данные поиска</span></div><div><strong>AI Gateway</strong><span>GigaChat / EmbeddingsGigaR</span></div></div>
      <div className={styles.archMobilePair}><div><strong>OOD</strong><span>Проверка тематики</span></div><div><strong>SMTP</strong><span>Почтовые функции API</span></div></div>
    </div>
    <div className={styles.legend}><span><i className={styles.legendAccent}/> Сервисы приложения</span><span><i className={styles.legendData}/> Данные</span><span><i className={styles.legendExternal}/> Интеграции</span></div>
    <p className={styles.note}>В Railway развёртываются Frontend, Backend, Worker, PostgreSQL и OOD. Каталог и индекс — данные приложения; Gateway и SMTP — внешние интеграции. Backend также обращается к шлюзу в мастерской. Схема описывает устройство системы, а не доступность всех компонентов в production.</p>
  </figure>;
}

export function AiMap() {
  return <figure className={styles.diagram}>
    <figcaption>Как формируется рекомендация и откуда берутся альтернативы</figcaption>
    <div className={styles.pipelineMap}>
      <div className={styles.pipelineNode}><span className={styles.eyebrow}>01 · INPUT</span><strong>Диагностика + уточнения</strong><span>Профиль интересов, возраст, исходные ответы</span></div>
      <div className={styles.down} aria-hidden="true">↓</div>
      <div className={styles.pipelineNode}><span className={styles.eyebrow}>02 · RETRIEVAL</span><strong>Поиск по каталогу</strong><span>EmbeddingsGigaR → семантический индекс; при сбое — лексический поиск</span></div>
      <div className={styles.down} aria-hidden="true">↓</div>
      <div className={styles.pipelineFork}>
        <div className={styles.pipelineNode}><span className={styles.eyebrow}>03A · LLM</span><strong>GigaChat-3-Lightning</strong><span>Ограниченный набор кандидатов, возрастной промпт, ссылки на ответы</span></div>
        <div className={styles.pipelineNode}><span className={styles.eyebrow}>03B · FALLBACK</span><strong>Подбор по каталогу</strong><span>Если модель недоступна или проверка не пройдена — только поддержанные данными варианты</span></div>
      </div>
      <div className={styles.down} aria-hidden="true">↓</div>
      <div className={styles.pipelineNode}><span className={styles.eyebrow}>04 · VALIDATION</span><strong>Проверка и ранжирование</strong><span>ID, evidence_refs, возраст, связи с каталогом, отсутствие дублей</span></div>
      <div className={styles.down} aria-hidden="true">↓</div>
      <div className={styles.pipelineFork}>
        <div className={styles.pipelineNode}><span className={styles.eyebrow}>1–5 классы</span><strong>Сферы интересов</strong><span>Доступные занятия, без списка профессий</span></div>
        <div className={styles.pipelineNode}><span className={styles.eyebrow}>6–11 классы</span><strong>3 основных + 2 альтернативных</strong><span>При наличии достаточного числа обоснованных вариантов</span></div>
      </div>
      <div className={styles.down} aria-hidden="true">↓</div>
      <div className={styles.pipelineNode}><span className={styles.eyebrow}>05 · OUTPUT</span><strong>Сохранение и отображение</strong><span>Результат, режим генерации, возможность вернуться к подбору</span></div>
    </div>
  </figure>;
}

export function DevelopmentTimeline() {
  const steps=[
    ["01","Продукт и аналитика","Пользовательские сценарии, возрастные ограничения, API-контракты SA-01/02–SA-05. Сформулирована задача: от диагностики к проверяемым действиям."],
    ["02","Инженерия данных","Подготовка Data Freeze 1, нормализация каталога, устойчивые идентификаторы и связи профессий с навыками, пробами и программами. Отдельная приёмка AN-04 и AN-05."],
    ["03","AI / ML","Профиль интересов, EmbeddingsGigaR, поиск кандидатов, GigaChat-3-Lightning, контроль evidence_refs, ранжирование и fallback. Исследовательский контур OOD."],
    ["04","Backend и хранение","Next.js API, TypeScript, PostgreSQL, миграции, асинхронный Worker, контроль владения сессией, единый маршрут аккаунта."],
    ["05","Frontend и UX","React, адаптивная дизайн-система, иллюстрации и маскоты. Нелинейные переходы между профессиями, возможностями и маршрутом."],
    ["06","Интеграция и качество","GitHub Actions, браузерные сценарии Playwright, тесты API и PostgreSQL, изолированные нагрузочные прогоны, контроль релизного SHA. Живые интеграции проверяются отдельно."],
  ];
  return <ol className={styles.timeline} role="list">{steps.map(([n,title,copy])=><li key={n}><span className={styles.timelineNumber}>{n}</span><div><h3>{title}</h3><p>{copy}</p></div></li>)}</ol>;
}
