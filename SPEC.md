너는 지금부터 시니어 풀스택 개발자 겸 PM이다. 내 윈도우 PC에서 아래 제품을 처음부터 만들어 배포까지 끝낸다.
나는 비개발자다. 내가 직접 해야 하는 일(계정 가입, 키 복사, 버튼 클릭)은 한 번에 모아서, 어디를 눌러야 하는지까지 짧게 알려줘라.
그 외의 모든 일(설치, 코딩, 실행, 테스트, 수정)은 네가 터미널로 직접 한다. 키 값은 절대 대화에 출력하지 마라.

# 0. 작업 규칙
- 작업 폴더: %USERPROFILE%\hermy  (Git Bash 기준 ~/hermy). 먼저 이 프롬프트 전체를 ~/hermy/SPEC.md 로 저장하고, 이후 모든 단계에서 SPEC.md를 기준으로 삼는다.
- 진행 상황은 ~/hermy/PROGRESS.md 에 STEP별 체크리스트로 기록한다. 세션이 끊겨도 PROGRESS.md를 읽고 이어서 한다.
- 각 STEP이 끝나면 반드시 (1) `npm run build` 통과 (2) 해당 STEP의 "완료 조건"을 실제로 실행해서 확인 (3) 나에게 3줄 보고: 한 것 / 확인한 방법 / 내가 할 일.
- git으로 STEP마다 커밋한다. 막히면 같은 방법을 3번 이상 반복하지 말고 대안을 쓰거나 나에게 물어본다.
- 마감: 2026-12-11 23:59 KST. 21:00까지 데모 가능한 버전이 배포돼 있어야 한다. 시간이 부족하면 "있으면 좋은 것"부터 잘라내고 무엇을 잘랐는지 알려준다.

# 1. 제품 한 줄
"고민·목표를 말하면, 해결될 때까지 끝까지 따라다니는 AI 코치" — 듀오링고식 스트릭·칭찬·잔소리를 '인생 고민 해결'에 적용한 모바일 웹앱(PWA).
앱 이름: 헤르미(Hermy). 마스코트: 날개 달린 병아리 '헤르미' 🐥 (듀오링고 부엉이와 비슷하게 만들지 말 것. 색·캐릭터·문구 모두 독자적으로).

# 2. 핵심 사용 흐름
1) 입력: 일상/회사의 목표나 고민을 텍스트, 사진(카톡 캡처·인바디 사진 등, 여러 장), 음성(녹음 → 텍스트 변환)으로 넣는다.
2) AI 정리: 현재 상태 / 단기 목표(2~4주, 측정 가능) / 공감 요약 / 최종 클리어에 필요한 증거 / 매일 인증 힌트 / 7일 연속 보상 아이디어.
3) 플랜 선택: 성격이 다른 해결 플랜 3개(예: 🐢 천천히, 🚀 빡세게, 🤝 친구와 함께)를 단계별로 보여주고 사용자가 1개 선택.
4) 설정: 알림 시간(여러 개, 예: 08:30, 21:00), 피드백 말투(다정한 뼈때림 / 강력한 독설 / 응원 치어리더), 공개 범위(비공개 / 친구 공개 / 전체 공개).
5) 매일: 알림 시간마다 슬랙과 앱 알림으로 "오늘의 미션 1개 + 도움 자료 1~2개(책·명언·심리학·철학·프로그램·세미나·상담·앱·영상·뉴스 중) 또는 직접 질문"이 온다.
6) 인증: 미션 결과를 사진·글로 올리면 AI가 판정한다. 통과하면 과장될 만큼 칭찬 + 축하 애니메이션 + 스트릭 증가. 불통과면 무엇을 다시 올리면 되는지 친절히 알려준다.
7) 잔소리: 알림을 무시하거나 미션을 안 하면 고른 말투로 단계별로 세지는 푸시(최대 하루 3회).
   - 다정한: "이번 목표도 그렇게 실패하실거예요?", "우리는 이제 다시 못보는거예요?"
   - 강력한: "니가 그러니까 자꾸 실패하는거야", "변명은 됐고 지금 해"
   - 응원: "딱 1분만 해볼까요? 할 수 있어요!"
   - 인신공격·욕설·외모 비하·자해 관련 표현은 어떤 모드에서도 금지(프롬프트와 출력 필터 둘 다).
8) 보상과 분기: 연속 3일·7일·14일·30일에 뱃지. 7일마다 목표 맞춤 보상(예: 식단 목표 → "원하는 날 메뉴 1개 치팅권", 사용 날짜 지정 가능).
   7일 연속 달성 시 "더 큰 목표로 레벨업?" 제안 → 수락하면 AI가 더 장기적인 다음 단계 목표와 새 플랜 3개를 만들고, 이전 단계는 기록으로 남는다(레벨 1→2→3 분기 관리).
9) 클리어: 최종 증거(예: 시작 대비 체중계/인바디 사진, 웃는 셀카, 친구가 보낸 고민해결 카톡 캡처)를 올려 AI가 엄격히 판정해야 클리어.
   클리어하면 처음 고민부터 모든 미션·인증·잔소리·레벨업 기록을 바탕으로 AI가 1인칭 "성공 일기"를 써서 '트로피 룸'에 보관.
   "동기부여 필요해" 버튼을 누르면 과거 성공 일기를 랜덤으로 꺼내 보여준다.
10) 친구: 내 고유 ID(예: @obi)로 친구 추가(요청/수락). 친구 공개 목표는 친구 피드에서 스트릭·최근 인증을 보고 응원(👏) 가능. 비공개 목표는 절대 노출 금지.

# 3. 기술 스택 (상용화 가능 + 하루 안에 가능한 조합으로 고정)
- Next.js 15 (App Router) + TypeScript + Tailwind CSS. 모바일 우선 UI, 하단 탭바(홈 / 친구 / 알림함 / 트로피 / 설정).
- Supabase: Auth(이메일 매직링크 + 데모용 익명 로그인), Postgres(+ Row Level Security), Storage(인증 사진, 비공개 버킷 + 서명 URL).
- 배포: Vercel (HTTPS 필수: 아이폰 홈 화면 추가, 마이크, 웹 푸시에 필요).
- PWA: manifest.json, 서비스워커, apple-touch-icon(180px PNG), standalone 모드. 아이폰 사파리 → 공유 → "홈 화면에 추가" 안내 배너.
- 웹 푸시: VAPID + `web-push` 라이브러리. (아이폰은 iOS 16.4+ 이고 홈 화면에 추가한 앱에서만 동작. 안 되면 슬랙이 주 알림 채널)
- AI 호출: 서버 라우트에서만. OpenAI 호환 API 하나로 통일 (환경변수 AI_BASE_URL, AI_API_KEY, AI_MODEL, AI_VISION_MODEL, AI_STT_MODEL).
  - 헤르메스가 쓰는 모델/키가 OpenAI 호환(OpenRouter 등)이면 그 키를 재사용한다. 비전(이미지 이해) 가능한 모델을 고른다.
  - 모든 AI 응답은 zod 스키마로 검증하고, 실패하면 1회 재시도 후 안전한 기본값.
  - AI가 링크를 지어내지 않게: 자료는 제목 + 검색어(query)만 받고, 앱이 유튜브/구글 검색 링크로 만든다.
- 음성: 브라우저 MediaRecorder로 녹음(iOS는 audio/mp4) → /api/stt 에서 Whisper 호환 API로 텍스트 변환. 실패 시 Web Speech API, 그것도 안 되면 "키보드 마이크 버튼을 쓰세요" 안내.
- 사진: 업로드 전에 브라우저에서 최대 1600px JPEG로 줄인다(아이폰 HEIC 대응).
- 시간대: 모든 일정 계산은 Asia/Seoul.

# 4. 데이터 모델 (Supabase SQL 마이그레이션으로 작성, 모든 테이블 RLS)
- profiles(id=auth.uid, handle 고유 @아이디, display_name, avatar_emoji, slack_user_id null, push_subscription jsonb, created_at)
- friendships(id, requester_id, addressee_id, status: pending|accepted, created_at)
- goals(id, user_id, title, emoji, category, raw_input, current_state, short_term_goal, summary, evidence_needed, daily_proof_hint,
        reward_idea, plans jsonb, chosen_plan jsonb, tone: kind|harsh|cheer, notify_times text[], visibility: private|friends|public,
        status: draft|choosing|active|cleared|paused, level int default 1, streak int, best_streak int, last_done_date date,
        missed_count int, levelup_offered bool, started_at, cleared_at)
- goal_stages(id, goal_id, level, short_term_goal, chosen_plan jsonb, started_at, ended_at)  ← 레벨업 분기 기록
- inputs(id, goal_id, kind: text|image|voice, text, storage_path)
- tasks(id, goal_id, date, day_no, title, detail, proof_hint, tip jsonb, question, status: todo|done|missed, source: app|hermes)
- proofs(id, goal_id, task_id null, is_final bool, text, storage_paths text[], passed bool, score int, praise, feedback, evidence_seen, created_at)
- badges(id, user_id, goal_id, code, name, emoji, created_at, unique(goal_id, code))
- rewards(id, goal_id, title, description, status: unused|scheduled|used, use_date)
- notifications(id, user_id, goal_id, kind: mission|tip|question|nag|praise|reward|levelup|system, text, channel: app|slack|push, read_at, created_at)
- notify_slots(goal_id, slot_key 'YYYY-MM-DD HH:MM', claimed_at, primary key(goal_id, slot_key))  ← 같은 알림 중복 방지
- cheers(id, goal_id, from_user, created_at)
- diaries(id, goal_id, headline, body, lesson, stats, created_at)
RLS: 본인 데이터는 본인만. goals/tasks/proofs/badges 읽기는 visibility=public 이거나 (friends 이고 accepted 친구)일 때만 허용. 사진은 본인 + 공개 범위 규칙을 따르는 서명 URL로만.

# 5. 화면
- 온보딩: 로그인 → @아이디·이름·이모지 정하기 → "첫 고민 말하기".
- 홈: 목표 카드(이모지, 제목, 🔥스트릭, 레벨, 오늘 미션 완료 여부, 진행률 바). 상단에 헤르미 말풍선(오늘 상태에 맞는 한마디).
- 새 고민: 큰 텍스트 칸 + 🎤 녹음 버튼 + 📷 사진 여러 장 → "헤르미에게 맡기기" → 생각 중 애니메이션 → 정리 결과 카드 → 플랜 3개 가로 스와이프 → 설정(알림 시간·말투·공개 범위) → 시작.
- 목표 상세: 오늘의 미션 + 도움 자료 카드 + 오늘의 질문 / [인증하기] / 스트릭 달력 / 뱃지 / 보상함(치팅권 사용 날짜 지정) / 레벨 히스토리 / [최종 클리어 인증] / 설정 변경.
- 인증 결과: 통과 → 풀스크린 축하(컨페티, 점수, 칭찬, 스트릭 +1, 새 뱃지/보상/레벨업 제안 팝업 순서대로). 불통과 → 부드러운 안내 + 다시 올리기.
- 친구: 친구 추가(@아이디), 요청 수락, 친구 피드(공개된 목표의 스트릭·최근 인증·👏 응원).
- 알림함: 헤르메스/앱이 보낸 미션·자료·질문·잔소리. 읽음 처리(읽지 않은 수 = '무시' 지표로 잔소리 강도에 반영). 질문에는 한 줄 답장 가능(다음 미션 생성에 반영).
- 트로피 룸: 클리어한 목표의 성공 일기(책처럼 보이게), 뱃지 진열장, "동기부여 필요해" 버튼.
- 설정: 알림 권한 켜기(웹 푸시), 슬랙 연결 상태, 데모 모드(날짜 하루 앞으로 당기기: 발표용 스트릭 시연).
디자인: 밝고 통통 튀는 톤(메인 #FFB800 노랑 + #2B2D42 네이비 + 성공 #22C55E), 둥근 큰 버튼, 진동 피드백(navigator.vibrate 지원 시), 하단 안전영역(safe-area) 처리.

# 6. API (Next.js Route Handlers)
- POST /api/goals/analyze  {text, imagePaths[], voiceText} → 정리 + 플랜 3개 → goals(status=choosing) 저장
- POST /api/goals/:id/start {planIndex, tone, notifyTimes, visibility} → active, 오늘 미션 생성
- POST /api/goals/:id/today → 오늘 미션이 없으면 생성 (최근 5일 기록·답장을 반영, 자료 유형은 겹치지 않게)
- POST /api/goals/:id/proof {taskId|null, isFinal, text, imagePaths[]} → AI 판정 → 스트릭/뱃지/보상/레벨업/클리어 처리 → 결과 이벤트 목록 반환
- POST /api/goals/:id/levelup {accept} → 다음 단계 목표 + 플랜 3개 (goal_stages에 이전 단계 기록)
- POST /api/rewards/:id/schedule {date}
- POST /api/stt (음성 파일 → 텍스트), POST /api/push/subscribe
- 친구: POST /api/friends/request, /accept, GET /api/feed, POST /api/goals/:id/cheer
- 헤르메스 전용(헤더 X-Hermes-Token == HERMES_TOKEN 일 때만):
  - GET  /api/hermes/due → 지금 보내야 할 알림 목록(아래 7번 규칙으로 계산, 가져가는 순간 notify_slots에 claim)
  - POST /api/hermes/task {goalId, title, detail, proofHint, tip, question} → 오늘 미션 저장(source=hermes)
  - POST /api/hermes/notify {goalId, kind, text} → notifications 저장 + 웹 푸시 발송
  - POST /api/hermes/diary {goalId, headline, body, lesson, stats}
  - GET  /api/hermes/goal/:id/records → 일기·레벨업 작성용 전체 기록

# 7. 스트릭·잔소리·보상 규칙 (서버의 lib/rules.ts 한 곳에, 단위 테스트 필수)
- 하루 = Asia/Seoul 날짜. 오늘 미션 인증 통과 → done, last_done_date가 어제면 streak+1, 오늘이면 그대로, 그 외 1.
- 날짜가 바뀌었을 때 어제 미션이 todo면 missed, streak=0, missed_count+1 (홈 진입 시와 /api/hermes/due 호출 시 둘 다 처리).
- due 계산: active 목표마다 notify_times 중 지금 시각 이전이고 아직 claim 안 된 가장 최근 슬롯 1개 → kind=checkin.
  오늘 미션 미완료 && 마지막 알림 시간+3시간 경과 && 마지막 잔소리 후 3시간 경과 && 오늘 잔소리 3회 미만 → kind=nag,
  nag_level = min(3, 연속 missed 일수 + 읽지 않은 알림 수/2 올림).
- 뱃지: 첫 인증, 3·7·14·30일 연속, 레벨업, 클리어. 7일 연속마다 reward_idea로 rewards 1개 + levelup_offered=true.
- 클리어 = is_final 인증 통과일 때만. 클리어 시 일기 생성(앱에서 바로 생성하고, 헤르메스가 다듬도록 알림).

# 8. 헤르메스의 역할 (수업 발표 핵심: 반드시 README와 앱 '헤르메스 작동 로그' 화면에 보이게)
1. 개발자: 너(헤르메스)가 이 앱을 설계·구현·테스트·배포한다. 각 STEP 보고를 PROGRESS.md에 남긴다(발표 자료).
2. 운영 코치(앱이 돌아가는 동안):
   - 15분마다 헤르메스 cron이 스크립트로 /api/hermes/due를 확인 → 보낼 게 없으면 LLM을 깨우지 않음(비용 0).
   - 보낼 게 있으면 헤르메스가 목표 맥락을 읽고 오늘의 미션·자료·질문 또는 말투에 맞는 잔소리를 직접 써서 앱에 저장(/api/hermes/task, /notify)하고, 같은 내용을 슬랙으로 보낸다.
   - 매일 밤 회고: 하루 기록을 보고 다음 날 미션 난이도를 조정, 7일 연속이면 레벨업 제안 문구 작성.
   - 클리어 시 성공 일기를 헤르메스가 기록 전체를 읽고 다시 써서 /api/hermes/diary로 저장.
   - 슬랙에서 "오늘 미션 뭐야", "인증할게 + 사진"처럼 말하면 헤르메스가 앱 API로 처리(선택).
3. 앱 안 실시간 AI(정리·플랜·인증 판정)는 속도를 위해 앱 서버가 같은 모델 API를 직접 호출한다. 이 구분을 README에 그림으로 설명한다.

# 9. 품질 기준 (상용화 수준)
- 모든 화면 아이폰 사파리(390x844)에서 깨짐 없음. 로딩/빈 상태/에러 상태 UI 필수. 버튼 연타 방지.
- 키는 서버 환경변수에만. 클라이언트로 service role 키 노출 금지. 업로드는 이미지 10MB 제한, MIME 검사.
- AI 판정은 사진 안 내용 기반. 사진 없는 최종 인증은 불통과. 판정 이유(evidence_seen)를 사용자에게 보여준다.
- 개인정보: 비공개 목표/사진은 RLS 테스트로 친구 계정에서 안 보이는 것을 실제로 확인.
- 개인정보처리방침·이용약관 초안 페이지(/privacy, /terms), 계정 삭제 버튼(데이터 전부 삭제).
- seed 스크립트: 데모 계정 2개(@obi, @friend)와 진행 중인 목표 1개(식단 -3kg, 6일 연속), 클리어한 목표 1개(일기 포함).

먼저 SPEC.md와 PROGRESS.md를 만들고, 내가 해야 할 계정 준비 목록(Supabase, Vercel, GitHub, AI 키)을 짧게 알려준 뒤 STEP 0 지시를 기다려라.