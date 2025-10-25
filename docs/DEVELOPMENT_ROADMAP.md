# Nostum Admin - 개발 로드맵

> **작성일:** 2025-10-13  
> **버전:** 1.0  
> **기간:** Week 2 (5일)

---

## 📅 전체 일정

```
Week 2: 관리자 페이지 MVP
├── Day 1 (완료): DB 마이그레이션
├── Day 2 (완료): 프로젝트 셋업 & 인증
├── Day 3 (완료): 대시보드 & 레이아웃
├── Day 4 (진행 예정): 사용자 & 게시글 관리
└── Day 5 (진행 예정): 향수 관리 & 도구
```

---

## ✅ Day 1: DB 마이그레이션 (완료)

### 작업 내용
- [x] 새 테이블 생성 (user_favorites, perfume_calendar, etc.)
- [x] 기존 테이블 수정 (soft delete 컬럼 추가)
- [x] 인덱스 생성 (GIN + Trigram, B-Tree)
- [x] 스키마 검증
- [x] GitHub 커밋

### 결과물
- `database/migrations/*.sql` (5개 파일)
- `docs/SQL_WRITING_RULES.md`

---

## ✅ Day 2: 프로젝트 셋업 & 인증 (완료)

### 작업 내용
- [x] Next.js 프로젝트 생성
- [x] 의존성 설치 (Supabase, Shadcn/ui, etc.)
- [x] Supabase 클라이언트 설정
- [x] 환경 변수 설정
- [x] 타입 정의 복사

### 결과물
- `nostum-admin/` 프로젝트
- `.env.local`
- `src/lib/supabase/`
- `src/lib/types/database.ts`

---

## ✅ Day 3: 대시보드 & 레이아웃 (완료)

### 작업 내용
- [x] 구글 OAuth 로그인
- [x] 인증 미들웨어
- [x] 관리자 레이아웃 + 사이드바
- [x] 대시보드 페이지
  - [x] 주요 지표 카드
  - [x] 최근 가입 사용자
  - [x] 최근 게시글

### 결과물
- `src/app/(auth)/login/page.tsx`
- `src/app/auth/callback/route.ts`
- `src/middleware.ts`
- `src/components/sidebar.tsx`
- `src/app/(admin)/dashboard/page.tsx`

---

## 🚧 Day 4: 사용자 & 게시글 관리 (진행 예정)

### 오전: 사용자 관리

#### 4.1 사용자 목록 페이지
```typescript
// src/app/(admin)/users/page.tsx
- TanStack Table 설정
- 컬럼 정의 (닉네임, 이메일, 역할, 가입일, 활동)
- 페이지네이션 (50개/페이지)
- 로딩 상태
```

#### 4.2 검색 & 필터
```typescript
- 검색: 닉네임, 이메일
- 필터: 역할 (user/admin), 가입일
- 정렬: 가입일, 활동일, 게시글 수
```

#### 4.3 권한 변경
```typescript
- 역할 변경 모달
- user ↔ admin 토글
- 확인 다이얼로그
- Supabase UPDATE 쿼리
```

---

### 오후: 게시글 관리

#### 4.4 게시글 목록 페이지
```typescript
// src/app/(admin)/posts/page.tsx
- TanStack Table 설정
- 컬럼 정의 (제목, 카테고리, 작성자, 조회수, 댓글수, 좋아요수)
- 페이지네이션 (50개/페이지)
```

#### 4.5 게시글 삭제 & 고정
```typescript
- 소프트 삭제 (is_deleted = true)
- 공지사항 고정 (is_pinned = true)
- 일괄 선택 & 삭제
```

#### 4.6 빠른 게시글 생성
```typescript
// src/app/(admin)/posts/quick-create/page.tsx
- 개수 선택 (1-100개)
- 카테고리 선택
- 작성자 선택
- 랜덤 제목/내용 생성
- 일괄 INSERT (1초에 10개씩)
```

---

## 🚧 Day 5: 향수 관리 & 도구 (진행 예정)

### 오전: 향수 관리

#### 5.1 향수 목록 페이지
```typescript
// src/app/(admin)/perfumes/page.tsx
- TanStack Table 설정
- 컬럼 정의 (브랜드, 이름, 가격, 리뷰 수)
- 검색: 이름, 브랜드
- 필터: 브랜드, 성별, 가격대
```

#### 5.2 향수 추가/수정 폼
```typescript
// src/app/(admin)/perfumes/[id]/page.tsx
- React Hook Form + Zod
- 필드: 브랜드, 이름, 설명, 이미지 URL, 가격, 용량, 성별, 출시년도
- 노트 추가 (Top, Middle, Base)
- 어코드 선택
```

#### 5.3 브랜드 관리
```typescript
// src/app/(admin)/brands/page.tsx
- 브랜드 목록
- 브랜드 추가/수정/삭제
- 브랜드 병합 (중복 제거)
```

---

### 오후: 테스트 도구

#### 5.4 빠른 댓글 생성
```typescript
// src/app/(admin)/comments/quick-create/page.tsx
- 게시글 선택
- 개수 선택 (1-50개)
- 대댓글 포함 옵션
- 랜덤 내용 생성
```

#### 5.5 테스트 데이터 정리
```typescript
// src/app/(admin)/tools/cleanup/page.tsx
- 테스트 게시글 전체 삭제
- 테스트 댓글 전체 삭제
- 특정 카테고리 게시글 삭제
- 확인 다이얼로그 (위험한 작업)
```

#### 5.6 최종 테스트
```
- 로그인 → 대시보드
- 사용자 관리 테스트
- 게시글 생성 → 삭제
- 댓글 생성 → 삭제
- 향수 추가 → 수정
```

---

## 📊 진행 상황

### 완료율
```
Day 1: ████████████████████ 100% (완료)
Day 2: ████████████████████ 100% (완료)
Day 3: ████████████████████ 100% (완료)
Day 4: ░░░░░░░░░░░░░░░░░░░░   0% (대기)
Day 5: ░░░░░░░░░░░░░░░░░░░░   0% (대기)
```

### 전체 진행률: **60%** (3/5일)

---

## 🎯 MVP 완료 기준

### 필수 기능 (Must Have)
- [x] 구글 로그인
- [x] 관리자 권한 체크
- [x] 대시보드 (통계)
- [ ] 사용자 관리 (목록, 권한 변경)
- [ ] 게시글 관리 (목록, 삭제, 고정)
- [ ] 빠른 게시글 생성
- [ ] 향수 관리 (목록, 추가, 수정)
- [ ] 테스트 데이터 정리

### 선택 기능 (Nice to Have)
- [ ] 댓글 관리 페이지
- [ ] 신고 처리
- [ ] 통계 차트
- [ ] 로그 조회
- [ ] 브랜드 병합

---

## 📝 다음 작업

### 즉시 시작 (Day 4)
1. **사용자 관리 페이지 구현**
   - `src/app/(admin)/users/page.tsx` 생성
   - TanStack Table 설정
   - 검색/필터/정렬 기능
   - 권한 변경 기능

2. **게시글 관리 페이지 구현**
   - `src/app/(admin)/posts/page.tsx` 생성
   - 목록 조회
   - 삭제/고정 기능
   - 빠른 생성 기능

---

## 🔗 관련 문서

- [PROJECT_OVERVIEW.md](PROJECT_OVERVIEW.md) - 프로젝트 개요
- [../README.md](../README.md) - 설치 및 실행 가이드
- [../../nostum_app/docs/DEVELOPMENT_ROADMAP.md](../../nostum_app/docs/DEVELOPMENT_ROADMAP.md) - 전체 개발 로드맵

---

**이 로드맵은 개발 진행에 따라 지속적으로 업데이트됩니다.**



