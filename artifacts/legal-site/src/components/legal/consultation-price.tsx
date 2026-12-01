import {
  CONSULTATION_SCOPE,
  type ConsultationPrice,
} from "@workspace/api-zod/browser";
import "./saudi-consultation-price.css";

export function consultationPriceLabel(price: ConsultationPrice, isArabic: boolean): string {
  const currencyAr = { SAR: "ريال سعودي", AED: "درهم إماراتي", USD: "دولار أمريكي" };
  return isArabic ? `${price.amount} ${currencyAr[price.currency]}` : `${price.currency} ${price.amount}`;
}

export function ConsultationPriceCard({ price, isArabic }: { price: ConsultationPrice; isArabic: boolean }) {
  return (
    <section className="saudi-consultation-price" data-region={price.region} aria-label={isArabic ? "سعر الاستشارة القانونية أونلاين" : "Fixed online consultation fee"} data-consultation-category={price.id} data-consultation-price={price.amount} data-consultation-currency={price.currency}>
      <div className="saudi-consultation-price-heading">
        <div>
          <p className="saudi-consultation-price-label">{isArabic ? "استشارة قانونية مكتوبة أونلاين بسعر ثابت" : "Fixed-price written online legal consultation"}</p>
          <p className="saudi-consultation-price-category">{isArabic ? price.titleAr : price.titleEn}</p>
        </div>
        <p className="saudi-consultation-price-amount"><bdi>{consultationPriceLabel(price, isArabic)}</bdi></p>
      </div>
      <p className="saudi-consultation-price-scope">{price.region === "sa"
        ? (isArabic ? "بعد تحديد أسئلتك القانونية، يمكنك طلب رأي قانوني مكتوب بهذا السعر. يشمل مناقشة الرأي والإجابة عن أسئلتك ضمن موضوع الاستشارة." : "Once we identify your legal questions, you can request written legal advice at this fee. It includes discussion of the advice and follow-up questions on the same topic.")
        : CONSULTATION_SCOPE[isArabic ? "ar" : "en"]}</p>
      {price.region === "sa" && <p className="saudi-discussion-note">{isArabic
        ? "المناقشة الأولى مجانية لتشرح مسألتك ونحدّد معك الأسئلة القانونية. نمثّلك من خلال محامينا المرخّصين في السعودية، ونتفق معك على نطاق العمل وأتعابه قبل البدء."
        : "The initial discussion is free. Tell us what happened so we can identify your legal questions. We represent you through our Saudi-licensed lawyers and agree the scope and fees with you before we start."}</p>}
    </section>
  );
}
