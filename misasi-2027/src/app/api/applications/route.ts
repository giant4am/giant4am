import { clientIp, errorMessage, json, rateLimited } from "@/lib/api";
import { sanitizeDraft, validateDraft } from "@/lib/application";
import { computeResult, QUESTIONS, type Answers } from "@/data/diagnosis";
import { isLiveMode } from "@/lib/env";
import { getStore } from "@/lib/store";

function sanitizeAnswers(raw: unknown): Answers | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const out: Answers = {};
  for (const q of QUESTIONS) {
    const v = r[q.id];
    if (!Array.isArray(v)) continue;
    const ok = v.filter((x): x is string => typeof x === "string" && q.options.some((o) => o.value === x));
    if (ok.length) out[q.id] = [...new Set(ok)].slice(0, q.multi ?? 1);
  }
  return Object.keys(out).length ? out : null;
}

export async function POST(req: Request) {
  if (rateLimited(`apply:${clientIp(req)}`, 10, 10 * 60 * 1000))
    return json({ error: "짧은 시간에 신청이 많았어요. 10분 뒤에 다시 시도해 주세요." }, 429);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "신청 내용을 읽지 못했어요. 다시 시도해 주세요." }, 400);
  }

  const draft = sanitizeDraft(body.draft);
  const errors = validateDraft(draft);
  if (Object.keys(errors).length) return json({ error: "입력 내용을 다시 확인해 주세요.", fields: errors }, 400);

  const answers = sanitizeAnswers((body.diagnosis as { answers?: unknown } | null)?.answers);
  const diagnosis = answers ? computeResult(answers) : null;

  try {
    const store = getStore();
    const live = isLiveMode();
    if (live) {
      const settings = await store.getSettings();
      if (settings.recruitStatus !== "open")
        return json({ error: "지금은 신청 기간이 아니에요. 모집 일정은 공지를 확인해 주세요." }, 403);
    }
    const res = await store.createApplication(draft, diagnosis, !live);
    if (!res.ok)
      return json(
        {
          error:
            "이 연락처로 이미 2027 멤버십 신청이 접수되어 있어요. 내용을 고치고 싶으시면 운영진에게 연락해 주세요.",
          duplicate: true,
        },
        409,
      );
    return json({ receiptNo: res.record.receiptNo, nickname: res.record.nickname, isTest: res.record.isTest });
  } catch (e) {
    return json({ error: errorMessage(e) }, 500);
  }
}
