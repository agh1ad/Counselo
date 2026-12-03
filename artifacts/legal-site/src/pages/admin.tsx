import { LegalUpdatesManager } from "@/components/admin/legal-updates-manager";
import { useState, useEffect, useCallback, useRef } from "react";
import {
  Plus, Edit2, Trash2, LogOut, Eye, ChevronRight,
  X, Save, AlertCircle, CheckCircle, Globe, ChevronDown,
  ChevronLeft, FileText, Settings, BarChart2, Search,
  Wrench, ExternalLink, RefreshCw, MessageCircle, Phone,
  Mail, TrendingUp, Users, Activity, Shield,
  CheckCircle2, XCircle, Clock, Copy, BriefcaseBusiness,
} from "lucide-react";
import { RichTextEditor } from "@/components/admin/RichTextEditor";
import { ContactOutcomes } from "@/components/admin/ContactOutcomes";
import { WorkSamplesManager } from "@/components/admin/WorkSamplesManager";
import { TranslationRepairManager } from "@/components/admin/TranslationRepairManager";
import {
  getAnalytics, clearAnalytics, getGTMContainerId, type AnalyticsStore,
} from "@/lib/analytics";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { ARTICLE_AUTHOR_PROFILES, ARTICLE_CONTEXT, blogPath, currentBrandText, confirmedArticleReviewDate, hasOriginalFirmCredit, storedArticleAuthor, type ArticleAuthorId } from "@workspace/api-zod/browser";

const API = "/api";
type Tab = "updates" | "blog" | "work" | "analytics" | "seo" | "tools" | "enquiries" | "translations";

interface BlogPost {
  id: number;
  slug: string;
  date: string;
  categoryEn: string;
  categoryAr: string;
  readTime: number;
  titleEn: string;
  titleAr: string;
  excerptEn: string;
  excerptAr: string;
  seoTitleEn: string;
  seoTitleAr: string;
  seoDescriptionEn: string;
  seoDescriptionAr: string;
  bodyEn: string;
  bodyAr: string;
  published: boolean;
  contentType: "legal-guidance" | "professional-commentary";
  createdAt: string;
  updatedAt: string;
  legalReviewerName?: string;
  legalReviewerNameAr?: string;
  legalReviewerUrl?: string;
  lastSubstantiveReviewAt?: string;
  primaryAuthorName?: string;
  primaryAuthorNameAr?: string;
  primaryAuthorUrl?: string;
}

type BlogPostSummary = Pick<
  BlogPost,
  "id" | "slug" | "date" | "categoryEn" | "categoryAr" | "titleEn" | "titleAr" | "published" | "contentType" | "createdAt"
>;

type FormData = Omit<BlogPost, "id" | "createdAt" | "updatedAt" | "legalReviewerName" | "legalReviewerNameAr" | "legalReviewerUrl" | "lastSubstantiveReviewAt"> & { authorProfileId?: ArticleAuthorId | "" };
type SavedArticleReview = Partial<Pick<BlogPost, "updatedAt" | "legalReviewerName" | "legalReviewerNameAr" | "legalReviewerUrl" | "lastSubstantiveReviewAt">>;

const emptyForm = (): FormData => ({
  slug: "",
  date: new Date().toISOString().slice(0, 10),
  categoryEn: "",
  categoryAr: "",
  readTime: 5,
  titleEn: "",
  titleAr: "",
  excerptEn: "",
  excerptAr: "",
  seoTitleEn: "",
  seoTitleAr: "",
  seoDescriptionEn: "",
  seoDescriptionAr: "",
  bodyEn: "",
  bodyAr: "",
  published: false,
  contentType: "professional-commentary",
});

function slugify(text: string) {
  return text.toLowerCase().trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

const ARABIC_SLUG_MAP: Record<string, string> = {
  ا: "a", أ: "a", إ: "i", آ: "a", ب: "b", ت: "t", ث: "th", ج: "j", ح: "h", خ: "kh",
  د: "d", ذ: "dh", ر: "r", ز: "z", س: "s", ش: "sh", ص: "s", ض: "d", ط: "t", ظ: "z",
  ع: "a", غ: "gh", ف: "f", ق: "q", ك: "k", ل: "l", م: "m", ن: "n", ه: "h", ة: "h",
  و: "w", ي: "y", ى: "a", ئ: "y", ؤ: "w", ء: "",
};

function transliterateArabic(text: string): string {
  return [...text.normalize("NFKD")]
    .map((character) => ARABIC_SLUG_MAP[character] ?? (/\s|[-_]/.test(character) ? " " : character))
    .join("");
}

function automaticSlug(titleEn: string, titleAr: string): string {
  return slugify(titleEn || transliterateArabic(titleAr));
}

function truncateAtWord(text: string, limit: number): string {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (normalized.length <= limit) return normalized;
  return normalized.slice(0, limit + 1).replace(/\s+\S*$/, "").trim();
}

function seoTitle(title: string, Arabic: boolean): string {
  const suffix = Arabic ? " | كاونسلو" : " | CounselO Legal";
  const currentTitle = currentBrandText(title, Arabic ? "ar" : "en").trim();
  if (!currentTitle) return "";
  if (currentTitle.endsWith("CounselO Legal") || currentTitle.endsWith("كاونسلو")) return truncateAtWord(currentTitle, 70);
  return `${truncateAtWord(currentTitle, 70 - suffix.length)}${suffix}`;
}

function inferCategory(text: string, Arabic: boolean): string {
  const value = text.toLowerCase();
  const categories = Arabic
    ? [
        ["الأسرة", "قانون الأسرة"], ["طلاق", "قانون الأسرة"], ["حضانة", "قانون الأسرة"],
        ["عمل", "قانون العمل"], ["موظف", "قانون العمل"], ["شركة", "قانون الشركات"],
        ["عقار", "القانون العقاري"], ["استثمار", "الاستثمار الأجنبي"], ["عقد", "العقود"],
        ["جريمة", "القانون الجزائي"], ["تحكيم", "التحكيم"],
      ]
    : [
        ["family", "Family Law"], ["divorce", "Family Law"], ["custody", "Family Law"],
        ["employment", "Employment Law"], ["employee", "Employment Law"], ["company", "Companies Law"],
        ["business", "Business Law"], ["property", "Real Estate Law"], ["real estate", "Real Estate Law"],
        ["investment", "Foreign Investment"], ["contract", "Contracts"], ["criminal", "Criminal Law"],
        ["arbitration", "Arbitration"],
      ];
  return categories.find(([keyword]) => value.includes(keyword))?.[1] ?? (Arabic ? "إرشادات قانونية" : "Legal Guidance");
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function Toast({ msg, type, onClose }: { msg: string; type: "success" | "error"; onClose: () => void }) {
  useEffect(() => { const t = setTimeout(onClose, 3500); return () => clearTimeout(t); }, [onClose]);
  return (
    <div className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl text-sm font-medium ${type === "success" ? "bg-green-700 text-white" : "bg-red-600 text-white"}`}>
      {type === "success" ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
      {msg}
      <button onClick={onClose}><X size={14} /></button>
    </div>
  );
}

function SettingsPanel({ form, set, slugManual, setSlugManual, open, manualFields, markManual, lang, legalReview }: {
  form: FormData; set: (k: keyof FormData, v: unknown) => void;
  slugManual: boolean; setSlugManual: (v: boolean) => void; open: boolean;
  manualFields: Set<string>; markManual: (f: string) => void;
  lang: "en" | "ar";
  legalReview: React.ReactNode;
}) {
  const [seoOpen, setSeoOpen] = useState(false);
  const inputCls = "w-full border border-gray-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-green-600 bg-white";
  const labelCls = "block text-[10px] font-bold text-gray-500 uppercase tracking-wide mb-1";
  if (!open) return null;
  return (
    <div className="w-72 shrink-0 bg-white border-l border-gray-100 overflow-y-auto flex flex-col">
      <div className="p-4 border-b border-gray-100">
        <p className="text-xs font-bold text-gray-900 uppercase tracking-wider flex items-center gap-2"><Settings size={12} /> Post Settings</p>
      </div>
      <div className="p-4 space-y-4">
        <div>
          <label className={labelCls}>Status</label>
          <div onClick={() => set("published", !form.published)} className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors ${form.published ? "border-green-300 bg-green-50" : "border-gray-200 bg-gray-50"}`}>
            <div>
              <p className={`text-xs font-semibold ${form.published ? "text-green-700" : "text-gray-600"}`}>{form.published ? "Published" : "Draft"}</p>
              <p className="text-[10px] text-gray-400">{form.published ? "Visible on site" : "Not visible"}</p>
            </div>
            <div className={`w-9 h-5 rounded-full relative transition-colors ${form.published ? "bg-green-600" : "bg-gray-300"}`}>
              <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${form.published ? "translate-x-4" : "translate-x-0.5"}`} />
            </div>
          </div>
        </div>
        <div>
          <label className={labelCls}>URL Slug</label>
          <div className="flex gap-1.5">
            <input value={form.slug} onChange={(e) => { setSlugManual(true); set("slug", e.target.value); }} placeholder="article-url" className={inputCls + " font-mono"} />
            <button type="button" onClick={() => { setSlugManual(false); set("slug", lang === "en" ? automaticSlug(form.titleEn, "") : automaticSlug("", form.titleAr)); }} title="Auto-generate from title" className="shrink-0 px-2 text-[10px] text-green-700 font-bold border border-green-200 rounded-lg hover:bg-green-50">Auto</button>
          </div>
          {form.slug && <p className="text-[10px] text-gray-400 mt-1 font-mono truncate">counselo-legal.com/blog/{form.slug}</p>}
        </div>
        <div>
          <label className={labelCls}>Publish Date</label>
          <input type="date" value={form.date} onChange={(e) => set("date", e.target.value)} className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Read Time (min)</label>
          <input type="number" min={1} max={60} value={form.readTime} onChange={(e) => set("readTime", Number(e.target.value))} className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Category</label>
          <input
            value={lang === "en" ? form.categoryEn : form.categoryAr}
            onChange={(e) => set(lang === "en" ? "categoryEn" : "categoryAr", e.target.value)}
            placeholder={lang === "en" ? "Family Law" : "قانون الأسرة"}
            dir={lang === "ar" ? "rtl" : "ltr"}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Content basis</label>
          <select value={form.contentType} onChange={(e) => set("contentType", e.target.value)} className={inputCls}>
            <option value="professional-commentary">Professional commentary — no specific law or sources</option>
            <option value="legal-guidance">Legal guidance — verified jurisdiction and sources required</option>
          </select>
          <p className="text-[10px] text-gray-400 mt-1">Legal guidance displays the applicable jurisdiction, law and primary sources.</p>
        </div>
        <div>
          <label className={labelCls} htmlFor="blog-article-author">{lang === "ar" ? "مؤلف المقال" : "Article author"}</label>
          {hasOriginalFirmCredit(form) ? <output id="blog-article-author" className="text-xs text-gray-700">{lang === "ar" ? "البغدادي للمحاماة (المؤلف الأصلي)" : "Al-Baghdadi Law Firm (original author)"}</output>
            : <select id="blog-article-author" className={inputCls} value={form.authorProfileId ?? ""} onChange={event => set("authorProfileId", event.target.value)}>
              <option value="">{lang === "ar" ? "فريق كاونسلو" : "CounselO Legal Team"}</option>
              <optgroup label={lang === "ar" ? "مكاتب المحاماة" : "Law firms"}>
                {ARTICLE_AUTHOR_PROFILES.filter(author => author.type === "LegalService").map(author => <option key={author.id} value={author.id}>{author[lang]}</option>)}
              </optgroup>
              <optgroup label={lang === "ar" ? "المحامون" : "Individual lawyers"}>
                {ARTICLE_AUTHOR_PROFILES.filter(author => author.type === "Person").map(author => <option key={author.id} value={author.id}>{author[lang]}</option>)}
              </optgroup>
            </select>}
        </div>
        {legalReview}
        <div className="border border-gray-100 rounded-lg overflow-hidden">
          <button type="button" onClick={() => setSeoOpen((o) => !o)} className="w-full flex items-center justify-between px-3 py-2.5 bg-gray-50 text-[10px] font-bold text-gray-600 uppercase tracking-wide">
            SEO <ChevronDown size={12} className={`transition-transform ${seoOpen ? "rotate-180" : ""}`} />
          </button>
          {seoOpen && (
            <div className="p-3 space-y-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className={labelCls + " mb-0"}>{lang === "en" ? "SEO Title" : "عنوان SEO"}</label>
                  {!manualFields.has(lang === "en" ? "seoTitleEn" : "seoTitleAr") && <span className="text-[9px] font-bold text-green-600 bg-green-50 px-1.5 py-0.5 rounded">AUTO</span>}
                </div>
                <input
                  value={lang === "en" ? form.seoTitleEn : form.seoTitleAr}
                  onChange={(e) => { const field = lang === "en" ? "seoTitleEn" : "seoTitleAr"; markManual(field); set(field, e.target.value); }}
                  placeholder={lang === "en" ? "SEO title in English" : "عنوان SEO بالعربية"}
                  dir={lang === "ar" ? "rtl" : "ltr"}
                  className={inputCls}
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className={labelCls + " mb-0"}>{lang === "en" ? "SEO Description" : "وصف SEO"}</label>
                  {!manualFields.has(lang === "en" ? "seoDescriptionEn" : "seoDescriptionAr") && <span className="text-[9px] font-bold text-green-600 bg-green-50 px-1.5 py-0.5 rounded">AUTO</span>}
                </div>
                <textarea
                  value={lang === "en" ? form.seoDescriptionEn : form.seoDescriptionAr}
                  onChange={(e) => { const field = lang === "en" ? "seoDescriptionEn" : "seoDescriptionAr"; markManual(field); set(field, e.target.value); }}
                  rows={2}
                  dir={lang === "ar" ? "rtl" : "ltr"}
                  placeholder={lang === "en" ? "80–160 characters" : "80–160 حرفاً"}
                  className={inputCls + " resize-none"}
                />
                <p className={`text-[9px] mt-0.5 ${lang === "ar" ? "text-right " : ""}${((lang === "en" ? form.seoDescriptionEn : form.seoDescriptionAr)?.length ?? 0) > 160 ? "text-red-500" : "text-gray-400"}`}>{(lang === "en" ? form.seoDescriptionEn : form.seoDescriptionAr)?.length ?? 0}/160</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function PostEditor({ initial, token, onSave, onBack }: {
  initial: FormData & SavedArticleReview & { id?: number }; token: string; onSave: () => void; onBack: () => void;
}) {
  const [form, setForm] = useState<FormData>(() => ({ ...initial, authorProfileId: storedArticleAuthor(initial)?.id ?? "" }));
  const [lang, setLang] = useState<"en" | "ar">(
    initial.titleAr.trim() && !initial.titleEn.trim() ? "ar" : "en",
  );
  const [saving, setSaving] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(true);
  const [slugManual, setSlugManual] = useState(!!initial.id);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);
  const [savedReviewDate, setSavedReviewDate] = useState(() => confirmedArticleReviewDate(initial, ARTICLE_CONTEXT[initial.slug]?.editorialUpdatedAt) ?? "");
  const [reviewDate, setReviewDate] = useState(savedReviewDate);
  const [reviewRevision, setReviewRevision] = useState(initial.updatedAt);
  const contentEdited = form.titleEn !== initial.titleEn || form.titleAr !== initial.titleAr
    || form.bodyEn !== initial.bodyEn || form.bodyAr !== initial.bodyAr
    || form.contentType !== initial.contentType || form.slug !== initial.slug;

  const saveLegalReview = async (date: string) => {
    if (!initial.id || !initial.published || contentEdited) return;
    setSaving(true);
    try {
      const response = await fetch(`${API}/admin/blog/posts/${initial.id}/legal-review`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ legalReviewedAt: date, expectedUpdatedAt: reviewRevision }),
      });
      if (!response.ok) {
        const { error } = await response.json() as { error?: string };
        throw new Error(error ?? "Could not save the legal review.");
      }
      const saved = await response.json() as { updatedAt: string };
      setReviewRevision(saved.updatedAt);
      setSavedReviewDate(date);
      setReviewDate(date);
      setToast({ msg: date ? "Legal review recorded." : "Legal review removed.", type: "success" });
    } catch (error) {
      setToast({ msg: error instanceof Error ? error.message : "Could not save the legal review.", type: "error" });
    } finally {
      setSaving(false);
    }
  };
  // Track which SEO / excerpt fields the admin has typed in manually.
  // For existing posts, start with all fields locked (don't overwrite saved data).
  // For new posts, all fields start as AUTO (populated from title/body).
  const [manualFields, setManualFields] = useState<Set<string>>(
    () => initial.id
      ? new Set(["seoTitleEn", "seoTitleAr", "seoDescriptionEn", "seoDescriptionAr", "excerptEn", "excerptAr"])
      : new Set<string>(),
  );
  const markManual = (field: string) =>
    setManualFields((prev) => new Set(prev).add(field));

  const set = (key: keyof FormData, value: unknown) => setForm((f) => ({ ...f, [key]: value }));

  const handleTitleChange = (v: string, l: "en" | "ar") => {
    if (l === "en") {
      set("titleEn", v);
      if (!slugManual) set("slug", automaticSlug(v, form.titleAr));
      if (!manualFields.has("seoTitleEn")) set("seoTitleEn", v);
    } else {
      set("titleAr", v);
      if (!slugManual && !form.titleEn) set("slug", automaticSlug("", v));
      if (!manualFields.has("seoTitleAr")) set("seoTitleAr", v);
    }
  };

  const handleBodyChange = (html: string, l: "en" | "ar") => {
    if (l === "en") {
      set("bodyEn", html);
      const plain = stripHtml(html);
      if (!manualFields.has("excerptEn")) set("excerptEn", plain.slice(0, 250));
      if (!manualFields.has("seoDescriptionEn")) set("seoDescriptionEn", plain.slice(0, 160));
    } else {
      set("bodyAr", html);
      const plain = stripHtml(html);
      if (!manualFields.has("excerptAr")) set("excerptAr", plain.slice(0, 250));
      if (!manualFields.has("seoDescriptionAr")) set("seoDescriptionAr", plain.slice(0, 160));
    }
  };

  const autoOptimize = useCallback(() => {
    const title = lang === "en" ? form.titleEn : form.titleAr;
    const plain = stripHtml(lang === "en" ? form.bodyEn : form.bodyAr);
    const nextSlug = lang === "en" ? automaticSlug(title, "") : automaticSlug("", title);
    const sourceWords = plain.split(/\s+/).filter(Boolean).length;
    setForm((current) => ({
      ...current,
      slug: nextSlug || current.slug,
      ...(lang === "en" ? {
        categoryEn: current.categoryEn || inferCategory(`${current.titleEn} ${plain}`, false),
        excerptEn: truncateAtWord(plain, 240),
        seoTitleEn: seoTitle(current.titleEn, false),
        seoDescriptionEn: truncateAtWord(plain, 160),
      } : {
        categoryAr: current.categoryAr || inferCategory(`${current.titleAr} ${plain}`, true),
        excerptAr: truncateAtWord(plain, 240),
        seoTitleAr: seoTitle(current.titleAr, true),
        seoDescriptionAr: truncateAtWord(plain, 160),
      }),
      readTime: Math.max(1, Math.ceil(sourceWords / 200)),
    }));
    setSlugManual(true);
    setManualFields(new Set(lang === "en"
      ? ["seoTitleEn", "seoDescriptionEn", "excerptEn"]
      : ["seoTitleAr", "seoDescriptionAr", "excerptAr"]));
    setToast({ msg: lang === "en" ? "English URL and SEO fields updated." : "تم تحديث الرابط وبيانات SEO العربية.", type: "success" });
  }, [form, lang]);

  const insertArticleTemplate = useCallback(() => {
    const currentBody = lang === "ar" ? form.bodyAr : form.bodyEn;
    if (currentBody.trim() && !window.confirm("Replace the current article body with a structured template?")) return;
    const template = lang === "ar"
      ? `<p>اكتب هنا ملخصاً مباشراً يجيب عن سؤال القارئ ويوضح نطاق المقال.</p><h2>الإطار القانوني</h2><p>اشرح النصوص والجهات المختصة بعد التحقق من المصادر الرسمية.</p><h2>أهم المسائل العملية</h2><ul><li>المسألة الأولى</li><li>المسألة الثانية</li><li>المسألة الثالثة</li></ul><h2>المستندات والمعلومات المطلوبة</h2><p>اذكر المستندات التي تساعد على تقييم الحالة.</p><h2>الخطوات والإجراءات</h2><ol><li>الخطوة الأولى</li><li>الخطوة الثانية</li><li>الخطوة الثالثة</li></ol><h2>أسئلة شائعة</h2><h3>ما أهم نقطة يجب معرفتها؟</h3><p>اكتب إجابة دقيقة ومختصرة.</p><h2>خلاصة</h2><p>لخّص الخيارات العملية ومتى ينبغي طلب استشارة مبنية على الوقائع.</p>`
      : `<p>Write a direct answer that explains the reader's question and the scope of this article.</p><h2>Legal framework</h2><p>Explain the applicable rules and authorities after checking official sources.</p><h2>Key practical issues</h2><ul><li>First issue</li><li>Second issue</li><li>Third issue</li></ul><h2>Documents and information needed</h2><p>List the documents that help assess the matter.</p><h2>Process and next steps</h2><ol><li>First step</li><li>Second step</li><li>Third step</li></ol><h2>Frequently asked questions</h2><h3>What is the most important point to understand?</h3><p>Write a precise, concise answer.</p><h2>Conclusion</h2><p>Summarize the practical options and when fact-specific legal advice may be needed.</p>`;
    handleBodyChange(template, lang);
    setToast({ msg: lang === "ar" ? "تم إدراج قالب المقال العربي." : "English legal article template inserted.", type: "success" });
  }, [form.bodyAr, form.bodyEn, lang]);

  const save = useCallback(async (publishState?: boolean) => {
    // A byline-only edit keeps both saved language versions and their existing legal review.
    const bylineOnly = initial.id && form.authorProfileId !== (storedArticleAuthor(initial)?.id ?? "")
      && (Object.keys(form) as (keyof FormData)[]).every(key => key === "authorProfileId" || form[key] === initial[key]);
    const selectedForm = bylineOnly ? form : lang === "en"
      ? { ...form, titleAr: "", excerptAr: "", categoryAr: "", seoTitleAr: "", seoDescriptionAr: "", bodyAr: "", contentEn: [], contentAr: [] }
      : { ...form, titleEn: "", excerptEn: "", categoryEn: "", seoTitleEn: "", seoDescriptionEn: "", bodyEn: "", contentEn: [], contentAr: [] };
    const payload = publishState !== undefined ? { ...selectedForm, published: publishState } : selectedForm;
    if (!payload.slug.trim()) { setToast({ msg: "Please enter a URL slug.", type: "error" }); return; }
    const selectedTitle = lang === "en" ? payload.titleEn : payload.titleAr;
    const selectedBody = lang === "en" ? payload.bodyEn : payload.bodyAr;
    if (payload.published && (!selectedTitle.trim() || !selectedBody.trim())) {
      setToast({ msg: lang === "en" ? "Add the English title and article before publishing." : "أضف عنوان المقال ومحتواه بالعربية قبل النشر.", type: "error" });
      return;
    }
    setSaving(true);
    try {
      const url = initial.id ? `${API}/admin/blog/posts/${initial.id}` : `${API}/admin/blog/posts`;
      const method = initial.id ? "PUT" : "POST";
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify(payload) });
      if (!res.ok) throw new Error(await res.text());
      if (publishState !== undefined) setForm((f) => ({ ...f, published: publishState }));
      setToast({ msg: "Saved!", type: "success" });
      setTimeout(onSave, 600);
    } catch (err) {
      setToast({ msg: String(err), type: "error" });
    } finally {
      setSaving(false);
    }
  }, [form, initial, lang, token, onSave]);

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      {toast && <Toast msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
      <div className="bg-[#006C35] text-white px-4 py-0 flex items-center gap-0 sticky top-0 z-20 shadow-md">
        <button onClick={onBack} className="flex items-center gap-1.5 px-3 py-3 hover:bg-white/10 text-sm font-medium transition-colors border-r border-white/20"><ChevronLeft size={16} /> Posts</button>
        <div className="flex-1 px-4 py-2 min-w-0">
          <input value={lang === "en" ? form.titleEn : form.titleAr} onChange={(e) => handleTitleChange(e.target.value, lang)} dir={lang === "ar" ? "rtl" : "ltr"} placeholder={lang === "en" ? "Article title…" : "عنوان المقال…"} className="w-full bg-transparent text-white placeholder-white/40 text-base font-medium focus:outline-none" />
        </div>
        <div className="flex items-center border-r border-white/20 px-3 py-2 gap-1">
          <Globe size={13} className="opacity-60 mr-1" />
          <button type="button" onClick={() => setLang("en")} className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${lang === "en" ? "bg-white text-green-800" : "text-white/70 hover:bg-white/10"}`}>English article</button>
          <button type="button" onClick={() => setLang("ar")} className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${lang === "ar" ? "bg-white text-green-800" : "text-white/70 hover:bg-white/10"}`}>مقال عربي</button>
        </div>
        <button onClick={() => setSettingsOpen((o) => !o)} className={`px-3 py-3 text-xs font-medium border-r border-white/20 transition-colors ${settingsOpen ? "bg-white/15" : "hover:bg-white/10"}`}><Settings size={15} /></button>
        <div className="flex items-center gap-2 px-4">
          <button onClick={() => void save()} disabled={saving} className="px-4 py-1.5 bg-white/15 border border-white/30 text-white text-xs font-semibold rounded-lg hover:bg-white/25 transition-colors disabled:opacity-50">{saving ? "Saving…" : "Save Draft"}</button>
          <button onClick={() => void save(!form.published)} disabled={saving} className="px-4 py-1.5 bg-white text-green-800 text-xs font-bold rounded-lg hover:bg-green-50 transition-colors disabled:opacity-50">{form.published ? "Unpublish" : "Publish"}</button>
        </div>
      </div>
      <div className="flex flex-1 min-h-0">
        <div className="flex-1 overflow-y-auto py-8 px-4 flex justify-center">
          <div className="w-full max-w-3xl">
            <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-3 mb-4" aria-label="Free publishing assistant">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-2 mr-auto min-w-[180px]">
                  <div className="w-8 h-8 rounded-lg bg-green-100 text-green-700 flex items-center justify-center"><CheckCircle2 size={16} /></div>
                  <div><p className="text-xs font-bold text-gray-900">Single-language Publishing Assistant</p><p className="text-[10px] text-gray-400">One article and one SEO metadata set · no usage fees</p></div>
                </div>
                <button type="button" onClick={autoOptimize} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-green-700 text-white text-xs font-semibold hover:bg-green-800">
                  <Search size={13} /> Auto URL + SEO
                </button>
                <button type="button" onClick={insertArticleTemplate} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-blue-200 text-blue-800 bg-blue-50 text-xs font-semibold hover:bg-blue-100">
                  <FileText size={13} /> Insert Article Template
                </button>
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-gray-500">
                <span className="font-semibold text-green-700">Publishing language: {lang === "en" ? "English" : "العربية"}</span>
                <span>Saving keeps only the selected language and its SEO metadata.</span>
              </div>
            </div>
            <div className="flex items-center gap-2 mb-4">
              <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${lang === "en" ? "bg-green-700 text-white" : "bg-gray-800 text-white"}`}>{lang === "en" ? "English" : "العربية"}</span>
            </div>
            <div className="bg-white shadow-lg rounded-xl overflow-hidden" style={{ fontFamily: "'Tajawal', 'Georgia', serif" }}>
              <div className={`px-10 pt-10 pb-4 border-b border-gray-100 ${lang === "ar" ? "rtl" : ""}`} dir={lang === "ar" ? "rtl" : "ltr"}>
                <textarea value={lang === "en" ? form.titleEn : form.titleAr} onChange={(e) => handleTitleChange(e.target.value, lang)} placeholder={lang === "en" ? "Article Title" : "عنوان المقال"} dir={lang === "ar" ? "rtl" : "ltr"} rows={1} className="w-full text-3xl font-bold text-gray-900 placeholder-gray-300 focus:outline-none resize-none overflow-hidden leading-tight border-0 bg-transparent" style={{ fontFamily: "inherit" }} onInput={(e) => { const t = e.target as HTMLTextAreaElement; t.style.height = "auto"; t.style.height = t.scrollHeight + "px"; }} />
                <textarea value={lang === "en" ? form.excerptEn : form.excerptAr} onChange={(e) => { markManual(lang === "en" ? "excerptEn" : "excerptAr"); set(lang === "en" ? "excerptEn" : "excerptAr", e.target.value); }} placeholder={lang === "en" ? "Short excerpt shown in the blog listing…" : "مقتطف قصير يظهر في قائمة المدونة…"} dir={lang === "ar" ? "rtl" : "ltr"} rows={2} className="w-full mt-3 text-base text-gray-500 placeholder-gray-300 focus:outline-none resize-none leading-relaxed border-0 bg-transparent" style={{ fontFamily: "inherit" }} />
              </div>
              <div className="px-6 py-4" dir={lang === "ar" ? "rtl" : "ltr"}>
                {lang === "en" ? <RichTextEditor key="en" value={form.bodyEn} onChange={(html) => handleBodyChange(html, "en")} placeholder="Start writing your article here…" dir="ltr" minHeight={420} /> : <RichTextEditor key="ar" value={form.bodyAr} onChange={(html) => handleBodyChange(html, "ar")} placeholder="ابدأ كتابة مقالك هنا…" dir="rtl" minHeight={420} />}
              </div>
              <div className="px-10 py-5 border-t border-gray-50 bg-gray-50/50 text-xs text-gray-300 flex items-center gap-4">
                <FileText size={12} />
                {lang === "en" ? "CounselO Legal Blog — English version" : "مدونة كاونسلو — النسخة العربية"}
              </div>
            </div>
          </div>
        </div>
        <SettingsPanel form={form} set={set} slugManual={slugManual} setSlugManual={setSlugManual} open={settingsOpen} manualFields={manualFields} markManual={markManual} lang={lang} legalReview={
          <fieldset className="space-y-2 border-t border-gray-100 pt-3 text-xs" disabled={saving || contentEdited || !initial.published}>
            <legend className="font-semibold text-gray-900">Legal review</legend>
            <p className="text-gray-600">{savedReviewDate ? `Omar Al-Baghdadi reviewed the published article on ${savedReviewDate}.` : "No legal review is recorded for the published article."}</p>
            {initial.published && !contentEdited ? <>
              <p className="text-gray-600">Record the date Omar Al-Baghdadi reviewed both published versions.</p>
              <p className="flex gap-3 text-green-800">
                <a href={blogPath(initial.slug, "en")} target="_blank" rel="noopener noreferrer">English version</a>
                <a href={blogPath(initial.slug, "ar")} target="_blank" rel="noopener noreferrer">Arabic version</a>
              </p>
              <label className="block text-gray-700" htmlFor="blog-legal-review-date">Review date</label>
              <input id="blog-legal-review-date" type="date" value={reviewDate} max={new Date().toISOString().slice(0, 10)} onChange={(event) => setReviewDate(event.target.value)} className="w-full rounded-lg border border-gray-200 px-3 py-2" />
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={!reviewDate || reviewDate === savedReviewDate} onClick={() => void saveLegalReview(reviewDate)} className="rounded-lg bg-green-700 px-3 py-2 text-white disabled:opacity-50">Record review</button>
                {savedReviewDate && <button type="button" onClick={() => void saveLegalReview("")} className="rounded-lg border border-gray-200 px-3 py-2">Remove review</button>}
              </div>
            </> : <p className="text-gray-600">{contentEdited ? "Save your changes and review the published versions first." : "Publish both language versions first."}</p>}
          </fieldset>
        } />
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, sub, color = "green" }: { icon: React.ReactNode; label: string; value: string | number; sub?: string; color?: string }) {
  const colors: Record<string, string> = { green: "bg-green-50 text-green-700", blue: "bg-blue-50 text-blue-700", amber: "bg-amber-50 text-amber-700", purple: "bg-purple-50 text-purple-700" };
  return (
    <div className="bg-white rounded-xl border border-gray-100 p-5 flex items-start gap-4">
      <div className={`p-2.5 rounded-lg ${colors[color]}`}>{icon}</div>
      <div>
        <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">{label}</p>
        <p className="text-2xl font-bold text-gray-900 mt-0.5">{value}</p>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

function AnalyticsTab({ posts }: { posts: Array<Pick<BlogPost, "published">> }) {
  const [data, setData] = useState<AnalyticsStore | null>(null);
  const [copied, setCopied] = useState(false);
  const gtmId = getGTMContainerId();

  const refresh = useCallback(() => setData(getAnalytics()), []);
  useEffect(() => { refresh(); }, [refresh]);

  const publishedCount = posts.filter((p) => p.published).length;
  const draftCount = posts.length - publishedCount;

  const chartData = data ? Object.entries(data.daily).sort(([a], [b]) => a.localeCompare(b)).slice(-14).map(([date, v]) => ({
    date: date.slice(5),
    WhatsApp: v.whatsapp,
    Consultation: v.consultation,
  })) : [];

  const topPages = data ? Object.entries(data.pageviews).sort(([, a], [, b]) => b - a).slice(0, 8) : [];

  const copyGA = (text: string) => { void navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); };

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <div>
        <h2 className="text-xl font-bold text-gray-900">Analytics Dashboard</h2>
        <p className="text-sm text-gray-500 mt-0.5">This browser's test activity + Google Analytics 4 setup</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={<MessageCircle size={18} />} label="WhatsApp Clicks" value={data?.whatsapp_clicks ?? 0} sub="this browser only" color="green" />
        <StatCard icon={<Users size={18} />} label="Consultation Clicks" value={data?.consultation_clicks ?? 0} sub="this browser only" color="blue" />
        <StatCard icon={<Activity size={18} />} label="Pages Tracked" value={data ? Object.keys(data.pageviews).length : 0} sub="unique routes visited" color="purple" />
        <StatCard icon={<FileText size={18} />} label="Blog Posts" value={posts.length} sub={`${publishedCount} published · ${draftCount} draft`} color="amber" />
      </div>

      {/* Engagement chart */}
      {chartData.length > 0 ? (
        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-bold text-gray-900">Engagement — Last 14 Days</p>
            <button onClick={refresh} className="text-xs text-gray-400 hover:text-gray-600 flex items-center gap-1"><RefreshCw size={12} /> Refresh</button>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e5e7eb" }} />
              <Bar dataKey="WhatsApp" fill="#25D366" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Consultation" fill="#006C35" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-100 p-8 text-center">
          <TrendingUp size={32} className="mx-auto text-gray-200 mb-2" />
          <p className="text-sm text-gray-400">No engagement data yet</p>
          <p className="text-xs text-gray-300 mt-1">Click events on WhatsApp and Book Consultation buttons will appear here</p>
        </div>
      )}

      {/* Top pages */}
      {topPages.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <p className="text-sm font-bold text-gray-900 mb-3">Top Pages by Views</p>
          <div className="space-y-2">
            {topPages.map(([page, views]) => (
              <div key={page} className="flex items-center justify-between text-sm">
                <span className="font-mono text-xs text-gray-600 truncate max-w-xs">{page || "/"}</span>
                <div className="flex items-center gap-2">
                  <div className="w-24 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-green-500 rounded-full" style={{ width: `${Math.min(100, (views / (topPages[0][1] || 1)) * 100)}%` }} />
                  </div>
                  <span className="text-xs text-gray-400 w-6 text-right">{views}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* GTM Status */}
      <div className="bg-white rounded-xl border border-gray-100 p-5">
        <div className="flex items-start justify-between mb-3">
          <div>
            <p className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <span className="text-base">📊</span> Google Tag Manager
            </p>
            <p className="text-xs text-gray-400 mt-0.5">GA4 tracking is managed through GTM — configure tags, triggers, and events in the GTM dashboard.</p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800 bg-amber-50 px-3 py-1 rounded-full">
            <Clock size={12} /> Delivery verification required
          </span>
        </div>
        <div className="p-3 bg-gray-50 rounded-lg space-y-1">
          <p className="text-xs text-gray-500">Container ID: <code className="font-mono text-green-700">{gtmId}</code></p>
          <p className="text-xs text-gray-400">The site queues an allowlisted counselo_event envelope. Published GTM tags and GA4 DebugView must confirm delivery; this panel does not inspect the account.</p>
        </div>
        <div className="mt-3 flex gap-2 flex-wrap">
          <a href="https://tagmanager.google.com/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#006C35] text-white text-xs font-semibold rounded-lg hover:bg-green-800">Open Tag Manager <ExternalLink size={11} /></a>
          <a href="https://analytics.google.com" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-gray-200 text-gray-600 text-xs font-medium rounded-lg hover:bg-gray-50">Open GA4 <ExternalLink size={11} /></a>
        </div>
      </div>

      {/* Search Console setup */}
      <div className="bg-white rounded-xl border border-gray-100 p-5">
        <p className="text-sm font-bold text-gray-900 flex items-center gap-2 mb-1"><span className="text-base">🔍</span> Google Search Console</p>
        <p className="text-xs text-gray-400 mb-3">Track keyword rankings, click-through rates, impressions, and index coverage</p>
        <div className="flex gap-2 flex-wrap">
          <a href="https://search.google.com/search-console" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-green-700 text-white text-xs font-semibold rounded-lg hover:bg-green-800">Open Search Console <ExternalLink size={11} /></a>
          <button onClick={() => { void copyGA("https://counselo-legal.com/sitemap.xml"); setCopied(true); setTimeout(() => setCopied(false), 1500); }} className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-gray-200 text-gray-600 text-xs font-medium rounded-lg hover:bg-gray-50">
            <Copy size={11} /> {copied ? "Copied!" : "Copy Sitemap URL"}
          </button>
        </div>
        <div className="text-xs text-gray-400 mt-3 space-y-1">
          <p>Primary sitemap: <code className="font-mono text-green-700">https://counselo-legal.com/sitemap.xml</code></p>
          <p>Recent-content feed: <code className="font-mono text-green-700">https://counselo-legal.com/feed.xml</code></p>
          <p>For a new or substantially updated priority page, use URL Inspection → Request indexing. Google does not support bulk Indexing API submissions for ordinary legal pages.</p>
        </div>
      </div>

      {/* Clear data */}
      <div className="flex justify-end">
        <button onClick={() => { if (confirm("Clear all on-site analytics data?")) { clearAnalytics(); refresh(); } }} className="text-xs text-red-400 hover:text-red-600 transition-colors">Clear on-site data</button>
      </div>
    </div>
  );
}

const SEO_CHECKS = [
  { id: "sitemap", label: "Sitemap discovery", desc: "Check current URL coverage and Search Console processing", url: "/sitemap.xml" },
  { id: "robots", label: "Crawler access", desc: "Inspect robots.txt plus page-level HTTP and HTML directives", url: "/robots.txt" },
  { id: "indexing", label: "Google indexing and performance", desc: "Review indexed/excluded URLs, queries, countries, devices and clicks in the account", url: "https://search.google.com/search-console" },
  { id: "bing", label: "Bing indexing and AI citations", desc: "Inspect current Webmaster Tools reports; a successful crawl does not prove visibility", url: "https://www.bing.com/webmasters/" },
  { id: "schema", label: "Structured-data meaning", desc: "Validate rendered graphs and their factual consistency", url: "https://validator.schema.org/" },
  { id: "measurement", label: "Accepted leads and conversion events", desc: "Check event transport and key events against actual enquiry outcomes", url: "https://analytics.google.com/" },
];

function SEOMonitorTab() {

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">SEO Monitor</h2>
          <p className="text-sm text-gray-500 mt-0.5">Links to current verification tools. Account results and live pages must be inspected before reporting a pass.</p>
        </div>
        <div className="flex items-center gap-3">
          <a
            href="https://search.google.com/search-console"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 bg-[#006C35] text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-green-800 transition-colors"
          >
            <Search size={14} /> Inspect URLs in Search Console <ExternalLink size={12} />
          </a>
          <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 px-4 py-2 rounded-xl">
            <Clock size={16} className="text-amber-700" />
            <span className="text-sm font-bold text-amber-800">Current verification required</span>
          </div>
        </div>
      </div>

      {/* Health checks */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-50 bg-gray-50">
          <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">Review resources ({SEO_CHECKS.length}) — no live pass is inferred</p>
        </div>
        <div className="divide-y divide-gray-50">
          {SEO_CHECKS.map((check) => (
            <div key={check.id} className="flex items-center justify-between px-5 py-3.5">
              <div className="flex items-center gap-3">
                <Clock size={16} className="text-gray-400 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-gray-800">{check.label}</p>
                  <p className="text-xs text-gray-400">{check.desc}</p>
                </div>
              </div>
              {check.url && (
                <a href={check.url} target="_blank" rel="noopener noreferrer" className="text-xs text-green-600 hover:underline flex items-center gap-1 shrink-0 ml-4">View <ExternalLink size={10} /></a>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border bg-white p-5 text-sm text-gray-600">
        <p>Technical checks require fresh rendered-page evidence. Indexing, rankings, AI citations and qualified enquiries require their own account or operational records.</p>
        <div className="mt-3 flex flex-wrap gap-4">{["sa", "syr", "uae"].map((region) => <a key={region} href={`/${region}/ar/services`} target="_blank" rel="noopener noreferrer" className="text-green-700 underline">{region.toUpperCase()} service index</a>)}</div>
      </div>

      {/* External validation links */}
      <div className="bg-white rounded-xl border border-gray-100 p-5">
        <p className="text-sm font-bold text-gray-900 mb-3">Validate on External Tools</p>
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: "Google Rich Results Test", url: "https://search.google.com/test/rich-results?url=https%3A%2F%2Fcounselo-legal.com", icon: "✅" },
            { label: "Schema Markup Validator", url: "https://validator.schema.org/#url=https%3A%2F%2Fcounselo-legal.com", icon: "🔎" },
            { label: "Google PageSpeed (Mobile)", url: "https://pagespeed.web.dev/analysis?url=https%3A%2F%2Fcounselo-legal.com&form_factor=mobile", icon: "📱" },
            { label: "Google PageSpeed (Desktop)", url: "https://pagespeed.web.dev/analysis?url=https%3A%2F%2Fcounselo-legal.com&form_factor=desktop", icon: "💻" },
          ].map((item) => (
            <a key={item.url} href={item.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2.5 p-3 border border-gray-100 rounded-lg hover:bg-gray-50 hover:border-green-200 transition-colors text-sm text-gray-700 font-medium">
              <span>{item.icon}</span> {item.label} <ExternalLink size={11} className="ml-auto text-gray-300" />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

const TOOLS = [
  {
    category: "Google Tools",
    color: "blue",
    items: [
      { name: "Google Search Console", desc: "Monitor rankings, clicks, impressions, index status", url: "https://search.google.com/search-console", icon: "🔍" },
      { name: "Google Analytics 4", desc: "Traffic, sessions, conversions, audience data", url: "https://analytics.google.com", icon: "📊" },
      { name: "PageSpeed Insights", desc: "Core Web Vitals, performance score, mobile/desktop", url: "https://pagespeed.web.dev/?url=https%3A%2F%2Fcounselo-legal.com", icon: "⚡" },
      { name: "Rich Results Test", desc: "Verify schema markup and structured data eligibility", url: "https://search.google.com/test/rich-results?url=https%3A%2F%2Fcounselo-legal.com", icon: "✅" },
      { name: "Mobile-Friendly Test", desc: "Check if Google considers the site mobile-friendly", url: "https://search.google.com/test/mobile-friendly?url=https%3A%2F%2Fcounselo-legal.com", icon: "📱" },
    ],
  },
  {
    category: "Schema & SEO",
    color: "green",
    items: [
      { name: "Schema Markup Validator", desc: "Validate all schema.org structured data", url: "https://validator.schema.org/#url=https%3A%2F%2Fcounselo-legal.com", icon: "🔖" },
      { name: "Bing Webmaster Tools", desc: "Bing index coverage, keywords, SEO reports", url: "https://www.bing.com/webmasters", icon: "🌐" },
      { name: "Ahrefs Webmaster Tools (Free)", desc: "Backlink profile, site health, organic keywords", url: "https://ahrefs.com/webmaster-tools", icon: "🔗" },
      { name: "Open Graph Debugger", desc: "Preview how links appear on Facebook/LinkedIn", url: "https://developers.facebook.com/tools/debug/?q=https%3A%2F%2Fcounselo-legal.com", icon: "🖼️" },
      { name: "Twitter Card Validator", desc: "Preview how links appear on X (Twitter)", url: "https://cards-dev.twitter.com/validator", icon: "🐦" },
    ],
  },
  {
    category: "Performance & Technical",
    color: "purple",
    items: [
      { name: "GTmetrix", desc: "Detailed waterfall, LCP, TBT, CLS analysis", url: "https://gtmetrix.com/?url=https%3A%2F%2Fcounselo-legal.com", icon: "📈" },
      { name: "Sitemap index", desc: "View the purpose-split sitemap index", url: "https://counselo-legal.com/sitemap.xml", icon: "🗺️" },
      { name: "Robots.txt", desc: "View crawl rules and sitemap directive", url: "https://counselo-legal.com/robots.txt", icon: "🤖" },
      { name: "DNS Checker", desc: "Verify DNS propagation and domain health", url: "https://dnschecker.org/#A/counselo-legal.com", icon: "🔧" },
      { name: "SSL Check", desc: "Verify HTTPS certificate is valid and trusted", url: "https://www.ssllabs.com/ssltest/analyze.html?d=counselo-legal.com", icon: "🔒" },
    ],
  },
  {
    category: "Content & Tracking",
    color: "amber",
    items: [
      { name: "WhatsApp Test Click", desc: "Test the main WhatsApp consultation CTA", url: "https://wa.me/966594850247", icon: "💬" },
      { name: "Live Site Preview", desc: "Open the live website in a new tab", url: "https://counselo-legal.com", icon: "🌍" },
      { name: "Screaming Frog (Free)", desc: "Crawl entire site for broken links, missing tags", url: "https://www.screamingfrog.co.uk/seo-spider/", icon: "🐸" },
      { name: "Copyscape", desc: "Check for duplicate content across the web", url: "https://www.copyscape.com/?q=counselo-legal.com", icon: "📋" },
    ],
  },
];

function ToolsTab() {
  const colorMap: Record<string, string> = {
    blue: "bg-blue-50 border-blue-100",
    green: "bg-green-50 border-green-100",
    purple: "bg-purple-50 border-purple-100",
    amber: "bg-amber-50 border-amber-100",
  };
  const headerMap: Record<string, string> = {
    blue: "text-blue-700",
    green: "text-green-700",
    purple: "text-purple-700",
    amber: "text-amber-700",
  };

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <div>
        <h2 className="text-xl font-bold text-gray-900">Quick-Access Tools</h2>
        <p className="text-sm text-gray-500 mt-0.5">All essential monitoring, SEO, and performance tools in one place</p>
      </div>

      {TOOLS.map((group) => (
        <div key={group.category} className={`rounded-xl border p-1 ${colorMap[group.color]}`}>
          <div className="px-4 py-3">
            <p className={`text-xs font-bold uppercase tracking-wider ${headerMap[group.color]}`}>{group.category}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 p-2">
            {group.items.map((tool) => (
              <a key={tool.url} href={tool.url} target="_blank" rel="noopener noreferrer"
                className="flex items-start gap-3 bg-white rounded-lg p-4 border border-white hover:border-gray-200 hover:shadow-sm transition-all group">
                <span className="text-xl shrink-0 mt-0.5">{tool.icon}</span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900 group-hover:text-green-700 transition-colors flex items-center gap-1">
                    {tool.name} <ExternalLink size={10} className="text-gray-300 group-hover:text-green-500 shrink-0" />
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">{tool.desc}</p>
                </div>
              </a>
            ))}
          </div>
        </div>
      ))}

      {/* Status summary */}
      <div className="bg-[#006C35] text-white rounded-xl p-5">
        <p className="text-sm font-bold mb-3">🚀 Site Status Summary</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: "SEO Score", value: "10/10", icon: "🏆" },
            { label: "Pages Indexed", value: "169", icon: "🗺️" },
            { label: "Practice Areas", value: "18", icon: "⚖️" },
            { label: "Languages", value: "AR + EN", icon: "🌐" },
          ].map((item) => (
            <div key={item.label} className="bg-white/10 rounded-lg p-3 text-center">
              <p className="text-lg">{item.icon}</p>
              <p className="text-lg font-bold mt-1">{item.value}</p>
              <p className="text-xs text-white/60">{item.label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function AdminCMS() {
  const [token, setToken] = useState<string>(() => sessionStorage.getItem("counselo_admin_token") ?? "");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loginErr, setLoginErr] = useState("");
  const [signingIn, setSigningIn] = useState(false);
  const signInLock = useRef(false);
  const [posts, setPosts] = useState<BlogPostSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingEdit, setLoadingEdit] = useState<number | null>(null);
  const [postsHasMore, setPostsHasMore] = useState(false);
  const [editing, setEditing] = useState<(FormData & SavedArticleReview & { id?: number }) | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);
  const [tab, setTab] = useState<Tab>("blog");

  const isLoggedIn = !!token;

  const fetchPosts = useCallback(async (offset = 0, append = false) => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch(`${API}/admin/blog/posts?offset=${offset}`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.status === 401) { logout(); return; }
      const data = await res.json() as { items: BlogPostSummary[]; hasMore: boolean };
      setPosts((current) => append ? [...current, ...data.items] : data.items);
      setPostsHasMore(data.hasMore);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { void fetchPosts(); }, [fetchPosts]);

  const openPost = async (id: number) => {
    setLoadingEdit(id);
    try {
      const res = await fetch(`${API}/admin/blog/posts/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error("Could not load the post");
      setEditing(await res.json() as BlogPost);
    } catch (error) {
      setToast({ msg: String(error), type: "error" });
    } finally {
      setLoadingEdit(null);
    }
  };

  const login = async (e: React.FormEvent) => {
    e.preventDefault();
    if (signInLock.current) return;
    signInLock.current = true;
    setSigningIn(true);
    setLoginErr("");
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 15_000);
    try {
      const res = await fetch(`${API}/admin/auth`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }), signal: controller.signal });
      if (!res.ok) {
        setLoginErr(res.status === 401 ? "Wrong password. Try again." : res.status === 429 ? "Too many sign-in attempts. Try again shortly." : "The sign-in service is unavailable. Please retry.");
        return;
      }
      const result: unknown = await res.json();
      if (!result || typeof result !== "object" || !("token" in result) || typeof result.token !== "string" || !result.token.trim()) {
        throw new Error("Invalid sign-in response");
      }
      sessionStorage.setItem("counselo_admin_token", result.token);
      setToken(result.token);
      setPassword("");
    } catch {
      setLoginErr(controller.signal.aborted ? "Sign-in timed out. Please retry." : "Unable to reach the sign-in service. Please retry.");
    } finally {
      window.clearTimeout(timeout);
      signInLock.current = false;
      setSigningIn(false);
    }
  };

  const logout = () => {
    sessionStorage.removeItem("counselo_admin_token");
    setToken(""); setPosts([]);
  };

  const deletePost = async (id: number, title: string) => {
    if (!confirm(`Delete "${title}"?`)) return;
    const res = await fetch(`${API}/admin/blog/posts/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) { setToast({ msg: "Post deleted.", type: "success" }); void fetchPosts(); }
    else setToast({ msg: "Delete failed.", type: "error" });
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-[#006C35] flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-8">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-green-50 mb-4 text-2xl">🔒</div>
            <h1 className="text-xl font-bold text-gray-900">CounselO Legal Admin</h1>
            <p className="text-sm text-gray-500 mt-1">Analytics · Blog · SEO · Tools</p>
          </div>
          <form onSubmit={login} className="space-y-4">
            <div className="relative">
              <input type={showPw ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Admin password" aria-label="Admin password" autoComplete="current-password" required disabled={signingIn} className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-600 pr-10" autoFocus />
              <button type="button" aria-label={showPw ? "Hide password" : "Show password"} onClick={() => setShowPw((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">{showPw ? "🙈" : "👁"}</button>
            </div>
            {loginErr && <p role="alert" className="text-xs text-red-600">{loginErr}</p>}
            <button type="submit" disabled={signingIn} className="w-full bg-[#006C35] text-white py-3 rounded-lg text-sm font-semibold hover:bg-green-800 transition-colors disabled:opacity-60">{signingIn ? "Signing in…" : "Sign in"}</button>
          </form>
        </div>
      </div>
    );
  }

  if (editing) {
    return <PostEditor initial={editing} token={token} onSave={() => { setEditing(null); void fetchPosts(); }} onBack={() => setEditing(null)} />;
  }

  const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: "blog", label: "Blog Posts", icon: <FileText size={15} /> },
    { id: "updates", label: "Legal Updates", icon: <Search size={15} /> },
    { id: "work", label: "Our Work", icon: <BriefcaseBusiness size={15} /> },
    { id: "translations", label: "Translations", icon: <Globe size={15} /> },
    { id: "analytics", label: "Analytics", icon: <BarChart2 size={15} /> },
    { id: "enquiries", label: "Enquiry outcomes", icon: <Users size={15} /> },
    { id: "seo", label: "SEO Monitor", icon: <Search size={15} /> },
    { id: "tools", label: "Tools", icon: <Wrench size={15} /> },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {toast && <Toast msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}

      {/* Top bar */}
      <div className="bg-[#006C35] text-white shadow sticky top-0 z-20">
        <div className="px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-base font-bold">CounselO Legal Admin</span>
            <ChevronRight size={14} className="opacity-40" />
            <span className="text-sm opacity-70">{TABS.find((t) => t.id === tab)?.label}</span>
          </div>
          <button onClick={logout} className="flex items-center gap-2 text-sm opacity-70 hover:opacity-100"><LogOut size={15} /> Sign out</button>
        </div>
        {/* Tab bar */}
        <div className="flex border-t border-white/10">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} className={`flex items-center gap-2 px-5 py-2.5 text-sm font-medium transition-colors border-b-2 ${tab === t.id ? "border-white text-white bg-white/10" : "border-transparent text-white/60 hover:text-white hover:bg-white/5"}`}>
              {t.icon} {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab content */}
      {tab === "analytics" && <AnalyticsTab posts={posts} />}
      {tab === "enquiries" && <ContactOutcomes token={token} />}
      {tab === "seo" && <SEOMonitorTab />}
      {tab === "tools" && <ToolsTab />}
      {tab === "translations" && <TranslationRepairManager token={token} />}
      {tab === "updates" && <LegalUpdatesManager token={token} />}
      {tab === "work" && <WorkSamplesManager token={token} />}

      {tab === "blog" && (
        <div className="max-w-6xl mx-auto px-6 py-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Blog Posts</h2>
              <p className="text-sm text-gray-500 mt-0.5">{posts.length} post{posts.length !== 1 ? "s" : ""} total · {posts.filter(p => p.published).length} published</p>
            </div>
            <button onClick={() => setEditing(emptyForm())} className="flex items-center gap-2 bg-[#006C35] text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-green-800 transition-colors shadow-sm">
              <Plus size={16} /> New Post
            </button>
          </div>

          {loading ? (
            <div className="text-center py-20 text-gray-400">Loading…</div>
          ) : posts.length === 0 ? (
            <div className="text-center py-24">
              <FileText size={40} className="mx-auto text-gray-200 mb-4" />
              <p className="text-gray-400 text-lg mb-2">No blog posts yet</p>
              <p className="text-gray-300 text-sm mb-6">Create your first article to get started</p>
              <button onClick={() => setEditing(emptyForm())} className="inline-flex items-center gap-2 bg-[#006C35] text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-green-800 transition-colors">
                <Plus size={15} /> Write your first post
              </button>
            </div>
          ) : (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide">
                    <th className="px-5 py-3.5">Title</th>
                    <th className="px-5 py-3.5">URL</th>
                    <th className="px-5 py-3.5">Category</th>
                    <th className="px-5 py-3.5">Date</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                   {posts.map((p, i) => (
                    <tr key={p.id} className={`border-b border-gray-50 hover:bg-gray-50/80 transition-colors cursor-pointer ${i === posts.length - 1 ? "border-0" : ""}`} onClick={() => void openPost(p.id)}>
                      <td className="px-5 py-4 max-w-xs">
                        <p className="font-semibold text-gray-900 truncate" dir={!p.titleEn && p.titleAr ? "rtl" : "ltr"}>{p.titleEn || p.titleAr || <span className="text-gray-300 italic">Untitled</span>}</p>
                        <p className="text-[10px] text-gray-400 mt-0.5">{p.titleEn ? "English" : "Arabic"}</p>
                      </td>
                      <td className="px-5 py-4"><span className="font-mono text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded">{p.slug}</span></td>
                      <td className="px-5 py-4 text-gray-500 text-xs" dir={!p.categoryEn && p.categoryAr ? "rtl" : "ltr"}>{p.categoryEn || p.categoryAr || "—"}</td>
                      <td className="px-5 py-4 text-gray-400 text-xs">{p.date}</td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${p.published ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                          {p.published ? "Published" : "Draft"}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                          <a href={blogPath(p.slug, p.titleEn ? "en" : "ar")} target="_blank" rel="noopener noreferrer" className="p-1.5 text-gray-300 hover:text-gray-600 rounded" title="Preview"><Eye size={15} /></a>
                           <button onClick={() => void openPost(p.id)} disabled={loadingEdit === p.id} className="p-1.5 text-gray-300 hover:text-green-700 rounded disabled:opacity-50" title="Edit"><Edit2 size={15} /></button>
                          <button onClick={() => void deletePost(p.id, p.titleEn || p.titleAr)} className="p-1.5 text-gray-300 hover:text-red-600 rounded" title="Delete"><Trash2 size={15} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
               </table>
              {postsHasMore && (
                <div className="p-4 text-center border-t border-gray-100">
                  <button
                    onClick={() => void fetchPosts(posts.length, true)}
                    disabled={loading}
                    className="px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-700 disabled:opacity-50"
                  >
                    {loading ? "Loading…" : "Load more posts"}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
