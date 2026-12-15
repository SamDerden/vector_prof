import Image from "next/image";
import Link from "next/link";
import { imageSize } from "@/lib/image-sizes";
import { demoHref } from "./content";
import styles from "./about.module.css";
import StageInfographic from "./stage-infographic";

const stages = [
 {number:"01",date:"Первоначальная концепция · октябрь 2026",title:"От идеи — к своему профориентационному сервису",text:"Сначала мы проектировали самостоятельную платформу: собственная диагностика интересов, профессиональные гипотезы на основе ИИ и рефлексия школьника.",result:"Определили ценность продукта: помогать исследовать профессии, а не выбирать за ребёнка.",art:"/assets/mascots/snegurochka/snegurochka_idea_left.png"},
 {number:"02",date:"30 октября 2026 · первая встреча с заказчиком",title:"Не дублировать диагностику, а продолжить её",text:"После обсуждения с представителем заказчика изменили концепцию: использовать результаты «Билета в будущее» как основу и добавить региональный каталог, персональные гипотезы и конкретные возможности.",result:"От вопроса «Какая профессия мне подходит?» перешли к вопросу «Что я могу попробовать и где?»",art:"/assets/mascots/leshii/leshii_compass_left.png"},
 {number:"03",date:"12–13 ноября 2026 · форум, рабочая группа",title:"Получили обратную связь на реальном сценарии",text:"Команда «Тестировщики» проверяла сервис на компьютере, планшете и телефоне. Гипотезы и маршрут удалось получить, но цель проверки была достигнута частично. Мы выделили три проблемы пользовательского опыта.",result:"Сформировали новый цикл разработки: сделать роль ИИ понятной, сохранить результаты и упростить работу с маршрутом.",art:"/assets/mascots/snegurochka/snegurochka_sit_notebook.png"},
 {number:"04",date:"Ноябрь — декабрь 2026 · доработки",title:"Обратная связь превратилась в функциональность",text:"Развили AI-подбор и пояснения, реализовали кабинет и восстановление состояния, перестроили исследование профессий и общий маршрут. Расширили региональный каталог и выделили самостоятельные задания.",result:"Подготовлен обновлённый сценарий для следующего этапа — пользовательского тестирования.",art:"/assets/mascots/leshii/leshii_checklist.png"},
] as const;
const changes = [
 {n:"01",quote:"Роль ИИ на текущем этапе неочевидна — участники прошли диагностику вручную.",title:"Понятная роль искусственного интеллекта",before:"Анкета выглядела как обычное ручное тестирование.",after:"Профиль интересов, шесть уточнений, объяснимые гипотезы по каталогу и обозначение резервного режима. Предусмотрена мастерская вопросов о профессии.",art:"/assets/vector-stories/investigate-a-profession.webp",href:"#recommendations",link:"Как работает ИИ",status:"Доработка реализована"},
 {n:"02",quote:"Нет личного кабинета и сохранения результата. Приходится повторно проходить анкету.",title:"Личный кабинет и сохранение результатов",before:"Повторное посещение не позволяло продолжить прежний путь.",after:"Регистрация и вход, сохранение диагностики и рекомендаций, восстановление состояния, общий маршрут аккаунта и PDF-отчёт.",art:"/assets/mascots/snegurochka/snegurochka_tablet.png",href:"#data",link:"Как хранится результат",status:"Доработка реализована"},
 {n:"03",quote:"Работа с построенным маршрутом непонятна. «Метод проб и ошибок», результат не доведён до конца.",title:"Понятный маршрут вместо тупиков навигации",before:"Не было ясно, какое действие выполнить дальше и как вернуться к выбору.",after:"Профессия стала центральной точкой перехода к пробам, программам и заданиям. Можно выбирать разные направления, сохранять возможности и отмечать прогресс.",art:"/assets/vector-stories/build-your-route.webp",href:"#user-journey",link:"Посмотреть новый путь",status:"Доработка реализована"},
] as const;

export default function History() {
 return <>
  <div className={styles.historyTrail}>
   {stages.map(stage=><article key={stage.number} className={styles.historyStage}>
    <div className={styles.historyArt}><Image src={stage.art} alt="" {...imageSize(stage.art)} sizes="(max-width: 600px) 140px, 185px"/></div>
    <div className={styles.historyCopy}><span className={styles.eyebrow}>ЭТАП {stage.number} · {stage.date}</span><h3>{stage.title}</h3><p>{stage.text}</p><p className={styles.historyResult}>{stage.result}</p></div>
    <StageInfographic stage={Number(stage.number) as 1|2|3|4}/>
   </article>)}
  </div>
  <div className={styles.conceptShift}>
    <div><span className={styles.eyebrow}>БЫЛО</span><strong>Собственная диагностика</strong><span>Интересы → рекомендации → рефлексия</span></div>
    <span className={styles.conceptArrow} aria-hidden="true">→</span>
    <div><span className={styles.eyebrow}>СТАЛО</span><strong>Продолжение «Билета в будущее»</strong><span>Профиль → ИИ → возможности региона → маршрут</span></div>
  </div>
  <h3 className={styles.feedbackHeading}>Три замечания — три продуктовых изменения</h3>
  <p className={styles.note}>Формулировки из презентации «Сервис „Вектор“ — тестирование решения», команда «Тестировщики», 12–13 ноября 2026 года. Статус относится к реализации в обновлённом кандидате, а не к независимой пользовательской приёмке.</p>
  <div className={styles.feedbackList}>
   {changes.map(change=><article key={change.n} className={styles.feedbackCard}>
    <div className={styles.feedbackTop}><span className={styles.feedbackNumber}>{change.n}</span><div><h4>{change.title}</h4><span className={styles.feedbackStatus}>✓ {change.status}</span></div><Image src={change.art} alt="" {...imageSize(change.art)} sizes="(max-width: 600px) 90px, 130px"/></div>
    <blockquote>{change.quote}</blockquote>
    <div className={styles.beforeAfter}><div><span className={styles.eyebrow}>ДО</span><p>{change.before}</p></div><div><span className={styles.eyebrow}>ПОСЛЕ</span><p>{change.after}</p></div></div>
    <a className={styles.textLink} href={change.href}>{change.link} →</a>
   </article>)}
  </div>
  <div className={styles.impact}><h3>Дополнительное направление: возможности и партнёрства</h3><p>Рабочая группа также предложила расширить перечень профпроб и партнёрств. Каталог развился до 152 профессий, 184 проб и 337 образовательных программ. Наличие организации в каталоге не означает заключённого партнёрства: взаимодействие с организациями остаётся отдельным направлением развития.</p></div>
 </>;
}

export function NextStage(){
 return <div className={styles.nextStage}>
  <Image src="/assets/mascots/snegurochka/snegurochka_goal.webp" alt="" {...imageSize("/assets/mascots/snegurochka/snegurochka_goal.webp")} sizes="(max-width: 600px) 140px, 210px"/>
  <div><span className={styles.eyebrow}>СЛЕДУЮЩАЯ ИТЕРАЦИЯ</span><h3>От обратной связи экспертов — к школьникам</h3><p>Доработки по трём замечаниям реализованы в обновлённом кандидате. Следующий шаг — организованное тестирование со школьниками: пройти диагностику, изучить рекомендации, сохранить возможность в маршрут и рассказать, насколько понятен и полезен этот путь.</p><p>Планируем собрать обратную связь пользователей и использовать её для следующей итерации. Демонстрацию можно начать с синтетического профиля. Запуск школьного пилота согласуется отдельно после проверки рабочих интеграций.</p><Link className="pill primary" href={demoHref}>Попробовать демопрофиль</Link></div>
  <StageInfographic stage={5}/>
 </div>;
}
