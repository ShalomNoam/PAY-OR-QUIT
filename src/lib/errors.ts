export type ErrorCode = "generic" | "store" | "store_new" | "ai_unavailable" | "limit_analyze" | "limit_scan" | "limit_chat" | "limit_global" | "not_game" | "few_reviews" | "not_found";
export class AppError extends Error {
  constructor(public code: ErrorCode, public status = 400, public vars: Record<string, string | number> = {}) {
    super(code);
  }
}
export function errorBody(e: unknown): { code: ErrorCode; vars: Record<string, string | number>; status: number } {
  if (e instanceof AppError) return { code: e.code, vars: e.vars, status: e.status };
  if (e instanceof Error && e.constructor.name === "AiUnavailable") return { code: "ai_unavailable", vars: {}, status: 503 };
  console.error(e);
  return { code: "generic", vars: {}, status: 500 };
}
