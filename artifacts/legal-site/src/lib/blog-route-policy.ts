import {
  blogPath,
  hasQualityBilingualBlogContent,
  LEGACY_BLOG_REDIRECTS,
  type BlogLanguage,
  type BilingualBlogContent,
} from "@workspace/api-zod/browser";

type BlogRoutePost = BilingualBlogContent & { slug: string };

/** Client-side legacy navigation must use the same exact aliases as HTTP SSR. */
export function resolveUnqualifiedBlogPath(slug: string): string {
  return LEGACY_BLOG_REDIRECTS[`/blog/${slug}`] ?? LEGACY_BLOG_REDIRECTS[`/blog/${encodeURIComponent(slug)}`] ?? blogPath(slug, "en");
}

export type BlogRouteDecision =
  | { action: "notfound" }
  | { action: "redirect"; to: string; status: 301 | 302 }
  | { action: "serve"; route: string };

/**
 * Keep the production SSR routes aligned with the canonical URLs emitted by
 * the blog UI, sitemap, Open Graph tags, and hreflang metadata.
 */
export function resolveBlogRoute(
  post: BlogRoutePost | null,
  requestedLanguage?: BlogLanguage,
): BlogRouteDecision {
  if (!post) return { action: "notfound" };

  const bilingual = hasQualityBilingualBlogContent(post);
  if (!bilingual) return { action: "notfound" };
  if (requestedLanguage) {
    return {
      action: "serve",
      route: blogPath(post.slug, requestedLanguage),
    };
  }

  return {
    action: "redirect",
    to: blogPath(post.slug, "en"),
    status: 301,
  };
}
