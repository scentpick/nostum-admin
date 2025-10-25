# Nostum Admin Dashboard

Nostum 향수 앱의 관리자 대시보드입니다.

## 🚀 기술 스택

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: Shadcn/ui
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth (Google OAuth)
- **State Management**: React Hooks
- **Tables**: TanStack Table
- **Charts**: Recharts
- **Forms**: React Hook Form + Zod

## 📋 주요 기능

### ✅ 완료된 기능 (Week 2 Day 2-3)

- **인증 시스템**
  - 구글 OAuth 로그인
  - 관리자 권한 체크 (role-based)
  - 보호된 라우트 (Middleware)
  - 자동 리다이렉트

- **대시보드**
  - 전체 통계 (사용자, 게시글, 댓글, 리뷰)
  - 최근 가입 사용자 (5명)
  - 최근 게시글 (5개)

- **레이아웃**
  - 사이드바 네비게이션
  - 반응형 디자인

### 🚧 개발 예정 (Week 2 Day 4-5)

- 사용자 관리 (검색, 필터, 권한 변경)
- 게시글 관리 (삭제, 고정, 빠른 생성)
- 댓글 관리 (빠른 생성)
- 향수 관리 (CRUD)
- 브랜드 관리 (CRUD)
- 테스트 데이터 정리 도구

## 🔧 설치 및 실행

### 1. 의존성 설치

```bash
npm install
```

### 2. 환경 변수 설정

`.env.local` 파일을 생성하고 다음 내용을 입력:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 3. 개발 서버 실행

```bash
npm run dev
```

브라우저에서 `http://localhost:3000` 접속

## 🔐 관리자 계정 설정

### 1. Supabase에서 구글 로그인

먼저 일반 사용자로 앱에 로그인하여 `profiles` 테이블에 계정이 생성되도록 합니다.

### 2. 관리자 권한 부여

Supabase SQL Editor에서 다음 쿼리 실행:

```sql
UPDATE profiles 
SET role = 'admin' 
WHERE email = 'your-email@gmail.com';
```

### 3. 관리자 페이지 로그인

`http://localhost:3000/login`에서 구글 로그인을 하면 자동으로 대시보드로 이동합니다.

## 📁 프로젝트 구조

```
nostum-admin/
├── src/
│   ├── app/
│   │   ├── (auth)/          # 인증 관련 페이지
│   │   │   ├── layout.tsx
│   │   │   └── login/
│   │   │       └── page.tsx
│   │   ├── (admin)/         # 관리자 페이지
│   │   │   ├── layout.tsx
│   │   │   └── dashboard/
│   │   │       └── page.tsx
│   │   └── auth/
│   │       └── callback/    # OAuth 콜백
│   │           └── route.ts
│   ├── components/
│   │   ├── ui/              # Shadcn/ui 컴포넌트
│   │   └── sidebar.tsx      # 사이드바
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts    # 브라우저용 클라이언트
│   │   │   └── server.ts    # 서버용 클라이언트
│   │   ├── types/
│   │   │   └── database.ts  # DB 타입 정의
│   │   └── utils.ts
│   └── middleware.ts        # 인증 미들웨어
├── .env.local               # 환경 변수
└── package.json
```

## 🔒 보안

- **인증**: Supabase Auth (Google OAuth)
- **권한 체크**: Middleware에서 role 확인
- **보호된 라우트**: `/admin/*` 경로는 관리자만 접근 가능
- **자동 로그아웃**: 권한이 없는 경우 자동 로그아웃

## 🎨 UI/UX

- **디자인 시스템**: Shadcn/ui
- **컬러 스킴**: Neutral (회색 계열)
- **반응형**: 모바일, 태블릿, 데스크톱 지원
- **다크모드**: 지원 예정

## 📝 개발 규칙

1. **타입 안전성**: 모든 컴포넌트에 TypeScript 사용
2. **컴포넌트 재사용**: Shadcn/ui 컴포넌트 활용
3. **서버/클라이언트 분리**: 'use client' 명시적 사용
4. **에러 처리**: 사용자 친화적 에러 메시지
5. **로딩 상태**: 모든 비동기 작업에 로딩 표시

## 🐛 트러블슈팅

### 로그인 후 "관리자 권한이 필요합니다" 에러

→ Supabase에서 해당 계정의 `role`을 `'admin'`으로 변경

### 환경 변수 인식 안됨

→ `.env.local` 파일 확인 및 개발 서버 재시작

### 포트 3000이 이미 사용 중

→ `npm run dev -- -p 3001`로 다른 포트 사용

## 📚 참고 문서

- [Next.js Documentation](https://nextjs.org/docs)
- [Supabase Documentation](https://supabase.com/docs)
- [Shadcn/ui Documentation](https://ui.shadcn.com)
- [TanStack Table Documentation](https://tanstack.com/table)

## 👥 개발자

- **프로젝트**: Nostum
- **버전**: 0.1.0
- **라이선스**: Private
