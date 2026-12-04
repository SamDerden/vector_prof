import { expect, test, type Page } from "@playwright/test";

const SESSION = "12345678-1234-4234-8234-123456789012";
const first = { professionId:"prof_001", catalogProfessionId:"prof_001", title:"Учебная профессия А", reason:"Синтетическая гипотеза для теста", whatDoes:"Учебное описание", trials:[{id:"trial_001",title:"Учебная профпроба",description:"Тестовый пример"}], programs:[{id:"prog_001",title:"Учебный кружок",organization:"Учебный центр",org_type:"центр"},{id:"prog_002",title:"Учебный вуз",organization:"Учебный вуз",org_type:"вуз"},{id:"prog_003",title:"Учебная программа",organization:"Учебный организатор",org_type:"иная"}] };
const second = { ...first, professionId:"prof_002", catalogProfessionId:"prof_002", title:"Учебная профессия Б", trials:[], programs:[] };
const categories=["Профессиональные пробы","Кружки и курсы","Вузы и колледжи","Образовательные программы"];

// Tests the actual browser bundle, using ONLY synthetic API replies. No API
// request, session UUID, cookie, AI request or database write reaches production.
async function fixture(page:Page, baseURL:string, grade:number) {
  const origin=new URL(baseURL).origin;
  const routes=new Map<string,{professionKey:string;completed:number[];saved:string[];version:number;updatedAt:string}>();
  const writes:string[]=[];
  await page.context().route("**/*",async route=>{
    const req=route.request(), url=new URL(req.url()), path=url.pathname;
    if(path.startsWith("/api/")){
      const json=(data:unknown,status=200)=>route.fulfill({status,contentType:"application/json",body:JSON.stringify(data)});
      if(path==="/api/session")return json({recommendation:{summary:"Синтетический профиль",hypotheses:[first,second],interestTags:["техника"],activities:[]}});
      if(path==="/api/auth/me")return json({authenticated:false,user:null});
      if(path==="/api/education-route"){
        if(req.method()==="GET"){
          const saved=routes.get(url.searchParams.get("professionKey")||"");
          return saved?json(saved):json({error:"Not found"},404);
        }
        if(req.method()==="PUT"){
          const body=req.postDataJSON();
          const saved={professionKey:body.professionKey,completed:body.completed,saved:body.saved,version:(routes.get(body.professionKey)?.version||0)+1,updatedAt:new Date().toISOString()};
          routes.set(body.professionKey,saved);writes.push(body.professionKey);return json(saved);
        }
      }
      if(path==="/api/self-guided-steps")return json({data:url.searchParams.get("professionId")==="prof_001"?[{step_id:"step_001",title:"Учебное самостоятельное задание",profession_id:"prof_001",grade_band:grade>=9?"9-11":"5-8",task:"Синтетическая задача",related_existing_trial_id:"trial_001"}]:[],count:1,source:"freeze"});
      if(path==="/api/profession-assistant/conversations")return json({data:[],quota:{remaining:3,limit:3}});
      if(path==="/api/demo/students")return json({data:[]});
      if(path==="/api/clarification/questions")return json({data:[]});
      return json({error:"Blocked by navigation fixture"},503);
    }
    if(url.origin!==origin||!["GET","HEAD"].includes(req.method()))return route.abort();
    return route.continue();
  });
  await page.addInitScript(({grade,session})=>{
    sessionStorage.setItem("vector-active-context",JSON.stringify({mode:"own",grade,studentId:1}));
    localStorage.setItem("X-Session-ID",session);
  },{grade,session:SESSION});
  await page.goto("/?resume=1");
  await expect(page.getByRole("heading",{name:"Мой профиль интересов"})).toBeVisible();
  await page.getByRole("button",{name:"Посмотреть профессиональные гипотезы"}).click();
  await expect(page.getByRole("heading",{name:"Мои профессиональные гипотезы"})).toBeVisible();
  await page.locator(".vector-direction").filter({hasText:first.title}).getByRole("button",{name:"Изучить профессию"}).click();
  await expect(page.getByRole("heading",{name:first.title,exact:true})).toBeVisible();
  return {routes,writes};
}

async function goCategory(page:Page,name:string){
  await page.locator(".vector-profession-category-grid").getByRole("button",{name:new RegExp(name)}).click();
  await expect(page.locator(".vector-opportunities h1")).toHaveText(name);
  await expect(page.locator(".vector-opportunities-hero")).toContainText(first.title);
}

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
