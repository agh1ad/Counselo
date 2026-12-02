import { COUNSELO_ABOUT_PATHS, COUNSELO_PRIVACY_TERMS_PATHS } from "@workspace/api-zod/browser";
import { Link } from "wouter";
import "./saudi-service-journey.css";
import type { Region } from "@workspace/api-zod/browser";

type Props = { isArabic: boolean; regionPrefix: string };

export function ServiceProcess({ isArabic: ar }: { isArabic: boolean }) {
  const steps = ar ? [
    ["أرسل طلبك", "اذكر ما تحتاجه والموعد المهم عبر واتساب أو البريد الإلكتروني. نحدد المستندات اللازمة."],
    ["اعتمد العرض", "تعرّف على نطاق العمل والرسوم وموعد التسليم، ثم وافق وأكمل الدفع وفق التعليمات."],
    ["استلم العمل", "يتولى فريقنا العمل المتفق عليه من الاستشارة وإعداد المستندات إلى التفاوض أو التمثيل، ويطلعك على المستجدات والخطوات التالية."],
  ] : [
    ["Send your request", "Tell us what you need and any deadline via WhatsApp or email. We identify the documents needed."],
    ["Approve your quote", "Review the scope, fee and delivery date, then approve and follow the payment instructions."],
    ["Receive your work", "Our team handles the agreed work, from consultation and document preparation to negotiation or representation, and keeps you informed of progress and next steps."],
  ];
  return <ol className="sa-service-steps" aria-label={ar ? "خطوات الخدمة" : "Service process"}>
    {steps.map(([title, description], index) => <li key={title}>
      <span className="sa-step-number" aria-hidden="true">{index + 1}</span>
      <div><h3>{title}</h3><p>{description}</p></div>
    </li>)}
  </ol>;
}

export function ServiceReasons({ isArabic: ar, regionPrefix, aboutHref }: Props & { aboutHref?: string }) {
  const ProfileLink = aboutHref?.startsWith("#") ? "a" : Link;
  const reasons = ar ? [
    ["رد مستهدف خلال 24 ساعة", "نستهدف الرد خلال 24 ساعة، بحسب نطاق الطلب واكتمال المعلومات والاستعجال وتوفر الخدمة."],
    ["تواصل سهل أونلاين", "أرسل طلبك ومستنداتك وتابع استشارتك من مكانك عبر واتساب أو البريد، دون زيارة مكتب."],
    ["كتابةً أو بمكالمة صوتية أو مرئية", "اختر الشكل الأنسب لاستشارتك بالعربية أو الإنجليزية: رد مكتوب، أو مكالمة هاتفية أو فيديو، وفق الاتفاق."],
    ["فريق قانوني متمرس", `خبرة فريق في تحليل الوقائع ومراجعة المستندات وصياغة المشورة والمذكرات، مع نطاق وأتعاب واضحة قبل البدء.`],
  ] : [
    ["Target response within 24 hours", "We aim to respond within 24 hours, subject to scope, complete information, urgency and availability."],
    ["Easy online communication", "Send your request and documents, and follow your consultation via WhatsApp or email. No office visit needed."],
    ["Written, phone or video consultation", "Choose the format that suits you: a written response, phone call or video call, in Arabic or English, as agreed."],
    ["An experienced legal team", `Our team brings experience in fact analysis, document review, legal advice and drafting, with clear scope and fees before work starts.`],
  ];
  return <section id="service-legal-checks" className="sa-service-reasons mb-12" aria-labelledby="service-legal-checks-heading">
    <h2 id="service-legal-checks-heading" className="font-serif text-3xl">{ar ? "لماذا تختار كاونسلو؟" : "Why choose CounselO?"}</h2>
    <div className="sa-reasons-grid">{reasons.map(([title, description]) => <article key={title}><h3>{title}</h3><p>{description}</p></article>)}</div>
    <ProfileLink className="sa-text-link" href={aboutHref ?? COUNSELO_ABOUT_PATHS[ar ? "ar" : "en"]}>{ar ? "تعرّف على الفريق وخلفيته المهنية" : "Meet the team and read its professional background"}</ProfileLink>
  </section>;
}

export function ServiceCosts({ isArabic: ar, contactHref, region }: Props & { contactHref: string; region: Region }) {
  const QuoteLink = contactHref.startsWith("#") ? "a" : Link;
  const steps = ar ? [
    ["عرض واضح", "نرسل النطاق والأتعاب وموعد التسليم لتراجعها قبل الموافقة."],
    ["موافقتك ثم الدفع", "بعد موافقتك، نرسل تعليمات الدفع. تُسدد الأتعاب كاملة قبل تقديم الإجابة القانونية."],
    ["تأكيد ثم بدء العمل", "نؤكد استلام الدفعة ونبدأ إعداد العمل وفق الموعد المتفق عليه."],
  ] : [
    ["A clear quote", "Review the scope, fee and delivery date before you agree."],
    ["Approve, then pay", "We send payment instructions after your approval. The full fee is due before the legal answer is provided."],
    ["Confirmation, then work", "We confirm receipt and start preparing your work for the agreed delivery date."],
  ];
  return <section className="sa-service-costs mb-16" aria-labelledby="service-scope-heading">
    <h2 id="service-scope-heading" className="font-serif text-3xl">{ar ? "الأتعاب وطريقة الدفع" : "Costs and payment"}</h2>
    <div className="sa-quote-panel">
      <div><h3>{ar ? "عرض أتعاب حسب طلبك" : "A quote for your request"}</h3><p>{ar ? "تتحدد التكلفة بحسب نوع العمل وتعقيده وحجم المستندات والاستعجال. إرسال الطلب لا يلزمك بالدفع." : "The fee depends on the work, complexity, document volume and urgency. Sending a request does not commit you to payment."}</p></div>
      <QuoteLink href={contactHref} className="sa-quote-action" data-cta="contact" data-conversion-position="service-fees" data-region={region} data-lang={ar ? "ar" : "en"}>{ar ? "اطلب عرض أتعاب" : "Request a quote"}</QuoteLink>
    </div>
    <ol className="sa-payment-steps">{steps.map(([title, description], index) => <li key={title}><span aria-hidden="true">{index + 1}</span><div><h3>{title}</h3><p>{description}</p></div></li>)}</ol>
    <p className="sa-cost-boundary">{ar ? "نتفق معك على العمل والأتعاب قبل البدء. ويشمل فريق كاونسلو المحامين المرخصين الذين يتولون التمثيل والإيداع في الدولة المعنية." : "We agree the work and fees with you before starting. The CounselO team includes the licensed lawyers who handle representation and filing in the relevant country."}</p>
    <nav aria-label={ar ? "شروط الخدمة والخصوصية" : "Service terms and privacy"}>
      <Link href={`${COUNSELO_PRIVACY_TERMS_PATHS[ar ? "ar" : "en"]}#terms`} className="sa-text-link">{ar ? "شروط الدفع والخدمة" : "Payment and service terms"}</Link>
      <Link href={`${COUNSELO_PRIVACY_TERMS_PATHS[ar ? "ar" : "en"]}#privacy`} className="sa-text-link">{ar ? "الخصوصية" : "Privacy"}</Link>
    </nav>
  </section>;
}
