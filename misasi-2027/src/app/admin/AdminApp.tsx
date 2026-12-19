"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CHALLENGE_OPTIONS,
  CORE_VALUE_OPTIONS,
  optLabel,
  optLabels,
  PROGRAM_OPTIONS,
  STATUS_LABEL,
  STATUS_ORDER,
  type ApplicationRecord,
  type ApplicationStatus,
} from "@/lib/application";
import { won } from "@/data/recruit";
import { RECRUIT_STATUS_LABEL, SETTING_FIELDS, type RecruitStatus, type SiteSettings } from "@/lib/settings";

type Status = { configured: boolean; loggedIn: boolean; storage: "supabase" | "local-file"; live: boolean };
type History = { fromStatus: ApplicationStatus | null; toStatus: ApplicationStatus; memo: string; changedAt: string };

const STATUS_COLOR: Record<ApplicationStatus, string> = {
  received: "bg-brand-soft text-brand",
  selected: "bg-[#e8f1ff] text-[#1d4ed8]",
  not_selected: "bg-[#fff7e6] text-[#7a4b00]",
  paid: "bg-[#e6fffa] text-[#0f766e]",
  registered: "bg-ok-soft text-ok",
  on_hold: "bg-[#f2f2f2] text-[#555]",
  cancelled: "bg-danger-soft text-danger",
};

const kst = (iso: string) =>
  new Date(iso).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", dateStyle: "short", timeStyle: "short", hour12: false });

export function AdminApp() {
  const [status, setStatus] = useState<Status | null>(null);
  const [tab, setTab] = useState<"list" | "settings">("list");

  const refreshStatus = useCallback(() => {
    fetch("/api/admin/status", { cache: "no-store" })
      .then((r) => r.json())
      .then(setStatus)
      .catch(() => setStatus(null));
  }, []);
  useEffect(refreshStatus, [refreshStatus]);

  if (!status) return <div className="container-m py-16 text-center text-ink-soft">불러오는 중…</div>;

  if (!status.configured) {
    return (
      <div className="container-m py-12">
        <h1 className="h1">운영진 화면 설정이 필요해요</h1>
        <p className="lead mt-3">
          운영진 비밀번호가 아직 정해지지 않았어요. <strong>SETUP_GUIDE.md</strong>의 ‘3단계: 운영진 비밀번호 정하기’를 따라
          <code className="mx-1 rounded bg-brand-soft px-1">ADMIN_PASSWORD</code> 값을 설정해 주세요.
        </p>
      </div>
    );
  }

  if (!status.loggedIn) return <Login onDone={refreshStatus} />;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="h2">운영진 · 2027 신청자 관리</h1>
        <button
          type="button"
          className="rounded-xl px-3 py-2 text-[0.9rem] font-bold text-ink-soft underline"
          onClick={async () => {
            await fetch("/api/admin/logout", { method: "POST" });
            refreshStatus();
          }}
        >
          로그아웃
        </button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2 text-[0.8rem]">
        <span className={`rounded-full px-3 py-1 font-bold ${status.storage === "supabase" ? "bg-ok-soft text-ok" : "bg-[#fff7e6] text-[#7a4b00]"}`}>
          저장소: {status.storage === "supabase" ? "Supabase (실제 DB)" : "로컬 테스트 파일"}
        </span>
        <span className={`rounded-full px-3 py-1 font-bold ${status.live ? "bg-ok-soft text-ok" : "bg-[#fff7e6] text-[#7a4b00]"}`}>
          {status.live ? "실제 접수 모드" : "테스트 모드 (신청서가 테스트로 표시됨)"}
        </span>
      </div>

      <div role="tablist" className="mt-5 flex gap-2">
        {([["list", "📋 신청자 관리"], ["settings", "⚙️ 모집 설정"]] as const).map(([k, l]) => (
          <button
            key={k}
            role="tab"
            aria-selected={tab === k}
            type="button"
            onClick={() => setTab(k)}
            className={`min-h-[48px] rounded-2xl px-4 font-bold ${tab === k ? "bg-brand text-white" : "bg-brand-soft text-brand"}`}
          >
            {l}
          </button>
        ))}
      </div>

      {tab === "list" ? <Applicants onAuthLost={refreshStatus} /> : <SettingsForm onAuthLost={refreshStatus} />}
    </div>
  );
}

function Login({ onDone }: { onDone: () => void }) {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="container-m max-w-md py-14">
      <h1 className="h1">운영진 로그인</h1>
      <form
        className="mt-6 flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setErr("");
          const r = await fetch("/api/admin/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ password: pw }),
          }).catch(() => null);
          setBusy(false);
          if (!r) return setErr("인터넷 연결을 확인해 주세요.");
          const j = await r.json().catch(() => ({}));
          if (!r.ok) return setErr(j.error ?? "로그인하지 못했어요.");
          onDone();
        }}
      >
        <label htmlFor="pw" className="label">비밀번호</label>
        <input id="pw" type="password" className="input" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" />
        {err && <p role="alert" className="field-error">⚠️ {err}</p>}
        <button className="btn-primary" disabled={busy || !pw}>{busy ? "확인 중…" : "로그인"}</button>
      </form>
    </div>
  );
}

function Applicants({ onAuthLost }: { onAuthLost: () => void }) {
  const [rows, setRows] = useState<ApplicationRecord[] | null>(null);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [fStatus, setFStatus] = useState<"" | ApplicationStatus>("");
  const [fLab, setFLab] = useState("");
  const [includeTest, setIncludeTest] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError("");
    const r = await fetch("/api/admin/applications", { cache: "no-store" }).catch(() => null);
    if (!r) return setError("인터넷 연결을 확인해 주세요.");
    if (r.status === 401) return onAuthLost();
    const j = await r.json();
    if (!r.ok) return setError(j.error ?? "목록을 불러오지 못했어요.");
    setRows(j.applications);
  }, [onAuthLost]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 최초 목록 조회
    load();
  }, [load]);

  const base = useMemo(() => (rows ?? []).filter((a) => includeTest || !a.isTest), [rows, includeTest]);
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    const digits = s.replace(/[^0-9]/g, "");
    return base.filter(
      (a) =>
        (!fStatus || a.status === fStatus) &&
        (!fLab || a.challenges.includes(fLab) || a.programs.includes(fLab)) &&
        (!s ||
          a.name.toLowerCase().includes(s) ||
          a.nickname.toLowerCase().includes(s) ||
          a.receiptNo.toLowerCase().includes(s) ||
          a.email.toLowerCase().includes(s) ||
          (digits.length >= 3 && a.phoneNormalized.includes(digits))),
    );
  }, [base, q, fStatus, fLab]);

  const counts = useMemo(() => {
    const byStatus = Object.fromEntries(STATUS_ORDER.map((s) => [s, 0])) as Record<ApplicationStatus, number>;
    const byLab: Record<string, number> = Object.fromEntries([...CHALLENGE_OPTIONS, ...PROGRAM_OPTIONS].map((l) => [l.value, 0]));
    let returning = 0;
    for (const a of base) {
      byStatus[a.status]++;
      if (a.status !== "cancelled") for (const c of [...a.challenges, ...a.programs]) byLab[c] = (byLab[c] ?? 0) + 1;
      if (a.memberType === "returning") returning++;
    }
    return { byStatus, byLab, returning };
  }, [base]);

  function patchRow(rec: ApplicationRecord) {
    setRows((prev) => (prev ?? []).map((a) => (a.id === rec.id ? rec : a)));
  }

  if (error) return <p role="alert" className="mt-6 rounded-2xl bg-danger-soft p-4 text-danger">⚠️ {error}</p>;
  if (!rows) return <p className="mt-6 text-ink-soft">신청자 목록을 불러오는 중…</p>;

  return (
    <div className="mt-6 flex flex-col gap-5">
      {/* 요약 */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label="전체 신청" value={base.length} />
        <Stat label="신규 / 기존" value={`${base.length - counts.returning} / ${counts.returning}`} />
        <Stat label="검토 대기(접수)" value={counts.byStatus.received} />
        <Stat label="입금 대기(선정)" value={counts.byStatus.selected} />
        <Stat label="입금 확인" value={counts.byStatus.paid} />
        <Stat label="등록 완료" value={counts.byStatus.registered} />
      </section>
      <section className="card">
        <h2 className="h3">챌린지·수업별 신청 (복수 선택, 취소 제외)</h2>
        <ul className="mt-3 grid grid-cols-2 gap-2 text-[0.9rem] sm:grid-cols-4">
          {[...CHALLENGE_OPTIONS, ...PROGRAM_OPTIONS].map((l) => (
            <li key={l.value} className="rounded-xl bg-brand-soft px-3 py-2">
              {l.icon} {l.label} <strong className="ml-1 text-brand">{counts.byLab[l.value]}</strong>
            </li>
          ))}
        </ul>
      </section>

      {/* 필터 */}
      <section className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <div className="flex-1">
          <label htmlFor="q" className="label">검색</label>
          <input id="q" className="input" placeholder="이름·닉네임·접수번호·연락처" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div>
          <label htmlFor="fs" className="label">상태</label>
          <select id="fs" className="input" value={fStatus} onChange={(e) => setFStatus(e.target.value as ApplicationStatus | "")}>
            <option value="">전체</option>
            {STATUS_ORDER.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]} ({counts.byStatus[s]})</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="fl" className="label">챌린지·수업</label>
          <select id="fl" className="input" value={fLab} onChange={(e) => setFLab(e.target.value)}>
            <option value="">전체</option>
            {[...CHALLENGE_OPTIONS, ...PROGRAM_OPTIONS].map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
          </select>
        </div>
      </section>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex min-h-[44px] items-center gap-2 text-[0.95rem]">
          <input type="checkbox" className="h-5 w-5 accent-[#470070]" checked={includeTest} onChange={(e) => setIncludeTest(e.target.checked)} />
          테스트 신청 포함
        </label>
        <a className="btn-secondary w-auto" href={`/api/admin/export${includeTest ? "?includeTest=1" : ""}`}>
          ⬇️ CSV 내려받기 (엑셀)
        </a>
        <button type="button" className="btn-ghost w-auto" onClick={load}>🔄 새로고침</button>
      </div>

      <p className="text-[0.9rem] text-ink-soft">{filtered.length}건 표시 중</p>

      {/* 목록 */}
      {filtered.length === 0 ? (
        <p className="card text-center text-ink-soft">조건에 맞는 신청서가 없어요.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {filtered.map((a) => (
            <li key={a.id} className="card p-0">
              <button
                type="button"
                className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 p-4 text-left"
                aria-expanded={openId === a.id}
                onClick={() => setOpenId(openId === a.id ? null : a.id)}
              >
                <span className={`rounded-full px-3 py-1 text-[0.8rem] font-bold ${STATUS_COLOR[a.status]}`}>{STATUS_LABEL[a.status]}</span>
                <span className="font-bold">{a.name}</span>
                <span className="text-ink-soft">({a.nickname})</span>
                <span className="text-[0.85rem] text-ink-soft">{a.memberType === "new" ? "신규" : "기존"}</span>
                {a.isTest && <span className="rounded bg-[#fff7e6] px-2 text-[0.75rem] font-bold text-[#7a4b00]">테스트</span>}
                <span className="basis-full text-[0.85rem] text-ink-soft sm:basis-auto sm:ml-auto">
                  {won(a.feeKrw)} · {a.receiptNo} · {kst(a.createdAt)}
                </span>
              </button>
              {openId === a.id && <Detail a={a} onSaved={patchRow} onAuthLost={onAuthLost} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Stat({ label: l, value }: { label: string; value: number | string }) {
  return (
    <div className="card p-4">
      <p className="text-[0.8rem] font-bold text-ink-soft">{l}</p>
      <p className="mt-1 text-[1.4rem] font-black text-brand">{value}</p>
    </div>
  );
}

function Detail({ a, onSaved, onAuthLost }: { a: ApplicationRecord; onSaved: (r: ApplicationRecord) => void; onAuthLost: () => void }) {
  const [st, setSt] = useState<ApplicationStatus>(a.status);
  const [memo, setMemo] = useState(a.adminMemo);
  const [msg, setMsg] = useState("");
  const [history, setHistory] = useState<History[]>([]);

  useEffect(() => {
    fetch(`/api/admin/applications/${a.id}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => setHistory(j.history ?? []))
      .catch(() => undefined);
  }, [a.id, a.status]);

  async function save() {
    setMsg("저장 중…");
    const r = await fetch(`/api/admin/applications/${a.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: st, adminMemo: memo }),
    }).catch(() => null);
    if (!r) return setMsg("⚠️ 인터넷 연결을 확인해 주세요.");
    if (r.status === 401) return onAuthLost();
    const j = await r.json();
    if (!r.ok) return setMsg(`⚠️ ${j.error ?? "저장하지 못했어요."}`);
    onSaved(j.application);
    setMsg("✅ 저장했어요.");
  }

  const rows: [string, string][] = [
    ["연락처", a.phone],
    ["입금자명", a.payerName],
    ["회비", won(a.feeKrw)],
    ["이메일", a.email || "-"],
    ["주소", a.address || "-"],
    ["챌린지", optLabels(CHALLENGE_OPTIONS, a.challenges)],
    ["연금·AI", optLabels(PROGRAM_OPTIONS, a.programs)],
    ["가입 이유", a.motivation],
    ["공감 가치", optLabel(CORE_VALUE_OPTIONS, a.coreValue)],
    ["만들고 싶은 습관", a.habitGoal || "-"],
    ["나에게 하는 약속", a.pledge || "-"],
    ["책·제안", a.suggestion || "-"],
    ["선택 동의", `SNS 공개 ${a.agreeSns ? "동의" : "미동의"} · 이벤트 활용 ${a.agreeEvent ? "동의" : "미동의"}`],
    ["필수 동의", `약속·회비·개인정보 (${kst(a.consentAt)}, ${a.consentVersion})`],
  ];

  return (
    <div className="border-t border-brand-line p-4">
      <dl className="grid gap-2 text-[0.92rem]">
        {rows.map(([k, v]) => (
          <div key={k} className="flex gap-3">
            <dt className="w-28 shrink-0 font-bold text-ink-soft">{k}</dt>
            <dd className="flex-1 break-all whitespace-pre-wrap">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 grid gap-3 sm:grid-cols-[200px_1fr]">
        <div>
          <label className="label" htmlFor={`st-${a.id}`}>상태 변경</label>
          <select id={`st-${a.id}`} className="input" value={st} onChange={(e) => setSt(e.target.value as ApplicationStatus)}>
            {STATUS_ORDER.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor={`memo-${a.id}`}>운영진 메모 (신청자에게 보이지 않아요)</label>
          <textarea id={`memo-${a.id}`} className="textarea min-h-[90px]" value={memo} maxLength={2000} onChange={(e) => setMemo(e.target.value)} />
        </div>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <button type="button" className="btn-primary w-auto" onClick={save}>저장</button>
        <span className="text-[0.9rem]" role="status">{msg}</span>
      </div>
      {history.length > 0 && (
        <div className="mt-4">
          <p className="text-[0.85rem] font-bold text-ink-soft">상태 변경 기록</p>
          <ol className="mt-1 text-[0.85rem] text-ink-soft">
            {history.map((h, i) => (
              <li key={i}>
                {kst(h.changedAt)} · {h.fromStatus ? `${STATUS_LABEL[h.fromStatus]} → ` : ""}{STATUS_LABEL[h.toStatus]} {h.memo && `(${h.memo})`}
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

function SettingsForm({ onAuthLost }: { onAuthLost: () => void }) {
  const [s, setS] = useState<SiteSettings | null>(null);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    fetch("/api/settings", { cache: "no-store" }).then((r) => r.json()).then((j) => setS(j.settings)).catch(() => setMsg("⚠️ 설정을 불러오지 못했어요."));
  }, []);

  if (!s) return <p className="mt-6 text-ink-soft">{msg || "불러오는 중…"}</p>;

  return (
    <form
      className="mt-6 flex max-w-2xl flex-col gap-5"
      onSubmit={async (e) => {
        e.preventDefault();
        setMsg("저장 중…");
        const r = await fetch("/api/admin/settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(s),
        }).catch(() => null);
        if (!r) return setMsg("⚠️ 인터넷 연결을 확인해 주세요.");
        if (r.status === 401) return onAuthLost();
        const j = await r.json();
        if (!r.ok) return setMsg(`⚠️ ${j.error}`);
        setS(j.settings);
        setMsg("✅ 저장했어요. 신청 화면에 바로 반영돼요.");
      }}
    >
      <p className="rounded-2xl bg-brand-soft p-4 text-[0.92rem]">
        아직 정하지 않은 항목은 <strong>비워두세요.</strong> 신청 화면에 ‘확정되면 안내해 드릴게요’로 표시돼요.
      </p>
      <fieldset>
        <legend className="label">모집 상태</legend>
        <div className="flex flex-col gap-2 sm:flex-row">
          {(Object.keys(RECRUIT_STATUS_LABEL) as RecruitStatus[]).map((k) => (
            <label key={k} className="choice">
              <input type="radio" name="recruitStatus" className="h-5 w-5 accent-[#470070]" checked={s.recruitStatus === k} onChange={() => setS({ ...s, recruitStatus: k })} />
              {RECRUIT_STATUS_LABEL[k]}
            </label>
          ))}
        </div>
        <p className="mt-2 text-[0.85rem] text-ink-soft">※ 실제 접수 모드에서는 ‘모집 중’일 때만 신청서를 받을 수 있어요. (테스트 모드에서는 항상 열려 있어요)</p>
      </fieldset>
      {SETTING_FIELDS.map((f) => (
        <div key={f.key}>
          <label htmlFor={f.key} className="label">{f.label}</label>
          {f.multiline ? (
            <textarea id={f.key} className="textarea min-h-[100px]" placeholder={f.placeholder} value={s[f.key]} onChange={(e) => setS({ ...s, [f.key]: e.target.value })} />
          ) : (
            <input id={f.key} className="input" placeholder={f.placeholder} value={s[f.key]} onChange={(e) => setS({ ...s, [f.key]: e.target.value })} />
          )}
        </div>
      ))}
      <button className="btn-primary">설정 저장</button>
      <p role="status" className="text-[0.95rem]">{msg}</p>
      {s.updatedAt && <p className="text-[0.8rem] text-ink-soft">마지막 저장: {kst(s.updatedAt)}</p>}
    </form>
  );
}
