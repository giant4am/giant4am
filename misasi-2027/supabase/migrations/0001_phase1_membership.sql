-- MISASI 2027 · 1차 (멤버십 모집) 데이터베이스
-- Supabase 대시보드 > SQL Editor 에 통째로 붙여넣고 [Run] 을 누르세요.
-- 여러 번 실행해도 안전하도록 작성되어 있습니다.

create extension if not exists pgcrypto;

-- 1) 회원 (2차 로그인 기능에서 본격 사용. 1차에서는 기존 멤버 연결용으로 미리 생성)
create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique,                 -- 2차: Supabase Auth 사용자와 연결
  name text not null,
  nickname text not null,
  phone_normalized text not null unique,    -- 중복 회원 방지 기준
  email text,
  first_joined_year int,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2) 2027 멤버십 신청서
create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  receipt_no text not null unique,
  cohort_year int not null default 2027,
  member_id uuid references public.members(id) on delete set null,
  member_type text not null check (member_type in ('new','returning')),
  name text not null,
  nickname text not null,
  phone text not null,
  phone_normalized text not null,
  email text not null default '',
  payer_name text not null,
  address text not null default '',
  -- 소속팀 없음. 다섯 가지 챌린지 중 1개 이상 필수(복수), 연금·AI 선택 (2026-12-19)
  challenges text[] not null
    check (cardinality(challenges) >= 1
       and challenges <@ array['bookp','geuntech','writing','monthly','pilsa']::text[]),
  programs text[] not null default '{}'
    check (programs <@ array['pension','ai']::text[]),
  motivation text not null,
  core_value text not null check (core_value in ('practice','connection','growth','sharing')),
  habit_goal text not null default '',
  pledge text not null default '',
  suggestion text not null default '',
  fee_krw int not null check (fee_krw in (200000, 240000)),
  agree_promises boolean not null,
  agree_fee boolean not null,
  agree_privacy boolean not null,
  agree_sns boolean not null default false,     -- 선택 동의
  agree_event boolean not null default false,   -- 선택 동의
  consent_at timestamptz not null,
  consent_version text not null,
  status text not null default 'received'
    check (status in ('received','selected','not_selected','paid','registered','on_hold','cancelled')),
  admin_memo text not null default '',
  is_test boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint applications_consent_required check (agree_promises and agree_fee and agree_privacy)
);

-- 같은 연도에 같은 연락처로 중복 신청 방지 (취소된 신청은 제외)
create unique index if not exists applications_unique_phone_per_year
  on public.applications (cohort_year, phone_normalized)
  where status <> 'cancelled';
create index if not exists applications_status_idx on public.applications (status);
create index if not exists applications_created_idx on public.applications (created_at desc);

-- 3) 신청 상태 변경 이력 (누가 언제 바꿨는지 추적)
create table if not exists public.application_status_history (
  id bigint generated always as identity primary key,
  application_id uuid not null references public.applications(id) on delete cascade,
  from_status text,
  to_status text not null,
  memo text not null default '',
  changed_at timestamptz not null default now()
);
create index if not exists ash_app_idx on public.application_status_history (application_id);

-- 4) 운영 설정 (회비, 모집 기간 등 미확정 정책)
create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 5) 보안: RLS 켜기 + 공개 정책 없음
--    → 브라우저용 anon 키로는 어떤 행도 읽거나 쓸 수 없습니다.
--    → 홈페이지 서버(service_role 키)만 접근합니다.
alter table public.members enable row level security;
alter table public.applications enable row level security;
alter table public.application_status_history enable row level security;
alter table public.site_settings enable row level security;

revoke all on public.members, public.applications, public.application_status_history, public.site_settings from anon, authenticated;
