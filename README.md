# 마피아 게임 - Next.js + Supabase

온라인 마피아 게임을 Next.js와 Supabase로 구현한 프로젝트입니다.

## 기술 스택

- **프레임워크**: Next.js 14 (App Router)
- **데이터베이스**: Supabase (PostgreSQL + Realtime)
- **언어**: TypeScript
- **스타일링**: Tailwind CSS (간단한 인라인 스타일도 포함)

## 기능

- ✅ 실시간 게임 상태 동기화 (Supabase Realtime)
- ✅ 역할 배정 (마피아, 시민, 의사, 경찰)
- ✅ 밤 행동 (킬, 힐, 조사)
- ✅ 낮 토론 및 투표
- ✅ 타이머 기반 페이즈 전환
- ✅ 게임 승리 조건 처리

## 설정 방법

### 1. Supabase 프로젝트 생성

1. [Supabase](https://supabase.com)에서 새 프로젝트 생성
2. Project Settings > API에서 다음 정보 확인:
   - `Project URL`
   - `anon public` key
   - `service_role` key (서버 사이드 전용)

### 2. 데이터베이스 마이그레이션

Supabase 대시보드의 SQL Editor에서 `supabase/migrations/001_initial_schema.sql` 파일의 내용을 실행하세요.

### 3. 환경 변수 설정

`.env.local` 파일을 생성하고 다음 내용을 추가하세요:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
```

### 4. 패키지 설치 및 실행

```bash
npm install
npm run dev
```

브라우저에서 `http://localhost:3000` 접속

## 배포 (Vercel)

1. GitHub에 프로젝트 푸시
2. [Vercel](https://vercel.com)에서 프로젝트 import
3. 환경 변수 설정:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
4. Deploy!

## 게임 플로우

1. **로비**: 플레이어들이 모여 게임 시작 대기
2. **밤**: 마피아는 킬, 의사는 힐, 경찰은 조사
3. **밤 결과**: 누가 죽었는지 공개
4. **낮 (토론)**: 플레이어들이 토론
5. **투표**: 마피아로 의심되는 사람 투표
6. **낮 결과**: 추방된 사람 공개
7. 게임 종료 조건 달성 시까지 반복

## 프로젝트 구조

```
/mafia
├── app/                    # Next.js App Router
│   ├── api/               # API Routes
│   ├── room/[roomId]/     # 게임 방 페이지
│   └── page.tsx           # 홈 페이지
├── lib/
│   ├── supabase/          # Supabase 클라이언트
│   └── game/              # 게임 로직
├── hooks/
│   └── useRealtimeRoom.ts # Realtime 구독 훅
├── types/
│   └── game.ts            # 타입 정의
└── supabase/
    └── migrations/        # DB 마이그레이션
```

## 주의사항

- 현재는 간단한 사용자 ID 기반 인증 (실제 프로덕션에서는 Supabase Auth 사용 권장)
- 타이머는 클라이언트에서 관리하지만, 실제 게임 로직은 서버에서 처리
- Realtime은 Supabase의 PostgreSQL 변경사항을 실시간으로 구독하는 방식 사용


