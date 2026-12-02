import { CONSULTATION_SCOPE } from "@workspace/api-zod/browser";

export const termsContent = {
  en: {
    heading: "Terms of Service",
    subheading:
      "CounselO’s team supports you from consultation through representation. Sending an enquiry does not commit you to a fee; we agree the work, fees and required authorisation with you before starting.",
    processHeading: "Starting Your Matter with Our Team",
    steps: [
      {
        title: "Step 1 — Submit Your Information",
        desc: "Send the details needed for an initial review through WhatsApp or email. Explain your objective and the legal work you need, and include relevant documents, contracts, correspondence and deadlines.",
      },
      {
        title: "Step 2 — Agree the Legal Work and Fees",
        desc: "We confirm the requested service, responsible team members and delivery details. Online consultations carry the published fixed fee for their legal category. Drafting, continuing support and representation have their own agreed scope and fees within the same CounselO team.",
      },
      {
        title: "Step 3 — Confirm Payment and Start",
        desc: "We provide payment instructions once you approve the work and fees. For consultations, the agreed consultation fee must be paid in full before we issue the legal answer. CounselO confirms receipt of payment before proceeding.",
      },
      {
        title: "Step 4 — Our Team Handles Your Matter",
        desc: "Our team carries out the agreed advice, drafting, negotiation or representation and keeps you informed of progress and next steps. The same CounselO team handles your online communication and legal representation, including any required in-person attendance through its licensed members. Written consultations are delivered by WhatsApp or email in Arabic or English.",
      },
    ],
    termsHeading: "General Terms",
    terms: [
      {
        title: "Confidentiality",
        desc: "Information you share with CounselO Legal is handled under applicable confidentiality and data-protection obligations. We do not disclose it without your consent except where disclosure is required or permitted by applicable law.",
      },
      {
        title: "Scope of Consultation",
        desc: CONSULTATION_SCOPE.en,
      },
      {
        title: "No Refunds After Delivery",
        desc: "Once the consultation has been delivered, the fee is non-refundable except where mandatory law requires otherwise. Discussion and questions on the same consultation topic remain included in the consultation fee.",
      },
      {
        title: "Representation and Authorisation",
        desc: "The same CounselO team provides advice and representation before courts and authorities through its licensed members. We confirm the representation scope, fees and required authorisation in writing before acting; sending an enquiry alone does not authorise us to act.",
      },
      {
        title: "Changes to Terms",
        desc: "CounselO Legal reserves the right to update these terms at any time. The terms applicable to your legal engagement are those in effect at the time you request the service.",
      },
    ],
    uaeHeading: "Matters in the United Arab Emirates",
    uaeScope: "General information is not legal advice, and no professional engagement exists until a written scope is accepted and confirmed. Advice depends on the facts, emirate, authority, governing law and forum. Clients are responsible for providing accurate and complete information. Our UAE-licensed lawyers handle local representation and attendance within the agreed work.",
    ctaDesc: "Tell us your objective and the legal service you need. Our team confirms the work and payment details before starting, with published fixed fees for online consultations and separately agreed fees for representation.",
    ctaBtn: "Contact Us Now",
  },
  ar: {
    heading: "شروط الخدمة",
    subheading:
      "يدعمك فريق كاونسلو من الاستشارة إلى التمثيل القانوني. لا يُلزمك إرسال استفسار بدفع رسوم؛ نتفق معك على العمل والأتعاب والتفويض المطلوب قبل البدء.",
    processHeading: "كيف تبدأ مسألتك مع فريقنا",
    steps: [
      {
        title: "الخطوة الأولى — إرسال معلوماتك",
        desc: "أرسل التفاصيل اللازمة للمراجعة الأولية عبر واتساب أو البريد الإلكتروني. وضح هدفك والعمل القانوني الذي تحتاجه، وأرفق المستندات والعقود والمراسلات ذات الصلة والمواعيد المهمة.",
      },
      {
        title: "الخطوة الثانية — الاتفاق على العمل والأتعاب",
        desc: "نؤكد الخدمة المطلوبة وأعضاء الفريق المسؤولين وتفاصيل التسليم. للاستشارات أونلاين رسوم ثابتة منشورة بحسب المجال القانوني، وللصياغة والدعم المستمر والتمثيل نطاق وأتعاب نتفق عليها معك ضمن فريق كاونسلو نفسه.",
      },
      {
        title: "الخطوة الثالثة — تأكيد الدفع وبدء العمل",
        desc: "نزودك بتعليمات الدفع بعد موافقتك على العمل والأتعاب. في الاستشارات، يجب سداد الرسوم المتفق عليها كاملةً قبل إصدار الإجابة القانونية. ونؤكد استلام الدفعة قبل المضي في العمل.",
      },
      {
        title: "الخطوة الرابعة — يتولى فريقنا مسألتك",
        desc: "ينجز فريقنا المشورة أو الصياغة أو التفاوض أو التمثيل المتفق عليه، ويطلعك على تقدم العمل والخطوات التالية. ويتولى فريق كاونسلو نفسه التواصل معك أونلاين والتمثيل القانوني، بما يشمل أي حضور مطلوب بأعضائه المرخصين. وتُسلّم الاستشارات المكتوبة عبر واتساب أو البريد الإلكتروني بالعربية أو الإنجليزية.",
      },
    ],
    termsHeading: "الشروط العامة",
    terms: [
      {
        title: "السرية",
        desc: "تُعامل المعلومات التي تشاركها مع كاونسلو وفق التزامات السرية وحماية البيانات المنطبقة. ولا نُفصح عنها دون موافقتك إلا إذا كان الإفصاح مطلوباً أو مسموحاً به بموجب القانون المنطبق.",
      },
      {
        title: "نطاق الاستشارة",
        desc: CONSULTATION_SCOPE.ar,
      },
      {
        title: "عدم استرداد المبلغ بعد التسليم",
        desc: "بعد تسليم الاستشارة، لا تُسترد الرسوم إلا إذا أوجب القانون الآمر خلاف ذلك. وتبقى المناقشة والأسئلة ضمن موضوع الاستشارة نفسه مشمولة برسومها.",
      },
      {
        title: "التمثيل والتفويض",
        desc: "يقدم فريق كاونسلو نفسه المشورة والتمثيل أمام المحاكم والجهات المختصة بأعضائه المرخصين. نؤكد كتابةً نطاق التمثيل والأتعاب والتفويض المطلوب قبل مباشرة العمل؛ ولا يُعد إرسال استفسار وحده تفويضاً لنا بالتصرف.",
      },
      {
        title: "تعديل الشروط",
        desc: "يحق لكاونسلو تعديل هذه الشروط في أي وقت. والشروط المعمول بها عند طلبك الخدمة هي السارية على العمل القانوني المتفق عليه معك.",
      },
    ],
    uaeHeading: "المسائل في الإمارات العربية المتحدة",
    uaeScope: "المعلومات العامة ليست استشارة قانونية، ولا تنشأ علاقة مهنية حتى قبول نطاق مكتوب وتأكيده. تتوقف المشورة على الوقائع والإمارة والجهة والقانون والاختصاص. يتحمل العميل مسؤولية تقديم معلومات دقيقة وكاملة. ويتولى محامو فريقنا المرخّصون في الإمارات التمثيل والحضور في نطاق العمل المتفق عليه.",
    ctaDesc: "وضح هدفك والخدمة القانونية التي تحتاجها. يؤكد فريقنا تفاصيل العمل والدفع قبل البدء، مع رسوم ثابتة منشورة للاستشارات أونلاين وأتعاب مستقلة للتمثيل نتفق عليها معك.",
    ctaBtn: "تواصل معنا الآن",
  },
} as const;
