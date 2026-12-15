import { chromium } from "@playwright/test";
import path from "node:path";
import { fileURLToPath } from "node:url";

const out = path.dirname(fileURLToPath(import.meta.url));
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const foreign = [];
page.on("request", (request) => {
  const url = new URL(request.url());
  if (!["127.0.0.1", "localhost"].includes(url.hostname) && url.protocol.startsWith("http")) {
    foreign.push(`${request.method()} ${url.origin}${url.pathname}`);
  }
});

async function crumbs() {
  return page.locator("nav.flow-crumbs li").evaluateAll((items) => items.map((item) => item.innerText.replace(/\s+/g, " ").trim()));
}
async function question() {
  return page.locator(".diagnostic-question, h2, .question-text").first().innerText().catch(async () => {
    const heading = page.getByRole("heading").nth(1);
    return (await heading.count()) ? heading.innerText() : page.locator("main").innerText();
  });
}

await page.goto("http://127.0.0.1:3011/", { waitUntil: "domcontentloaded" });
await page.getByRole("button", { name: "Начать маршрут" }).waitFor();
await page.getByRole("button", { name: /1–5 классы/ }).click();
await page.getByRole("button", { name: "Продолжить" }).click();
await page.getByRole("button", { name: "Далее" }).waitFor({ timeout: 20000 });
const q1 = {
  crumbs: await crumbs(),
  text: (await page.locator("main").innerText()).split("\n").slice(0, 8),
};
await page.screenshot({ path: path.join(out, "diagnostic-q1-1440.png") });
await page.locator("main label, main button.option, main [role=radio], main [role=checkbox]").first().click();
await page.getByRole("button", { name: "Далее" }).click();
await page.waitForTimeout(400);
const q2before = (await page.locator("main").innerText()).split("\n").slice(0, 6);
await page.reload({ waitUntil: "domcontentloaded" });
await page.getByRole("button", { name: "Продолжить анкету" }).waitFor({ timeout: 15000 });
await page.screenshot({ path: path.join(out, "restore-home-1440.png") });
await page.getByRole("button", { name: "Продолжить анкету" }).click();
await page.getByRole("button", { name: "Далее" }).waitFor({ timeout: 20000 });
const q2after = (await page.locator("main").innerText()).split("\n").slice(0, 6);
const restoredCrumbs = await crumbs();

await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(300);
const overflow390 = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2);
await page.screenshot({ path: path.join(out, "diagnostic-q-390.png") });
await page.setViewportSize({ width: 320, height: 568 });
const overflow320 = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2);
await page.screenshot({ path: path.join(out, "diagnostic-q-320.png") });

await page.setViewportSize({ width: 1440, height: 900 });
await page.goto("http://127.0.0.1:3011/", { waitUntil: "domcontentloaded" });
await page.getByRole("button", { name: "Начать маршрут" }).waitFor();
await page.getByRole("button", { name: /6–8 классы/ }).click();
await page.getByRole("button", { name: "Продолжить" }).click();
await page.getByRole("button", { name: "Далее" }).waitFor({ timeout: 20000 });
const mid = { crumbs: await crumbs(), lines: (await page.locator("main").innerText()).split("\n").slice(0, 6) };
await page.goto("http://127.0.0.1:3011/", { waitUntil: "domcontentloaded" });
await page.getByRole("button", { name: "Начать маршрут" }).waitFor();
await page.getByRole("button", { name: /9–11 классы/ }).click();
await page.getByRole("button", { name: "Продолжить" }).click();
await page.getByRole("button", { name: "Далее" }).waitFor({ timeout: 20000 });
const senior = { crumbs: await crumbs(), lines: (await page.locator("main").innerText()).split("\n").slice(0, 6) };

await page.goto("http://127.0.0.1:3011/", { waitUntil: "domcontentloaded" });
await page.getByRole("button", { name: "Демо-версия" }).click();
await page.getByRole("heading", { name: /выбери профиль/i }).waitFor();
await page.waitForTimeout(1500);
const demoAlert = await page.locator("[role=alert]").allInnerTexts();
const cards = await page.locator(".demo-card").count();
await page.getByRole("button", { name: /1–5/ }).click();
const youngNames = await page.locator(".demo-card:visible").evaluateAll((els) => els.map((el) => el.innerText.replace(/\s+/g, " ").trim().slice(0, 40)));
await page.screenshot({ path: path.join(out, "demo-loaded-1440.png") });

console.log(JSON.stringify({
  foreign: [...new Set(foreign)].slice(0, 10),
  q1, q2before, q2after, restoredCrumbs, overflow390, overflow320, mid, senior,
  demoAlert, cards, youngNames,
}, null, 2));
await browser.close();
