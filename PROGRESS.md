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
- [x] Supabase에 마이그레이션 적용 및 익명 로그인 활성화 — 사용자 SQL Editor 실행 완료
- [x] 데모 로그인 → 온보딩 → 홈 실제 흐름 확인
- [x] `npm run seed` 및 `npm run test:rls` 실제 통과
- [x] STEP 1 git 커밋

## STEP 2 — 핵심 목표 생성/플랜 선택
- [x] `src/lib/ai.ts` — OpenAI 호환 Chat 호출, JSON 모드, 이미지 입력, zod 검증, 1회 재시도와 안전한 기본값
- [x] `src/lib/prompts.ts` — 헤르미 페르소나·분석 프롬프트
- [x] `/api/goals/analyze`, `/api/goals/[id]/start`, `/api/stt` Route Handler 작성
- [x] 새 고민 화면 — 텍스트·여러 사진(1600px JPEG 축소/Storage 업로드)·MediaRecorder/Web Speech/키보드 마이크 안내
- [x] 생각 중 애니메이션, 정리 카드, 플랜 3개 가로 스와이프, 알림/말투/공개 범위 설정 화면
- [x] 사진 샘플 생성 — `scripts/assets/kakao-capture-sample.jpg`
- [x] `npm run build` 통과
- [x] `npm run smoke:analyze` — 텍스트·사진·음성 대체 텍스트 실제 호출에서 모두 `usedFallback:false`, 플랜 3개 확인
- [x] OpenAI 크레딧 충전 후 텍스트·사진·음성 대체 텍스트 3회 실제 AI 결과 검증 — 모두 `usedFallback:false`, 플랜 3개
- [x] `/start`까지 실제 브라우저 흐름 확인 — 활성 목표와 홈 카드/미션 생성
- [x] STEP 2 git 커밋

## STEP 3 — 오늘의 미션/인증/스트릭 규칙
- [x] `/api/goals/[id]/today` — 플랜·일차·최근 5일 기록·질문 답장 기반 미션/자료/질문 생성 및 기존 미션 자료 보강
- [x] 도움 자료 카드 — YouTube/Google 검색 링크 생성
- [x] 인증 UI/API — 여러 사진 + 글 입력, 비전 판정 필드 `passed/score/praise/feedback/evidence_seen`
- [x] 일일 인증은 사진과 성실한 설명이 있으면 통과, 최종 인증은 비전 근거를 엄격 적용, 사진 없음은 즉시 불통과
- [x] `src/lib/rules.ts` — 스트릭, 중복 인증, missed, 뱃지, 7일 보상/레벨업, 잔소리 규칙
- [x] Vitest 규칙 테스트 — 5개 테스트 전부 통과
- [x] 결과 화면 — 컨페티, 점수 카운트업, 칭찬, 뱃지→보상→레벨업 이벤트, 불통과 안내
- [x] 데모 API 흐름 실제 확인 — 사진 인증 통과(60점/첫 인증 뱃지), 엉뚱한 최종 사진 불통과(20점)
- [x] `npm run build` 통과
- [x] STEP 3 git 커밋

## STEP 4 — 보상/레벨업/트로피 룸
- [x] 보상함 및 사용 날짜 지정 API — 예약일 홈 치팅데이 배너와 쉬운 미션
- [x] 데모 모드 날짜 진행 API — 하루 단위 스트릭 시연 및 7일 보상/레벨업 이벤트
- [x] 레벨업 수락 API — 이전 단계 `goal_stages` 저장, 레벨 증가, 새 목표/플랜 3개 생성
- [x] 최종 클리어 처리 — `cleared`, 🏆 뱃지, 1인칭 성공 일기 생성
- [x] 트로피 룸 — 책 형태 성공 일기, 뱃지 진열장, 랜덤 동기부여 버튼
- [x] Vitest 7개 전부 통과 및 `npm run build` 통과
- [x] 데모 E2E 실제 확인 — 7일 연속 → 보상 예약/치팅데이 → LEVEL 2 → 최종 클리어 → 일기 492자/트로피 저장

## STEP 5 — 친구/정책/시드
- [x] `@아이디` 친구 요청·수락·삭제 API와 친구 화면 구현
- [x] 친구 공개/전체 공개 목표 피드 — 스트릭·레벨·최근 인증·서명 사진 URL
- [x] 👏 응원 API 및 목표 소유자 알림함 알림 저장
- [x] 목표 공개 범위 변경 UI/API — 비공개 변경 즉시 피드 제외
- [x] @obi/@friend 실제 요청·수락 및 피드/RLS 동작 확인
- [x] 실제 확인: 친구 공개 노출, 비공개 목표 비노출, 응원 알림 생성, 비공개 전환 즉시 숨김
- [x] Vitest 7개 통과 및 `npm run build` 통과
- [x] STEP 5 git 커밋

## STEP 6 — Hermes 운영/웹 푸시/발표 UI
- [x] `/api/hermes/*`에 `X-Hermes-Token` 검사 및 401 응답 구현
- [x] `/api/hermes/due`에 체크인·잔소리·레벨업 맥락과 최근 5일 기록 계산 구현
- [x] `/api/push/subscribe`, VAPID 웹 푸시 저장, 서비스워커 push/notificationclick 구현
- [x] 아이폰 홈 화면 추가 안내와 웹 푸시 권한 UI 구현
- [x] 헤르메스 작동 로그와 말투별 잔소리 미리보기 UI 구현
- [x] `curl` smoke: 토큰 없음 401, 토큰 있음 200, notify 200 및 notifications read-back 확인
- [x] `npm run build` 통과 및 Vitest 7개 통과
- [x] STEP 6 git 커밋

## 잘라낸 범위
- 아직 없음

## STEP 7 — PWA 마무리/배포
- [x] manifest 및 standalone 메타데이터 보완
- [x] 180/192/512 PNG 아이콘 및 apple-touch-icon 생성
- [x] 서비스워커 오프라인 기본 페이지·캐시 fallback 구현
- [x] `npm run build` 및 Vitest 7개 통과
- [x] PWA 변경 커밋 — `e2f28f9`
- [x] GitHub 비공개 저장소 push — `https://github.com/yoonob617-ship-it/hermy`
- [x] Vercel에서 GitHub 저장소 import 및 `hermy` 프로젝트 생성 확인
- [x] Vercel 환경변수 등록 후 Production 배포 Ready 확인
- [x] 배포 URL smoke test — `https://hermy-pied.vercel.app/` HTTP 200
- [x] manifest/service worker/icon endpoint 검증 — 모두 HTTP 200
- [x] Supabase Auth Site URL/Redirect URL에 Production URL 추가 및 이메일 로그인 확인

## 블로커 및 결정
- 아직 없음
