"use client";
import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  CalendarDays,
  Sparkles,
  FolderHeart,
  LayoutDashboard,
  Shapes,
  ArrowUpRight,
  Plus,
  Search,
  Download,
  Printer,
  Save,
  Trash2,
  Sprout,
  Leaf,
  Palette,
  Music2,
  Check,
  X,
  CircleHelp,
  FlaskConical,
} from "lucide-react";
import {
  AGES,
  AREAS,
  archivePlans,
  defaults,
  NOTICE,
  Plan,
  PlanInput,
  planSchema,
  SOURCES,
} from "@/lib/plans";

type View =
  "dashboard" | "daily" | "activity" | "archive" | "saved" | "sources";
const STORAGE = "okuloncesi-ai.plans.v1";
const nav = [
  { id: "dashboard", label: "Genel bakış", icon: LayoutDashboard },
  { id: "daily", label: "Günlük plan oluştur", icon: CalendarDays },
  { id: "activity", label: "Etkinlik oluşturucu", icon: Shapes },
  { id: "archive", label: "Hazır plan arşivi", icon: BookOpen },
  { id: "saved", label: "Planlarım", icon: FolderHeart },
] as const;
const icons = [Leaf, Shapes, BookOpen, Palette, Music2, Sprout, FlaskConical];
export default function Workspace({ liveEnabled }: { liveEnabled: boolean }) {
  const [view, setView] = useState<View>("dashboard"),
    [input, setInput] = useState<PlanInput>(defaults),
    [plans, setPlans] = useState<Plan[]>([]),
    [archive, setArchive] = useState<Plan[]>([]),
    [current, setCurrent] = useState<Plan | null>(null),
    [query, setQuery] = useState(""),
    [area, setArea] = useState("Tümü"),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [error, setError] = useState(""),
    [storageError, setStorageError] = useState(false),
    [ai, setAi] = useState(false),
    [token, setToken] = useState(""),
    [confirmDelete, setConfirmDelete] = useState(false);
  const editor = useRef<HTMLElement>(null);
  useEffect(() => {
    setArchive(archivePlans());
    try {
      const raw = localStorage.getItem(STORAGE);
      if (raw) {
        const data: unknown = JSON.parse(raw);
        if (!Array.isArray(data)) throw Error();
        const valid = data.map((p) => planSchema.safeParse(p));
        if (valid.some((v) => !v.success)) throw Error();
        setPlans(valid.filter((v) => v.success).map((v) => v.data));
      }
    } catch {
      setStorageError(true);
      setError(
        "Tarayıcıdaki kayıtlar okunamadı. Mevcut verilerin üzerine yazılmaması için kaydetme kapatıldı. Planınızı Word olarak indirebilirsiniz.",
      );
    }
  }, []);
  useEffect(() => {
    if (current)
      editor.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [current?.id]);
  function navigate(next: View) {
    setView(next);
    setCurrent(null);
    setQuery("");
    setArea("Tümü");
    setError("");
    setMessage("");
    setConfirmDelete(false);
    setInput((p) => ({
      ...p,
      kind: next === "activity" ? "activity" : "daily",
    }));
  }
  function open(plan: Plan) {
    setCurrent(structuredClone(plan));
    setConfirmDelete(false);
    setMessage("");
    setError("");
  }
  async function generate(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-generation-mode": ai ? "ai" : "demo",
          ...(ai ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          ...input,
          kind: view === "activity" ? "activity" : "daily",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Plan üretilemedi.");
      setCurrent(planSchema.parse(data));
      setConfirmDelete(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "İşlem tamamlanamadı.");
    } finally {
      setBusy(false);
    }
  }
  function persist(next: Plan[]) {
    if (storageError) {
      setError("Tarayıcı kayıtlarına erişilemiyor. Word olarak indirin.");
      return false;
    }
    try {
      localStorage.setItem(STORAGE, JSON.stringify(next));
      setPlans(next);
      return true;
    } catch {
      setError(
        "Kaydedilemedi. Tarayıcı depolaması dolu veya kapalı olabilir. Word olarak indirin.",
      );
      return false;
    }
  }
  function save() {
    if (!current) return;
    const updated = {
      ...current,
      id: current.id.startsWith("archive-") ? crypto.randomUUID() : current.id,
      updatedAt: new Date().toISOString(),
    };
    if (persist([updated, ...plans.filter((p) => p.id !== updated.id)])) {
      setCurrent(updated);
      setMessage("Plan bu tarayıcıya kaydedildi.");
    }
  }
  async function word() {
    if (!current) return;
    try {
      setError("");
      const { downloadWord } = await import("@/lib/export");
      await downloadWord(current);
      setMessage("Word dosyası hazır.");
    } catch {
      setError("Word dosyası oluşturulamadı. PDF / Yazdır seçeneğini deneyin.");
    }
  }
  const filtered = (view === "saved" ? plans : archive).filter(
    (p) =>
      (area === "Tümü" || p.input.area === area) &&
      `${p.title} ${p.input.age}`
        .toLocaleLowerCase("tr")
        .includes(query.toLocaleLowerCase("tr")),
  );
  const title = nav.find((n) => n.id === view)?.label || "Program ve kaynaklar";
  function cards(items: Plan[]) {
    return (
      <div className="plan-grid">
        {items.map((p, i) => {
          const Icon =
            icons[AREAS.indexOf(p.input.area)] || icons[i % icons.length];
          return (
            <button className="plan-card" key={p.id} onClick={() => open(p)}>
              <div
                className={`card-art art-${AREAS.indexOf(p.input.area) % 4}`}
              >
                <Icon size={48} strokeWidth={1.4} />
                <span>{p.input.area}</span>
                <span className="art-circle" />
              </div>
              <div className="card-body">
                <div className="eyebrow">
                  {p.input.age} <span>·</span> {p.input.duration} dk
                </div>
                <h3>{p.title}</h3>
                <p>
                  {p.input.kind === "daily" ? "Günlük plan" : "Etkinlik"}{" "}
                  <span>
                    · {p.mode === "demo" ? "Demo örneği" : "AI taslağı"}
                  </span>
                </p>
                <div className="card-bottom">
                  Planı incele <ArrowUpRight size={17} />
                </div>
              </div>
            </button>
          );
        })}
      </div>
    );
  }
  return (
    <div className="app-shell">
      <aside className="sidebar no-print">
        <a className="brand" href="/" aria-label="OkulÖncesi AI ana sayfa">
          <span className="brand-mark">
            <Sprout size={25} />
          </span>
          <span>
            OkulÖncesi<span className="ai-label">AI</span>
          </span>
        </a>
        <div className="workspace-label">ÖĞRETMEN ÇALIŞMA ALANI</div>
        <nav aria-label="Ana menü">
          {nav.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={view === id ? "nav-item active" : "nav-item"}
              onClick={() => navigate(id)}
              aria-current={view === id ? "page" : undefined}
            >
              <Icon size={20} />
              <span>{label}</span>
              {id === "saved" && plans.length > 0 && (
                <span className="count">{plans.length}</span>
              )}
            </button>
          ))}
        </nav>
        <div className="sidebar-tip">
          <span className="small-icon">
            <Sparkles size={20} />
          </span>
          <h3>Bir fikirle başlar.</h3>
          <p>Gününüzü planlayın, keşfetmeye daha çok zaman ayırın.</p>
          <button onClick={() => navigate("daily")}>
            Yeni bir plan oluştur <Plus size={16} />
          </button>
        </div>
        <div className="sidebar-bottom">
          <button
            className={view === "sources" ? "nav-item active" : "nav-item"}
            onClick={() => navigate("sources")}
          >
            <CircleHelp size={20} />
            Program ve kaynaklar
          </button>
          <div className="profile">
            <span className="avatar">Ö</span>
            <div>
              <strong>Öğretmen çalışma alanı</strong>
              <small>Yerel taslak sürüm</small>
            </div>
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar no-print">
          <span>
            Çalışma alanım <span className="crumb">/ {title}</span>
          </span>
          <span className="demo-pill">
            <span /> {ai ? "AI taslak modu" : "Demo modu"}
          </span>
        </header>
        <main>
          <div className="page-heading no-print">
            <div className="eyebrow">BİRLİKTE KEŞFEDELİM</div>
            <div className="heading-row">
              <div>
                <h1>
                  {view === "dashboard"
                    ? "Küçük keşifler, büyük başlangıçlar."
                    : title}
                </h1>
                <p>
                  {view === "dashboard"
                    ? "İlham veren bir gün için her şey burada. Bugün ne keşfedeceğiz?"
                    : view === "daily" || view === "activity"
                      ? "Sınıfınızı anlatın, düzenleyebileceğiniz bir başlangıç taslağı hazırlayalım."
                      : view === "saved"
                        ? "Düzenlediğiniz ve bu tarayıcıya kaydettiğiniz çalışmalar."
                        : view === "archive"
                          ? "Özgün örneklerden ilham alın, sınıfınız için yeniden düzenleyin."
                          : "Doğrulanmış alan adları, açık sınırlar ve resmî başvuru kaynakları."}
                </p>
              </div>
              {view === "dashboard" && (
                <button
                  className="button primary"
                  onClick={() => navigate("daily")}
                >
                  <Plus size={18} />
                  Yeni plan
                </button>
              )}
            </div>
          </div>
          <div className="demo-banner no-print">
            <FlaskConical size={18} />
            <p>
              <strong>Çalışan taslak · </strong>
              {ai
                ? "AI içeriği de öğretmen kontrolü gerektirir."
                : "Demo planlar şablonlardan oluşturulur; gerçek yapay zekâ üretimi değildir."}{" "}
              Kayıtlar yalnızca bu tarayıcıda tutulur.
            </p>
          </div>
          {error && (
            <div className="alert error no-print" role="alert">
              {error}
            </div>
          )}
          {message && (
            <div className="alert success no-print" role="status">
              <Check size={18} />
              {message}
            </div>
          )}
          {view === "dashboard" && (
            <div className="no-print">
              <section className="hero">
                <div className="hero-content">
                  <span className="hero-tag">
                    <Sparkles size={15} />
                    ÖĞRETMENİN YARATICI YARDIMCISI
                  </span>
                  <h2>
                    Planlamaya daha az,
                    <br />
                    çocuklara daha çok zaman.
                  </h2>
                  <p>
                    Bir tema seçin. Sınıfınıza özel günlük plan ve etkinlik
                    taslaklarını birlikte şekillendirelim.
                  </p>
                  <button
                    className="button light"
                    onClick={() => navigate("daily")}
                  >
                    <Sparkles size={18} />
                    Günlük plan oluştur
                  </button>
                </div>
                <div className="hero-art" aria-hidden="true">
                  <div className="orbit orbit-one" />
                  <div className="orbit orbit-two" />
                  <div className="floating leaf">
                    <Leaf size={44} />
                  </div>
                  <div className="floating sun">✳</div>
                  <div className="art-book">
                    <div className="book-page">
                      <span />
                      <span />
                      <span />
                      <Leaf size={32} />
                    </div>
                    <div className="book-page">
                      <div className="flower">✿</div>
                      <span />
                      <span />
                    </div>
                  </div>
                  <div className="floating star">✦</div>
                  <span className="art-note">Her güne yeni bir keşif.</span>
                </div>
              </section>
              <section className="quick-grid" aria-label="Hızlı işlemler">
                {[
                  {
                    title: "Günlük plan",
                    description: "Günün akışını birlikte hazırlayalım.",
                    icon: CalendarDays,
                    next: "daily",
                  },
                  {
                    title: "Etkinlik oluştur",
                    description: "Bir fikri keyifli bir deneyime dönüştürün.",
                    icon: Shapes,
                    next: "activity",
                  },
                  {
                    title: "Planlarım",
                    description: `${plans.length} kayıtlı çalışma sizi bekliyor.`,
                    icon: FolderHeart,
                    next: "saved",
                  },
                ].map(({ title, description, icon: Icon, next }, i) => (
                  <button
                    className="quick-card"
                    key={title}
                    onClick={() => navigate(next as View)}
                  >
                    <span className={`quick-icon quick-${i}`}>
                      <Icon size={23} />
                    </span>
                    <div>
                      <h3>{title}</h3>
                      <p>{description}</p>
                    </div>
                    <ArrowUpRight size={19} />
                  </button>
                ))}
              </section>
              <section className="section">
                <div className="section-heading">
                  <div>
                    <h2>Biraz ilham alın</h2>
                    <p>Sınıfınızda yeni hikâyelere dönüşecek örnek planlar.</p>
                  </div>
                  <button
                    className="text-button"
                    onClick={() => navigate("archive")}
                  >
                    Tüm planları gör <ArrowUpRight size={17} />
                  </button>
                </div>
                {cards(archive.slice(0, 3))}
              </section>
              <section className="source-strip">
                <BookOpen size={24} />
                <div>
                  <strong>Doğru kaynaklarla, öğretmenin rehberliğinde.</strong>
                  <p>
                    Alan ve yaş grubu adları MEB kaynaklarından doğrulandı.
                    Planlar öğretmen incelemesi gerektirir.
                  </p>
                </div>
                <button
                  onClick={() => navigate("sources")}
                  className="text-button"
                >
                  Kaynakları incele <ArrowUpRight size={17} />
                </button>
              </section>
            </div>
          )}
          {(view === "daily" || view === "activity") && (
            <section className="form-layout no-print">
              <form className="panel form-panel" onSubmit={generate}>
                <div className="panel-heading">
                  <span className="quick-icon quick-0">
                    <Sparkles size={22} />
                  </span>
                  <div>
                    <h2>
                      {view === "activity"
                        ? "Etkinlik bilgileri"
                        : "Günün planı"}
                    </h2>
                    <p>İhtiyacınız kadar ayrıntı ekleyin.</p>
                  </div>
                </div>
                <div className="form-grid">
                  <label>
                    Tarih
                    <input
                      required
                      type="date"
                      value={input.date}
                      onChange={(e) =>
                        setInput({ ...input, date: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    Yaş grubu
                    <select
                      value={input.age}
                      onChange={(e) =>
                        setInput({
                          ...input,
                          age: e.target.value as PlanInput["age"],
                        })
                      }
                    >
                      {AGES.map((a) => (
                        <option key={a}>{a}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Öğrenme alanı
                    <select
                      value={input.area}
                      onChange={(e) =>
                        setInput({
                          ...input,
                          area: e.target.value as PlanInput["area"],
                        })
                      }
                    >
                      {AREAS.map((a) => (
                        <option key={a}>{a}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Çocuk sayısı
                    <input
                      required
                      type="number"
                      min="1"
                      max="40"
                      value={input.children}
                      onChange={(e) =>
                        setInput({ ...input, children: Number(e.target.value) })
                      }
                    />
                  </label>
                  <label className="full">
                    Tema / konu
                    <input
                      required
                      minLength={2}
                      maxLength={100}
                      value={input.theme}
                      onChange={(e) =>
                        setInput({ ...input, theme: e.target.value })
                      }
                      placeholder="Örn. Doğanın renkleri"
                    />
                  </label>
                  <label className="full">
                    {view === "activity"
                      ? "Etkinlik süresi"
                      : "Toplam plan süresi"}{" "}
                    (dakika)
                    <input
                      required
                      type="number"
                      min="15"
                      max="240"
                      value={input.duration}
                      onChange={(e) =>
                        setInput({ ...input, duration: Number(e.target.value) })
                      }
                    />
                  </label>
                  <label className="full">
                    Kullanılabilecek materyaller
                    <textarea
                      rows={2}
                      maxLength={500}
                      value={input.materials}
                      onChange={(e) =>
                        setInput({ ...input, materials: e.target.value })
                      }
                    />
                  </label>
                  <label className="full">
                    Uyarlama ve öğretmen notları{" "}
                    <span className="optional">(isteğe bağlı)</span>
                    <textarea
                      rows={3}
                      maxLength={1000}
                      value={input.notes}
                      onChange={(e) =>
                        setInput({ ...input, notes: e.target.value })
                      }
                      placeholder="Örn. Açık hava alanımız yok. Çocuk adı veya kişisel bilgi yazmayın."
                    />
                  </label>
                </div>
                {liveEnabled && (
                  <div className="ai-settings">
                    <label className="checkbox">
                      <input
                        type="checkbox"
                        checked={ai}
                        onChange={(e) => setAi(e.target.checked)}
                      />
                      Gerçek AI ile üret (haricî hizmet)
                    </label>
                    {ai && (
                      <label>
                        AI erişim kodu
                        <input
                          type="password"
                          required
                          value={token}
                          onChange={(e) => setToken(e.target.value)}
                          autoComplete="off"
                        />
                        <small>
                          Form içeriği OpenAI'a gönderilir. Kod bu tarayıcıda
                          saklanmaz.
                        </small>
                      </label>
                    )}
                  </div>
                )}
                <button className="button primary generate" disabled={busy}>
                  <Sparkles size={18} />
                  {busy
                    ? "Taslak hazırlanıyor…"
                    : `${ai ? "AI" : "Demo"} ${view === "activity" ? "etkinlik" : "plan"} oluştur`}
                </button>
              </form>
              <aside className="form-aside">
                <div className="panel">
                  <span className="quick-icon quick-1">
                    <Sprout size={25} />
                  </span>
                  <h3>Sizin sınıfınız, sizin dokunuşunuz.</h3>
                  <p>
                    Taslağı oluşturduktan sonra tüm bölümleri düzenleyebilir,
                    kaydedebilir ve dışa aktarabilirsiniz.
                  </p>
                  <ul>
                    <li>Alan adları resmî kaynaklardan alınır.</li>
                    <li>Demo içeriği şablon tabanlıdır.</li>
                    <li>Öğrenme çıktısı kodları otomatik atanmaz.</li>
                    <li>Program uyumunu öğretmen değerlendirir.</li>
                  </ul>
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => navigate("sources")}
                  >
                    Resmî kaynaklar <ArrowUpRight size={16} />
                  </button>
                </div>
              </aside>
            </section>
          )}
          {(view === "archive" || view === "saved") && (
            <section className="section no-print">
              <div className="filters">
                <label className="search-label">
                  <Search size={18} />
                  <input
                    aria-label="Planlarda ara"
                    placeholder="Tema veya yaş grubu ara…"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </label>
                <select
                  aria-label="Alana göre filtrele"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                >
                  <option>Tümü</option>
                  {AREAS.map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </select>
                <span className="result-count">{filtered.length} plan</span>
              </div>
              {filtered.length ? (
                cards(filtered)
              ) : (
                <div className="empty-state">
                  <FolderHeart size={40} />
                  <h2>
                    {view === "saved" && !plans.length
                      ? "İlk planınız için yer hazır."
                      : "Aramanıza uygun plan bulunamadı."}
                  </h2>
                  <p>
                    {view === "saved" && !plans.length
                      ? "Bir taslak oluşturun, düzenleyin ve Planı kaydet düğmesine basın."
                      : "Farklı bir sözcük veya alan seçmeyi deneyin."}
                  </p>
                  <button
                    className="button primary"
                    onClick={() => navigate("daily")}
                  >
                    Plan oluştur
                  </button>
                </div>
              )}
            </section>
          )}
          {view === "sources" && (
            <section className="panel sources no-print">
              <h2>Kaynaklar ve kapsam</h2>
              <p>
                Kontrol tarihi: 6 Aralık 2026. Alan adları: {AREAS.join(", ")}.
                Yaş grupları: {AGES.join(", ")}.
              </p>
              {SOURCES.map((s) => (
                <a
                  className="source-link"
                  key={s.url}
                  href={s.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  <BookOpen size={22} />
                  <div>
                    <strong>{s.title}</strong>
                    <p>{s.note}</p>
                  </div>
                  <ArrowUpRight size={19} />
                </a>
              ))}
              <div className="notice">
                {NOTICE} Hazır arşiv resmî plan kopyalarından oluşmaz. Tam
                program eşleştirmesi, öğrenme çıktıları, süreç bileşenleri,
                kavramsal beceriler, eğilimler ve programlar arası bileşenler bu
                taslak sürümde otomatik doğrulanmaz.
              </div>
            </section>
          )}
          {current && (
            <section
              className="panel editor"
              ref={editor}
              aria-label="Plan düzenleyici"
            >
              <div className="editor-top no-print">
                <span className="eyebrow">
                  {current.mode === "demo"
                    ? "DEMO · ŞABLON TABANLI ÖRNEK"
                    : "AI TARAFINDAN ÜRETİLMİŞ TASLAK"}
                </span>
                <button
                  className="icon-button"
                  aria-label="Planı kapat"
                  onClick={() => setCurrent(null)}
                >
                  <X size={20} />
                </button>
              </div>
              <label className="editor-title">
                <span className="sr-only">Plan başlığı</span>
                <input
                  aria-label="Plan başlığı"
                  value={current.title}
                  maxLength={180}
                  onChange={(e) =>
                    setCurrent({ ...current, title: e.target.value })
                  }
                />
              </label>
              <h2 className="print-only">{current.title}</h2>
              <p className="plan-meta">
                {current.input.date} <span>·</span> {current.input.age}{" "}
                <span>·</span> {current.input.area} <span>·</span>{" "}
                {current.input.duration} dk <span>·</span>{" "}
                {current.input.children} çocuk
              </p>
              <p className="print-only">
                {current.mode === "demo"
                  ? "DEMO — Şablon tabanlı örnek"
                  : "AI taslağı"}
              </p>
              <div className="notice">{NOTICE}</div>
              {current.sections.map((section, index) => (
                <div className="editable-section" key={index}>
                  <h3>{section.heading}</h3>
                  <textarea
                    className="no-print"
                    aria-label={section.heading}
                    rows={Math.max(3, Math.ceil(section.body.length / 105))}
                    maxLength={10000}
                    value={section.body}
                    onChange={(e) =>
                      setCurrent({
                        ...current,
                        sections: current.sections.map((s, i) =>
                          i === index ? { ...s, body: e.target.value } : s,
                        ),
                      })
                    }
                  />
                  <p className="print-only">{section.body}</p>
                </div>
              ))}
              <div className="export-sources">
                <strong>Resmî başvuru kaynakları</strong>
                {SOURCES.map((s) => (
                  <p key={s.url}>
                    {s.title}: <a href={s.url}>{s.url}</a>
                  </p>
                ))}
              </div>
              <div className="editor-actions no-print">
                <button
                  className="button primary"
                  onClick={save}
                  disabled={
                    storageError ||
                    !current.title.trim() ||
                    current.sections.some((s) => !s.body.trim())
                  }
                >
                  <Save size={18} />
                  Planı kaydet
                </button>
                <button className="button secondary" onClick={word}>
                  <Download size={18} />
                  Word indir
                </button>
                <button
                  className="button secondary"
                  onClick={() => {
                    setMessage(
                      "Yazdır penceresinde hedef olarak PDF olarak kaydet seçeneğini seçin.",
                    );
                    window.print();
                  }}
                >
                  <Printer size={18} />
                  PDF / Yazdır
                </button>
                {plans.some((p) => p.id === current.id) && (
                  <button
                    className="button danger"
                    onClick={() => setConfirmDelete(true)}
                  >
                    <Trash2 size={18} />
                    Sil
                  </button>
                )}
              </div>
              {confirmDelete && (
                <div className="delete-confirm no-print" role="alert">
                  <p>Bu plan bu tarayıcıdan silinsin mi?</p>
                  <button
                    className="button danger"
                    onClick={() => {
                      if (persist(plans.filter((p) => p.id !== current.id))) {
                        setCurrent(null);
                        setConfirmDelete(false);
                        setMessage("Plan silindi.");
                      }
                    }}
                  >
                    Evet, sil
                  </button>
                  <button
                    className="button secondary"
                    onClick={() => setConfirmDelete(false)}
                  >
                    Vazgeç
                  </button>
                </div>
              )}
              <p className="save-note no-print">
                Değişiklikleri saklamak için Planı kaydet düğmesine basın.
                Tarayıcı verileri silinirse kayıtlar kaybolur; Word indirerek
                yedekleyin.
              </p>
            </section>
          )}
          <footer className="no-print">
            <span>
              OkulÖncesi AI{" "}
              <span>· Öğretmenin fikriyle, çocuğun merakıyla.</span>
            </span>
            <span>Taslak MVP · MEB ile bağlantılı değildir.</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
