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

export default function StageInfographic({stage}:{stage:1|2|3|4|5}){
  const filename = `stage-0${stage}.jpg`;
  const src = `/assets/about/${filename}`;
  // Preserve the existing narrative even before the original image assets are committed.
  if (!existsSync(join(process.cwd(),"public","assets","about",filename))) return null;
  const alt = descriptions[stage-1];
  return <figure className={styles.stageInfographic} data-stage-infographic={stage}>
    <a href={src} target="_blank" rel="noopener noreferrer" aria-label={`Этап ${stage}: открыть схему в полном размере`}>
      <Image src={src} alt={alt} width={1536} height={864} sizes="(max-width: 700px) 94vw, (max-width: 1280px) 76vw, 1100px" unoptimized loading="lazy"/>
    </a>
    <figcaption>{alt} <a href={src} target="_blank" rel="noopener noreferrer">Открыть в полном размере ↗</a></figcaption>
  </figure>;
}
