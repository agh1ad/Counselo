export function coverArt(topic: string, saudi: boolean) {
  switch (topic) {
    case "family-law": return "practice-family";
    case "real-estate": return "practice-property";
    case "business-law": return saudi ? "practice-business" : "practice-commerce";
    case "urgent-legal-assistance": return "practice-urgent";
    case "contracts": return "home-pen";
    case "criminal-law": return "home-justice";
    case "administrative-law": return "home-arches";
    case "civil-procedure": return "home-library";
    default: return "practice-" + topic;
  }
}
