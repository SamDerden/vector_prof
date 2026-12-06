import { test, expect } from "@playwright/test";
import { readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

test("Маскоты: исходные PNG, альфа-канал, границы и контактный лист", async ({ page, baseURL }, info) => {
  test.setTimeout(180000);
  const files = ["leshii","snegurochka"].flatMap(character =>
    readdirSync(join("public","assets","mascots",character)).filter(name=>name.endsWith(".png")).sort().map(name=>"/assets/mascots/"+character+"/"+name));
  expect(files.length).toBeGreaterThan(0);
  await page.goto("/");
  const report = await page.evaluate(async (paths) => {
    const rows = [];
    for (const path of paths) {
      const response = await fetch(path);
      if (!response.ok) { rows.push({path,error:"HTTP "+response.status}); continue; }
      const bitmap = await createImageBitmap(await response.blob());
      const canvas = document.createElement("canvas");
      canvas.width=bitmap.width; canvas.height=bitmap.height;
      const ctx=canvas.getContext("2d",{willReadFrequently:true})!;
      ctx.drawImage(bitmap,0,0);
      const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;
      let minX=canvas.width,minY=canvas.height,maxX=-1,maxY=-1,transparent=0;
      for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
        const a=data[(y*canvas.width+x)*4+3];
        if(a<255)transparent++;
        if(a>32){minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);}
      }
      rows.push({path,width:canvas.width,height:canvas.height,hasTransparency:transparent>0,contentBounds:{minX,minY,maxX,maxY},touchesEdge:minX===0||minY===0||maxX===canvas.width-1||maxY===canvas.height-1,lowResolution:Math.min(canvas.width,canvas.height)<256});
      bitmap.close();
    }
    return rows;
  },files);
  writeFileSync(info.outputPath("mascot-inventory.json"),JSON.stringify(report,null,2));
  expect(report.filter(row=>"error" in row)).toEqual([]);
  await page.setViewportSize({width:1280,height:900});
  const html=files.map(path=>'<figure><img src="'+baseURL+path+'"><figcaption>'+path.split("/").pop()+'</figcaption></figure>').join("");
  await page.setContent('<style>body{margin:16px;background:#fff;color:#17263d;font:14px Arial;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px}figure{margin:0;padding:8px;border:1px solid #dce5ef}img{width:100%;height:160px;object-fit:contain;background:#e8f4f6}figcaption{overflow-wrap:anywhere}</style>'+html);
  await page.locator("img").evaluateAll(async images=>{await Promise.all(images.map(img=>(img as HTMLImageElement).decode()))});
  await page.screenshot({path:info.outputPath("mascot-contact-sheet.png"),fullPage:true});
});
