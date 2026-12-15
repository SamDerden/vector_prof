/**
 * Подписи внутренних экранов. «Диагностика» — тот же этап, что первый пункт
 * маршрута на главной: анкета, а не экран выбора класса и трека.
 */
export type FlowView = "start" | "import" | "home" | "demo" | "track" | "demoQuiz" | "analysis" | "profile" | "results" | "nextSteps" | "opportunities" | "route";

export const VIEW_CRUMBS: Record<FlowView, string> = {
  home: "Главная",
  start: "Начало · три входа",
  import: "Импорт PDF",
  demo: "Демо-профили",
  track: "Выбор трека",
  demoQuiz: "Уточняющие вопросы",
  analysis: "Анализ ответов",
  profile: "Профиль интересов",
  results: "Профессиональные гипотезы",
  nextSteps: "Профиль профессии",
  opportunities: "Возможности по профессии",
  route: "Мой маршрут",
};

export const DIAGNOSTIC_CRUMB = "Диагностика";

export type FlowCrumb = { label: string; onClick?: () => void };

export function flowCrumbItems(input: {
  view: FlowView;
  ownStage: "select" | "diagnostic";
  showHypotheses: boolean;
  trialOpen: boolean;
  professionOpen: boolean;
  onHome: () => void;
  onHypotheses: () => void;
  onProfession: () => void;
  onTrack: () => void;
}): FlowCrumb[] {
  const items: FlowCrumb[] = [{ label: "Главная", onClick: input.onHome }];
  if (input.view === "track" && input.ownStage === "diagnostic") {
    items.push({ label: VIEW_CRUMBS.track, onClick: input.onTrack });
  }
  if ((input.view === "nextSteps" || input.view === "opportunities" || input.view === "route") && input.showHypotheses) {
    items.push({ label: "Гипотезы", onClick: input.onHypotheses });
  }
  if (input.professionOpen) items.push({ label: "Исследование профессии", onClick: input.onProfession });
  const current = input.view === "nextSteps" && input.trialOpen
    ? "Профпроба"
    : input.view === "track" && input.ownStage === "diagnostic"
      ? DIAGNOSTIC_CRUMB
      : VIEW_CRUMBS[input.view];
  items.push({ label: current });
  return items;
}
