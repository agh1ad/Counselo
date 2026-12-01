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
  const isSaudi = price.region === "sa";
  const category = isArabic ? price.titleAr : price.titleEn;
  const title = isArabic ? "استشارة قانونية مكتوبة أونلاين بسعر ثابت" : "Fixed-price written online legal consultation";
  const amount = <p className="saudi-consultation-price-amount"><bdi>{consultationPriceLabel(price, isArabic)}</bdi></p>;
  const label = isSaudi
    ? (isArabic ? "المناقشة الأولى والاستشارة المكتوبة" : "Initial discussion and written consultation")
    : (isArabic ? "سعر الاستشارة القانونية أونلاين" : "Fixed online consultation fee");

  return (
    <section className="saudi-consultation-price" data-region={price.region} aria-label={label} data-consultation-category={price.id} data-consultation-price={price.amount} data-consultation-currency={price.currency}>
      {isSaudi ? <>
        <div className="saudi-consultation-intake">
          <h2>{isArabic ? "المناقشة الأولى مجانية" : "The initial discussion is free"}</h2>
          <p className="saudi-discussion-note">{isArabic
            ? "اشرح لنا مسألتك لنحدّد معك الأسئلة القانونية. نمثّلك من خلال محامينا المرخّصين في السعودية، ونتفق معك على نطاق العمل وأتعابه قبل البدء."
            : "Tell us what happened so we can identify your legal questions. We represent you through our Saudi-licensed lawyers and agree the scope and fees with you before we start."}</p>
        </div>
        <div className="saudi-consultation-offer">
          <h2 className="saudi-consultation-price-label">{title}</h2>
          <div className="saudi-consultation-fee-line">
            {amount}
            <p className="saudi-consultation-price-category">{category}</p>
          </div>
          <p className="saudi-consultation-price-scope">{isArabic
            ? "بعد تحديد أسئلتك القانونية، يمكنك طلب رأي قانوني مكتوب بهذا السعر. يشمل مناقشة الرأي والإجابة عن أسئلتك ضمن موضوع الاستشارة."
            : "Once we identify your legal questions, you can request written legal advice at this fee. It includes discussion of the advice and follow-up questions on the same topic."}</p>
        </div>
      </> : <>
        <div className="saudi-consultation-price-heading">
          <div>
            <p className="saudi-consultation-price-label">{title}</p>
            <p className="saudi-consultation-price-category">{category}</p>
          </div>
          {amount}
        </div>
        <p className="saudi-consultation-price-scope">{CONSULTATION_SCOPE[isArabic ? "ar" : "en"]}</p>
      </>}
    </section>
  );
}
