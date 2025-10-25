# 사용자 관리 기능 명세

> **작성일:** 2025-10-13  
> **버전:** 1.1  
> **상태:** ✅ 구현 완료 (2025-10-13)

---

## 1. 개요

관리자가 Nostum 앱의 사용자를 조회하고 관리할 수 있는 기능

---

## 2. 주요 기능

### 2.1 사용자 목록

#### 표시 정보
| 컬럼 | 타입 | 설명 |
|------|------|------|
| ID | UUID | 사용자 고유 ID |
| 닉네임 | String | 사용자 닉네임 |
| 이메일 | String | 구글 계정 이메일 |
| 역할 | Badge | user / admin |
| 가입일 | Date | 계정 생성일 |
| 마지막 활동 | Date | 최근 활동 시간 |
| 게시글 수 | Number | 작성한 게시글 수 |
| 댓글 수 | Number | 작성한 댓글 수 |
| 리뷰 수 | Number | 작성한 리뷰 수 |

#### 기능
- ✅ 페이지네이션 (50개/페이지)
- ✅ 검색 (닉네임, 이메일)
- ✅ 필터 (역할, 가입일)
- ✅ 정렬 (가입일, 활동일, 게시글 수)
- ✅ 로딩 상태
- ✅ 빈 상태 (데이터 없음)

---

### 2.2 닉네임 수정 ✅ 구현됨

#### 기능
- ✅ 관리자가 사용자 닉네임 수정 가능
- ✅ 중복 닉네임 체크
- ✅ UNIQUE 제약 조건 처리
- ✅ 수정 시 `nickname_updated_at` 업데이트
- ✅ 즉시 반영

#### UI
```
┌─────────────────────────────────┐
│ 닉네임 수정                      │
├─────────────────────────────────┤
│ user123님의 닉네임을 변경합니다   │
│                                 │
│ 현재 닉네임: user123            │
│ 새 닉네임: [입력 필드]          │
│                                 │
│ [취소]  [확인]                  │
└─────────────────────────────────┘
```

---

### 2.3 권한 변경

#### 기능
- ✅ 사용자 → 관리자 승격
- ✅ 관리자 → 사용자 강등
- ✅ 확인 다이얼로그
- ✅ 즉시 반영

#### UI
```
┌─────────────────────────────────┐
│ 권한 변경                        │
├─────────────────────────────────┤
│ user123의 권한을 변경하시겠습니까? │
│                                 │
│ 현재: user                      │
│ 변경: admin                     │
│                                 │
│ [취소]  [확인]                  │
└─────────────────────────────────┘
```

---

### 2.4 구현 완료 요약 ✅

#### 완료된 기능
- ✅ 사용자 목록 조회 (페이지네이션 50개/페이지)
- ✅ 검색 (닉네임, 이메일)
- ✅ 통계 표시 (게시글, 댓글, 리뷰 수)
- ✅ 닉네임 수정
- ✅ 권한 변경 (user ↔ admin)
- ✅ RLS 정책 설정 (관리자 권한)
- ✅ profiles 테이블에 email 컬럼 추가
- ✅ 트리거 생성 (신규 가입 시 email 자동 동기화)

#### 구현 위치
- 파일: `src/app/admin/users/page.tsx`
- 라우트: `/admin/users`

---

### 2.5 사용자 상세 페이지 ✅ 구현됨

#### 기능
- ✅ 사용자 프로필 정보 (닉네임, 이메일, 역할, 가입일)
- ✅ 활동 통계 (게시글, 댓글, 리뷰 수)
- ✅ **4개 탭:**
  - **게시글 탭:** 작성한 게시글 목록 (제목 클릭 시 게시글 상세로 이동)
  - **댓글 탭:** 작성한 댓글 목록 (게시글 제목 클릭 시 이동)
  - **리뷰 탭:** 작성한 리뷰 목록 (향수명, 평점, 내용)
  - **좋아요 탭:** 좋아요 누른 게시글/댓글 목록

#### 구현 위치
- 파일: `src/app/admin/users/[id]/page.tsx`
- 라우트: `/admin/users/[id]`

#### UI 구조
```
사용자 상세
├── 헤더 (목록으로 버튼)
├── 사용자 정보 카드
│   ├── 닉네임, 이메일
│   ├── 역할 배지
│   └── 통계 (가입일, 게시글, 댓글, 리뷰)
└── 탭
    ├── 게시글 (목록, 링크)
    ├── 댓글 (목록, 원글 링크)
    ├── 리뷰 (목록, 평점)
    └── 좋아요 (게시글/댓글 좋아요)
```

---

## 3. 데이터베이스

### 3.1 조회 쿼리

```sql
-- 사용자 목록 (통계 포함)
SELECT 
  p.id,
  p.nickname,
  p.email,
  p.role,
  p.created_at,
  p.updated_at,
  COUNT(DISTINCT cp.id) as post_count,
  COUNT(DISTINCT pc.id) as comment_count,
  COUNT(DISTINCT r.id) as review_count
FROM profiles p
LEFT JOIN community_posts cp ON p.id = cp.user_id AND cp.is_deleted = false
LEFT JOIN post_comments pc ON p.id = pc.user_id AND pc.is_deleted = false
LEFT JOIN reviews r ON p.id = r.user_id AND r.is_deleted = false
WHERE p.is_deleted = false
GROUP BY p.id
ORDER BY p.created_at DESC
LIMIT 50 OFFSET 0;
```

### 3.2 권한 변경 쿼리

```sql
-- 권한 변경
UPDATE profiles 
SET 
  role = 'admin',  -- 또는 'user'
  updated_at = NOW()
WHERE id = 'user-id';
```

---

## 4. API 엔드포인트 (선택)

현재는 클라이언트에서 직접 Supabase 호출

### 향후 고려사항
```typescript
// API Routes (선택)
GET  /api/admin/users          // 목록 조회
GET  /api/admin/users/:id      // 상세 조회
PUT  /api/admin/users/:id/role // 권한 변경
```

---

## 5. 컴포넌트 구조

```
src/app/(admin)/users/
├── page.tsx                    # 메인 페이지
├── components/
│   ├── UserTable.tsx          # TanStack Table
│   ├── UserSearch.tsx         # 검색 바
│   ├── UserFilters.tsx        # 필터 (역할, 가입일)
│   ├── RoleChangeDialog.tsx   # 권한 변경 모달
│   └── UserStats.tsx          # 통계 카드
└── hooks/
    └── useUsers.ts            # 데이터 페칭 훅
```

---

## 6. 타입 정의

```typescript
// src/lib/types/user.ts
export interface AdminUser {
  id: string
  nickname: string
  email: string
  role: 'user' | 'admin'
  created_at: string
  updated_at: string
  post_count: number
  comment_count: number
  review_count: number
}

export interface UserFilters {
  search?: string
  role?: 'user' | 'admin' | 'all'
  dateFrom?: string
  dateTo?: string
}

export interface UserSort {
  column: 'created_at' | 'updated_at' | 'post_count' | 'nickname'
  direction: 'asc' | 'desc'
}
```

---

## 7. 개발 순서

### Phase 1: 기본 목록 ✅ 완료
1. [x] 페이지 생성 (`page.tsx`)
2. [x] 테이블 설정
3. [x] Supabase 쿼리 (목록 조회)
4. [x] 페이지네이션 (50개/페이지)
5. [x] 로딩/에러 상태

### Phase 2: 검색 ✅ 완료
1. [x] 검색 바 컴포넌트
2. [x] 검색 기능 (닉네임, 이메일)
3. [x] 최소 2자 검색

### Phase 3: 닉네임 수정 ✅ 완료
1. [x] 닉네임 수정 다이얼로그
2. [x] 중복 체크
3. [x] Supabase UPDATE 쿼리
4. [x] 에러 처리 (UNIQUE 제약)

### Phase 4: 권한 변경 ✅ 완료
1. [x] 권한 변경 다이얼로그
2. [x] Supabase UPDATE 쿼리
3. [x] 즉시 반영
4. [x] 에러 처리

### Phase 5: DB 설정 ✅ 완료
1. [x] profiles 테이블에 email 컬럼 추가
2. [x] email UNIQUE 제약 조건
3. [x] 트리거 생성 (신규 가입 시 email 동기화)
4. [x] RLS 정책 설정 (관리자 권한)
5. [x] is_admin() 함수 생성

---

## 8. 결정 필요 사항

### 🤔 **1. 사용자 상세 페이지**
**질문:** 사용자 상세 페이지를 만들까요?

**옵션 A: 상세 페이지 생성**
- `/admin/users/[id]`
- 모든 활동 내역 조회
- 신고 이력, 경고 이력

**옵션 B: 목록만**
- 간단한 정보만 표시
- 필요하면 Supabase에서 직접 조회

**추천:** 옵션 B (MVP)

---

### 🤔 **2. 계정 정지 기능**
**질문:** 계정 정지 기능을 추가할까요?

**기능:**
- 7일 / 30일 / 영구 정지
- 정지 사유 입력
- 정지 이력 저장

**추천:** Phase 2에서 추가

---

### 🤔 **3. 일괄 작업**
**질문:** 여러 사용자를 선택해서 일괄 작업할까요?

**기능:**
- 일괄 권한 변경
- 일괄 정지

**추천:** Phase 2에서 추가

---

## 9. 참고 자료

- [TanStack Table 문서](https://tanstack.com/table/latest)
- [Shadcn/ui Table](https://ui.shadcn.com/docs/components/table)
- [Supabase Queries](https://supabase.com/docs/guides/database/joins)


