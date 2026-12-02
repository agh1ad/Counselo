import { Link } from "wouter";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { PlatformFacts } from "@/components/legal/platform-facts";
import "./published-work-evidence.css";

// Order by the documented amount at issue in each published file.
// A commission dispute concerns its commission claim, not the underlying project's value.
const examples = [
  {
    slug: "astratyjyh-kawnslw-lastrdad-sndat-lamr-bqymh-17-mlywn-ryal",
    en: ["Return of 16 promissory notes", "The notes had a combined face value of more than SAR 17 million. CounselO analysed the contract and accounts. The court set the amount due on the note in enforcement at SAR 334,143 and ordered the return of all 16 originals."],
    ar: ["الحكم بتسليم أصول 16 سنداً لأمر", "تجاوزت القيمة الاسمية للسندات مجتمعة 17 مليون ريال. حلّل فريق كاونسلو العقد والحسابات، وحدّدت المحكمة المبلغ المستحق بموجب السند محل التنفيذ بـ334,143 ريالاً، وحكمت بتسليم أصول السندات الستة عشر."],
  },
  {
    slug: "kyf-qadt-astratyjyh-kawnslw-ila-rfd-dawa-fskh-aqd-bya-wtawydat-bmlayyn-alryalat",
    en: ["Defence of a sale contract", "The buyer sought a SAR 3 million refund and SAR 12 million in damages. CounselO’s defence drew on evidence that the buyer had taken possession and operated the complex. The court dismissed the claim, and the appeal court upheld the judgment."],
    ar: ["الدفاع في دعوى فسخ عقد بيع", "طلب المشتري ردّ 3 ملايين ريال وتعويضاً قدره 12 مليون ريال. استند دفاع كاونسلو إلى ما يثبت تسلّم المشتري الأصول وتشغيله المجمع. رفضت المحكمة الدعوى وأيّدت محكمة الاستئناف الحكم."],
  },
  {
    slug: "ray-qanwny-fy-tlb-aflas",
    en: ["Insolvency advice for a Saudi contractor", "The company’s financial statements showed about SAR 5.53 million in liabilities and SAR 1.09 million in assets. CounselO reviewed the accounts and enforcement orders and recommended applying for ordinary liquidation."],
    ar: ["رأي قانوني في إفلاس شركة مقاولات سعودية", "أظهرت القوائم المالية للشركة التزامات بنحو 5.53 مليون ريال مقابل أصول دفترية بنحو 1.09 مليون ريال. راجعت كاونسلو الحسابات وأوامر التنفيذ وأوصت الشركة بطلب افتتاح إجراء التصفية العادية."],
  },
] as const;

export function PublishedWorkEvidence({ isArabic }: { isArabic: boolean }) {
  const base = isArabic ? "/ar/our-work" : "/our-work";
  const Arrow = isArabic ? ArrowLeft : ArrowRight;
  return <section className="published-work-evidence" aria-labelledby="published-work-evidence-title">
    <div className="published-work-evidence__intro">
      <div>
        <p className="published-work-evidence__eyebrow">{isArabic ? "من ملفات أعمالنا المنشورة" : "From our published work"}</p>
        <h2 id="published-work-evidence-title">{isArabic ? "أكبر ثلاثة ملفات منشورة بحسب القيمة المالية" : "Our three largest published matters by value"}</h2>
        <p>{isArabic ? "من أعمال فريقنا في السعودية نزاع على سندات لأمر، ودعوى فسخ عقد بيع، ورأي قانوني لشركة متعثرة." : "These Saudi files cover a dispute over promissory notes, a contested sale and advice to a company facing insolvency."}</p>
      </div>
      <Link href={base} className="published-work-evidence__all">{isArabic ? "استعرض أعمالنا" : "Explore Our Work"}<Arrow size={18} aria-hidden="true" /></Link>
    </div>
    <PlatformFacts isArabic={isArabic} embedded />
    <div className="published-work-evidence__examples">{examples.map(example => {
      const [title, description] = example[isArabic ? "ar" : "en"];
      return <article key={example.slug}><h3><Link href={`${base}/${example.slug}`}>{title}<Arrow size={16} aria-hidden="true" /></Link></h3><p>{description}</p></article>;
    })}</div>
  </section>;
}
