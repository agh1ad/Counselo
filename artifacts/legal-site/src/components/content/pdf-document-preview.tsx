import { useEffect, useState } from "react";
import { verifyPdfPreview } from "@/lib/pdf-preview";

/** The preview starts automatically. The parent keys this component by URL so
 * navigation cannot display an old document or an old request's error. */
export function PdfDocumentPreview({ src, title, isArabic }: { src: string; title: string; isArabic: boolean }) {
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [loaded, setLoaded] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState("loading");
    setLoaded(false);
    void verifyPdfPreview(src, { signal: controller.signal }).then(
      () => { if (!controller.signal.aborted) setState("ready"); },
      () => { if (!controller.signal.aborted) setState("error"); },
    );
    return () => controller.abort();
  }, [src, attempt]);

  // A valid HTTP response alone cannot tell us whether this browser can
  // embed PDFs. Keep the direct open and download actions available.
  useEffect(() => {
    if (state !== "ready" || loaded) return;
    const timeout = window.setTimeout(() => setState("error"), 15_000);
    return () => window.clearTimeout(timeout);
  }, [state, loaded]);

  if (state === "ready") {
    return <div className="relative w-full h-full">
      {!loaded && <p role="status" className="absolute inset-0 grid place-items-center p-5 text-center">
        {isArabic ? "جارٍ تحميل معاينة المستند…" : "Loading document preview…"}
      </p>}
      <iframe src={src} title={title} className="relative w-full h-full" onLoad={() => setLoaded(true)} onError={() => setState("error")} />
    </div>;
  }
  return <div className="w-full p-6 text-center" aria-busy={state === "loading"}>
    {state === "loading" ? <p role="status" className="text-sm text-muted-foreground">{isArabic ? "جارٍ تحميل معاينة المستند…" : "Loading document preview…"}</p> : <>
      <p role="alert" className="text-sm leading-relaxed mb-4">{isArabic ? "تعذّر تحميل معاينة المستند. أعد المحاولة أو استخدم روابط الفتح والتنزيل أدناه." : "We couldn’t load this document preview. Retry, or use the open and download links below."}</p>
      <button type="button" className="border border-border bg-background px-4 py-2 min-h-11 font-semibold hover:bg-muted" onClick={() => { setState("loading"); setAttempt(value => value + 1); }}>{isArabic ? "إعادة المحاولة" : "Retry preview"}</button>
    </>}
  </div>;
}
