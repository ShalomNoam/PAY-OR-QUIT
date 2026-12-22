export type SseEvent = { event: string; data: unknown };
export class RequestError extends Error {
  constructor(public code: string, public vars: Record<string, string | number> = {}) {
    super(code);
  }
}
/** POSTs JSON and calls back for each server-sent event. Throws RequestError on an error body or an "error" event. */
export async function postSse(url: string, body: unknown, on: (e: SseEvent) => void, signal?: AbortSignal) {
  const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal });
  if (!r.ok || !r.body) {
    const e = (await r.json().catch(() => null))?.error;
    throw new RequestError(e?.code ?? "generic", e?.vars);
  }
  const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
  let buf = "", finished = false;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += value;
    let i: number;
    while ((i = buf.indexOf("\n\n")) >= 0) {
      const raw = buf.slice(0, i);
      buf = buf.slice(i + 2);
      const event = /^event: (.*)$/m.exec(raw)?.[1] ?? "message";
      const data = JSON.parse(/^data: (.*)$/m.exec(raw)?.[1] ?? "null");
      if (event === "error") throw new RequestError(data.code, data.vars);
      if (event === "done") finished = true;
      on({ event, data });
    }
  }
  if (!finished) throw new RequestError("generic");
}
