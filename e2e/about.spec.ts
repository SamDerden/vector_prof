import { expect, test } from "@playwright/test";

test("the project page is linked on mobile and supports direct anchors and keyboard disclosure", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");

  await page.getByRole("button", { name: "Меню", exact: true }).click();
  const primary = page.getByRole("navigation", { name: "Основная навигация" });
  await expect(primary.getByRole("link", { name: "О проекте" })).toBeVisible();
  await expect(page.getByRole("contentinfo").getByRole("link", { name: "О проекте" })).toHaveAttribute("href", "/about");
  await primary.getByRole("link", { name: "О проекте" }).click();
  await expect(page.getByRole("heading", { name: "О проекте «Вектор»", level: 1 })).toBeVisible();

  const contents = page.getByRole("navigation", { name: "Разделы страницы" });
  await expect(contents.getByRole("link")).toHaveCount(10);
  for (const id of ["purpose", "history", "user-journey", "architecture", "development", "recommendations", "data", "safety", "next-stage", "team"]) {
    await page.goto(`/about#${id}`);
    await expect(page.locator(`#${id}-title`)).toBeInViewport();
  }
  await contents.getByRole("link", { name: "Архитектура", exact: true }).click();
  await expect(page).toHaveURL(/\/about#architecture$/);
  await expect(page.getByRole("heading", { name: "Архитектура", exact: true })).toBeInViewport();

  const summary = page.getByText("Почему архитектура устроена так", { exact: true });
  await summary.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Очередь в PostgreSQL", { exact: true })).toBeVisible();

  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);

  await primary.getByRole("link", { name: "Как это работает" }).click();
  await expect(page.getByRole("heading", { name: "Как работает «Вектор»", level: 1 })).toBeVisible();
});

test("the defense follows the project story, completes a demo and returns to the technical sections", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/about");
  const contents = page.getByRole("navigation", { name: "Разделы страницы" });
  await contents.getByRole("link", { name: "Задача проекта", exact: true }).click();
  await expect(page.locator("#purpose-title")).toBeInViewport();
  await contents.getByRole("link", { name: "Путь школьника", exact: true }).click();
  await expect(page.locator("#user-journey-title")).toBeInViewport();
  await page.getByRole("link", { name: "Посмотреть пример" }).click();
  await expect(page.getByRole("heading", { name: "Демо: выбери профиль ученика" })).toBeVisible();
  await expect(page.locator(".demo-card")).toHaveCount(15);

  await page.reload();
  await expect(page.locator(".demo-card")).toHaveCount(15);
  await page.getByRole("button", { name: /^9–11 классы/ }).click();
  await page.locator(".demo-card").first().click();
  await page.getByRole("button", { name: /Пройти 6 вопросов/ }).click();
  for (let question = 0; question < 6; question += 1) {
    await page.locator(".illustrated-option").first().click({ timeout: 15_000 });
    await page.locator(".demo-quiz-actions").getByRole("button", { name: /Завершить опрос|Далее/ }).click();
  }
  await expect(page.getByRole("heading", { name: "Мой профиль интересов" })).toBeVisible();
  await page.getByRole("button", { name: /Посмотреть профессиональные гипотезы/ }).click();
  await page.getByRole("button", { name: /Изучить профессию/ }).first().click();
  await expect(page.locator(".vector-profession-hero h1")).toBeVisible();

  await page.getByRole("link", { name: "Вернуться к рассказу о проекте" }).click();
  await expect(page).toHaveURL(/\/about#user-journey$/);
  await expect(page.getByRole("heading", { name: "Путь школьника", exact: true })).toBeInViewport();

  for (const id of ["architecture", "development", "recommendations", "data", "safety", "next-stage", "team"]) {
    await contents.locator(`a[href="#${id}"]`).click();
    await expect(page.locator(`#${id}-title`)).toBeInViewport();
  }
  await page.getByText("Что происходит при недоступности ИИ?", { exact: true }).click();
  await expect(page.getByRole("link", { name: "Режимы рекомендаций" })).toBeVisible();
});

test("project presentation explains the real architecture, development and age flows without horizontal overflow", async ({page})=>{
  for(const width of [320,390,768,1440]){
    await page.setViewportSize({width,height:900});
    await page.goto("/about");
    await expect(page.getByRole("heading",{name:"Как мы разрабатывали",exact:true})).toBeAttached();
    await expect(page.getByText("GigaChat-3-Lightning",{exact:true})).toBeAttached();
    await expect(page.getByText("168 векторов",{exact:true})).toBeAttached();
    await expect(page.getByRole("heading",{name:"Три замечания — три продуктовых изменения",exact:true})).toBeAttached();
    await expect(page.getByText("✓ Доработка реализована",{exact:true})).toHaveCount(3);
    await expect(page.locator("#testing")).toHaveCount(0);
    await expect(page.getByRole("link",{name:"Попробовать демопрофиль",exact:true})).toHaveAttribute("href","/?demo=1&from=about");
    expect(await page.locator("main img").count()).toBeGreaterThanOrEqual(8);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if(width>600)await expect(page.getByRole("img",{name:"Архитектура платформы Вектор"})).toBeVisible();
    else await expect(page.getByRole("group",{name:"Архитектура платформы на мобильном экране"})).toBeVisible();
  }
});


test("approved project infographics are ordered, readable and use real uploaded assets", async ({ page }) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto("/about");
  await expect(page.locator("#history [data-stage-infographic]")).toHaveCount(4);
  expect(await page.locator("#history [data-stage-infographic]").evaluateAll(nodes=>nodes.map(node=>node.getAttribute("data-stage-infographic")))).toEqual(["1","2","3","4"]);
  await expect(page.locator("#safety [data-stage-infographic=workshop]")).toHaveCount(1);
  await expect(page.locator("#next-stage [data-stage-infographic='5']")).toHaveCount(1);
  for(const entry of [{"stage":"1","src":"/assets/howitworks/6DF41E7D-736F-423B-9CB2-2C533862E52D.png","width":1672,"height":941},{"stage":"2","src":"/assets/howitworks/EB14DD98-6BB6-495F-BD1C-7D9DF153C06E.png","width":1672,"height":941},{"stage":"3","src":"/assets/howitworks/4101BF80-BD16-4381-BFE7-FB9E8049AFC8.png","width":1672,"height":941},{"stage":"4","src":"/assets/howitworks/ACFDC333-1012-484F-BB51-758D4C0CBD80.png","width":1672,"height":941},{"stage":"5","src":"/assets/howitworks/1416574A-30D5-4354-A3AC-5A4740ED5DEC.png","width":2172,"height":724},{"stage":"workshop","src":"/assets/howitworks/AA7F3383-44D0-4A5D-BD57-CFDFEF19F9C5.png","width":1672,"height":941}]) {
    const figure = page.locator(`[data-stage-infographic="${entry.stage}"]`);
    const img = figure.locator("img");
    await figure.scrollIntoViewIfNeeded();
    await expect(img).toBeVisible();
    await expect(img).toHaveAttribute("src",entry.src);
    await expect(figure.locator("a").first()).toHaveAttribute("href",entry.src);
    await expect.poll(()=>img.evaluate(node=>({width:(node as HTMLImageElement).naturalWidth,height:(node as HTMLImageElement).naturalHeight}))).toEqual({width:entry.width,height:entry.height});
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
