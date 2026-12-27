import { useEffect, useRef, useState } from "react";
import { Download, ExternalLink, FileText, Maximize2, X, ZoomIn, ZoomOut } from "lucide-react";
import { WORK_PUBLICATION_COPY } from "@workspace/api-zod/browser";
import { PdfDocumentPreview } from "@/components/content/pdf-document-preview";
import { type WorkSamplePublic, documentLanguageLabel } from "@/lib/work-samples";
import { publicApiUrl } from "@/lib/public-api";
import covers from "./document-covers.json";

// Covers are first-page renders of the public PDFs. Never use a cached page
// for a different edition. New files fall back to the live document reader.
export function publishedCover(sample: WorkSamplePublic) {
  if (!sample.published || !sample.hasFile || sample.fileMimeType !== "application/pdf" ||
      !Object.hasOwn(covers, sample.slug)) return;
  const [revision, size, pages] = covers[sample.slug as keyof typeof covers];
  if (revision !== (sample.documentEdition || sample.updatedAt) || size !== sample.fileSize) return;
  return { src: "/images/optimized/work-files/" + sample.slug + ".webp", pages: Number(pages) };
}

export function CaseDocumentPanel({ sample, fileUrl, textPath, lang, title }: {
  sample: WorkSamplePublic; fileUrl: string; textPath?: string; lang: "ar" | "en"; title: string;
}) {
  const ui = WORK_PUBLICATION_COPY[lang];
  const ar = lang === "ar";
  const dialog = useRef<HTMLDialogElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const [readerMode, setReaderMode] = useState<"cover" | "zoom" | "pdf">("cover");
  const zoomed = readerMode === "zoom";
  const showingPdf = readerMode === "pdf";
  useEffect(() => {
    const page = sheet.current;
    if (!page || !zoomed) return;
    page.scrollLeft = (ar ? -1 : 1) * (page.scrollWidth - page.clientWidth) / 2;
  }, [zoomed, ar]);
  const [failed, setFailed] = useState(false);
  const cover = failed ? undefined : publishedCover(sample);
  const image = sample.fileMimeType.startsWith("image/");
  const reader = image ? <img src={fileUrl} alt={title} /> :
    <PdfDocumentPreview key={fileUrl} src={fileUrl} title={ui.document + " — " + title} isArabic={ar} />;
  const pages = cover?.pages;
  const pageCount = !pages ? "" : ar
    ? pages === 1 ? "صفحة واحدة" : pages === 2 ? "صفحتان" : pages.toLocaleString(lang) + (pages <= 10 ? " صفحات" : " صفحة")
    : pages + (pages === 1 ? " page" : " pages");
  const open = <a href={fileUrl} target="_blank" rel="noopener noreferrer">
    {ui.open}<ExternalLink size={16} aria-hidden="true" />
  </a>;
  const download = <a href={fileUrl + "?download=1"} download={sample.fileName}>
    <Download size={17} aria-hidden="true" />{ui.download}
  </a>;
  return <aside className="case-document" aria-labelledby="case-document-heading">
    <div className="case-document__heading">
      <FileText aria-hidden="true" strokeWidth={1.5} size={25} />
      <div>
        <h2 id="case-document-heading">{ui.document}</h2>
        <p>{documentLanguageLabel(sample.documentLanguage, lang)}
          {sample.fileMimeType === "application/pdf" && <> · <bdi>PDF</bdi></>}
          {pageCount && <> · {pageCount}</>}
        </p>
      </div>
    </div>
    <div id="work-document-preview" className={cover ? "case-document__cover" : "case-document__reader"}>
      {cover ?
        <button type="button" aria-haspopup="dialog" aria-label={ar ? "تكبير ومعاينة المستند" : "Enlarge and preview document"}
          onClick={() => dialog.current?.showModal()}>
          <img alt="" src={cover.src} width="920" height="1190" onError={() => setFailed(true)} />
          <span><Maximize2 size={17} aria-hidden="true" /></span>
        </button> : reader}
    </div>
    <div className="case-document__actions">
      {open}
      <div>
        {download}
        {textPath && <a href={publicApiUrl(textPath)} target="_blank" rel="noopener noreferrer">
          {ar ? "قراءة النص" : "Read as text"}<ExternalLink size={14} aria-hidden="true" />
        </a>}
      </div>
    </div>
    {cover && <dialog className="case-reader" ref={dialog} aria-label={ui.document} onClose={() => setReaderMode("cover")}>
      <header>
        <button type="button" aria-pressed={!showingPdf} onClick={() => setReaderMode("cover")}>{ar ? "الصفحة الأولى" : "First page"}</button>
        <button type="button" aria-pressed={showingPdf} onClick={() => setReaderMode("pdf")}>{ar ? "الملف الكامل" : "Full PDF"}</button>
        {!showingPdf && <button type="button" className="case-zoom" onClick={() => setReaderMode(zoomed ? "cover" : "zoom")}
          aria-label={zoomed ? (ar ? "تصغير" : "Zoom out") : (ar ? "تكبير" : "Zoom in")}>
          {zoomed ? <ZoomOut size={21} /> : <ZoomIn size={21} />}
        </button>}
        <button type="button" onClick={() => dialog.current?.close()} aria-label={ar ? "إغلاق المعاينة" : "Close preview"}><X size={23} /></button>
      </header>
      {showingPdf ? <div className="case-document__reader">{reader}</div> :
        <div ref={sheet} className="case-reader__sheet" data-zoom={zoomed} tabIndex={0}>
          <img alt={title} src={cover.src} />
        </div>}
      <div className="case-reader__actions">{open}{download}</div>
    </dialog>}
  </aside>;
}
