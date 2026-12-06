import { describe, it, expect } from "vitest";
import {
  AGES,
  AREAS,
  defaults,
  demoPlan,
  inputSchema,
  planSchema,
  archivePlans,
} from "../src/lib/plans";
describe("Plan verisi", () => {
  it("bütün alanlar ve yaşlarda doğrulanabilir taslak üretir", () => {
    for (const area of AREAS)
      for (const age of AGES) {
        const plan = demoPlan({ ...defaults(), area, age });
        expect(planSchema.safeParse(plan).success).toBe(true);
        expect(plan.mode).toBe("demo");
        expect(plan.sections.map((s) => s.body).join(" ")).toContain(
          "Öğretmen incelemesi",
        );
      }
  });
  it("geçersiz tarih, alan ve sayıları reddeder", () => {
    for (const patch of [
      { date: "2026-02-30" },
      { area: "Kodlama" },
      { children: 0 },
      { duration: 999 },
      { theme: " " },
      { age: "18-24 Ay" },
    ])
      expect(inputSchema.safeParse({ ...defaults(), ...patch }).success).toBe(
        false,
      );
  });
  it("tek etkinliği günlük akıştan ayırır ve notları taşır", () => {
    const p = demoPlan({
      ...defaults(),
      kind: "activity",
      notes: "Açık alan yok.",
      duration: 30,
    });
    expect(p.sections.some((s) => s.heading === "Günlük akış")).toBe(false);
    expect(p.sections.map((s) => s.body).join(" ")).toContain("Açık alan yok.");
    expect(p.sections.map((s) => s.body).join(" ")).toContain("30 dakika");
  });
  it("arşiv yedi alanı kapsar ve benzersiz kimlik taşır", () => {
    const archive = archivePlans();
    expect(new Set(archive.map((p) => p.id)).size).toBe(7);
    expect(new Set(archive.map((p) => p.input.area)).size).toBe(7);
  });
});
