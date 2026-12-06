import { afterEach, describe, it, expect, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "../src/app/api/generate/route";
import { defaults } from "../src/lib/plans";
const request = (live = false, token = "test-code") =>
  new NextRequest("http://localhost/api/generate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(live
        ? { "x-generation-mode": "ai", Authorization: `Bearer ${token}` }
        : {}),
    },
    body: JSON.stringify(defaults()),
  });
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
function enable() {
  vi.stubEnv("OPENAI_API_KEY", "fake-test-key");
  vi.stubEnv("ENABLE_LIVE_AI", "true");
  vi.stubEnv("AI_ACCESS_TOKEN", "test-code");
}
describe("AI sunucu sınırı", () => {
  it("Next iç adresi yerine istek hostunu kontrol eder", async () => {
    const r = new NextRequest("http://localhost:3000/api/generate", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        host: "127.0.0.1:3000",
        origin: "http://127.0.0.1:3000",
      },
      body: JSON.stringify(defaults()),
    });
    expect((await POST(r)).status).toBe(200);
  });
  it("demo için hizmet çağrısı yapmaz", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const response = await POST(request());
    expect(response.status).toBe(200);
    expect((await response.json()).mode).toBe("demo");
    expect(fetch).not.toHaveBeenCalled();
  });
  it("geçersiz erişim kodunu sağlayıcıya gitmeden reddeder", async () => {
    enable();
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    expect((await POST(request(true, "wrong"))).status).toBe(401);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("sağlayıcı hatasında sahte başarı veya demo döndürmez", async () => {
    enable();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("unavailable", { status: 429 })),
    );
    const response = await POST(request(true));
    expect(response.status).toBe(502);
    expect(await response.json()).not.toHaveProperty("mode");
  });
  it("yapısal olarak geçersiz AI çıktısını reddeder", async () => {
    enable();
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          Response.json({
            output: [
              { content: [{ type: "output_text", text: '{"title":"Eksik"}' }] },
            ],
          }),
        ),
    );
    expect((await POST(request(true))).status).toBe(502);
  });
  it("doğrulanan yanıtı güvenilir metadata ve uyarıyla döndürür", async () => {
    enable();
    const content = {
      title: "Örnek AI taslağı",
      sections: [
        { heading: "Hazırlık", body: "Hazırlanın." },
        { heading: "Uygulama", body: "Keşfedin." },
        { heading: "Değerlendirme", body: "Konuşun." },
      ],
    };
    const fetch = vi
      .fn()
      .mockResolvedValue(
        Response.json({
          output: [
            {
              content: [{ type: "output_text", text: JSON.stringify(content) }],
            },
          ],
        }),
      );
    vi.stubGlobal("fetch", fetch);
    const response = await POST(request(true));
    const data = await response.json();
    expect(response.status).toBe(200);
    expect(data.mode).toBe("ai");
    expect(data.sections.at(-1).body).toContain("MEB onayı");
    expect(JSON.stringify(data)).not.toContain("fake-test-key");
    expect(JSON.parse(fetch.mock.calls[0][1].body).store).toBe(false);
  });
});
