import type { Brief } from "./saudi-service-briefs";

// Original service-intake guidance and illustrative review outlines.
export const SAUDI_EXPANDED_SERVICE_BRIEFS: Record<string, { ar: Brief; en: Brief }> = {
  "family-law": {
    "ar": {
      "overview": [
        "أرسل الطلب وأي حكم أو اتفاق سابق. تجنّب بيانات الأطفال غير اللازمة.",
        "نراجع الوثائق ونوضح الوقائع المتنازع عليها والمعلومات الناقصة.",
        "نحدد نطاق العمل والأتعاب قبل البدء، ويتولى فريقنا المشورة وإعداد الدعوى والتمثيل والتنفيذ بحسب احتياجك والاتفاق."
      ],
      "choices": [
        {
          "path": "family-law/alimony-and-child-maintenance",
          "label": "أحتاج إلى مراجعة النفقة والمستندات المالية"
        },
        {
          "path": "family-law/child-custody-and-visitation",
          "label": "المسألة تتعلق بالحضانة أو الزيارة"
        }
      ]
    },
    "en": {
      "overview": [
        "Send your request and any existing order or agreement. Omit unnecessary children's personal data.",
        "We review the records, disputed facts and missing information.",
        "We agree the scope and fees first. Our team handles advice, claims, representation and enforcement according to your needs and the agreed work."
      ],
      "choices": [
        {
          "path": "family-law/alimony-and-child-maintenance",
          "label": "I need maintenance and financial documents reviewed"
        },
        {
          "path": "family-law/child-custody-and-visitation",
          "label": "My matter concerns custody or visitation"
        }
      ]
    }
  },
  "real-estate": {
    "ar": {
      "overview": [
        "حدّد العقار وصفَتك ومرحلة المعاملة. أرسل العقد والصك والملاحق والإشعارات.",
        "نراجع وصف العقار والتزامات الدفع والتسليم والمستندات الناقصة.",
        "يتولى فريقنا المشورة وإجراءات نقل الملكية والتمثيل ضمن النطاق المتفق عليه، ويوضح الحاجة إلى توثيق أو فحص هندسي أو خبرة فنية مختصة."
      ],
      "choices": [
        {
          "path": "real-estate/sale-and-purchase-contract-disputes",
          "label": "المسألة تتعلق بعقد بيع أو شراء عقار"
        },
        {
          "path": "real-estate/lease-and-eviction-matters",
          "label": "المسألة تتعلق بالإيجار أو الإخلاء"
        }
      ]
    },
    "en": {
      "overview": [
        "Identify the property, your role and transaction stage. Send the contract, title, schedules and notices.",
        "We review the property description, payment and delivery terms, and missing records.",
        "Our team handles advice, conveyancing and representation within the agreed scope, and identifies any need for notarization, engineering inspection or specialist technical expertise."
      ],
      "choices": [
        {
          "path": "real-estate/sale-and-purchase-contract-disputes",
          "label": "My issue concerns a property sale or purchase"
        },
        {
          "path": "real-estate/lease-and-eviction-matters",
          "label": "My issue concerns a lease or eviction"
        }
      ]
    }
  },
  "foreign-investment": {
    "ar": {
      "overview": [
        "حدّد النشاط والمستثمرين وجنسياتهم وهيكل الملكية والكيان المقترح أو القائم.",
        "نوضح المتطلبات التي تحتاج إلى تحقق لدى الجهات المختصة؛ الاسم التجاري وحده لا يثبت الترخيص.",
        "الترجمة والتصديق والتسجيل والمتابعة تُحدد صراحةً. الاستشارة لا تضمن قبول الطلب."
      ],
      "choices": [
        {
          "path": "foreign-investment/foreign-investor-due-diligence-and-market-entry-review",
          "label": "أخطط لدخول السوق وأحتاج إلى فحص الهيكل والوثائق"
        },
        {
          "path": "foreign-investment/investment-licence-refusal-or-cancellation",
          "label": "لدي رفض أو إلغاء يتعلق بالترخيص الاستثماري"
        }
      ]
    },
    "en": {
      "overview": [
        "Identify the activity, investors, nationalities, ownership and proposed or existing entity.",
        "We identify requirements to verify with the authorities; a trade name alone does not establish licensing.",
        "Translation, authentication, registration and follow-up must be agreed. Consultation does not guarantee approval."
      ],
      "choices": [
        {
          "path": "foreign-investment/foreign-investor-due-diligence-and-market-entry-review",
          "label": "I need a market-entry and document review"
        },
        {
          "path": "foreign-investment/investment-licence-refusal-or-cancellation",
          "label": "I have an investment-licensing refusal or cancellation"
        }
      ]
    }
  },
  "administrative-law": {
    "ar": {
      "overview": [
        "أرسل القرار كاملاً والجهة المصدرة وتاريخ التبليغ وأي تظلم أو رد سابق.",
        "نراجع الأسباب والتسلسل الزمني والطلب المطلوب والمسار الذي يحتاج إلى تحقق.",
        "اذكر أي ميعاد فوراً؛ التواصل لا يوقفه. يتولى فريقنا المراجعة وصياغة التظلم والدعوى والتمثيل ضمن خطة العمل المتفق عليها."
      ],
      "choices": [
        {
          "path": "administrative-law/challenges-to-government-decisions",
          "label": "أريد مراجعة قرار صادر عن جهة حكومية"
        },
        {
          "path": "administrative-law/government-contract-disputes",
          "label": "لدي نزاع يتعلق بعقد حكومي"
        }
      ]
    },
    "en": {
      "overview": [
        "Send the complete decision, issuing authority, notification date and any grievance or response.",
        "We review reasons, chronology, your requested outcome and the route to verify.",
        "Flag deadlines immediately; contact does not suspend them. Our team handles review, drafting, claims and representation within the agreed plan."
      ],
      "choices": [
        {
          "path": "administrative-law/challenges-to-government-decisions",
          "label": "I need a government decision reviewed"
        },
        {
          "path": "administrative-law/government-contract-disputes",
          "label": "My dispute concerns a government contract"
        }
      ]
    }
  },
  "arbitration": {
    "ar": {
      "overview": [
        "أرسل الاتفاق والقواعد والمقر واللغة وأي إشعار أو أمر إجرائي.",
        "نراجع المرحلة والاختصاص والخيارات، ويتابع فريقنا معك من مراجعة الشرط إلى إجراءات التحكيم وتنفيذ الحكم بحسب نطاق العمل.",
        "اذكر المواعيد والعمل المطلوب. نوضح أتعاب فريقنا للمشورة والتمثيل، وأي رسوم للمؤسسة أو المحكمين أو الخبراء قبل الاتفاق على العمل."
      ],
      "choices": [
        {
          "path": "arbitration/arbitration-clause-review",
          "label": "أريد مراجعة شرط التحكيم قبل الاعتماد عليه"
        },
        {
          "path": "arbitration/recognition-and-enforcement-of-awards",
          "label": "صدر حكم وأحتاج إلى مراجعة الاعتراف به أو تنفيذه"
        }
      ]
    },
    "en": {
      "overview": [
        "Send the agreement, rules, seat, language and any notice or procedural order.",
        "We review the stage, jurisdiction and options. Our team supports you from clause review through proceedings and award enforcement within the agreed scope.",
        "State deadlines and the work needed. We explain our team’s advice and representation fees, plus any institutional, tribunal or expert charges, before agreeing the work."
      ],
      "choices": [
        {
          "path": "arbitration/arbitration-clause-review",
          "label": "I need an arbitration clause reviewed"
        },
        {
          "path": "arbitration/recognition-and-enforcement-of-awards",
          "label": "An award has been issued and I need recognition or enforcement reviewed"
        }
      ]
    }
  },
  "companies-law": {
    "ar": {
      "overview": [
        "حدّد نوع الشركة وصفَتك والقرار المطلوب. أرسل وثائق التأسيس واتفاقات الشركاء والقرارات.",
        "نراجع صلاحيات القرار والالتزامات والتعارضات والمعلومات الناقصة.",
        "يتولى فريقنا المراجعة والتعديلات والإيداع والتمثيل وفق نطاق العمل المتفق عليه. ويُحدد أي تقييم مالي مطلوب مع المختص المناسب."
      ],
      "choices": [
        {
          "path": "companies-law/company-formation-and-restructuring",
          "label": "أحتاج إلى مراجعة تأسيس الشركة أو إعادة هيكلتها"
        },
        {
          "path": "companies-law/shareholder-and-partner-disputes",
          "label": "لدي خلاف بين الشركاء أو بشأن إدارة الشركة"
        }
      ]
    },
    "en": {
      "overview": [
        "Identify the company type, your role and proposed decision. Send constitutional documents, shareholder agreements and resolutions.",
        "We review decision rights, obligations, inconsistencies and missing information.",
        "Our team handles review, amendments, filing and representation within the agreed scope. Any financial valuation needed is identified with the appropriate specialist."
      ],
      "choices": [
        {
          "path": "companies-law/company-formation-and-restructuring",
          "label": "I need formation or restructuring reviewed"
        },
        {
          "path": "companies-law/shareholder-and-partner-disputes",
          "label": "I have a shareholder or company-management dispute"
        }
      ]
    }
  },
  "criminal-law": {
    "ar": {
      "overview": [
        "حدّد صفتك والمرحلة، وأرسل الإشعار أو المحضر وتاريخه والجهة المصدرة دون نشر تفاصيل حساسة.",
        "نراجع الأوراق والتسلسل الزمني، أو نعد مسودة متفقاً عليها. الرواية المختصرة لا تحسم الاتهام.",
        "نبّه فوراً إلى التوقيف أو الجلسة. يتولى محامونا المخولون المشورة والحضور والتمثيل ضمن نطاق العمل المتفق عليه، دون ضمان الإفراج أو نتيجة معينة."
      ],
      "choices": [
        {
          "path": "criminal-law/investigation-and-questioning",
          "label": "لدي استدعاء أو مسألة في مرحلة التحقيق"
        },
        {
          "path": "criminal-law/trial-and-appeal-preparation",
          "label": "الملف في المحاكمة أو يتطلب مراجعة حكم"
        }
      ]
    },
    "en": {
      "overview": [
        "State your role and stage. Send the notice or record, date and authority without public disclosure of sensitive details.",
        "We review the papers and chronology, or prepare an agreed draft. A short account does not settle an allegation.",
        "Flag detention or hearings immediately. Our authorised lawyers handle advice, attendance and representation within the agreed scope, without guaranteeing release or a particular outcome."
      ],
      "choices": [
        {
          "path": "criminal-law/investigation-and-questioning",
          "label": "I have a summons or an investigation-stage matter"
        },
        {
          "path": "criminal-law/trial-and-appeal-preparation",
          "label": "The matter is at trial or requires judgment review"
        }
      ]
    }
  },
  "banking-finance": {
    "ar": {
      "overview": [
        "حدّد المنتج والمشكلة. أرسل الاتفاق والكشف والإشعار ورقم الشكوى والرد.",
        "نقارن الشروط والحركات المالية والمبالغ المسددة أو المطالب بها، ونوضح ما يحتاج إلى تحقق.",
        "نحدد معك مسار الشكوى أو المطالبة أو التنفيذ، ونتولى الصياغة والتمثيل ضمن العمل المتفق عليه. لا ترسل كلمات مرور أو رموز تحقق."
      ],
      "choices": [
        {
          "path": "banking-finance/unauthorized-bank-transaction",
          "label": "لدي عملية مصرفية أقول إنني لم أصرح بها"
        },
        {
          "path": "banking-finance/financing-agreement-review",
          "label": "أحتاج إلى مراجعة اتفاق تمويل أو التزاماته"
        }
      ]
    },
    "en": {
      "overview": [
        "Identify the product and issue. Send the agreement, statement, notice, complaint reference and response.",
        "We compare terms, transactions and paid or claimed amounts, identifying what needs verification.",
        "We identify the complaint, claim or enforcement route with you, and handle drafting and representation within the agreed work. Never send passwords or verification codes."
      ],
      "choices": [
        {
          "path": "banking-finance/unauthorized-bank-transaction",
          "label": "I dispute authorization of a bank transaction"
        },
        {
          "path": "banking-finance/financing-agreement-review",
          "label": "I need a financing agreement or its obligations reviewed"
        }
      ]
    }
  },
  "intellectual-property": {
    "ar": {
      "overview": [
        "حدّد الحق وصاحبه والدولة والتواريخ. أرسل سجلات التسجيل والتراخيص والتنازلات وأدلة الاستخدام.",
        "نراجع مستندات الصفة ونطاق الحق وما يحتاج إلى استكمال.",
        "اذكر رقم الطلب والميعاد. يتولى فريقنا البحث والإيداع والاعتراض والتمثيل بحسب نطاق العمل المتفق عليه، مع توضيح الرسوم الرسمية."
      ],
      "choices": [
        {
          "path": "intellectual-property/trademark-registration-and-disputes",
          "label": "أحتاج إلى مراجعة طلب علامة أو نزاع بشأنها"
        },
        {
          "path": "intellectual-property/copyright-infringement-online",
          "label": "المسألة تتعلق باستخدام مصنف على الإنترنت"
        }
      ]
    },
    "en": {
      "overview": [
        "Identify the right, owner, country and dates. Send registration records, licences, assignments and use evidence.",
        "We review support for standing and scope, and identify missing documents.",
        "State application references and deadlines. Our team handles searches, filing, opposition and representation within the agreed scope, with official fees explained."
      ],
      "choices": [
        {
          "path": "intellectual-property/trademark-registration-and-disputes",
          "label": "I need a trademark application or dispute reviewed"
        },
        {
          "path": "intellectual-property/copyright-infringement-online",
          "label": "My matter concerns use of a copyrighted work online"
        }
      ]
    }
  },
  "tax-zakat": {
    "ar": {
      "overview": [
        "حدّد النوع والفترة والمنشأة. أرسل القرار والإقرار والتبليغ والمراسلات وأي اعتراض سابق.",
        "نربط كل بند بأسبابه ومستنداته، ونفصل الأسئلة القانونية عن التسويات المحاسبية التي تحتاج إلى مختص.",
        "اذكر ميعاد الرد أو الاعتراض. يتولى فريقنا الصياغة القانونية والإيداع والمتابعة ضمن النطاق المتفق عليه، مع تحديد ما يتطلب مختصاً محاسبياً لإعداد الإقرارات أو اعتماد الحسابات."
      ],
      "choices": [
        {
          "path": "tax-zakat/tax-audit-and-assessment-objection",
          "label": "لدي ربط أو نتيجة فحص أريد مراجعتها"
        },
        {
          "path": "tax-zakat/vat-penalty-and-late-registration-dispute",
          "label": "لدي جزاء متعلق بضريبة القيمة المضافة أو التسجيل"
        }
      ]
    },
    "en": {
      "overview": [
        "Identify the type, period and entity. Send the decision, return, notification, correspondence and any earlier objection.",
        "We connect each item to its reasons and evidence, separating legal questions from specialist accounting work.",
        "State response deadlines. Our team handles legal drafting, submission and follow-up within the agreed scope, identifying any specialist accounting work needed for tax returns or account certification."
      ],
      "choices": [
        {
          "path": "tax-zakat/tax-audit-and-assessment-objection",
          "label": "I need an assessment or audit finding reviewed"
        },
        {
          "path": "tax-zakat/vat-penalty-and-late-registration-dispute",
          "label": "I have a VAT or registration-penalty dispute"
        }
      ]
    }
  },
  "cyber-law": {
    "ar": {
      "overview": [
        "حدّد الواقعة والهدف والتواريخ والمنصة. أرسل المراسلات والأدلة دون كلمات مرور أو رموز دخول.",
        "نراجع التسلسل الزمني والطلبات السابقة وما يحتاج إلى حفظ أو تحقق تقني أو قانوني.",
        "يتولى فريقنا الصياغة والمخاطبات والتمثيل المتفق عليه، ويوضح الحاجة إلى فحص تقني متخصص. لا نضمن استعادة الحساب أو إزالة المحتوى."
      ],
      "choices": [
        {
          "path": "cyber-law/hacked-account-and-unauthorized-access",
          "label": "المسألة تتعلق باختراق حساب أو دخول غير مصرح به"
        },
        {
          "path": "cyber-law/personal-data-breach-response",
          "label": "أحتاج إلى مراجعة واقعة تتعلق بالبيانات الشخصية"
        }
      ]
    },
    "en": {
      "overview": [
        "Describe the incident, objective, dates and platform. Send correspondence and evidence, never passwords or access codes.",
        "We review chronology, earlier requests and what needs preservation or technical or legal verification.",
        "Our team handles the agreed drafting, communications and representation, and identifies any need for specialist forensics. We do not guarantee account recovery or content removal."
      ],
      "choices": [
        {
          "path": "cyber-law/hacked-account-and-unauthorized-access",
          "label": "My matter concerns a compromised account or unauthorized access"
        },
        {
          "path": "cyber-law/personal-data-breach-response",
          "label": "I need a personal-data incident reviewed"
        }
      ]
    }
  },
  "medical-malpractice": {
    "ar": {
      "overview": [
        "حدّد صفتك وتاريخ العلاج ومقدمه. أرسل السجلات والتقارير والموافقات والشكوى والرد، مع حذف بيانات الغير غير اللازمة.",
        "نرتب الوقائع والمستندات والطلب؛ النتيجة غير المرغوبة وحدها لا تثبت المسؤولية.",
        "يتولى فريقنا طلب السجلات وصياغة المطالبة والتمثيل بحسب نطاق العمل المتفق عليه، مع توضيح الأتعاب وأي حاجة إلى رأي طبي متخصص."
      ],
      "choices": [
        {
          "path": "medical-malpractice/medical-record-access-dispute",
          "label": "أحتاج إلى مراجعة الحصول على الملف الطبي"
        },
        {
          "path": "medical-malpractice/treatment-injury-and-compensation-claim",
          "label": "أريد تقييم أوراق مطالبة تتعلق بضرر علاجي"
        }
      ]
    },
    "en": {
      "overview": [
        "State your role, treatment date and provider. Send records, reports, consents, complaints and responses; redact unrelated people's data.",
        "We organize facts, documents and your request. An unwanted outcome alone does not establish liability.",
        "Our team handles record requests, claim drafting and representation within the agreed scope, explaining fees and any need for specialist medical opinion."
      ],
      "choices": [
        {
          "path": "medical-malpractice/medical-record-access-dispute",
          "label": "I need a medical-record access issue reviewed"
        },
        {
          "path": "medical-malpractice/treatment-injury-and-compensation-claim",
          "label": "I need documents for a treatment-injury claim assessed"
        }
      ]
    }
  },
  "insurance-law": {
    "ar": {
      "overview": [
        "أرسل الوثيقة وملاحقها والمطالبة والقرار والمراسلات، مع نوع التأمين وفترة التغطية وتاريخ الواقعة.",
        "نقارن سبب الرفض أو التخفيض بالشروط والأدلة، ونحدد المستندات الناقصة ونقاط الرد.",
        "نراجع التغطية والخسارة ومسؤولية الغير، ونتولى المتابعة والتمثيل المتفق عليه. نوضح الحاجة إلى خبرة فنية مختصة، دون ضمان السداد."
      ],
      "choices": [
        {
          "path": "insurance-law/denied-insurance-claim",
          "label": "رُفضت مطالبتي وأحتاج إلى مراجعة سبب الرفض"
        },
        {
          "path": "insurance-law/coverage-and-policy-interpretation",
          "label": "الخلاف يتعلق بالتغطية أو تفسير الوثيقة"
        }
      ]
    },
    "en": {
      "overview": [
        "Send the policy, endorsements, claim, decision and correspondence, with insurance type, coverage period and incident date.",
        "We compare the refusal or reduction with terms and evidence, identifying gaps and response points.",
        "We assess coverage, loss and third-party liability, and handle the agreed follow-up and representation. We identify any specialist expertise needed, without guaranteeing payment."
      ],
      "choices": [
        {
          "path": "insurance-law/denied-insurance-claim",
          "label": "My claim was refused and I need the reason reviewed"
        },
        {
          "path": "insurance-law/coverage-and-policy-interpretation",
          "label": "My dispute concerns coverage or policy interpretation"
        }
      ]
    }
  }
};
