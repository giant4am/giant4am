// 저장소 계층: Supabase가 설정되어 있으면 Supabase, 아니면 로컬 테스트 파일(.data/store.json)
import "server-only";
import { randomBytes, randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabaseConfig } from "./env";
import {
  COHORT_YEAR,
  CONSENT_VERSION,
  normalizePhone,
  type ApplicationDraft,
  type ApplicationRecord,
  type ApplicationStatus,
} from "./application";
import type { DiagnosisResult } from "@/data/diagnosis";
import { DEFAULT_SETTINGS, type SiteSettings } from "./settings";
import type { LabId } from "@/data/labs";

export type StatusHistory = {
  applicationId: string;
  fromStatus: ApplicationStatus | null;
  toStatus: ApplicationStatus;
  memo: string;
  changedAt: string;
};

export type CreateResult =
  | { ok: true; record: ApplicationRecord }
  | { ok: false; reason: "duplicate" };

export class StorageError extends Error {}

const RECEIPT_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 헷갈리는 0/O, 1/I 제외

function newReceiptNo(): string {
  const bytes = randomBytes(6);
  let s = "";
  for (const b of bytes) s += RECEIPT_CHARS[b % RECEIPT_CHARS.length];
  return `M${String(COHORT_YEAR).slice(2)}-${s}`;
}

function buildRecord(
  d: ApplicationDraft,
  diagnosis: DiagnosisResult | null,
  isTest: boolean,
): ApplicationRecord {
  const now = new Date().toISOString();
  return {
    ...d,
    id: randomUUID(),
    receiptNo: newReceiptNo(),
    cohortYear: COHORT_YEAR,
    memberType: d.memberType as ApplicationRecord["memberType"],
    labFirst: d.labFirst as LabId,
    labSecond: d.labSecond,
    phone: d.phone,
    phoneNormalized: normalizePhone(d.phone),
    email: d.email.toLowerCase(),
    diagnosis,
    status: "received",
    adminMemo: "",
    isTest,
    privacyConsentAt: now,
    principlesConsentAt: now,
    consentVersion: CONSENT_VERSION,
    createdAt: now,
    updatedAt: now,
  };
}

interface Store {
  createApplication(d: ApplicationDraft, diagnosis: DiagnosisResult | null, isTest: boolean): Promise<CreateResult>;
  listApplications(): Promise<ApplicationRecord[]>;
  updateApplication(id: string, patch: { status?: ApplicationStatus; adminMemo?: string }): Promise<ApplicationRecord | null>;
  listHistory(id: string): Promise<StatusHistory[]>;
  getSettings(): Promise<SiteSettings>;
  saveSettings(s: SiteSettings): Promise<void>;
}

/* ------------------------------------------------------------------ */
/* 1) 로컬 테스트 파일 저장소 — 개발용. 실제 개인정보 저장 용도 아님     */
/* ------------------------------------------------------------------ */
type FileData = { applications: ApplicationRecord[]; history: StatusHistory[]; settings: SiteSettings };

const DATA_FILE = path.join(process.cwd(), ".data", "store.json");
let fileLock: Promise<unknown> = Promise.resolve();

async function readFile(): Promise<FileData> {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<FileData>;
    return {
      applications: parsed.applications ?? [],
      history: parsed.history ?? [],
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
    };
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT")
      return { applications: [], history: [], settings: { ...DEFAULT_SETTINGS } };
    throw new StorageError("테스트 저장 파일을 읽지 못했어요.");
  }
}

async function writeFile(data: FileData): Promise<void> {
  try {
    await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
    const tmp = `${DATA_FILE}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(data, null, 2), "utf8");
    await fs.rename(tmp, DATA_FILE);
  } catch {
    throw new StorageError(
      "저장소가 아직 설정되지 않았어요. (배포 환경에서는 Supabase 연결이 필요합니다)",
    );
  }
}

/** 파일 쓰기를 한 번에 하나씩 처리 (동시 신청 시 데이터 꼬임 방지) */
function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = fileLock.then(fn, fn);
  fileLock = run.catch(() => undefined);
  return run;
}

const fileStore: Store = {
  createApplication(d, diagnosis, isTest) {
    return withLock(async () => {
      const data = await readFile();
      const phone = normalizePhone(d.phone);
      const dup = data.applications.find(
        (a) => a.cohortYear === COHORT_YEAR && a.phoneNormalized === phone && a.status !== "cancelled",
      );
      if (dup) return { ok: false as const, reason: "duplicate" as const };
      let rec = buildRecord(d, diagnosis, isTest);
      while (data.applications.some((a) => a.receiptNo === rec.receiptNo)) rec = { ...rec, receiptNo: newReceiptNo() };
      data.applications.push(rec);
      data.history.push({ applicationId: rec.id, fromStatus: null, toStatus: "received", memo: "신청 접수", changedAt: rec.createdAt });
      await writeFile(data);
      return { ok: true as const, record: rec };
    });
  },
  async listApplications() {
    const data = await readFile();
    return [...data.applications].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },
  updateApplication(id, patch) {
    return withLock(async () => {
      const data = await readFile();
      const rec = data.applications.find((a) => a.id === id);
      if (!rec) return null;
      const now = new Date().toISOString();
      if (patch.status && patch.status !== rec.status) {
        data.history.push({ applicationId: id, fromStatus: rec.status, toStatus: patch.status, memo: "", changedAt: now });
        rec.status = patch.status;
      }
      if (typeof patch.adminMemo === "string") rec.adminMemo = patch.adminMemo;
      rec.updatedAt = now;
      await writeFile(data);
      return rec;
    });
  },
  async listHistory(id) {
    const data = await readFile();
    return data.history.filter((h) => h.applicationId === id);
  },
  async getSettings() {
    return (await readFile()).settings;
  },
  saveSettings(s) {
    return withLock(async () => {
      const data = await readFile();
      data.settings = s;
      await writeFile(data);
    });
  },
};

/* ------------------------------------------------------------------ */
/* 2) Supabase 저장소 — 서버에서만 service role 키로 접근 (RLS로 외부 차단) */
/* ------------------------------------------------------------------ */
type Row = Record<string, unknown>;

function toRow(r: ApplicationRecord): Row {
  return {
    id: r.id,
    receipt_no: r.receiptNo,
    cohort_year: r.cohortYear,
    member_type: r.memberType,
    name: r.name,
    nickname: r.nickname,
    phone: r.phone,
    phone_normalized: r.phoneNormalized,
    email: r.email,
    motivation: r.motivation,
    lab_first: r.labFirst,
    lab_second: r.labSecond || null,
    interests: r.interests,
    free_activities: r.freeActivities,
    available_times: r.availableTimes,
    participation: r.participation,
    role_preference: r.role,
    diagnosis: r.diagnosis,
    agree_principles: r.agreePrinciples,
    agree_privacy: r.agreePrivacy,
    principles_consent_at: r.principlesConsentAt,
    privacy_consent_at: r.privacyConsentAt,
    consent_version: r.consentVersion,
    status: r.status,
    admin_memo: r.adminMemo,
    is_test: r.isTest,
    created_at: r.createdAt,
    updated_at: r.updatedAt,
  };
}

function fromRow(x: Row): ApplicationRecord {
  return {
    id: x.id as string,
    receiptNo: x.receipt_no as string,
    cohortYear: x.cohort_year as number,
    memberType: x.member_type as ApplicationRecord["memberType"],
    name: x.name as string,
    nickname: x.nickname as string,
    phone: x.phone as string,
    phoneNormalized: x.phone_normalized as string,
    email: x.email as string,
    motivation: (x.motivation as string) ?? "",
    labFirst: x.lab_first as LabId,
    labSecond: ((x.lab_second as LabId | null) ?? "") as LabId | "",
    interests: (x.interests as string) ?? "",
    freeActivities: (x.free_activities as string) ?? "",
    availableTimes: (x.available_times as string[]) ?? [],
    participation: (x.participation as string) ?? "",
    role: (x.role_preference as string) ?? "",
    diagnosis: (x.diagnosis as DiagnosisResult | null) ?? null,
    agreePrinciples: Boolean(x.agree_principles),
    agreePrivacy: Boolean(x.agree_privacy),
    principlesConsentAt: x.principles_consent_at as string,
    privacyConsentAt: x.privacy_consent_at as string,
    consentVersion: x.consent_version as string,
    status: x.status as ApplicationStatus,
    adminMemo: (x.admin_memo as string) ?? "",
    isTest: Boolean(x.is_test),
    createdAt: x.created_at as string,
    updatedAt: x.updated_at as string,
  };
}

let client: SupabaseClient | null = null;
function sb(): SupabaseClient {
  const cfg = supabaseConfig();
  if (!cfg) throw new StorageError("Supabase 설정이 없습니다.");
  if (!client) client = createClient(cfg.url, cfg.serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}

function fail(msg: string, err: unknown): never {
  console.error(`[store] ${msg}`, err);
  throw new StorageError(msg);
}

const supabaseStore: Store = {
  async createApplication(d, diagnosis, isTest) {
    const phone = normalizePhone(d.phone);
    const { data: existing, error: qe } = await sb()
      .from("applications")
      .select("id")
      .eq("cohort_year", COHORT_YEAR)
      .eq("phone_normalized", phone)
      .neq("status", "cancelled")
      .limit(1);
    if (qe) fail("신청 내역을 확인하지 못했어요.", qe);
    if (existing && existing.length > 0) return { ok: false, reason: "duplicate" };
    for (let i = 0; i < 3; i++) {
      const rec = buildRecord(d, diagnosis, isTest);
      const { error } = await sb().from("applications").insert(toRow(rec));
      if (!error) {
        await sb().from("application_status_history").insert({
          application_id: rec.id, from_status: null, to_status: "received", memo: "신청 접수",
        });
        return { ok: true, record: rec };
      }
      if (error.code === "23505") {
        if (error.message.includes("phone")) return { ok: false, reason: "duplicate" };
        continue; // 접수번호 충돌 → 재시도
      }
      fail("신청서를 저장하지 못했어요.", error);
    }
    fail("접수번호를 만들지 못했어요.", null);
  },
  async listApplications() {
    const { data, error } = await sb()
      .from("applications")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(5000);
    if (error) fail("신청자 목록을 불러오지 못했어요.", error);
    return (data ?? []).map(fromRow);
  },
  async updateApplication(id, patch) {
    const { data: cur, error: ge } = await sb().from("applications").select("*").eq("id", id).maybeSingle();
    if (ge) fail("신청서를 찾지 못했어요.", ge);
    if (!cur) return null;
    const upd: Row = { updated_at: new Date().toISOString() };
    if (patch.status) upd.status = patch.status;
    if (typeof patch.adminMemo === "string") upd.admin_memo = patch.adminMemo;
    const { data, error } = await sb().from("applications").update(upd).eq("id", id).select("*").single();
    if (error) fail("변경 내용을 저장하지 못했어요.", error);
    if (patch.status && patch.status !== cur.status) {
      await sb().from("application_status_history").insert({
        application_id: id, from_status: cur.status, to_status: patch.status, memo: "",
      });
    }
    return fromRow(data);
  },
  async listHistory(id) {
    const { data, error } = await sb()
      .from("application_status_history")
      .select("*")
      .eq("application_id", id)
      .order("changed_at", { ascending: true });
    if (error) fail("상태 기록을 불러오지 못했어요.", error);
    return (data ?? []).map((h: Row) => ({
      applicationId: h.application_id as string,
      fromStatus: (h.from_status as ApplicationStatus | null) ?? null,
      toStatus: h.to_status as ApplicationStatus,
      memo: (h.memo as string) ?? "",
      changedAt: h.changed_at as string,
    }));
  },
  async getSettings() {
    const { data, error } = await sb().from("site_settings").select("value").eq("key", "membership_2027").maybeSingle();
    if (error) fail("운영 설정을 불러오지 못했어요.", error);
    return { ...DEFAULT_SETTINGS, ...((data?.value as Partial<SiteSettings>) ?? {}) };
  },
  async saveSettings(s) {
    const { error } = await sb()
      .from("site_settings")
      .upsert({ key: "membership_2027", value: s, updated_at: new Date().toISOString() });
    if (error) fail("운영 설정을 저장하지 못했어요.", error);
  },
};

export function getStore(): Store {
  return supabaseConfig() ? supabaseStore : fileStore;
}
