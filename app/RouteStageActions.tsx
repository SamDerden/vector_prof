"use client";

import { programCategory, programKey, programWebsite, type OpportunityCategory, type OpportunityProgram } from "@/lib/opportunity-catalog";

import { routeItemAnchor, statusLabels, titleFor, type useUnifiedRoute } from "./UnifiedRouteOverview";

export const routeStageTitles = [
  "Узнай о профессиях",
  "Попробуй на практике",
  "Развивай навыки",
  "Получи опыт",
  "Сделай выбор",
];

type Trial = { id: string; title: string };
type Hypothesis = {
  professionId?: string;
  title?: string;
  trials?: Trial[];
  programs?: OpportunityProgram[];
};

type Props = {
  stage: number;
  grade: number;
  active?: Hypothesis;
  hypotheses: Hypothesis[];
  saved: string[];
  plan: ReturnType<typeof useUnifiedRoute>;
  onOpenProfession: (id: string) => void;
  onOpenTrial: (id: string) => void;
  onOpenCategory: (category: OpportunityCategory) => void;
};

export default function RouteStageActions({
  stage, grade, active, hypotheses, saved, plan, onOpenProfession, onOpenTrial, onOpenCategory,
}: Props) {
  const directions = hypotheses.filter(item => item.professionId && item.title);
  // Saved actions are read from the canonical plan, across all directions.
  // Recommendations below remain suggestions, not completed or saved actions.
  const items = plan.current?.kind === "ready" ? plan.current.items : [];
  const savedActions = items.filter(item =>
    stage === 2 ? item.kind === "program" : item.kind === "trial" || item.kind === "step");
  const savedList = savedActions.length > 0 ? <>
    <p>Выполнено: {savedActions.filter(item => item.progress?.status === "done").length} из {savedActions.length} сохранённых действий</p>
    <ul className="vector-route-stage-actions">
      {savedActions.map(item => <li key={item.key}>
        <a href={"#" + encodeURIComponent(routeItemAnchor(item.key))}>{titleFor(item, hypotheses, grade)}</a>
        {" — "}{statusLabels[item.progress?.status ?? "planned"]}
      </li>)}
    </ul>
  </> : null;

  if (stage === 0 || stage === 4) {
    return <>
      <p>{stage === 0
        ? "Открой интересную профессию и посмотри, чем занимается специалист."
        : "Сравни направления с тем, что понравилось на пробах. Выбери, что хочешь изучить дальше."}</p>
      <ul className="vector-route-stage-actions">
        {directions.map(item => <li key={item.professionId}>
          <button type="button" className="pill outline small" onClick={() => onOpenProfession(item.professionId!)}>
            {item.title}
          </button>
        </li>)}
      </ul>
    </>;
  }

  if (stage === 1) {
    const trials = active?.trials?.filter(item => item.id && item.title) ?? [];
    const selected = trials.filter(item => saved.includes(String(item.id)));
    if (savedList) return <>{savedList}<button type="button" className="pill outline small" onClick={() => onOpenCategory("trials")}>Найти другие пробы</button></>;
    return <>
      <p>{trials.length ? "Выбери пробу и проверь условия участия." : "Посмотри, есть ли задания по выбранной профессии."}</p>
      <ul className="vector-route-stage-actions">
        {(selected.length ? selected : trials).slice(0, 3).map(item => <li key={item.id}>
          <button type="button" className="pill outline small" onClick={() => onOpenTrial(String(item.id))}>{item.title}</button>
        </li>)}
        <li><a href="#route-self-guided">Сохранённые самостоятельные задания</a></li>
      </ul>
    </>;
  }

  if (stage === 2) {
    const programs = (active?.programs ?? []).filter(program =>
      (program.title || program.name) && (grade >= 9 || programCategory(program) === "clubs"));
    const selected = programs.filter(program => saved.includes(programKey(program, active?.professionId)));
    if (savedList) return <>{savedList}<button type="button" className="pill outline small" onClick={() => onOpenCategory("clubs")}>Найти другие занятия</button></>;
    return <>
      <p>{programs.length ? "Выбери занятие и проверь программу, возраст и расписание у организатора." : "По этому направлению пока нет подходящих занятий из каталога."}</p>
      <ul className="vector-route-stage-actions">
        {(selected.length ? selected : programs).slice(0, 3).map(program => {
          const website = programWebsite(program);
          const title = program.title || program.name;
          return <li key={programKey(program, active?.professionId)}>
            {website
              ? <a href={website} target="_blank" rel="noopener noreferrer">{title}</a>
              : <button type="button" className="pill outline small" onClick={() => onOpenCategory(programCategory(program))}>{title}</button>}
          </li>;
        })}
      </ul>
      {!programs.length && <button type="button" className="pill outline small" onClick={() => onOpenCategory("clubs")}>Посмотреть занятия</button>}
    </>;
  }

  return <>
    <p>Выполни выбранную пробу или задание. Затем отметь результат и запиши, пригодился ли тебе этот опыт.</p>
    {savedList ?? <button type="button" className="pill outline small" onClick={() => onOpenCategory("trials")}>Выбрать пробу для первого опыта</button>}
  </>;
}
