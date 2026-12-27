import type { Region } from "@workspace/api-zod/browser";

type DirectoryIntroduction = { intro: string; introLead?: string };
type DirectoryContent = DirectoryIntroduction & (
  | { framework: string; points: [string, string][]; preparation: string }
  | { framework?: undefined }
);

export const serviceDirectoryContent: Record<Region, Record<"en" | "ar", DirectoryContent>> = {
  sa: {
    en: {
      introLead: "The initial discussion to identify your legal questions is free. Choose a service below to see the fee for written advice.",
      intro: "Choose a practice area to see how our team advises, drafts and negotiates, and how our Saudi-licensed lawyers can represent you. An initial discussion to identify your legal questions is free. Each service lists its written consultation fee. We agree the work and fees for drafting, negotiation or representation before we begin.",
    },
    ar: {
      introLead: "المناقشة الأولى لتحديد أسئلتك القانونية مجانية. اختر الخدمة للاطّلاع على أتعاب الاستشارة المكتوبة.",
      intro: "اختر مجال مسألتك لتتعرّف على ما يقدّمه فريقنا من استشارات وصياغة وتفاوض وتمثيل أمام القضاء بأعضائه المرخّصين في السعودية. التواصل الأولي لتحديد أسئلتك القانونية مجاني. تجد أتعاب الاستشارة المكتوبة في صفحة كل خدمة، ونتفق معك على نطاق الصياغة أو التفاوض أو التمثيل وأتعابه قبل البدء.",
    },
  },
  syr: {
    en: {
      introLead: "Consult a Syrian lawyer online, from Syria or abroad.",
      intro: "Arrange an online legal consultation with CounselO about Syrian property, inheritance, family or business matters. We serve most areas of Syria. Our lawyers review local records, draft contracts, negotiate settlements and represent clients before the competent courts, including clients who live abroad.",
      framework: "How the Syrian legal framework shapes your matter",
      points: [
        ["Operative rules and amendments", "The review identifies the applicable legal text, amendments and relevant dates for the specific matter. A law number, earlier approval or old document alone does not establish the current legal position."],
        ["Property, family and case records", "For property or inheritance, identify the location of the records, the issuing authority, the parties and any existing judgment or power of attorney. The assessment separates missing evidence or record issues from questions requiring a claim or local procedure."],
        ["Clients and documents abroad", "For documents issued outside Syria, identify the issuing country, intended use and receiving authority. Any translation, certification or authorisation requirements are checked against the proposed local step before it is agreed."],
      ],
      preparation: "Provide a brief summary, where you and the relevant records are located, and any deadline or pending proceeding. Mention documents already available; we confirm what our team needs to advise you and carry out the agreed local steps.",
    },
    ar: {
      introLead: "استشر محامياً في سوريا أونلاين، أينما كنت.",
      intro: "اطلب استشارة قانونية أونلاين بشأن عقار أو ميراث أو مسألة أسرية أو تجارية في سوريا. يخدم كاونسلو معظم المناطق السورية. يراجع محامونا السجلات ويصوغون العقود ويفاوضون على التسويات ويتولّون التمثيل أمام المحاكم المختصة، بما في ذلك لعملائنا المقيمين في الخارج.",
      framework: "كيف يحدد الإطار القانوني السوري مسار مسألتك؟",
      points: [
        ["النص النافذ والتعديلات", "تحدد المراجعة النص القانوني المنطبق وتعديلاته والتواريخ ذات الصلة بالمسألة. ولا يكفي رقم قانون أو موافقة سابقة أو مستند قديم وحده لإثبات الموقف القانوني الحالي."],
        ["السجلات العقارية والأسرية والقضائية", "في مسائل العقار أو الميراث، حدّد مكان السجلات والجهة التي أصدرتها والأطراف وأي حكم أو وكالة قائمة. يفصل التقييم بين نقص الأدلة أو مشكلات السجلات والمسائل التي تحتاج إلى دعوى أو إجراء محلي."],
        ["العملاء والمستندات في الخارج", "للمستندات الصادرة خارج سوريا، حدد بلد الإصدار والغرض والجهة التي ستتلقاها. يُتحقق من متطلبات الترجمة أو التصديق أو الوكالة بحسب الخطوة المحلية المقترحة قبل الاتفاق عليها."],
      ],
      preparation: "قدم ملخصاً موجزاً ومكان إقامتك وموقع السجلات المعنية وأي مهلة أو إجراء قائم. اذكر المستندات المتاحة؛ نؤكد ما يحتاجه فريقنا لتقديم المشورة وتنفيذ الإجراءات المحلية المتفق عليها.",
    },
  },
  uae: {
    en: {
      introLead: "Consult our UAE legal team about a business, property or personal matter.",
      intro: "Choose CounselO for UAE legal services from consultation and documents to negotiation and representation. Our experienced team includes UAE-licensed lawyers and law offices, with the work tailored to the relevant emirate, authority and mainland or free-zone framework.",
      framework: "How the UAE legal framework shapes your matter",
      points: [
        ["Federal, emirate and free-zone context", "Identify the emirate and the relevant company, employer or property registration. We assess whether the issue involves federal rules, local requirements or a free-zone framework, including DIFC or ADGM where applicable."],
        ["Contract and forum", "Share any governing-law, court or arbitration clause and details of an existing complaint or proceeding. The legal framework and forum are assessed together; the location of one party alone does not settle every jurisdictional question."],
        ["Matter-specific records", "Employment reviews start with the employer, contract and payment history; tenancy matters with the emirate, agreement and notices; company matters with the legal form, registration and approvals. The required evidence is confirmed for the chosen service."],
      ],
      preparation: "Start with the emirate or free zone if known, the relevant parties, your question and any deadline. Identify the documents and authority involved. If unsure of the jurisdiction, say so; the initial assessment helps identify the appropriate scope.",
    },
    ar: {
      introLead: "استشر فريقنا القانوني في الإمارات بشأن أعمالك أو عقارك أو مسألتك الشخصية.",
      intro: "اختر كاونسلو لخدمات قانونية إماراتية من الاستشارة والمستندات إلى التفاوض والتمثيل. يضم فريقنا المتمرس محامين ومكاتب مرخصة في الإمارات، ويحدد العمل وفق الإمارة والجهة والإطار المنطبق في البر الرئيسي أو المنطقة الحرة.",
      framework: "كيف يحدد الإطار القانوني الإماراتي مسار مسألتك؟",
      points: [
        ["الإطار الاتحادي والمحلي والمناطق الحرة", "حدد الإمارة وتسجيل الشركة أو صاحب العمل أو العقار المعني. نقيّم ارتباط المسألة بالقواعد الاتحادية أو المتطلبات المحلية أو إطار المنطقة الحرة، بما فيها مركز دبي المالي العالمي أو سوق أبوظبي العالمي عند انطباقهما."],
        ["العقد وجهة الفصل", "اذكر شرط القانون المنطبق أو المحكمة أو التحكيم وأي شكوى أو إجراء قائم. يُقيّم الإطار القانوني وجهة الفصل معاً؛ ولا يحسم مكان أحد الأطراف وحده جميع مسائل الاختصاص."],
        ["السجلات المناسبة لنوع المسألة", "تبدأ مراجعة العمل بصاحب العمل والعقد وسجل السداد؛ والإيجار بالإمارة والعقد والإخطارات؛ والشركات بالشكل القانوني والتسجيل والموافقات. وتُحدد الأدلة المطلوبة للخدمة المختارة."],
      ],
      preparation: "ابدأ بتحديد الإمارة أو المنطقة الحرة إن عُرفت والأطراف والسؤال وأي مهلة. اذكر المستندات والجهة المعنية. وإذا لم تتأكد من الاختصاص، وضح ذلك؛ يساعد التقييم الأولي في تحديد النطاق المناسب.",
    },
  },
};
