import { articleContextRegion, workJurisdictionRegion } from "@workspace/api-zod/browser";

export function pagePublicationCards<
  P extends { slug: string; relatedServiceSlugs?: string[] },
  W extends { jurisdictionEn: string; jurisdictionAr: string; relatedServiceSlugs?: string[] },
>(route: string, posts: P[], samples: W[]) {
  const service = route.match(/^\/(sa|syr|uae)(?:\/ar)?\/services(?:\/([^/]+))?/);
  if (!service) return { posts, samples };
  const slug = service[2];
  const inUae = service[1] === "uae";
  return {
    posts: posts.filter(post => (!inUae || articleContextRegion(post) === "uae")
      && (!slug || post.relatedServiceSlugs?.includes(slug))),
    samples: samples.filter(sample => (!inUae || workJurisdictionRegion(sample.jurisdictionEn, sample.jurisdictionAr) === "uae")
      && (!slug || sample.relatedServiceSlugs?.includes(slug))),
  };
}
