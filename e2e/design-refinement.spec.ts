import { test, expect } from "@playwright/test";

test("Главная: основной призыв, адаптивность и отсутствие горизонтальной прокрутки", async ({ page }, testInfo) => {
  for (const width of [320,375,390,430,768,1024,1280,1440,1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const hero = page.locator("main > .hero");
    await expect(hero.getByRole("heading", { level: 1 })).toHaveText(/Твоё будущее/);
    await expect(hero.getByRole("button", { name: /Начать исследование/ })).toBeVisible();
    await expect(hero.getByRole("button", { name: /Демо-версия/ })).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
    if (width === 390 || width === 1440) {
      await page.evaluate(async () => { await document.fonts.ready; });
      await testInfo.attach("home-" + width, { body: await page.screenshot({ fullPage: true, animations: "disabled" }), contentType: "image/png" });
    }
  }
  await page.locator("main > .hero").getByRole("button", { name: /Начать исследование/ }).click();
  await expect(page.getByRole("navigation", { name: "Хлебные крошки" })).toBeVisible();
});
