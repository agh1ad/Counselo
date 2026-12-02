/** Navigation and platform-wide coverage facts do not identify the law applied to a matter. */
export function jurisdictionEditorialContent(html: string): string {
  return html
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<header\b[^>]*class="[^"]*\bcounselo-header\b[^"]*"[^>]*>[\s\S]*?<\/header>/gi, " ")
    .replace(/<footer\b[^>]*class="[^"]*\bregional-reference-footer\b[^"]*"[^>]*>[\s\S]*?<\/footer>/gi, " ")
    .replace(/<nav\b[\s\S]*?<\/nav>/gi, " ")
    .replace(/<section\b(?=[^>]*\bclass=["'][^"']*\bplatform-facts(?:\s|["']))[^>]*>[\s\S]*?<\/section>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ");
}

/** Explicit contrasts and intake-number labels do not assert Saudi law applies. */
export function jurisdictionAdviceForContaminationCheck(text: string): string {
  return text
    // These exact shared-footer statements describe the platform's network,
    // not the law applied to the current matter. Keep neighboring advice checked.
    .replace(/Your destination for comprehensive online legal services, backed by a strong network of lawyers, law firms and professional partners across Saudi Arabia, the UAE and Syria\./g, "")
    .replace(/وجهتك لخدمات قانونية متكاملة عبر الإنترنت، تدعمها شبكة قوية من المحامين ومكاتب المحاماة والشركاء المهنيين في السعودية والإمارات وسوريا\./g, "")
    .replace(/Connected professional platforms, complemented by a strong network of lawyers and partners across Saudi Arabia, the UAE and Syria\./g, "")
    .replace(/منصات مهنية مترابطة تكملها شبكة قوية من المحامين والشركاء المهنيين في السعودية والإمارات وسوريا\./g, "")
    // A Syrian firm's colleagues can belong to the wider CounselO team.
    .replace(/regional team with colleagues in Saudi Arabia and the United Arab Emirates/g, "regional team")
    .replace(/فريق إقليمي يجمعهم بزملائهم في المملكة العربية السعودية والإمارات/g, "فريق إقليمي")
    .replace(/a network of lawyers and law firms in Syria, Saudi Arabia and the United Arab Emirates/g, "a regional legal network")
    .replace(/علاقات مهنية تجمعه بمحامين ومكاتب محاماة في سوريا والسعودية والإمارات العربية المتحدة/g, "علاقات مهنية إقليمية")
    .replace(/Saudi anti-concealment rules should not be imported into the analysis\./g, "")
    .replace(/ولا تنقل إليه نظام مكافحة التستر السعودي\./g, "")
    .replace(/do not import a Saudi transfer procedure merely because the worker is Syrian\./g, "")
    .replace(/فلا تنقل إجراءات السعودية إلى الملف لمجرد أن العامل سوري\./g, "")
    .replace(/Regional intake phone & WhatsApp \(Saudi number\)/g, "Regional intake phone & WhatsApp")
    .replace(/رقم الاستقبال الإقليمي وواتساب \(رقم سعودي\)/g, "رقم الاستقبال الإقليمي وواتساب");
}
