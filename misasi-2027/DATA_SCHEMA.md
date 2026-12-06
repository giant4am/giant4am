# MISASI 데이터 구조 (DATA_SCHEMA)

> 원칙: **고유 회원 ID(`members.id`) 하나로 모든 데이터를 연결**한다.
> ✅ = 1차에서 생성됨 (`supabase/migrations/0001_phase1_membership.sql`), 🔜 = 다음 단계에서 생성 예정

## 전체 관계도

```
members (회원) ─┬─ applications (연도별 멤버십 신청)  ── application_status_history
                ├─ memberships (연도별 정식 멤버십·재등록 이력)        🔜
                ├─ diagnosis_results (성향 진단)                       🔜 (1차는 applications.diagnosis)
                ├─ lab_assignments (연구소 소속 이력)                  🔜
                ├─ member_roles (세부 활동·담당 역할)                  🔜
                ├─ growth_goals (개인 성장 목표 / 성장 설계서)         🔜
                ├─ practice_logs (일일 실천·참여 기록)                 🔜
                ├─ monthly_reviews (월간 회고 / 한달기록)              🔜
                ├─ checkpoints (3개월 중간 점검)                       🔜
                ├─ outcomes (6개월 성장 결과물)                        🔜
                ├─ point_ledger (기부포인트 적립·취소 원장)            🔜
                ├─ feedbacks (운영진 개별 피드백)                      🔜
                └─ consents (개인정보·공개 동의 이력)                  🔜
labs (연구소 5개)  ·  activities (활동)  ·  site_settings (운영 설정) ✅
```

## ✅ 1차 테이블

### members — 회원
| 컬럼 | 타입 | 설명 |
|---|---|---|
| id | uuid PK | 고유 회원 ID |
| auth_user_id | uuid unique | 2차 로그인 연결 |
| name, nickname | text | |
| phone_normalized | text **unique** | 숫자만 저장 → **중복 회원 방지** |
| email | text | |
| first_joined_year | int | 최초 가입 연도 |

### applications — 멤버십 신청서
| 컬럼 | 타입 | 설명 |
|---|---|---|
| id | uuid PK | |
| receipt_no | text unique | 접수번호 `M27-XXXXXX` (헷갈리는 0/O/1/I 제외) |
| cohort_year | int | 2027 |
| member_id | uuid FK → members | 승인·등록 시 연결 (기존 멤버는 기존 ID 재사용) |
| member_type | new / returning | 신규 / 기존 재등록 |
| name, nickname, phone, phone_normalized, email | text | |
| motivation | text | 가입 동기 |
| lab_first / lab_second | text | 희망 연구소 1·2순위 (health, finance, ai, relation, record) |
| interests / free_activities | text | 세부 관심 분야 / 자유 참여 희망 활동 |
| available_times | text[] | dawn, morning, afternoon, evening, weekend |
| participation | text | zoom / mixed / written |
| role_preference | text | leader / supporter / member |
| diagnosis | jsonb | 진단 답변·점수·추천 결과 (서버에서 다시 계산해 저장) |
| agree_principles, agree_privacy | bool | 둘 다 true 여야 저장 가능 (DB 제약) |
| principles_consent_at, privacy_consent_at, consent_version | | **동의 이력** (어떤 문구 버전에 언제 동의했는지) |
| status | text | received, reviewing, approved, paid, registered, on_hold, cancelled |
| admin_memo | text | 운영진 메모 (신청자 비공개) |
| is_test | bool | 테스트 모드에서 들어온 신청 |
| created_at / updated_at | timestamptz | |

**중복 신청 방지**: `unique (cohort_year, phone_normalized) where status <> 'cancelled'`

### application_status_history — 상태 변경 이력
application_id, from_status, to_status, memo, changed_at

### site_settings — 운영 설정
key = `membership_2027`, value(jsonb) = 모집 상태, 모집 기간, 회비, 결제 방법, 신청 후 절차, 개인정보 보유 기간, 문의처

## 🔜 2차 이후 테이블 (설계안)

| 테이블 | 주요 컬럼 | 비고 |
|---|---|---|
| labs | id(text), name, sort_order, active | 5개 고정 + 확장 대비 |
| memberships | member_id, year, period_start/end, status, application_id | 재등록 이력. `unique(member_id, year)` |
| lab_assignments | member_id, lab_id, year, started_at, ended_at, is_primary | 1인 1연구소: `unique(member_id, year) where is_primary` |
| member_roles | member_id, lab_id, role, year | 리더·서포터 등 |
| growth_goals | member_id, year, title, description, level, target_date, status | 성장 설계서 |
| activities | id, lab_id, title, type, point_value, active | 운영진이 정의 |
| practice_logs | member_id, activity_id, date, note, method(zoom/written) | `unique(member_id, activity_id, date)` |
| monthly_reviews | member_id, month(YYYY-MM), content, is_public | `unique(member_id, month)` |
| checkpoints | member_id, year, type(3m/6m), content, reviewer_note | |
| outcomes | member_id, year, title, url/file, level, is_public | 성장 결과물 |
| point_ledger | member_id, month, activity_id, source_log_id, points(+/-), reason, created_by | **원장 방식**: 수정·삭제 없이 취소는 음수 행 추가. 같은 source_log_id 중복 금지. 월 합계 ≤ 5,000P 를 트리거로 검증 |
| point_rules | activity_type, points, monthly_cap, active_from | 지급 기준(운영진 설정) |
| feedbacks | member_id, author_id, period, message, source(auto/staff) | 자동 메시지와 운영진 메시지 구분 |
| consents | member_id, type(privacy/public_story/photo), version, agreed, agreed_at, withdrawn_at | 동의·철회 이력 보존 |
| staff | auth_user_id, role(owner/manager/lab_leader) | 운영진 권한 |

## 보안 (RLS) 정책
- 모든 테이블 RLS 활성화.
- **1차**: 공개 정책 없음. 홈페이지 서버만 service_role 키로 접근하고, 운영진 화면은 서버에서 비밀번호 확인 후 데이터 제공.
- **2차**: `auth.uid()` 기반 정책 — 멤버는 `member_id = 본인` 행만 읽기, 운영진은 staff 테이블 역할에 따라 접근.

## 데이터 보관 원칙
- 과거 이력(신청, 상태, 포인트, 동의)은 삭제하지 않고 기록을 추가한다.
- 개인정보 보유 기간은 운영진이 확정한 뒤 파기 절차를 만든다 (미확정).
