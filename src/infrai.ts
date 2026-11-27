const BASE_URL = "https://api.infrai.cc";
const API_KEY = process.env.INFRAI_API_KEY;

export type Envelope<T> = { ok: boolean; data: T; error?: { code?: string; message?: string }; metadata?: Record<string, unknown> };

export class InfraiError extends Error {
  code: string;
  status: number;
  constructor(code: string, status: number) { super(code); this.code = code; this.status = status; }
}

async function request<T>(path: string, body: unknown, key: string, attempt = 0): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const envelope = await response.json() as Envelope<T>;
  if (!envelope.ok) {
    if (response.status === 429 && attempt < 3) {
      const retryAfter = Number(response.headers.get("Retry-After") ?? 0);
      const delay = retryAfter > 0 ? retryAfter * 1000 : 250 * 2 ** attempt;
      await new Promise((resolve) => setTimeout(resolve, delay));
      return request(path, body, key, attempt + 1);
    }
    throw new InfraiError(envelope.error?.code ?? "REQUEST_REJECTED", response.status);
  }
  if (response.status >= 500) throw new InfraiError("UPSTREAM_ERROR", response.status);
  return envelope.data;
}

export const infrai = {
  sms: { batch: { send: (body: unknown, id: string) => request("/v1/sms/batch/send", body, requireKey(), 0) } },
  queue: { publish_batch: (body: unknown, id: string) => request("/v1/queue/publish_batch", body, requireKey(), 0) }
};

function requireKey(): string { if (!API_KEY) throw new Error("INFRAI_API_KEY is required"); return API_KEY; }
