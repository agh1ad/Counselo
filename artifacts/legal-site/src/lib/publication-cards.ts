import { articleContextRegion, workJurisdictionRegion } from "@workspace/api-zod/browser";

async function readCardList<T>(collection: string, read: () => Promise<T[]>): Promise<T[] | null> {
  try {
    return await read();
  } catch {
    await new Promise(resolve => setTimeout(resolve, 150));
  }
  try {
    return await read();
  } catch (error) {
    console.warn(`Published ${collection} cards are temporarily unavailable`, error);
    return null;
  }
}

/** An empty list is a confirmed publication state. Null is a failed read. */
export async function readPublicationCards<P, W>(readPosts: () => Promise<P[]>, readWork: () => Promise<W[]>) {
  const [posts, samples] = await Promise.all([readCardList("article", readPosts), readCardList("work", readWork)]);
  return { posts, samples };
}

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
