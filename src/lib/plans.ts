import { z } from "zod";

export const AREAS = [
  "Türkçe",
  "Matematik",
  "Fen",
  "Sosyal",
  "Hareket ve Sağlık",
  "Sanat",
  "Müzik",
] as const;
export const AGES = ["36-48 Ay", "48-60 Ay", "60-72 Ay"] as const;
export const SOURCES = [
  {
    title: "MEB · Okul Öncesi Eğitim Programı (2024), Bölüm 4",
    url: "https://tegm.meb.gov.tr/meb_iys_dosyalar/2024_09/20104013_2024programokuloncesionayli.pdf",
    note: "Yedi alanın adları",
  },
  {
    title: "Türkiye Yüzyılı Maarif Modeli · Okul Öncesi",
    url: "https://tymm.meb.gov.tr/ogretim-programlari/ders/okul-oncesi",
    note: "36-48, 48-60 ve 60-72 ay grupları",
  },
  {
    title: "MEB · Günlük Plan Örneği",
    url: "https://tymm.meb.gov.tr/okul-oncesi/unite/482",
    note: "Plan bölümleri için başvuru; içeriklerimiz özgün örnek taslaklardır",
  },
];
export const inputSchema = z.object({
  kind: z.enum(["daily", "activity"]),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine((s) => {
      const d = new Date(`${s}T12:00:00Z`);
      return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === s;
    }, "Geçerli bir tarih seçin."),
  age: z.enum(AGES),
  area: z.enum(AREAS),
  theme: z.string().trim().min(2).max(100),
  duration: z.number().int().min(15).max(240),
  children: z.number().int().min(1).max(40),
  materials: z.string().trim().max(500),
  notes: z.string().trim().max(1000),
});
export type PlanInput = z.infer<typeof inputSchema>;
export const contentSchema = z.object({
  title: z.string().min(1).max(180),
  sections: z
    .array(
      z.object({
        heading: z.string().min(1).max(120),
        body: z.string().min(1).max(10000),
      }),
    )
    .min(3)
    .max(16),
});
export const planSchema = contentSchema.extend({
  id: z.string(),
  input: inputSchema,
  mode: z.enum(["demo", "ai"]),
  updatedAt: z.string(),
});
export type Plan = z.infer<typeof planSchema>;
export const NOTICE =
  "Öğretmen incelemesi gerektiren örnek taslak. MEB onayı veya programla tam uyum iddiası taşımaz. Öğrenme çıktıları ve süreç bileşenleri öğretmen tarafından resmî programdan seçilmelidir.";
export function today() {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Istanbul",
  }).format(new Date());
}
export function defaults(): PlanInput {
  return {
    kind: "daily",
    date: today(),
    age: "48-60 Ay",
    area: "Fen",
    theme: "Doğanın renkleri",
    duration: 120,
    children: 20,
    materials: "Renkli kâğıtlar, boya kalemleri, büyük yaprak görselleri",
    notes: "",
  };
}
const areaActivities: Record<(typeof AREAS)[number], string> = {
  Türkçe:
    "Tema ile ilgili bir görsel seçin. Çocukların görseli inceleyip kendi cümleleriyle anlatmasına fırsat verin. Birlikte kısa bir öykü oluşturun; her çocuk isterse bir cümle veya bir hareketle katkı sunsun.",
  Matematik:
    "Büyük ve güvenli nesneleri renk, biçim veya büyüklüklerine göre gruplandırın. Çocuklardan gruplama nedenlerini açıklamalarını isteyin. Grupları birlikte sayın ve az-çok ilişkisini konuşun.",
  Fen: "Görsellerin veya güvenli nesnelerin renk, doku ve biçimlerini inceleyin. Önce çocukların tahminlerini dinleyin; ardından benzerlik ve farklılıkları gözlemleyip çizerek anlatmalarını isteyin.",
  Sosyal:
    "Tema ile ilgili bir ortak yaşam durumu canlandırın. Sırayla konuşma, birlikte karar verme ve yardımlaşma üzerine çocukların önerilerini dinleyin; küçük gruplarda bir çözüm denemelerine alan açın.",
  "Hareket ve Sağlık":
    "Kaymaz ve engelsiz bir alanda geniş aralıklı hareket istasyonları hazırlayın. Yürüme, uzanma ve denge hareketlerini çocukların gereksinimlerine göre uyarlayın. Dinlenme ve su molası verin; yarış ve eleme kullanmayın.",
  Sanat:
    "Çocukların tema üzerine renk ve malzeme seçerek özgün bir çalışma yapmasını destekleyin. Tek tip ürün modeli göstermeyin; isteyen çocuk çalışmasını anlatsın. Ürünleri birlikte inceleyin.",
  Müzik:
    "Tema ile ilgili sözcüklerden basit ritimler oluşturun. Alkış ve beden perküsyonu ile ritmi tekrarlayın; çocuklara kendi ritimlerini önerme fırsatı verin. Ses düzeyini düşük tutun ve sessiz katılım seçeneği sunun.",
};
export function demoPlan(input: PlanInput, id = crypto.randomUUID()): Plan {
  const active = input.kind === "activity";
  const ageNote =
    input.age === "36-48 Ay"
      ? "Tek adımlı yönergeler ve kısa tekrarlar kullanın; yetişkin rehberliğini artırın."
      : input.age === "48-60 Ay"
        ? "İki adımlı yönergeler ve küçük grup çalışmaları kullanın; çocukların seçimlerine yer verin."
        : "Çocukların kendi sorularını üretmesini, çözüm önermesini ve süreçte sorumluluk almasını destekleyin.";
  const preparation = `Tema: ${input.theme}. ${input.children} çocuk için malzemeleri küçük gruplara paylaştırın. Materyaller: ${input.materials || "Büyük görsel kartlar, kâğıt ve boya kalemleri"}. Malzemeleri yaşa uygunluk, alerji ve hijyen açısından kontrol edin; küçük parçaları kullanmayın. ${ageNote}`;
  const learning = `${input.theme} teması üzerinden ilerleyin. ${areaActivities[input.area]} Katılmak istemeyen çocuk gözlemci olabilir. Öğrenme çıktısı kodları bu taslakta otomatik atanmaz; ilgili yaş grubunun resmî programından öğretmen seçimi gerekir.`;
  const sections = active
    ? [
        { heading: "Hazırlık ve materyaller", body: preparation },
        {
          heading: "Etkinlik süreci",
          body: `Toplam ${input.duration} dakika: yaklaşık ${Math.round(input.duration * 0.2)} dakika tanışma ve hazırlık, ${Math.round(input.duration * 0.6)} dakika uygulama, kalan sürede paylaşım ve toparlanma. Gerektiğinde mola verin. ${learning}`,
        },
      ]
    : [
        {
          heading: "Güne başlama ve hazırlık",
          body: `${preparation} Çemberde çocukların duygu ve düşüncelerini dinleyin; günün akışını birlikte konuşun.`,
        },
        {
          heading: "Günlük akış",
          body: `Önerilen toplam süre ${input.duration} dakika. Karşılama ve serbest oyun: ${Math.round(input.duration * 0.2)} dk. Alan etkinliği: ${Math.round(input.duration * 0.35)} dk. Hijyen, beslenme ve dinlenme: ${Math.round(input.duration * 0.2)} dk. Paylaşım, oyun ve gün sonu: kalan süre. Süreleri sınıfınızın günlük düzenine ve çocukların ihtiyaçlarına göre değiştirin.`,
        },
        { heading: `${input.area} · Öğrenme süreci`, body: learning },
      ];
  sections.push(
    {
      heading: "Farklılaştırma",
      body: `${ageNote} Görsel yönerge, ek süre, büyük boy materyal ve oturarak katılım seçenekleri sunun. Hızlı tamamlayan çocuklardan farklı bir çözüm veya yeni bir soru üretmelerini isteyin. Bireysel gereksinimler için öğretmen uyarlaması gerekir.${input.notes ? ` Öğretmenin ek notu: ${input.notes}` : ""}`,
    },
    {
      heading: "Öğrenme kanıtları ve değerlendirme",
      body: `“${input.theme} ile ilgili ne fark ettin?”, “Hangi malzemeyi neden seçtin?”, “Bir daha deneseydin neyi değiştirirdin?” sorularını sorun. Katılım, açıklama ve deneme süreçlerini kısa gözlem notlarıyla kaydedin. Çocukları birbirleriyle karşılaştırmayın.`,
    },
    {
      heading: "Aile katılımı",
      body: `Ailelere ${input.theme.toLocaleLowerCase("tr")} üzerine evde kısa bir sohbet ve çizim önerin. Malzeme satın alma veya fotoğraf paylaşma zorunluluğu koymayın.`,
    },
    { heading: "Program ve öğretmen kontrolü", body: NOTICE },
  );
  return {
    id,
    input,
    mode: "demo",
    title: `${input.theme}: ${input.area} ${active ? "etkinliği" : "günlük planı"}`,
    sections,
    updatedAt: new Date().toISOString(),
  };
}
export function archivePlans(): Plan[] {
  return [
    { area: "Fen", theme: "Doğanın renkleri", age: "48-60 Ay" },
    { area: "Matematik", theme: "Şekillerle keşif", age: "60-72 Ay" },
    { area: "Türkçe", theme: "Bir hikâye, bin hayal", age: "36-48 Ay" },
    { area: "Sanat", theme: "Benim renkli dünyam", age: "48-60 Ay" },
    { area: "Müzik", theme: "Ritimle merhaba", age: "36-48 Ay" },
    { area: "Hareket ve Sağlık", theme: "Hareketli bir gün", age: "60-72 Ay" },
    { area: "Sosyal", theme: "Birlikte daha güzel", age: "48-60 Ay" },
  ].map((p, i) =>
    demoPlan(
      {
        ...defaults(),
        ...p,
        area: p.area as PlanInput["area"],
        age: p.age as PlanInput["age"],
      },
      `archive-${i}`,
    ),
  );
}
