import { setTimeout as delay } from "node:timers/promises";

type Pause = (ms: number) => Promise<void>;
const transient = new Set([408, 429, 500, 502, 503, 504]);

/** Retry only idempotent production reads. Leave long outages for the next scheduled run. */
export async function readSearchUrl(
  url: string, options: Pick<RequestInit, "headers" | "cache" | "redirect">,
  timeout: number, request = fetch, pause: Pause = delay,
): Promise<Response> {
  const waits = [1_000, 4_000];
  for (let attempt = 0; ; attempt++) {
    let response: Response;
    try {
      response = await request(url, { ...options, method: "GET", signal: AbortSignal.timeout(timeout) });
    } catch (error) {
      if (attempt >= waits.length || !(error instanceof TypeError || (error instanceof Error && error.name === "TimeoutError"))) throw error;
      await pause(waits[attempt]);
      continue;
    }
    if (!transient.has(response.status) || attempt >= waits.length) return response;
    const retry = response.headers.get("retry-after")?.trim() ?? "";
    const after = /^\d+$/.test(retry) ? Number(retry) * 1000 : Date.parse(retry) - Date.now();
    if (after > 15_000) return response;
    await response.body?.cancel();
    await pause(Math.max(waits[attempt], after || 0));
  }
}
