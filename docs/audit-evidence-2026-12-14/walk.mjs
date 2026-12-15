import { chromium } from "@playwright/test";
import path from "node:path";
import { fileURLToPath } from "node:url";

const out = path.dirname(fileURLToPath(import.meta.url));
const browser = await chromium.launch({ headless: true });
const notes = [];

async function metrics(page) {
  return page.evaluate(() => ({
    h1: document.querySelector("h1")?.innerText?.replace(/\s+/g, " ").trim() || "",
    crumbs: [...document.querySelectorAll(".crumbs button, .crumbs span, nav.crumbs *")].map((el) => el.innerText.replace(/\s+/g, " ").trim()).filter(Boolean).slice(0, 8),
    overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 2,
    sw: document.documentElement.scrollWidth,
    vw: document.documentElement.clientWidth,
    alert: [...document.querySelectorAll("[role=alert]")].map((el) => el.innerText.replace(/\s+/g, " ").trim()).filter(Boolean).slice(0, 3),
  }));
}

for (const [w, h] of [[1440, 900], [768, 1024], [390, 844], [320, 568]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  const js = [];
  page.on("pageerror", (error) => js.push(error.message.slice(0, 180)));
  await page.goto("http://127.0.0.1:3011/", { waitUntil: "domcontentloaded", timeout: 45000 });
  await page.getByRole("button", { name: "Начать маршрут" }).waitFor({ timeout: 20000 });
  const home = await metrics(page);
  await page.screenshot({ path: path.join(out, `home-${w}.png`) });
  let menu = null;
  if (w <= 1050) {
    await page.getByRole("button", { name: "Меню" }).click();
    menu = await page.locator("#primary-nav a, #primary-nav button").evaluateAll((els) => els.map((el) => ({
      text: el.innerText.replace(/\s+/g, " ").trim(),
      h: el.getBoundingClientRect().height,
    })));
    await page.screenshot({ path: path.join(out, `menu-${w}.png`) });
    await page.getByRole("button", { name: "Закрыть" }).click();
  }
  await page.getByRole("button", { name: /1–5 классы/ }).click();
  await page.getByRole("heading", { name: "Моё путешествие открытий" }).waitFor({ timeout: 10000 });
  const young = await metrics(page);
  await page.screenshot({ path: path.join(out, `track-1-5-${w}.png`) });
  notes.push({ w, home, menu, young, js });
  await page.close();
}

const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto("http://127.0.0.1:3011/", { waitUntil: "domcontentloaded" });
await page.getByRole("button", { name: "Начать маршрут" }).waitFor();
await page.getByRole("button", { name: /6–8 классы/ }).click();
const mid = await metrics(page);
await page.screenshot({ path: path.join(out, "track-6-8-1440.png") });
await page.goto("http://127.0.0.1:3011/", { waitUntil: "domcontentloaded" });
await page.getByRole("button", { name: "Начать маршрут" }).waitFor();
await page.getByRole("button", { name: /9–11 классы/ }).click();
const older = await metrics(page);
await page.screenshot({ path: path.join(out, "track-9-11-1440.png") });

await page.goto("http://127.0.0.1:3011/", { waitUntil: "domcontentloaded" });
await page.getByRole("button", { name: "Начать маршрут" }).click();
const start = await metrics(page);
await page.screenshot({ path: path.join(out, "start-1440.png") });
await page.locator("select").selectOption("2");
await page.getByRole("button", { name: "Начать анкету" }).click();
await page.getByRole("heading", { name: "Моё путешествие открытий" }).waitFor();
const buttons = await page.getByRole("button").evaluateAll((els) => els.map((el) => el.innerText.replace(/\s+/g, " ").trim()).filter(Boolean).slice(0, 12));
await page.screenshot({ path: path.join(out, "child-select-grade2-1440.png") });

await page.goto("http://127.0.0.1:3011/", { waitUntil: "domcontentloaded" });
await page.getByRole("button", { name: "Демо-версия" }).click();
await page.waitForTimeout(2000);
const demo = await metrics(page);
const cards = await page.locator(".demo-card").count();
await page.screenshot({ path: path.join(out, "demo-1440.png") });

await page.setViewportSize({ width: 390, height: 844 });
await page.goto("http://127.0.0.1:3011/account", { waitUntil: "domcontentloaded" });
const account = await metrics(page);
await page.screenshot({ path: path.join(out, "account-390.png") });
await page.goto("http://127.0.0.1:3011/how-it-works", { waitUntil: "domcontentloaded" });
const how = await metrics(page);
await page.screenshot({ path: path.join(out, "how-390.png") });
await page.goto("http://127.0.0.1:3011/about", { waitUntil: "domcontentloaded" });
const about = await metrics(page);
await page.screenshot({ path: path.join(out, "about-390.png") });

console.log(JSON.stringify({ notes, mid, older, start, buttons, demo, cards, account, how, about }, null, 2));
await browser.close();
