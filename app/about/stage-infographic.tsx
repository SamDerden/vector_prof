import Image from "next/image";
import styles from "./about.module.css";

// Use the original images already uploaded to public/assets/howitworks.
const infographics = {
  "1": {
    "src": "/assets/howitworks/6DF41E7D-736F-423B-9CB2-2C533862E52D.png",
    "width": 1672,
    "height": 941,
    "alt": "Первоначальная концепция: три сценария входа, пользовательский путь и планируемая инфраструктура MVP."
  },
  "2": {
    "src": "/assets/howitworks/EB14DD98-6BB6-495F-BD1C-7D9DF153C06E.png",
    "width": 1672,
    "height": 941,
    "alt": "Встреча с заказчиком: переход к продолжению «Билета в будущее», уточнения, ИИ-подбор и региональные возможности."
  },
  "3": {
    "src": "/assets/howitworks/4101BF80-BD16-4381-BFE7-FB9E8049AFC8.png",
    "width": 1672,
    "height": 941,
    "alt": "Форум и тестирование рабочей группой: формат проверки, результат и три замечания."
  },
  "4": {
    "src": "/assets/howitworks/ACFDC333-1012-484F-BB51-758D4C0CBD80.png",
    "width": 1672,
    "height": 941,
    "alt": "Готовый продукт: импорт PDF, диагностика, 15 демопрофилей, мастерская профессий, единый маршрут и каталог."
  },
  "5": {
    "src": "/assets/howitworks/1416574A-30D5-4354-A3AC-5A4740ED5DEC.png",
    "width": 2172,
    "height": 724,
    "alt": "Дальнейшее развитие: интерактивная карта, интеграция с БвБ, развитие каталога, кабинеты педагога и родителя, партнёрства и сопровождение маршрута."
  },
  "workshop": {
    "src": "/assets/howitworks/AA7F3383-44D0-4A5D-BD57-CFDFEF19F9C5.png",
    "width": 1672,
    "height": 941,
    "alt": "Мастерская профессий: выбор профессии, вопрос, проверка темы и возраста, поиск фактов, GigaChat, проверка ответа и резервный режим."
  }
} as const;
type Stage = 1 | 2 | 3 | 4 | 5 | "workshop";

export default function StageInfographic({stage}: {stage: Stage}) {
  const {src,width,height,alt} = infographics[stage];
  const workshop = stage === "workshop";
  const label = workshop ? "Мастерская профессий" : `Этап ${stage}`;
  return <figure className={styles.stageInfographic} data-stage-infographic={stage}>
    <a href={src} target="_blank" rel="noopener noreferrer" aria-label={`${label}: открыть схему в полном размере`}>
      <Image src={src} alt={alt} width={width} height={height} sizes="(max-width: 700px) 94vw, (max-width: 1280px) 76vw, 1100px" unoptimized loading="lazy"/>
    </a>
    <figcaption>{alt} {workshop && "Схема целевого режима мастерской; живой публичный запуск проходит отдельную приёмку."} {stage === 5 && "Планируемые направления развития."} <a href={src} target="_blank" rel="noopener noreferrer">Открыть в полном размере ↗</a></figcaption>
  </figure>;
}
