import { test, expect, type Page } from "@playwright/test";

const sizes = [320,360,375,390,430,768,1024,1280,1440,1920];

async function checkLayout(page: Page, selector: string) {
  await page.locator(selector).first().waitFor({state:"visible"});
  await page.locator(selector+" img").evaluateAll(async images=>{
    await Promise.all(images.filter(i=>i.getBoundingClientRect().width>0).map(i=>{
      const img=i as HTMLImageElement; return img.decode().catch(()=>{});
    }));
  });
  const errors=await page.locator(selector).evaluateAll(roots=>{
    const issues:string[]=[];
    const visible=(e:Element)=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=="hidden"};
    for(const root of roots){
      if(!visible(root))continue;
      const bounds=root.getBoundingClientRect();
      const art=Array.from(root.querySelectorAll("img")).filter(visible);
      const text=Array.from(root.querySelectorAll("h1,h2,h3,p,strong,.age-desc,.age-badge,.age-arrow,.pill")).filter(visible);
      for(const img of art){
        const r=img.getBoundingClientRect();
        if(!(img as HTMLImageElement).naturalWidth)issues.push("broken image: "+img.getAttribute("src"));
        if(r.left<bounds.left-2||r.right>bounds.right+2||r.top<bounds.top-2||r.bottom>bounds.bottom+2)issues.push("image outside layout: "+img.getAttribute("src"));
        for(const t of text){
          const q=t.getBoundingClientRect();
          if(Math.min(r.right,q.right)-Math.max(r.left,q.left)>2&&Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top)>2)issues.push("image/text intersection: "+t.textContent?.slice(0,80));
        }
      }
    }
    if(document.documentElement.scrollWidth>window.innerWidth+2)issues.push("horizontal overflow");
    return issues;
  });
  expect(errors).toEqual([]);
}

test("Главная: иллюстрации и текст не пересекаются на 10 размерах",async({page},info)=>{
  test.setTimeout(180000);
  await page.goto("/");
  for(const width of sizes){
    await page.setViewportSize({width,height:900});
    await checkLayout(page,"main>.hero, .ages .age-card");
    await page.screenshot({path:info.outputPath("home-"+width+".png"),fullPage:true,animations:"disabled"});
  }
});

test("Демо: заголовок и маскот разделены на 10 размерах",async({page},info)=>{
  test.setTimeout(180000);
  await page.goto("/");
  await page.getByRole("button",{name:"Посмотреть пример →",exact:true}).click();
  for(const width of sizes){
    await page.setViewportSize({width,height:900});
    await checkLayout(page,".demo-screen .demo-banner");
    await page.screenshot({path:info.outputPath("demo-"+width+".png"),fullPage:true,animations:"disabled"});
  }
});
