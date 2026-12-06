# 운영자용 설정 안내서 (개발 지식 없이 따라 하기)

> 전체 순서: **① Supabase(데이터 저장소) → ② Vercel(인터넷에 올리기) → ③ 운영진 비밀번호 → ④ 테스트 → ⑤ 실제 접수 시작 → ⑥ misasi.kr 연결**
> 예상 소요 시간: 약 40분 (⑥ 도메인 연결은 반영까지 최대 하루)

---

## ① Supabase 만들기 (신청서가 저장될 곳)

1. https://supabase.com 접속 → **Start your project** → GitHub 계정으로 로그인
2. **New project** 클릭
   - Name: `misasi-2027`
   - Database Password: [Generate a password] 누르고 **메모장에 따로 보관**
   - Region: **Northeast Asia (Seoul)**
   - 요금제: 처음에는 Free로 시작 가능 (실제 접수 전 요금제 재확인 — PRD.md 13장)
3. 프로젝트가 만들어지면(1~2분) 왼쪽 메뉴 **SQL Editor** → **New query**
4. 이 폴더의 `supabase/migrations/0001_phase1_membership.sql` 파일 내용을 **전부 복사해 붙여넣고** 오른쪽 아래 **Run**
   - "Success. No rows returned" 가 나오면 성공
5. 왼쪽 아래 ⚙️ **Project Settings → API** (또는 Data API / API Keys) 에서 두 값을 복사해 둡니다.
   - **Project URL** → `SUPABASE_URL`
   - **service_role** 키 (secret, "Reveal" 눌러서 보기) → `SUPABASE_SERVICE_ROLE_KEY`

> ⚠️ **service_role 키는 집 열쇠와 같습니다.** 카톡·메일·노션 등 어디에도 붙여넣지 말고, 아래 Vercel 설정 화면에만 입력하세요.
> 화면 이름이 조금 다를 수 있어요. Supabase 화면이 바뀌어 찾기 어려우면 "service_role key 어디 있어?"라고 물어봐 주세요.

---

## ② Vercel에 올리기 (홈페이지 미리보기 주소 만들기)

1. https://vercel.com 접속 → **Sign Up** → **Continue with GitHub** (giant4am 계정)
2. **Add New… → Project** → 저장소 목록에서 `giant4am` 옆 **Import**
3. 설정 화면에서:
   - **Root Directory**: [Edit] 눌러서 `misasi-2027` 선택 ← 꼭 해주세요
   - Framework Preset: Next.js (자동 선택)
4. **Environment Variables** 펼치고 아래 4개를 한 줄씩 추가

   | Name | Value |
   |---|---|
   | `ADMIN_PASSWORD` | 운영진 비밀번호 (③ 참고) |
   | `SUPABASE_URL` | ①-5에서 복사한 Project URL |
   | `SUPABASE_SERVICE_ROLE_KEY` | ①-5에서 복사한 service_role 키 |
   | `LIVE_MODE` | **비워두기** (테스트 모드) |

5. **Deploy** → 1~2분 뒤 `https://misasi-2027-xxxx.vercel.app` 같은 주소가 생깁니다. 이 주소가 **미리보기 주소**예요.

> 💡 지금 개발 브랜치(`ccr-592bde26-l1q8tz`)에 코드가 있어요. Vercel은 기본 브랜치(main)를 배포하므로,
> ① 이 브랜치를 main에 합치거나(Pull Request 요청 시 도와드려요) ② Vercel 프로젝트 Settings → Git → Production Branch 를 이 브랜치로 바꾸면 됩니다.
>
> 💰 Vercel 무료(Hobby) 요금제는 **비상업적 용도**로 제한돼 있어요. 회비를 받는 운영이라면 Pro 요금제가 필요한지 꼭 확인해 주세요.

---

## ③ 운영진 비밀번호 정하기

- 12자 이상, 영문+숫자+기호 섞기 (예시를 그대로 쓰지 마세요)
- Vercel → 프로젝트 → **Settings → Environment Variables** → `ADMIN_PASSWORD` 값 입력/수정
- 값을 바꾼 뒤에는 **Deployments → 최신 배포 ⋯ → Redeploy** 를 눌러야 반영돼요
- 운영진 화면: `미리보기주소/admin` (홈페이지 맨 아래 '운영진' 링크)

---

## ④ 테스트하기 (실제 개인정보 입력 금지)

1. 휴대폰으로 미리보기 주소 접속 → 상단에 노란 **"테스트 중인 화면"** 배너 확인
2. 진단 → 신청을 끝까지 해보기 (이름 '테스트1', 번호 010-0000-0001 처럼 가짜 정보로)
3. 같은 번호로 한 번 더 신청 → "이미 접수되어 있어요" 안내가 나오는지 확인
4. `/admin` 로그인 → 신청서가 보이는지, 상태 변경·메모 저장이 되는지 확인
5. **CSV 내려받기** → 엑셀에서 한글이 잘 보이는지 확인
6. 카카오톡 '나와의 채팅'에 주소를 보내서 카톡 안에서 열어 같은 테스트 반복
7. 운영진 화면 상단에 **"저장소: Supabase (실제 DB)"** 라고 나오는지 확인
   - "로컬 테스트 파일"로 나오면 Supabase 값이 빠진 것 → ②-4 다시 확인

---

## ⑤ 실제 접수 시작하기 (체크리스트 통과 후)

1. 개인정보 보유 기간·처리방침 확정 (`src/app/privacy/page.tsx` 수정 요청)
2. `/admin` → **⚙️ 모집 설정** 에서 모집 기간·회비·결제 방법·신청 후 절차·개인정보 보유 기간·문의처 입력
3. Supabase → **Table Editor → applications** 에서 테스트 신청 행 삭제 (`is_test = true`)
4. Vercel 환경변수 `LIVE_MODE` = `true` 입력 → **Redeploy**
5. `/admin` → 모집 상태 **'모집 중'** 선택 → 저장
6. 노란 테스트 배너가 사라졌는지 확인

---

## ⑥ misasi.kr 연결 (가비아) — 배포 주소 확인 후 진행

1. Vercel → 프로젝트 → **Settings → Domains** → `misasi.kr` 입력 → Add (`www.misasi.kr` 도 함께 추가 권장)
2. Vercel이 보여주는 **DNS 값(A 레코드 / CNAME 값)을 그대로** 메모합니다.
   - ⚠️ 값은 프로젝트마다 다를 수 있으니 **반드시 Vercel 화면에 나온 값**을 사용하세요.
3. 가비아(https://www.gabia.com) 로그인 → **My가비아 → 도메인 → misasi.kr → DNS 정보 → 도메인 연결/DNS 설정**
4. **레코드 수정**에서 Vercel이 알려준 대로 입력
   - 타입 `A`, 호스트 `@`, 값: Vercel이 준 IP
   - 타입 `CNAME`, 호스트 `www`, 값: Vercel이 준 주소
   - 기존에 같은 호스트(@, www)로 다른 A/CNAME 레코드가 있으면 정리 (기존 메일 등 다른 서비스를 쓰고 있다면 바꾸기 전에 알려주세요)
5. 저장 후 10분~최대 48시간 뒤 Vercel Domains 화면에 ✅ Valid 가 뜨면 완료 (https 자동 적용)

---

## 내 컴퓨터에서 직접 실행해보기 (선택)

```bash
cd misasi-2027
npm install
cp .env.example .env.local   # 메모장으로 열어 ADMIN_PASSWORD 만 채워도 됨
npm run dev                  # http://localhost:3000
```
Supabase 값을 비워두면 신청서가 `misasi-2027/.data/store.json` 파일에 저장됩니다(테스트 전용, GitHub에 올라가지 않음).

## 자주 묻는 질문
- **운영진 화면에서 "운영진 화면 설정이 필요해요"가 떠요** → `ADMIN_PASSWORD` 미설정. ③ 참고 후 Redeploy
- **신청 시 "저장소가 아직 설정되지 않았어요"** → Vercel에 Supabase 값이 없음. ②-4 확인
- **비밀번호를 잊었어요** → Vercel 환경변수에서 새로 입력 후 Redeploy
