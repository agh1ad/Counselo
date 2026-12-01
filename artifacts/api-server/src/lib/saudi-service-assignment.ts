import { getServiceDefinition } from "@workspace/api-zod";

// The older publisher could choose a different country's catalog. These
// disputes need the service corresponding to the particular published account.
const saudiDisputes: Record<string, string> = {
  "commercial-claim-readiness-saudi-arabia": "business-law",
  "hyn-yhsm-alakhtsas-qbl-asl-alhq": "business-law",
  "msthqat-mqawl-tayyd-alhkm-fy-alastynaf": "contracts",
  "kyf-saadt-kawnslw-fy-ksb-mtalbh-taaqdyh-bqymh-754177-ryal": "contracts",
  "mn-altathr-ila-alhkm-astrdad-16-mlywn-ryal-rghm-ghyab-almdaa-alyh": "business-law",
};

export function repairSaudiServiceAssignment<T extends { slug: string; relatedServiceSlugs?: string[] }>(record: T): T {
  const assigned = record.relatedServiceSlugs;
  if (!assigned?.length || assigned.every(slug => getServiceDefinition(slug, "sa"))) return record;
  const resolved = assigned.flatMap(slug => {
    if (getServiceDefinition(slug, "sa")) return [slug];
    const candidate = saudiDisputes[record.slug] ?? getServiceDefinition(slug)?.clusterSlug;
    return candidate && getServiceDefinition(candidate, "sa") ? [candidate] : [];
  });
  return { ...record, relatedServiceSlugs: [...new Set(resolved)] };
}
