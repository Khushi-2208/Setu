import { LiveDataError } from "./types";

/**
 * GET and parse JSON, with a timeout. Secrets (such as an API key inside the URL) are removed
 * from every error message, so they cannot reach logs or the chat.
 */
export async function getJson(
  url: string,
  options: { secrets?: string[]; timeoutMs?: number; fetchFn?: typeof fetch } = {}
): Promise<unknown> {
  const { secrets = [], timeoutMs = 10_000, fetchFn = fetch } = options;
  const redact = (text: string) =>
    secrets.filter(Boolean).reduce((out, s) => out.split(s).join("***").split(encodeURIComponent(s)).join("***"), text);

  try {
    const res = await fetchFn(url, { signal: AbortSignal.timeout(timeoutMs), headers: { Accept: "application/json" } });
    if (res.status === 429) throw new LiveDataError("provider_error", "The data provider's request limit was reached");
    if (res.status === 401 || res.status === 403) {
      throw new LiveDataError("provider_error", "The data provider rejected the API key or plan");
    }
    if (!res.ok) throw new LiveDataError("provider_error", `The data provider returned HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    if (err instanceof LiveDataError) throw err;
    throw new LiveDataError("provider_error", redact(err instanceof Error ? err.message : "Request failed"));
  }
}
