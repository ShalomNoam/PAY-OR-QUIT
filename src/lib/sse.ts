import { errorBody } from "./errors";
export type Send = (event: string, data: unknown) => void;

export function sse(run: (send: Send, signal: AbortSignal) => Promise<void>): Response {
  const enc = new TextEncoder();
  const abort = new AbortController();
  const body = new ReadableStream<Uint8Array>({
    async start(ctrl) {
      const send: Send = (event, data) => {
        if (!abort.signal.aborted) ctrl.enqueue(enc.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      };
      try {
        await run(send, abort.signal);
      } catch (e) {
        if (!abort.signal.aborted) send("error", errorBody(e));
      }
      if (!abort.signal.aborted) ctrl.close();
    },
    cancel: () => abort.abort(),
  });
  return new Response(body, { headers: { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-cache, no-transform", "x-accel-buffering": "no" } });
}
export function fail(e: unknown) {
  const b = errorBody(e);
  return Response.json({ error: b }, { status: b.status });
}
