export type PageDates = Record<string, string>;

declare global {
  var __COUNSELO_STATIC_DATES__: PageDates | undefined;
}

/** CMS details carry their own editorial timestamp; static dates are verified against the rendered release. */
export function latestPageUpdate(path: string, editorialDate?: string): string | undefined {
  const pathname = path.startsWith("http") ? new URL(path).pathname : path || "/";
  if (/^\/blog\/(?:en|ar)\/[^/]+$|^\/(?:ar\/)?our-work\/[^/]+$/.test(pathname)) return editorialDate;
  return globalThis.__COUNSELO_STATIC_DATES__?.[pathname];
}
