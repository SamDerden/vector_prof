import Image from "next/image";
import { imageSize } from "@/lib/image-sizes";
import type { GenerationQueueUpdate } from "@/lib/demo-backend";

const waiting = "/assets/mascots/snegurochka/snegurochka_wait.webp";
const recovery = "/assets/mascots/snegurochka/snegurochka_recover.webp";

export default function GenerationStatus({ busy, error, progress, onRetry }: { busy: boolean; error: string | null; progress: GenerationQueueUpdate | null; onRetry: () => void }) {
  const art = busy ? waiting : recovery;
  const queued = progress?.jobStatus === "pending";
  return (
    <section className="vector-analysis-screen" aria-labelledby="generation-title">
      <div className="vector-analysis-copy">
        <h1 id="generation-title">{busy ? "Подбираем твой маршрут" : "Не удалось подобрать маршрут"}</h1>
        {busy ? (
          <>
            <p role="status">
              {queued ? "Запрос в очереди." : "Формируем рекомендации по твоим ответам…"}
              {queued && progress.queuePosition !== null && ` Место в очереди — ${progress.queuePosition}.`}
              {queued && progress.estimatedWaitSeconds !== null && ` Ожидание — около ${Math.ceil(progress.estimatedWaitSeconds)} с.`}
            </p>
            <div className="progress vector-indeterminate" role="progressbar" aria-label={queued ? "Ожидание в очереди" : "Подбор рекомендаций"}><span /></div>
          </>
        ) : (
          <>
            <p role="alert">{error ?? "Попробуй ещё раз."}</p>
            <button type="button" className="pill primary" onClick={onRetry}>Повторить анализ</button>
          </>
        )}
      </div>
      <Image className="vector-analysis-art" src={art} alt="" {...imageSize(art)} sizes="(max-width: 700px) 150px, 240px" />
    </section>
  );
}
