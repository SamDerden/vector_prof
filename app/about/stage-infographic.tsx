import Image from "next/image";
import { existsSync } from "node:fs";
import { join } from "node:path";
import styles from "./about.module.css";

const descriptions = [
  "Первоначальная концепция: три сценария входа, пользовательский путь и планируемая инфраструктура MVP.",
  "Встреча с заказчиком: переход к продолжению «Билета в будущее», уточнения, ИИ-подбор и региональные возможности.",
  "Форум и тестирование рабочей группой: формат проверки, результат и три замечания.",
  "Готовый продукт: импорт PDF, диагностика, 15 демопрофилей, мастерская профессий, единый маршрут и каталог.",
  "Дальнейшее развитие: пилот, обратная связь, доработка продукта, масштабирование и партнёрства."
] as const;

export default function StageInfographic({stage}:{stage:1|2|3|4|5|"workshop"}){
  const workshop = stage === "workshop";
  const filename = workshop ? "workshop-flow.png" : `stage-0${stage}.jpg`;
  const src = `/assets/about/${filename}`;
  // Preserve the existing narrative even before the original image assets are committed.
  if (!existsSync(join(process.cwd(),"public","assets","about",filename))) return null;
  const alt = stage === "workshop" ? "Как устроена мастерская профессий: выбор профессии, вопрос, проверка темы и возраста, поиск фактов, GigaChat, проверка ответа и резервный режим." : descriptions[stage-1];
  const label = workshop ? "Мастерская профессий" : `Этап ${stage}`;
  return <figure className={styles.stageInfographic} data-stage-infographic={stage}>
    <a href={src} target="_blank" rel="noopener noreferrer" aria-label={`${label}: открыть схему в полном размере`}>
      <Image src={src} alt={alt} width={workshop ? 1672 : 1536} height={workshop ? 941 : 864} sizes="(max-width: 700px) 94vw, (max-width: 1280px) 76vw, 1100px" unoptimized loading="lazy"/>
    </a>
    <figcaption>{alt} {workshop && "Схема целевого режима мастерской; живой публичный запуск проходит отдельную приёмку."} <a href={src} target="_blank" rel="noopener noreferrer">Открыть в полном размере ↗</a></figcaption>
  </figure>;
}
