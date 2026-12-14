// Match the search description to the opening text on each Syrian practice page.
const intros: Record<string, { en: string; ar: string }> = {
  arbitration: {
    en: "Facing arbitration in Syria? We review the clause and any notice, prepare your claim or defence and advise on enforcing an award.",
    ar: "هل تلقيت طلب تحكيم في سوريا؟ نراجع شرط التحكيم والإخطار، ونعدّ طلبك أو دفاعك، ونوضح لك إجراءات تنفيذ حكم التحكيم.",
  },
  "real-estate": {
    en: "Buying property or disputing a lease in Syria? Our lawyers review title records, sale agreements and eviction notices, including for owners abroad.",
    ar: "هل تشتري عقاراً في سوريا أو تواجه نزاعاً على الإيجار؟ نراجع القيد العقاري وعقد البيع وإنذار الإخلاء، ونتابع معاملات المالكين في الخارج.",
  },
  "business-law": {
    en: "Unpaid invoices or a disputed supply contract in Syria? We check delivery records and payment terms, then prepare a demand or negotiate a settlement.",
    ar: "هل لك فواتير غير مسددة أو نزاع على عقد توريد في سوريا؟ نراجع إثبات التسليم وشروط السداد، ثم نصوغ المطالبة أو نتفاوض على تسوية.",
  },
};

export function syrianServiceIntro(service: string, language: "ar" | "en"): string | undefined {
  return Object.hasOwn(intros, service) ? intros[service][language] : undefined;
}
