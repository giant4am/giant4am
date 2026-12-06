# MISASI 2027 · 미사시 공식 홈페이지

미래를 사는 시간 — 40~60대 여성의 기록·실천·연결·성장 커뮤니티 (misasi.kr)

| 문서 | 내용 |
|---|---|
| [PRD.md](./PRD.md) | 전체 요구사항 |
| [DATA_SCHEMA.md](./DATA_SCHEMA.md) | 데이터 구조 |
| [DESIGN_GUIDE.md](./DESIGN_GUIDE.md) | 디자인 원칙 |
| [ROADMAP.md](./ROADMAP.md) | 단계별 실행 계획 |
| [SETUP_GUIDE.md](./SETUP_GUIDE.md) | **운영자용 설정 안내 (여기부터 읽어주세요)** |
| [docs/screenshots](./docs/screenshots) | 화면 미리보기 |

## 실행
```bash
npm install
cp .env.example .env.local
npm run dev
```

## 폴더 구조
```
src/app/            화면(페이지)과 API
  page.tsx          홈
  about/ labs/      소개, 5대 연구소
  diagnosis/        활동 성향 진단
  apply/            멤버십 신청 (+ complete 완료 화면)
  admin/            운영진 화면
  api/              신청 저장, 운영진 API, CSV
src/data/           연구소·진단 문항 (내용 수정은 여기서)
src/lib/            신청서 검증, 저장소(Supabase/로컬), 운영진 인증, 설정
supabase/migrations 데이터베이스 생성 SQL
```
