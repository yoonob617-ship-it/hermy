# Hermy 진행 상황

> 기준 문서: [SPEC.md](./SPEC.md)

## STEP 0 — 프로젝트 초기화
- [x] 완료 조건 정의 및 실행 확인
- [x] Node.js 20 이상, git, Python 확인 — Node 26.2.0 / git 2.56.1 / Python 3.14.9
- [x] Next.js 15 + TypeScript + Tailwind 기반 프로젝트 생성 — App Router, `src/` 사용
- [x] Supabase, zod, web-push, canvas-confetti, Vitest 의존성 설치
- [x] `.env.local.example` 작성 및 로컬 HERMES/VAPID 값 생성
- [x] 사용자가 입력한 OpenAI 설정 정규화 및 `/v1/models` 인증·모델 확인 — HTTP 200
- [x] 기본 실행 화면 확인 — `http://localhost:3000/` HTTP 200
- [x] `npm run build` 통과 — Next.js 15.5.29
- [x] STEP 0 git 커밋

## STEP 1 — 데이터베이스/Auth 기반
- [x] `supabase/migrations/001_init.sql` 작성 — 테이블, 인덱스, RLS, 비공개 `proofs` 버킷, profiles 자동 생성 트리거
- [x] 매직링크/익명 데모 로그인 UI와 첫 로그인 온보딩 UI 구현
- [x] 홈 대시보드의 프로필·목표 조회 UI 구현
- [x] `scripts/seed.ts` 데모 데이터 시드 스크립트 작성
- [x] `scripts/rls-test.ts` 친구 계정 비공개 목표 차단 검증 스크립트 작성
- [x] 로컬 화면 확인 — `http://localhost:3000/`에서 헤르미 로그인 화면 렌더링
- [x] `npm run build` 통과
- [ ] Supabase에 마이그레이션 적용 및 익명 로그인 활성화 — 사용자 SQL Editor 실행 필요
- [ ] 데모 로그인 → 온보딩 → 홈 실제 흐름 확인
- [ ] `npm run seed` 및 `npm run test:rls` 실제 통과
- [x] STEP 1 git 커밋
- **블로커:** Supabase CLI가 설치되어 있지 않았고, 로컬 DB도 없어 자동 적용할 수 없습니다. `npx supabase`는 설치 확인했지만 연결된 원격 프로젝트 인증이 없어 SQL Editor 적용이 필요합니다.

## STEP 2 — 핵심 목표 생성/플랜 선택
- [ ]

## STEP 3 — 오늘의 미션/인증/스트릭 규칙
- [ ]

## STEP 4 — PWA/알림/헤르메스 연동
- [ ]

## STEP 5 — 친구/트로피/정책/시드
- [ ]

## STEP 6 — 테스트/모바일 QA/배포
- [ ]

## 잘라낸 범위
- 아직 없음

## 블로커 및 결정
- 아직 없음
