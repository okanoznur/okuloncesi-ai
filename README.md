# OkulÖncesi AI

Türkçe okul öncesi eğitim planlama uygulamasının **çalışan taslağı**. Next.js App Router, TypeScript ve Tailwind CSS ile hazırlanmıştır. Tam teşekküllü bir okul yönetim ürünü değildir.

## Taslakta neler var?

- Öğretmen paneli, günlük plan formu ve tek etkinlik oluşturucu
- Yaş grubu, alan, tema, tarih, süre, çocuk sayısı, materyal ve uyarlama notları
- Yedi alanda özgün örneklerden oluşan hazır plan arşivi; arama ve alan filtresi
- Plan başlığı ve bölüm metinlerini düzenleme, bu tarayıcıda kaydetme, yeniden açma ve onayla silme
- Gerçek `.docx` indirme ve tarayıcının **PDF olarak kaydet / Yazdır** özelliği
- Açıkça etiketlenmiş şablon tabanlı demo modu; isteğe bağlı sunucu tarafı OpenAI bağlantısı
- Telefon görünümü, klavye erişimi, boş durumlar ve hata mesajları

## Kurulum

Node.js 20.9+ gerekir (Node 24 önerilir). pnpm veya npm kullanılabilir.

```sh
pnpm install --frozen-lockfile
cp .env.example .env.local
pnpm dev
```

Tarayıcıda http://localhost:3000 adresini açın. Anahtar eklemeden demo çalışır. Alternatif: `npm install` ve `npm run dev` (bu depoda kilit dosyası pnpm içindir).

Üretim derlemesi:

```sh
pnpm build
pnpm start
```

## Demo ve gerçek AI

Demo modu **AI çağrısı yapmaz**. Form verilerini, alan ve yaş grubuna göre değişen örnek şablonlara yerleştirir. Eğitsel içerik üretiminin veya program uyumunun doğrulandığı anlamına gelmez.

İsteğe bağlı gerçek AI için `.env.local` dosyasında:

```dotenv
OPENAI_API_KEY=kendinize_ait_anahtar
OPENAI_MODEL=gpt-4.1-mini
ENABLE_LIVE_AI=true
AI_ACCESS_TOKEN=uzun_rastgele_bir_erisim_kodu
```

Sunucuyu yeniden başlatın. Formda gerçek AI seçeneğini açın ve kendi belirlediğiniz erişim kodunu girin. Anahtar tarayıcıya gönderilmez; erişim kodu yalnızca bellekte tutulur. AI isteği sırasında form alanları OpenAI hizmetine gönderilir ve ücret doğurabilir. Çocuk adı, sağlık bilgisi veya başka kişisel veri girmeyin. Responses API çağrısı `store: false` kullanır; sağlayıcının veri politikaları ayrıca geçerlidir. Sağlayıcı hatası sessizce demo içeriğine çevrilmez; kullanıcıya hata gösterilir.

Gerçek AI için erişim kodu basit bir prototip korumasıdır. Üyelik, hesap bazlı kota, çoklu cihaz eşitleme, veritabanı ve dağıtık hız sınırlama eklenmemiştir. Gerçek anahtarla herkese açık hizmete dönüştürmeden önce bu parçaları tamamlayın. Varsayılan demo kurulumunda anahtar veya haricî hizmet gerekmiyor.

## MEB kaynakları ve sınırlar

Kontrol tarihi: **6 Aralık 2026**.

- [2024 Okul Öncesi Eğitim Programı, Bölüm 4](https://tegm.meb.gov.tr/meb_iys_dosyalar/2024_09/20104013_2024programokuloncesionayli.pdf): Türkçe, Matematik, Fen, Sosyal, Hareket ve Sağlık, Sanat, Müzik alan adları.
- [Türkiye Yüzyılı Maarif Modeli – Okul Öncesi](https://tymm.meb.gov.tr/ogretim-programlari/ders/okul-oncesi): 36-48, 48-60 ve 60-72 ay grupları.
- [Resmî günlük plan örneği](https://tymm.meb.gov.tr/okul-oncesi/unite/482): plan bölümlerine başvuru.

Hazır planlar bu uygulama için yazılmış özgün **örnek taslaklardır**; resmî plan kopyaları değildir. Alan adlarının doğrulanması, üretilen planın Türkiye Yüzyılı Maarif Modeli'ne tam uyumlu olduğu anlamına gelmez. Öğrenme çıktısı kodları otomatik atanmaz. Çıktılar, süreç bileşenleri, eğilimler, kavramsal beceriler ve programlar arası bileşenler öğretmen tarafından resmî programdan seçilip kontrol edilmelidir. MEB onayı veya MEB ile kurumsal bağlantı iddiası yoktur.

## Kaydetme ve çıktılar

Planlar `localStorage` içinde, yalnızca kullanılan tarayıcı ve adres için saklanır. Veri silinirse veya başka cihaz kullanılırsa kayıtlar görünmez. Kaydetme başarısız olursa hata gösterilir. Bozuk kayıtlar tespit edilirse bunların üzerine yazılmaz; Word çıktısı kullanılabilir. Otomatik kaydetme yoktur: **Planı kaydet** düğmesine basın.

**Word indir** gerçek DOCX üretir. **PDF / Yazdır** yazdırma penceresini açar; hedef olarak “PDF olarak kaydet” seçilir. Yazdırma stilinde menüler ve form denetimleri gizlenir, düzenlenen içerik ve kaynaklar korunur. PDF için sunucu veya haricî dönüştürücü kullanılmaz.

## Kontroller

```sh
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

Birim testleri veri doğrulama, tüm alan/yaş kombinasyonları ve günlük plan–etkinlik ayrımını kapsar. Tarayıcı testleri oluşturma, düzenleme, kaydetme, sayfa yenilendikten sonra açma, Word indirme, PDF yazdırma görünümü, silme, arşiv filtreleri, telefon taşma kontrolü ve API hata durumlarını kapsar. Gerçek AI için canlı ücretli çağrı yapılmadan taklit sağlayıcı yanıtlarıyla sözleşme test edilir.

## GitHub ve dağıtım

`.env*`, `node_modules`, derleme ve test çıktıları `.gitignore` içindedir; yalnızca `.env.example` takip edilir. Gerçek anahtarları asla commit etmeyin. `pnpm-lock.yaml` depoya dahildir.

Next.js Node sunucusu veya Next.js destekli bir platformda çalıştırılabilir. Bu taslak statik dışa aktarım kullanmaz; `/api/generate` sunucu gerektirir. Bu çalışma kapsamında otomatik canlı site yayını yapılmaz.
