import { isDeepStrictEqual } from "node:util";
import { selectPublicTestimonials } from "@workspace/api-zod";
import { withPublicContentMutation } from "./publication-cache.js";

type Fields = Record<string, unknown>;

/** Compare normalized writer fields. Private publication evidence can change without a new public edition. */
export function editorialRevision(before: Fields, patch: Fields) {
  const changes = Object.keys(patch).filter(key => patch[key] !== undefined && !isDeepStrictEqual(before[key], patch[key]));
  const publicChanged = Boolean(before.published || patch.published) && changes.some(key => {
    if (["aiLinksAssignedAt", "confidentialityConfirmed", "testimonialGovernanceVersion"].includes(key)) return false;
    if (key === "testimonials") return !isDeepStrictEqual(selectPublicTestimonials(before[key]), selectPublicTestimonials(patch[key]));
    if (key === "fileData" && typeof before[key] === "string" && typeof patch[key] === "string") {
      return !Buffer.from(before[key], "base64").equals(Buffer.from(patch[key], "base64"));
    }
    return true;
  });
  return {
    changed: changes.length > 0,
    publicChanged,
    updatedAt: publicChanged || (!before.published && changes.length > 0) ? new Date() : undefined,
  };
}

/** Both the update and unchanged read must have the writer's optimistic revision condition. */
export async function saveEditorialRevision<T>(
  revision: ReturnType<typeof editorialRevision>,
  update: () => PromiseLike<T[]>,
  read: () => PromiseLike<T[]>,
  onCacheWarning: () => void,
) {
  if (!revision.changed) return await read();
  if (!revision.publicChanged) return await update();
  return withPublicContentMutation(update, onCacheWarning, rows => rows.length > 0);
}
