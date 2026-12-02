import type { Region } from "@workspace/api-zod/browser";
import { getLegalProblemPage } from "./legal-problem-pages";
import { getContactConsultationPrice, getContactServiceOptions, getContactServicePrefill } from "./contact-service-selection";

/** Only registered regional fields and topics may enter a prepared contact draft. */
export function getDirectContactDetails(region: Region | undefined, search: string, isArabic: boolean) {
  const selectedService = region ? getContactServicePrefill(region, search) : "";
  const selectedField = region ? getContactServiceOptions(region, isArabic).find(option => option.value === selectedService)?.label : undefined;
  const params = new URLSearchParams(search);
  const problemSlug = params.get("problem") ?? "";
  const problem = region ? getLegalProblemPage(region, selectedService, problemSlug) : undefined;
  const topicTitle = problem ? (isArabic ? problem.titleAr : problem.titleEn) : undefined;
  const consultationPrice = region ? getContactConsultationPrice(region, search, selectedService) : undefined;
  const urgentSelected = selectedService === "urgent-legal-assistance";
  const representationRequested = region === "sa" && params.get("work") === "representation" && !consultationPrice && !urgentSelected;
  const country = !region ? "" : isArabic ? { sa: "السعودية", syr: "سوريا", uae: "الإمارات" }[region] : { sa: "Saudi Arabia", syr: "Syria", uae: "the UAE" }[region];
  const matter = topicTitle ?? selectedField;
  const matterWithCountry = matter ? `${matter}${matter.endsWith(country) ? "" : ` ${isArabic ? "في" : "in"} ${country}`}` : country;
  const currencyAr = { SAR: "ريال سعودي", AED: "درهم إماراتي", USD: "دولار أمريكي" };
  const priceLabel = consultationPrice
    ? (isArabic ? `${consultationPrice.amount} ${currencyAr[consultationPrice.currency]}` : `${consultationPrice.currency} ${consultationPrice.amount}`)
    : undefined;
  const opening = !region
    ? (isArabic ? "مرحباً كاونسلو، أود مناقشة مسألة قانونية مع فريقكم." : "Hello CounselO, I would like to discuss a legal matter with your team.")
    : consultationPrice
    ? (isArabic
      ? `مرحباً كاونسلو، أود طلب استشارة قانونية مكتوبة أونلاين بشأن ${matterWithCountry} بسعر ${priceLabel}، مع المناقشة والأسئلة ضمن موضوع الاستشارة.`
      : `Hello CounselO, I would like a written online legal consultation about ${matterWithCountry} at ${priceLabel}, including discussion and questions on the consultation topic.`)
    : representationRequested
    ? (isArabic
      ? `مرحباً كاونسلو، أرغب في توكيلكم لتمثيلي ${matter ? `بشأن ${matterWithCountry}` : `في ${country}`}. أود عرض الوقائع ومناقشة نطاق الوكالة وأتعابها معكم.`
      : `Hello CounselO, I would like your lawyers to represent me ${matter ? `in connection with ${matterWithCountry}` : `in ${country}`}. I would like to discuss my case, the work involved and your fees.`)
    : (isArabic
      ? `مرحباً كاونسلو، أحتاج إلى دعم قانوني ${matter ? `بشأن ${matterWithCountry}` : `في ${country}`}.`
      : `Hello CounselO, I need legal support ${matter ? `with ${matterWithCountry}` : `in ${country}`}.`);
  const lines = [opening];
  if (topicTitle && selectedField) lines.push(isArabic ? `المجال القانوني: ${selectedField}.` : `Legal field: ${selectedField}.`);
  if (region && !consultationPrice && !representationRequested) lines.push(urgentSelected
    ? (isArabic ? "أود تأكيد التوافر والأتعاب بحسب المستندات والموعد المطلوب." : "I would like to confirm availability and fees for my documents and deadline.")
    : region === "sa"
      ? (isArabic ? "أود شرح حالتي وتحديد أسئلتي القانونية معكم في التواصل الأولي المجاني." : "I would like to explain my situation and identify my legal questions with you in a free initial discussion.")
    : (isArabic ? "أود مناقشة مسألتي والخدمة المناسبة مع فريقكم." : "I would like to discuss my matter and the support I need with your team."));
  const message = lines.join("\n");
  const requestType = consultationPrice ? (isArabic ? "استشارة قانونية أونلاين" : "Online legal consultation")
    : representationRequested ? (isArabic ? "طلب تمثيل قانوني" : "Legal representation request")
    : (isArabic ? "طلب دعم قانوني" : "Legal support request");
  const subject = matterWithCountry ? `${requestType} — ${matterWithCountry}` : requestType;
  return {
    selectedService, selectedField, topicTitle, topicSlug: problem?.slug, consultationPrice, priceLabel, urgentSelected, representationRequested, message,
    whatsappUrl: `https://wa.me/966594850247?text=${encodeURIComponent(message)}`,
    emailUrl: `mailto:info@counselo-legal.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`,
    phoneUrl: "tel:+966594850247",
  };
}
