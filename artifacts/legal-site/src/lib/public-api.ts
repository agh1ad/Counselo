import { currentBrandRecord, currentWorkTeamRecord } from "@workspace/api-zod/browser";

const PRODUCTION_ORIGIN = "https://counselo-legal.com";
const MAX_PENDING_PUBLIC_REQUESTS = 100;
const pendingRequests = new Map<string, Promise<unknown>>();

export class PublicContentError extends Error {
  constructor(public readonly status: number) {
    super(`Unable to load published content (${status})`);
    this.name = "PublicContentError";
  }
}

export function isMissingPublicContent(error: unknown): boolean {
  return error instanceof PublicContentError && (error.status === 404 || error.status === 410);
}

/**
 * Public content is served by the production API. In local Vite development
 * there is no `/api` proxy, so same-origin requests would receive index.html.
 */
export function publicApiUrl(path: string, development = import.meta.env?.DEV ?? false): string {
  if (!development) return path;
  // Vite previews documents using read-only public data,
  // keeping PDF frames on this origin while the backend changes await deployment.
  if (path.startsWith("/documents/")) return path;
  return `${PRODUCTION_ORIGIN}${path}`;
}

export async function fetchPublicJson<T>(path: string): Promise<T> {
  const pending = pendingRequests.get(path);
  if (pending) return pending as Promise<T>;

  // Share concurrent component reads. Every subsequent request revalidates
  // the HTTP representation, including objects cached before this release.
  const promise = (async () => {
    const response = await fetch(publicApiUrl(path), {
      cache: "no-cache",
      headers: { Accept: "application/json" },
    });
    const contentType = response.headers.get("content-type") ?? "";

    if (!response.ok) {
      throw new PublicContentError(response.status);
    }
    if (!contentType.toLowerCase().includes("application/json")) {
      throw new Error(`Published content returned ${contentType || "an unknown content type"} instead of JSON`);
    }

    const data = await response.json();
    // Keep rolling deployments and older cached public records consistent with SSR.
    if (/^\/api\/(?:blog\/posts|work)(?:[/?]|$)/.test(path)) {
      const normalize = (record: Record<string, unknown>) => {
        return currentBrandRecord(/^\/api\/work(?:[/?]|$)/.test(path) ? currentWorkTeamRecord(record) : record);
      };
      return (Array.isArray(data) ? data.map(normalize) : data && typeof data === "object" ? normalize(data) : data) as T;
    }
    return data as T;
  })();

  if (pendingRequests.size < MAX_PENDING_PUBLIC_REQUESTS) pendingRequests.set(path, promise);
  try {
    return await promise;
  } finally {
    if (pendingRequests.get(path) === promise) pendingRequests.delete(path);
  }
}
