import { expect, test } from "@playwright/test";
import { categories, first, second, fixture, goCategory } from "./navigation-fixture";

test("NAV-01: every category is reversible and every available category can reach the others",async({page,baseURL})=>{
  await fixture(page,baseURL!,10);
  for(const name of categories){
    await goCategory(page,name);
    const nav=page.getByRole("navigation",{name:"Категории возможностей"});
    for(const target of categories.filter(x=>x!==name)){
      await nav.getByRole("button",{name:target,exact:true}).click();
      await expect(page.locator(".vector-opportunities h1")).toHaveText(target);
      await expect(page.locator(".vector-opportunities-hero")).toContainText(first.title);
      await nav.getByRole("button",{name:name,exact:true}).click();
      await expect(page.locator(".vector-opportunities h1")).toHaveText(name);
    }
    await page.getByRole("button",{name:"← К профессии",exact:true}).click();
    await expect(page.getByRole("heading",{name:first.title,exact:true})).toBeVisible();
  }
  await page.getByRole("button",{name:"← Все гипотезы",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Мои профессиональные гипотезы"})).toBeVisible();
  await page.locator(".vector-direction").filter({hasText:second.title}).getByRole("button",{name:"Изучить профессию"}).click();
  await expect(page.getByRole("heading",{name:second.title,exact:true})).toBeVisible();
});

test("NAV-02: trial origin, self-guided link, workshop and route navigation preserve the profession",async({page,baseURL})=>{
  await fixture(page,baseURL!,10);
  await goCategory(page,categories[0]);
  await page.getByRole("button",{name:"Подробнее о пробе"}).click();
  await expect(page.getByRole("heading",{name:"Учебная профпроба",exact:true})).toBeVisible();
  await page.getByRole("button",{name:"← К профессиональным пробам",exact:true}).click();
  await expect(page.locator(".vector-opportunities h1")).toHaveText(categories[0]);
  await page.getByRole("button",{name:"← К профессии",exact:true}).click();
  await page.getByRole("button",{name:"Похожая проба с организатором"}).click();
  await expect(page.getByRole("heading",{name:"Учебная профпроба",exact:true})).toBeVisible();
  await page.getByRole("button",{name:"← К профессии",exact:true}).click();
  await expect(page.getByRole("heading",{name:first.title,exact:true})).toBeVisible();
  const workshop=page.locator(".workshop");
  await expect(workshop).toBeVisible();
  const toggle=workshop.getByRole("button",{name:"Свернуть",exact:true});
  await toggle.click();
  await workshop.getByRole("button",{name:"Открыть мастерскую"}).click();
  await expect(workshop.getByRole("button",{name:"Свернуть",exact:true})).toBeVisible();
  await page.locator(".vector-profession-route-action").getByRole("button",{name:"Мой профессиональный маршрут"}).click();
  await expect(page.locator(".vector-journey")).toBeVisible();
  await page.getByRole("button",{name:"Все возможности",exact:false}).first().click();
  await expect(page.getByRole("heading",{name:first.title,exact:true})).toBeVisible();
  await page.locator(".vector-profession-route-action").getByRole("button",{name:"Мой профессиональный маршрут"}).click();
  await page.locator(".vector-journey-nav-actions").getByRole("button",{name:"Все гипотезы",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Мои профессиональные гипотезы"})).toBeVisible();
});

test("NAV-03: saved trial and route progress stay isolated when switching hypotheses",async({page,baseURL})=>{
  const {routes}=await fixture(page,baseURL!,10);
  await goCategory(page,categories[0]);
  await page.getByRole("button",{name:"Сохранить в план"}).click();
  await expect.poll(()=>routes.get("prof_001")?.saved).toEqual(["trial_001"]);
  await page.getByRole("button",{name:"Мой профессиональный маршрут"}).click();
  await page.getByRole("button",{name:"Открыть этап"}).first().click();
  await expect(page.locator("#route-stage-0").getByRole("button",{name:first.title,exact:true})).toBeVisible();
  await expect(page.locator("#route-stage-0").getByRole("button",{name:second.title,exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Отметить как пройденный"}).click();
  await expect.poll(()=>routes.get("prof_001")?.completed).toEqual([0]);
  await page.locator(".vector-alternatives-list").getByRole("button",{name:new RegExp(second.title)}).click();
  await expect(page.getByText("0 / 5",{exact:true})).toBeVisible();
  await page.locator(".vector-alternatives-list").getByRole("button",{name:new RegExp(first.title)}).click();
  await expect(page.getByText("1 / 5",{exact:true})).toBeVisible();
  await page.locator(".vector-journey-nav-actions").getByRole("button",{name:"К профессии",exact:true}).click();
  await goCategory(page,categories[0]);
  await expect(page.getByRole("button",{name:"Сохранено в план"})).toBeVisible();
});

test("NAV-04: 6–8 grade cannot enter professional education categories",async({page,baseURL})=>{
  await fixture(page,baseURL!,7);
  const grid=page.locator(".vector-profession-category-grid");
  await expect(grid.getByRole("button")).toHaveCount(2);
  await goCategory(page,categories[1]);
  const nav=page.getByRole("navigation",{name:"Категории возможностей"});
  await expect(nav.getByRole("button")).toHaveCount(2);
  await nav.getByRole("button",{name:categories[0],exact:true}).click();
  await expect(page.locator(".vector-opportunities h1")).toHaveText(categories[0]);
  await page.getByRole("button",{name:"← К профессии",exact:true}).click();
  await expect(page.getByRole("heading",{name:first.title,exact:true})).toBeVisible();
});


test("NAV-05: сохраняется самостоятельное задание и отображается в маршруте; проба без визуальных заглушек",async({page,baseURL})=>{
  const {routes}=await fixture(page,baseURL!,10);
  const step=page.locator(".self-guided-card");
  await step.getByRole("button",{name:"Сохранить задание в маршрут"}).click();
  await expect.poll(()=>routes.get("prof_001")?.saved).toEqual(["step_001"]);
  await expect(step.getByRole("button",{name:/Задание в маршруте/})).toHaveAttribute("aria-pressed","true");
  await step.getByRole("button",{name:"К моему маршруту"}).click();
  await expect(page.locator(".vector-journey .self-guided-saved")).toContainText("Учебное самостоятельное задание");
  await page.locator(".vector-journey-nav-actions").getByRole("button",{name:"К профессии",exact:true}).click();
  await goCategory(page,categories[0]);
  await page.getByRole("button",{name:"Подробнее о пробе"}).click();
  const illustration=page.locator(".vector-trial-art img");
  await expect(illustration).toBeVisible();
  await expect.poll(()=>illustration.evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0)).toBe(true);
  await expect(page.getByText("Иллюстрация профессиональной пробы появится здесь")).toHaveCount(0);
  const tabs=page.getByRole("group",{name:"Разделы профессиональной пробы"});
  await tabs.getByRole("button",{name:"Расписание"}).click();
  await expect(tabs.getByRole("button",{name:"Расписание"})).toHaveAttribute("aria-pressed","true");
  await expect(tabs.getByRole("button",{name:"О программе"})).toHaveAttribute("aria-pressed","false");
  await page.getByRole("button",{name:"← К профессиональным пробам",exact:true}).click();
  await page.getByRole("button",{name:"← К профессии",exact:true}).click();
  await step.getByRole("button",{name:/Задание в маршруте/}).click();
  await expect.poll(()=>routes.get("prof_001")?.saved).toEqual([]);
});


test("NAV-06: все задания доступны, второе сохраняется и отдельно отображается в маршруте", async ({page,baseURL}) => {
  const {routes}=await fixture(page,baseURL!,10,[],[{step_id:"step_002",title:"Второе самостоятельное задание",profession_id:"prof_001",grade_band:"9-11",task:"Вторая синтетическая задача"}]);
  const cards=page.locator(".self-guided-card");
  await expect(cards).toHaveCount(2);
  const firstCard=cards.filter({hasText:"Учебное самостоятельное задание"});
  const secondCard=cards.filter({hasText:"Второе самостоятельное задание"});
  await expect(firstCard).toBeVisible();
  await expect(secondCard).toBeVisible();
  await secondCard.getByRole("button",{name:"Сохранить задание в маршрут"}).click();
  await expect.poll(()=>routes.get("prof_001")?.saved).toEqual(["step_002"]);
  await expect(firstCard.getByRole("button",{name:"Сохранить задание в маршрут"})).toHaveAttribute("aria-pressed","false");
  await secondCard.getByRole("button",{name:"К моему маршруту"}).click();
  const saved=page.locator(".vector-journey .self-guided-saved");
  await expect(saved).toHaveCount(1);
  await expect(saved).toContainText("Второе самостоятельное задание");
  await saved.getByRole("button",{name:/Задание в маршруте/}).click();
  await expect.poll(()=>routes.get("prof_001")?.saved).toEqual([]);
  await expect(saved).toHaveCount(0);
});


test("WORKSHOP: delayed history, transient error and idempotent retry preserve the original dialog",async({page,baseURL})=>{
  // Synthetic intercepted responses only. This is not a real Gateway acceptance.
  const id="a1234567-1234-4234-8234-123456789012";
  const oldQuestion="Чем занимается специалист?",oldAnswer="Синтетический сохранённый ответ.";
  const nextQuestion="Какие навыки мне пригодятся?",nextAnswer="Синтетический ответ на продолжение.";
  let releaseList!:()=>void;
  const listGate=new Promise<void>(resolve=>{releaseList=resolve;});
  let listRequests=0,historyRequests=0;
  const sent:Array<{conversation_id:string;request_id:string;question:string}>=[];
  await page.route("**/api/profession-assistant/**",async route=>{
    const req=route.request(),url=new URL(req.url());
    const json=(body:unknown,status=200)=>route.fulfill({status,contentType:"application/json",body:JSON.stringify(body)});
    if(url.pathname.endsWith("/conversations")){
      if(url.searchParams.has("profession_id"))return json({quota:{profession_limit:3,profession_remaining:2,daily_limit:null,daily_remaining:null}});
      if(url.searchParams.has("conversation_id")){
        historyRequests++;
        if(historyRequests===1)return json({error:"temporary_error"},503);
        return json({data:[{question:oldQuestion,answer:oldAnswer,status:"success",sources:[{id:"prof_001",title:"Каталог Вектора"}],created_at:"2026-12-15T00:00:00Z"}]});
      }
      listRequests++;
      await listGate;
      return json({data:[{id,profession_id:"prof_001"}]});
    }
    if(url.pathname.endsWith("/message")&&req.method()==="POST"){
      sent.push(req.postDataJSON());
      if(sent.length===1)return json({error:"assistant_provider_unavailable"},502);
      return json({conversation_id:id,status:"success",answer:nextAnswer,sources:[{id:"prof_001",title:"Каталог Вектора"}],source_type:"internal",replayed:true});
    }
    return route.abort();
  });
  try {
    await fixture(page,baseURL!,10);
    const workshop=page.locator(".workshop");
    const box=workshop.getByRole("textbox",{name:"Твой вопрос"});
    await expect.poll(()=>listRequests).toBeGreaterThan(0);
    await expect(box).toBeDisabled();
    await expect(workshop.getByRole("button",{name:"Спросить",exact:true})).toBeDisabled();
    expect(sent).toHaveLength(0);
    releaseList();
    const retryHistory=workshop.getByRole("button",{name:"Повторить загрузку"});
    await expect(retryHistory).toBeVisible();
    await expect(box).toBeDisabled();
    await retryHistory.click();
    await expect(workshop.getByText(oldAnswer,{exact:true})).toBeVisible();
    await expect(box).toBeEnabled();
    await box.fill(nextQuestion);
    await workshop.getByRole("button",{name:"Спросить",exact:true}).click();
    await expect(workshop.getByRole("alert")).toContainText("Лимит за этот вопрос не списан");
    await expect(workshop.getByRole("button",{name:"Повторить",exact:true})).toBeVisible();
    await workshop.getByRole("button",{name:"Повторить",exact:true}).click();
    await expect(workshop.getByText(nextAnswer,{exact:true})).toBeVisible();
    expect(sent).toHaveLength(2);
    expect(sent[0].conversation_id).toBe(id);
    expect(sent[1]).toEqual(sent[0]);
    await expect(workshop.locator(".workshop-message-user").filter({hasText:nextQuestion})).toHaveCount(1);
    await expect(workshop.getByText(oldAnswer,{exact:true})).toBeVisible();
    await expect(workshop.locator(".workshop-sources").last()).toContainText("Каталог Вектора");
    for(const width of [1440,768,390,320]){
      await page.setViewportSize({width,height:900});
      await expect(workshop.getByText(nextAnswer,{exact:true})).toBeVisible();
      const bounds=await workshop.evaluate(el=>({width:el.getBoundingClientRect().width,scrollWidth:el.scrollWidth,clientWidth:el.clientWidth}));
      expect(bounds.scrollWidth).toBeLessThanOrEqual(bounds.clientWidth+1);
    }
  }finally{releaseList();}
});

test("WORKSHOP: Retry-After blocks duplicate sends and keeps the original request for manual retry", async ({ page, baseURL }) => {
  // Synthetic HTTP failures exercise the client only. No provider or production write.
  const sent: Array<{request_id: string; question: string}> = [];
  await page.route("**/api/profession-assistant/**", async route => {
    const req = route.request(), url = new URL(req.url());
    if (url.pathname.endsWith("/conversations")) {
      return route.fulfill({ json: { latest_conversation_id: null, quota: {
        profession_limit: 3, profession_remaining: 3, daily_limit: null, daily_remaining: null,
      } } });
    }
    if (!url.pathname.endsWith("/message") || req.method() !== "POST") return route.abort();
    sent.push(req.postDataJSON());
    if (sent.length === 1) {
      return route.fulfill({ status: 429, headers: { "Retry-After": "2" }, json: { error: "capacity" } });
    }
    return route.fulfill({ status: 503, json: { error: "assistant_request_expired" } });
  });
  await fixture(page, baseURL!, 10);
  const workshop = page.locator(".workshop");
  const box = workshop.getByRole("textbox", { name: "Твой вопрос" });
  const send = workshop.getByRole("button", { name: "Спросить", exact: true });
  const retry = workshop.getByRole("button", { name: "Повторить", exact: true });
  await box.fill("Что делает специалист?");
  await send.click();
  await expect(retry).toBeVisible();
  await expect(retry).toBeDisabled({ timeout: 1000 });
  await box.fill("Как этому научиться?");
  await expect(send).toBeDisabled();
  await expect(retry).toBeEnabled();
  expect(sent).toHaveLength(1);
  await retry.click();
  await expect(workshop.getByRole("alert")).toContainText("временно недоступна");
  expect(sent).toHaveLength(2);
  expect(sent[1]).toEqual(sent[0]);
  await expect(box).toHaveValue("Как этому научиться?");
  await expect(workshop.locator(".workshop-message-user")).toHaveCount(1);
});
