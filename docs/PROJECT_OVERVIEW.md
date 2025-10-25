# Nostum Admin - 프로젝트 개요

> **작성일:** 2025-10-13  
> **버전:** 1.0  
> **상태:** 개발 중 (Week 2 Day 2-3 완료)

---

## 📋 목차
1. [프로젝트 소개](#프로젝트-소개)
2. [기술 스택](#기술-스택)
3. [프로젝트 구조](#프로젝트-구조)
4. [개발 현황](#개발-현황)
5. [다음 단계](#다음-단계)

---

## 1. 프로젝트 소개

### 1.1 목적
Nostum 향수 앱의 관리자가 효율적으로 콘텐츠를 관리하고, 사용자를 관리하며, 통계를 확인할 수 있는 웹 기반 관리 도구

### 1.2 주요 목표
- 🎯 **개발 효율**: Supabase 직접 접근 대신 편리한 UI
- 🎯 **운영 효율**: 게시글, 댓글, 신고 빠르게 처리
- 🎯 **데이터 관리**: 향수 DB, 사용자 관리
- 🎯 **통계 분석**: 앱 사용 현황 파악
- 🎯 **테스트 지원**: 개발 중 빠른 테스트 데이터 생성

### 1.3 접근 방식
- **URL**: `http://localhost:3000` (개발), 별도 도메인 (배포)
- **인증**: 구글 OAuth + 관리자 권한 필수 (`role = 'admin'`)
- **플랫폼**: 웹 전용 (PC에서 관리)

---

## 2. 기술 스택

### 2.1 프레임워크 & 언어
- **Next.js 15.5.4** (App Router)
- **TypeScript 5**
- **React 19.1.0**

### 2.2 스타일링
- **Tailwind CSS 4**
- **Shadcn/ui** (컴포넌트 라이브러리)
- **Lucide React** (아이콘)
- **Class Variance Authority** (조건부 스타일)

### 2.3 데이터 & 인증
- **Supabase** (PostgreSQL, Auth, Storage)
  - `@supabase/supabase-js 2.75.0`
  - `@supabase/ssr 0.7.0`
- **Google OAuth** (인증 방식)

### 2.4 UI 컴포넌트 & 라이브러리
- **TanStack Table** (고급 테이블)
- **TanStack Query** (데이터 페칭)
- **Recharts** (차트)
- **React Hook Form** (폼 관리)
- **Zod** (스키마 검증)

### 2.5 개발 도구
- **ESLint** (코드 린팅)
- **Turbopack** (빠른 빌드)

---

## 3. 프로젝트 구조

```
nostum-admin/
├── src/
│   ├── app/
│   │   ├── (auth)/              # 인증 관련 페이지
│   │   │   ├── layout.tsx       # 인증 레이아웃
│   │   │   └── login/
│   │   │       └── page.tsx     # 구글 로그인 페이지
│   │   ├── (admin)/             # 관리자 페이지 (보호됨)
│   │   │   ├── layout.tsx       # 관리자 레이아웃 + 사이드바
│   │   │   ├── dashboard/       # 대시보드
│   │   │   ├── users/           # 사용자 관리 (예정)
│   │   │   ├── posts/           # 게시글 관리 (예정)
│   │   │   ├── comments/        # 댓글 관리 (예정)
│   │   │   ├── perfumes/        # 향수 관리 (예정)
│   │   │   ├── brands/          # 브랜드 관리 (예정)
│   │   │   └── tools/           # 도구 (예정)
│   │   ├── auth/
│   │   │   └── callback/        # OAuth 콜백
│   │   │       └── route.ts
│   │   ├── layout.tsx           # 루트 레이아웃
│   │   └── page.tsx             # 홈 (→ /login 리다이렉트)
│   ├── components/
│   │   ├── ui/                  # Shadcn/ui 컴포넌트
│   │   └── sidebar.tsx          # 사이드바 네비게이션
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts        # 브라우저용 클라이언트
│   │   │   └── server.ts        # 서버용 클라이언트
│   │   ├── types/
│   │   │   └── database.ts      # DB 타입 정의
│   │   └── utils.ts             # 유틸리티 함수
│   ├── hooks/                   # 커스텀 훅 (예정)
│   └── middleware.ts            # 인증 미들웨어
├── docs/                        # 문서
│   ├── PROJECT_OVERVIEW.md      # 이 문서
│   ├── DEVELOPMENT_ROADMAP.md   # 개발 로드맵 (예정)
│   ├── features/                # 기능 명세
│   └── patterns/                # 개발 패턴
├── .env.local                   # 환경 변수
├── README.md                    # 설치 및 실행 가이드
└── package.json
```

---

## 4. 개발 현황

### ✅ 완료된 기능 (Week 2 Day 2-3)

#### 4.1 인증 시스템
- ✅ 구글 OAuth 로그인
- ✅ 관리자 권한 체크 (`role = 'admin'`)
- ✅ 보호된 라우트 (Middleware)
- ✅ 자동 리다이렉트 (로그인 ↔ 대시보드)
- ✅ 에러 메시지 처리

#### 4.2 레이아웃
- ✅ 인증 레이아웃 (로그인 페이지)
- ✅ 관리자 레이아웃 (사이드바 + 메인 콘텐츠)
- ✅ 사이드바 네비게이션
  - 대시보드
  - 사용자 관리
  - 게시글 관리
  - 댓글 관리
  - 향수 관리
  - 브랜드 관리
  - 도구
  - 설정

#### 4.3 대시보드
- ✅ 주요 지표 카드 (사용자, 게시글, 댓글, 리뷰 수)
- ✅ 최근 가입 사용자 (5명)
- ✅ 최근 게시글 (5개)
- ✅ 실시간 데이터 로딩

#### 4.4 기술 인프라
- ✅ Supabase 클라이언트 설정 (브라우저/서버)
- ✅ 타입 정의 (Database Schema v2.0 기반)
- ✅ 환경 변수 설정
- ✅ Shadcn/ui 컴포넌트 통합
- ✅ Next.js 15 async API 대응

---

### 🚧 개발 예정 (Week 2 Day 4-5)

#### Day 4: 사용자 & 게시글 관리
- [ ] 사용자 관리 페이지 (TanStack Table)
- [ ] 사용자 검색/필터/정렬
- [ ] 사용자 권한 변경 (user ↔ admin)
- [ ] 게시글 관리 페이지
- [ ] 게시글 삭제 (소프트 삭제)
- [ ] 게시글 공지사항 고정
- [ ] 빠른 게시글 생성 (랜덤 데이터)

#### Day 5: 향수 & 도구
- [ ] 향수 관리 페이지
- [ ] 향수 추가/수정 폼
- [ ] 브랜드 관리
- [ ] 테스트 데이터 정리 도구
- [ ] 빠른 댓글 생성

---

## 5. 다음 단계

### 5.1 즉시 진행 (Week 2 Day 4)
1. **사용자 관리 페이지 구현**
   - TanStack Table 설정
   - 검색/필터/정렬 기능
   - 권한 변경 기능

2. **게시글 관리 페이지 구현**
   - 목록 조회
   - 삭제/고정 기능
   - 빠른 생성 기능

### 5.2 결정 필요 사항

#### ✅ **1. 테스트 데이터 생성 방식 (확정)**
**결정:** 프론트엔드에서 일괄 생성 (옵션 A)

**이유:**
- MVP에 적합한 간단한 방식
- Supabase의 일괄 INSERT 지원
- 속도 제한으로 안정성 확보

**구현 방식:**
```typescript
// 10개씩 배치로 생성 (Rate Limit 방지)
for (let i = 0; i < posts.length; i += 10) {
  const batch = posts.slice(i, i + 10)
  await supabase.from('community_posts').insert(batch)
  await new Promise(resolve => setTimeout(resolve, 1000)) // 1초 대기
}
```

**제한 사항:**
- 한 번에 최대 100개까지
- 1초에 10개씩 생성
- 진행 상태 표시

---

#### ✅ **2. 페이지네이션 방식 (확정)**
**결정:** Offset 기반 (LIMIT/OFFSET) 사용

**이유:** nostum_app의 PAGINATION_PATTERN.md와 동일하게 구현
- 페이지당 50개 (관리자용, 앱은 10개)
- Offset 기반 (`range(from, to)`)
- 페이지 번호 표시
- 블록 단위 이동 지원

**구현 방식:**
```typescript
const page = 1
const pageSize = 50
const from = (page - 1) * pageSize
const to = from + pageSize - 1

const { data, error, count } = await supabase
  .from('profiles')
  .select('*', { count: 'exact' })
  .range(from, to)
  .order('created_at', { ascending: false })
```

---

#### ✅ **3. 이미지 업로드 방식 (확정)**
**결정:** Supabase Storage 사용 (옵션 A)

**이유:** nostum_app의 IMAGE_UPLOAD_PATTERN.md와 동일한 방식 사용
- 통합된 이미지 관리
- 일관된 보안 정책
- 향후 앱과 동일한 버킷 공유 가능

**Storage 구조:**
```
images/
├── avatars/       # 프로필 이미지
├── posts/         # 게시글 이미지
├── reviews/       # 리뷰 이미지
├── comments/      # 댓글 이미지
└── perfumes/      # 향수 이미지 (관리자 전용)
```

**단, MVP에서는 URL 입력도 지원:**
- 향수 DB: 외부 URL 또는 Storage 업로드
- 빠른 데이터 입력 지원

---

#### 🤔 **4. 권한 관리 세분화**
**질문:** 관리자 권한을 세분화할까요?

**현재:** `role = 'admin'` (모든 권한)

**세분화 옵션:**
- `super_admin`: 모든 권한
- `content_admin`: 게시글/댓글만
- `user_admin`: 사용자 관리만
- `data_admin`: 향수 DB만

**추천:** 현재 방식 유지 (MVP), 나중에 필요하면 추가

---

#### 🤔 **5. 로그 기록**
**질문:** 관리자 액션을 로그로 기록할까요?

**기록 대상:**
- 게시글/댓글 삭제
- 사용자 권한 변경
- 향수 데이터 수정

**옵션 A: 로그 테이블 생성**
```sql
CREATE TABLE admin_logs (
  id UUID PRIMARY KEY,
  admin_id UUID REFERENCES profiles(id),
  action TEXT,
  target_type TEXT,
  target_id UUID,
  metadata JSONB,
  created_at TIMESTAMP
);
```

**옵션 B: 로그 없음 (MVP)**

**추천:** 옵션 B (MVP), Phase 2에서 추가

---

#### 🤔 **6. 통계 차트**
**질문:** 대시보드에 차트를 추가할까요?

**차트 종류:**
- 일별 가입자 수 (7일간)
- 일별 게시글 수 (7일간)
- 카테고리별 게시글 분포

**추천:** Phase 2에서 추가 (현재는 숫자만)

---

### 5.3 개발 우선순위

**Phase 1: MVP (Week 2)** ← 현재
- ✅ 인증 시스템
- ✅ 대시보드
- 🚧 사용자 관리
- 🚧 게시글 관리
- 🚧 향수 관리
- 🚧 테스트 도구

**Phase 2: 고급 기능 (Week 3-4)**
- 신고 처리
- 통계 차트
- 로그 조회
- 권한 세분화

**Phase 3: 자동화 (선택)**
- 자동 신고 처리
- 백업 자동화
- 통계 리포트

---

## 6. 참고 문서

- [README.md](../README.md) - 설치 및 실행 가이드
- [nostum_app/docs/features/ADMIN.md](../../nostum_app/docs/features/ADMIN.md) - 원본 기능 명세
- [nostum_app/docs/DATABASE_SCHEMA_FINAL.md](../../nostum_app/docs/DATABASE_SCHEMA_FINAL.md) - DB 스키마
- [nostum_app/docs/DEVELOPMENT_ROADMAP.md](../../nostum_app/docs/DEVELOPMENT_ROADMAP.md) - 전체 개발 로드맵

---

**이 문서는 프로젝트 진행에 따라 지속적으로 업데이트됩니다.**


