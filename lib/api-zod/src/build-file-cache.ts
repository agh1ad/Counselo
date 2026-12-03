import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { relative, sep } from "node:path";
import { PUBLIC_CACHE_POLICY, staticFileCacheControl } from "./public-site-policy";

/** Bind validators to the bytes in this deployment, independently of archive timestamps. */
export function buildFileHeaders(directory: string) {
  const validators = new Map<string, string>();
  return (filename: string): Record<string, string> => {
    const cacheControl = staticFileCacheControl(relative(directory, filename).split(sep).join("/"));
    const headers: Record<string, string> = { "Cache-Control": cacheControl };
    if (cacheControl === PUBLIC_CACHE_POLICY.immutableAsset) return headers;
    let validator = validators.get(filename);
    if (!validator) {
      const digest = createHash("sha256").update(readFileSync(filename)).digest("base64url");
      validator = `W/"${digest}"`;
      validators.set(filename, validator);
    }
    headers.ETag = validator;
    return headers;
  };
}
