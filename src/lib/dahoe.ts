import type { DahoeAccountInput } from "./types";

/**
 * 인스타그램 계정 이름만 뽑습니다: "@donggak_", "donggak_",
 * "https://www.instagram.com/donggak_/" 모두 "donggak_". 올바르지 않으면 null
 */
export function parseInstagramHandle(raw: string): string | null {
  let s = raw.trim();
  const url = s.match(/instagram\.com\/([^/?#]+)/i);
  if (url) s = url[1];
  s = s.replace(/^@/, "").toLowerCase();
  if (!/^[a-z0-9._]{1,30}$/.test(s) || /^\.|\.$|\.\./.test(s)) return null;
  if (["p", "reel", "reels", "explore", "stories"].includes(s)) return null;
  return s;
}

/** 계정 추가 요청 확인 */
export function parseDahoeAccountInput(body: unknown): { ok: true; value: DahoeAccountInput } | { ok: false; error: string } {
  if (!body || typeof body !== "object") return { ok: false, error: "잘못된 요청입니다." };
  const b = body as Record<string, unknown>;
  const id = typeof b.id === "string" ? parseInstagramHandle(b.id) : null;
  if (!id) return { ok: false, error: "인스타그램 계정 이름을 확인해 주세요. (영문·숫자·밑줄·마침표, 30자까지)" };
  const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  return { ok: true, value: { id, name: text(b.name, 40) || id, note: text(b.note, 120) } };
}

/** 자동 갱신 일정: 월·수·금 (한국 시간) 이 시각 이후 첫 확인 때 */
export const DAHOE_SCHEDULE_DAYS = ["Mon", "Wed", "Fri"] as const;
export const DAHOE_SCHEDULE_HOUR = 9;
export const DAHOE_SCHEDULE_LABEL = "월·수·금 오전 9시";
