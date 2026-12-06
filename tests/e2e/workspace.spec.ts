import { test, expect } from "@playwright/test";
test("öğretmen taslak oluşturur, düzenler, kaydeder, indirir ve siler", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Küçük keşifler, büyük başlangıçlar." }),
  ).toBeVisible();
  await page.screenshot({ path: "../onizleme.png", fullPage: true });
  await page
    .getByRole("button", { name: "Günlük plan oluştur", exact: true })
    .first()
    .click();
  await page.getByLabel("Tema / konu").fill("Sonbahar yaprakları");
  await page.getByRole("button", { name: "Demo plan oluştur" }).click();
  await expect(page.getByLabel("Plan başlığı")).toHaveValue(
    /Sonbahar yaprakları/,
  );
  await page.getByLabel("Plan başlığı").fill("Sınıfımızın sonbahar planı");
  await page
    .getByLabel("Aile katılımı", { exact: true })
    .fill("Birlikte yaprak resmi çizelim.");
  await page.getByRole("button", { name: "Planı kaydet", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("kaydedildi");
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Word indir" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("okuloncesi-plan.docx");
  const path = await download.path();
  expect(path).toBeTruthy();
  await page.reload();
  await page
    .getByRole("button", { name: /^Planlarım/ })
    .first()
    .click();
  await page
    .getByRole("button", { name: /Sınıfımızın sonbahar planı/ })
    .click();
  await expect(page.getByLabel("Aile katılımı", { exact: true })).toHaveValue(
    "Birlikte yaprak resmi çizelim.",
  );
  await page.emulateMedia({ media: "print" });
  await expect(
    page.getByRole("heading", { name: "Sınıfımızın sonbahar planı" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Planı kaydet", exact: true }),
  ).toBeHidden();
  await page.pdf({ path: "test-results/ornek-plan.pdf", format: "A4" });
  await page.emulateMedia({ media: "screen" });
  await page.getByRole("button", { name: "Sil", exact: true }).click();
  await page.getByRole("button", { name: "Evet, sil" }).click();
  await expect(
    page.getByRole("heading", { name: "İlk planınız için yer hazır." }),
  ).toBeVisible();
});
test("arşiv filtreleri, etkinlik ve telefon görünümü", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page
    .getByRole("button", { name: "Hazır plan arşivi", exact: true })
    .click();
  await page
    .getByRole("combobox", { name: "Alana göre filtrele" })
    .selectOption("Matematik");
  await expect(page.locator(".plan-card")).toHaveCount(1);
  await page.getByLabel("Planlarda ara").fill("bulunmayan");
  await expect(
    page.getByRole("heading", { name: "Aramanıza uygun plan bulunamadı." }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Etkinlik oluşturucu", exact: true })
    .click();
  await page.getByLabel("Etkinlik süresi (dakika)").fill("30");
  await page.getByRole("button", { name: "Demo etkinlik oluştur" }).click();
  await expect(
    page.getByRole("heading", { name: "Etkinlik süreci", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});
test("API hataları ve demo modu", async ({ request }) => {
  expect(
    (await request.post("/api/generate", { data: { theme: "x" } })).status(),
  ).toBe(400);
  expect(
    (
      await request.post("/api/generate", {
        headers: { "Content-Type": "application/json" },
        data: "{bad",
      })
    ).status(),
  ).toBe(400);
  const input = {
    kind: "daily",
    date: "2026-12-06",
    age: "48-60 Ay",
    area: "Fen",
    theme: "Renkler",
    duration: 120,
    children: 20,
    materials: "",
    notes: "",
  };
  expect(
    (
      await request.post("/api/generate", {
        headers: { origin: "https://untrusted.example" },
        data: input,
      })
    ).status(),
  ).toBe(403);
  const response = await request.post("/api/generate", { data: input });
  expect(response.status()).toBe(200);
  expect((await response.json()).mode).toBe("demo");
  expect(
    (
      await request.post("/api/generate", {
        data: input,
        headers: { "x-generation-mode": "ai" },
      })
    ).status(),
  ).toBe(503);
});
