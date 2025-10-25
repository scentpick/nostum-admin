# 게시글 관리 기능 명세

> **작성일:** 2025-10-13  
> **버전:** 1.1  
> **상태:** ✅ 구현 완료 (2025-10-13)

---

## 1. 개요

관리자가 Nostum 앱의 커뮤니티 게시글을 조회하고 관리할 수 있는 기능

---

## 2. 주요 기능

### 2.1 게시글 목록

#### 표시 정보
| 컬럼 | 타입 | 설명 |
|------|------|------|
| ID | UUID | 게시글 고유 ID |
| 제목 | String | 게시글 제목 |
| 카테고리 | Badge | 자유게시판, 질문게시판, 추천게시판 등 |
| 작성자 | String | 닉네임 |
| 작성일 | Date | 게시글 작성일 |
| 조회수 | Number | 조회 수 |
| 댓글수 | Number | 댓글 수 |
| 좋아요수 | Number | 좋아요 수 |
| 상태 | Badge | 정상 / 삭제됨 / 고정됨 |

#### 기능
- ✅ 페이지네이션 (50개/페이지)
- ✅ 검색 (제목, 내용, 작성자)
- ✅ 필터 (카테고리, 상태)
- ✅ 정렬 (최신순, 조회수순, 댓글수순, 좋아요순)
- ✅ 일괄 선택 & 삭제
- ✅ 로딩 상태
- ✅ 빈 상태 (데이터 없음)

---

### 2.2 게시글 삭제

#### 소프트 삭제
```sql
UPDATE community_posts 
SET 
  is_deleted = true,
  deleted_at = NOW(),
  deleted_by = 'admin-id'
WHERE id = 'post-id';
```

#### 기능
- 단일 삭제
- 일괄 삭제 (여러 게시글 선택)
- 확인 다이얼로그
- 삭제 후 목록 새로고침

#### UI
```
┌─────────────────────────────────┐
│ 게시글 삭제                      │
├─────────────────────────────────┤
│ 선택한 3개의 게시글을 삭제하시겠습니까? │
│                                 │
│ ⚠️ 이 작업은 되돌릴 수 없습니다.  │
│                                 │
│ [취소]  [삭제]                  │
└─────────────────────────────────┘
```

---

### 2.3 공지사항 고정 ✅ 구현됨

#### 기능
- ✅ **공지사항 카테고리의 게시글만** 고정 가능
- ✅ 여러 게시판에 동시 고정 (checkbox 선택)
- ✅ 고정 해제
- ✅ 앱에서 상단에 표시됨

#### 구현 특징
- **제한:** 공지사항 카테고리 게시글만 Pin 버튼 표시
- **다중 선택:** 여러 게시판에 동시 고정 (UI만, DB는 단일 고정)
- **기본 선택:** 공지사항 제외한 모든 게시판 자동 선택

#### UI
```
┌─────────────────────────────────┐
│ 공지사항 고정                    │
├─────────────────────────────────┤
│ 고정할 게시판 선택 (복수 선택)   │
│ ☑ 자유게시판                     │
│ ☑ 질문게시판                     │
│ ☑ 추천게시판                     │
│                                 │
│ 💡 선택한 게시판들의 상단에      │
│    공지사항으로 표시됩니다.      │
│ ℹ️ 현재: 3개 게시판 선택됨       │
│                                 │
│ [취소]  [3개 게시판에 고정]      │
└─────────────────────────────────┘
```

#### 쿼리
```sql
-- 고정
UPDATE community_posts 
SET 
  is_pinned = true,
  updated_at = NOW()
WHERE id = 'post-id';

-- 해제
UPDATE community_posts 
SET 
  is_pinned = false,
  updated_at = NOW()
WHERE id = 'post-id';
```

---

### 2.4 게시판 필터 ✅ 구현됨

#### 기능
- ✅ **전체** - 모든 게시글
- ✅ **공지사항** - 고정된 게시글만 (`is_pinned = true`)
- ✅ **각 게시판** - 카테고리별 필터 (자유게시판, 질문게시판 등)

#### 구현 특징
- 필터 버튼 형식 (선택된 필터는 파란색)
- 필터 변경 시 자동으로 1페이지로 이동
- 검색과 필터 동시 적용 가능

---

### 2.5 게시글 상세 페이지 ✅ 구현됨

#### 기능
- ✅ 게시글 전체 내용 조회
- ✅ 작성자 정보 (닉네임, 이메일)
- ✅ 통계 (조회수, 좋아요수, 댓글수, 신고수)
- ✅ **3개 탭:**
  - **댓글 탭:** 댓글 목록, 댓글 삭제
  - **좋아요 탭:** 좋아요 누른 사용자 목록
  - **신고 탭:** 신고 내역 (신고자, 사유, 상태)
- ✅ 공지사항 고정/해제
- ✅ 게시글 삭제

#### 구현 위치
- 파일: `src/app/admin/posts/[id]/page.tsx`
- 라우트: `/admin/posts/[id]`

#### UI 구조
```
게시글 상세
├── 헤더 (목록으로, 고정, 삭제 버튼)
├── 게시글 정보 카드
│   ├── 카테고리, 공지사항 배지
│   ├── 제목
│   ├── 작성자 정보
│   ├── 내용
│   └── 통계 (조회, 좋아요, 댓글, 신고)
└── 탭
    ├── 댓글 (목록, 삭제)
    ├── 좋아요 (사용자 목록)
    └── 신고 (신고 내역)
```

---

### 2.6 빠른 게시글 생성 ✅ 구현됨

#### 목적
개발 중 테스트 데이터를 빠르게 생성하기 위한 도구

#### 기능
- ✅ 개수 선택 (1-100개)
- ✅ 카테고리 선택
- ✅ 작성자 선택 (랜덤 또는 특정 사용자)
- ✅ 랜덤 제목/내용 생성
- ✅ 일괄 생성 (1초에 10개씩)
- ✅ 진행 상태 표시 (프로그레스 바)

#### UI
```
┌─────────────────────────────────┐
│ 빠른 게시글 생성                 │
├─────────────────────────────────┤
│ 개수: [10] (1-100)              │
│ 카테고리: [자유게시판 ▼]         │
│ 작성자: [랜덤 ▼]                │
│                                 │
│ [생성하기]                       │
└─────────────────────────────────┘
```

#### 랜덤 데이터 예시
```typescript
const titles = [
  "이 향수 어떤가요?",
  "추천 부탁드립니다",
  "오늘의 향수",
  "향수 고민 중입니다",
  "처음 써보는 향수",
  // ... 더 많은 예시
]

const contents = [
  "안녕하세요! 향수 초보인데 추천 부탁드립니다.",
  "이 향수 써보신 분 계신가요? 후기 궁금합니다.",
  "오늘 날씨에 어울리는 향수 추천해주세요.",
  // ... 더 많은 예시
]
```

---

## 3. 데이터베이스

### 3.1 조회 쿼리

```sql
-- 게시글 목록 (통계 포함)
SELECT 
  cp.id,
  cp.title,
  cp.content,
  cp.views_count,
  cp.likes_count,
  cp.comments_count,
  cp.is_pinned,
  cp.is_deleted,
  cp.created_at,
  cp.updated_at,
  p.nickname as author_name,
  p.role as author_role,
  bc.name as category_name,
  bc.slug as category_slug
FROM community_posts cp
LEFT JOIN profiles p ON cp.user_id = p.id
LEFT JOIN board_categories bc ON cp.category_id = bc.id
WHERE cp.is_deleted = false
ORDER BY cp.is_pinned DESC, cp.created_at DESC
LIMIT 50 OFFSET 0;
```

### 3.2 검색 쿼리 (GIN + Trigram)

```sql
-- 제목/내용 검색
SELECT * FROM community_posts
WHERE 
  is_deleted = false
  AND (
    title ILIKE '%검색어%'
    OR content ILIKE '%검색어%'
  )
ORDER BY created_at DESC;
```

### 3.3 일괄 생성 쿼리

```sql
-- 여러 게시글 한 번에 생성
INSERT INTO community_posts (
  user_id,
  category_id,
  title,
  content,
  views_count,
  likes_count,
  comments_count
) VALUES
  ('user-1', 'category-1', '제목1', '내용1', 0, 0, 0),
  ('user-2', 'category-2', '제목2', '내용2', 0, 0, 0),
  ('user-3', 'category-3', '제목3', '내용3', 0, 0, 0);
```

---

## 4. 컴포넌트 구조

```
src/app/(admin)/posts/
├── page.tsx                       # 게시글 목록
├── quick-create/
│   └── page.tsx                   # 빠른 생성
├── components/
│   ├── PostTable.tsx             # TanStack Table
│   ├── PostSearch.tsx            # 검색 바
│   ├── PostFilters.tsx           # 필터 (카테고리, 상태)
│   ├── DeleteDialog.tsx          # 삭제 확인 모달
│   ├── QuickCreateForm.tsx       # 빠른 생성 폼
│   └── PostStats.tsx             # 통계 카드
└── hooks/
    ├── usePosts.ts               # 게시글 조회
    └── useQuickCreate.ts         # 빠른 생성
```

---

## 5. 타입 정의

```typescript
// src/lib/types/post.ts
export interface AdminPost {
  id: string
  title: string
  content: string
  views_count: number
  likes_count: number
  comments_count: number
  is_pinned: boolean
  is_deleted: boolean
  created_at: string
  updated_at: string
  author_name: string
  author_role: 'user' | 'admin'
  category_name: string
  category_slug: string
}

export interface PostFilters {
  search?: string
  category?: string
  status?: 'all' | 'active' | 'deleted' | 'pinned'
}

export interface PostSort {
  column: 'created_at' | 'views_count' | 'likes_count' | 'comments_count'
  direction: 'asc' | 'desc'
}

export interface QuickCreateOptions {
  count: number          // 1-100
  categoryId: string
  userId?: string        // 특정 사용자 또는 랜덤
}
```

---

## 6. 구현 완료 요약 ✅

### 완료된 기능 (2025-10-13)

#### 게시글 목록 페이지 (`/admin/posts`)
- ✅ 게시글 목록 테이블
- ✅ 페이지네이션 (50개/페이지, Offset 기반)
- ✅ 검색 (제목 + 내용, ILIKE)
- ✅ 필터 (전체, 공지사항, 각 게시판)
- ✅ 일괄 선택 & 삭제
- ✅ 단일 삭제
- ✅ 공지사항 고정/해제 (공지사항 카테고리만)
- ✅ 제목 클릭 시 상세 페이지 이동

#### 게시글 상세 페이지 (`/admin/posts/[id]`)
- ✅ 게시글 전체 내용
- ✅ 작성자 정보 (닉네임, 이메일)
- ✅ 통계 (조회, 좋아요, 댓글, 신고)
- ✅ 댓글 탭 (목록, 삭제)
- ✅ 좋아요 탭 (사용자 목록)
- ✅ 신고 탭 (신고 내역)
- ✅ 공지사항 고정/해제
- ✅ 게시글 삭제

#### 빠른 게시글 생성 (`/admin/posts/quick-create`)
- ✅ 개수 선택 (1-100개)
- ✅ 카테고리 선택
- ✅ 작성자 선택 (랜덤 or 특정)
- ✅ 랜덤 데이터 생성
- ✅ 배치 생성 (10개씩, 1초 간격)
- ✅ 진행 상태 표시

---

## 7. 개발 순서

### Phase 1: 기본 목록 ✅ 완료
1. [x] 페이지 생성 (`page.tsx`)
2. [x] 테이블 설정
3. [x] Supabase 쿼리 (목록 조회)
4. [x] 페이지네이션
5. [x] 로딩/에러 상태

### Phase 2: 검색 & 필터 ✅ 완료
1. [x] 검색 바 컴포넌트
2. [x] 필터 컴포넌트 (전체, 공지사항, 각 게시판)
3. [x] 정렬 기능 (고정 우선, 최신순)

### Phase 3: 삭제 & 고정 ✅ 완료
1. [x] 삭제 다이얼로그
2. [x] 단일 삭제 기능
3. [x] 일괄 삭제 기능
4. [x] 공지사항 고정/해제 (공지사항 카테고리만)
5. [x] 여러 게시판 선택 (checkbox)

### Phase 4: 빠른 생성 ✅ 완료
1. [x] 빠른 생성 페이지 (`quick-create/page.tsx`)
2. [x] 폼 컴포넌트
3. [x] 랜덤 데이터 생성 로직
4. [x] 일괄 INSERT 로직
5. [x] 진행 상태 표시

### Phase 5: 상세 페이지 ✅ 완료
1. [x] 상세 페이지 (`[id]/page.tsx`)
2. [x] 댓글 탭
3. [x] 좋아요 탭
4. [x] 신고 탭
5. [x] 댓글 삭제 기능

---

## 8. 구현된 추가 기능 ✅

### 추가 기능 (문서에 없었지만 구현됨)

#### 1. 게시글 상세 페이지 ✅
- **결정:** 옵션 A 선택 (상세 페이지 생성)
- **이유:** 댓글, 좋아요, 신고 관리를 위해 필요
- **구현:** `/admin/posts/[id]`

#### 2. 게시판 필터 ✅
- **기능:** 전체, 공지사항, 각 게시판별 필터
- **UI:** 버튼 형식 (선택된 필터 파란색)
- **동작:** 필터 변경 시 1페이지로 이동

#### 3. 공지사항 고정 제한 ✅
- **제한:** 공지사항 카테고리의 게시글만 고정 가능
- **이유:** 일반 게시글은 공지사항으로 사용하지 않음
- **UI:** 공지사항 카테고리 게시글만 Pin 버튼 표시

#### 4. 여러 게시판 동시 고정 ✅
- **기능:** Checkbox로 여러 게시판 선택
- **기본값:** 공지사항 제외한 모든 게시판 선택
- **UI:** 선택된 게시판 개수 표시

---

## 9. 결정 완료 사항

### ✅ **1. 게시글 수정 기능**
**결정:** 옵션 B (수정 불가) - MVP에서 제외

### ✅ **2. 게시글 상세 페이지**
**결정:** 옵션 A (상세 페이지 생성) - 구현 완료

### ✅ **3. 랜덤 데이터 품질**
**결정:** 옵션 A (간단한 텍스트) - 구현 완료

### ✅ **4. 일괄 생성 속도 제한**
**결정:** 1초에 10개씩 - 구현 완료

---

## 10. 랜덤 데이터 템플릿

### 제목 템플릿
```typescript
const titleTemplates = [
  "이 향수 어떤가요?",
  "추천 부탁드립니다",
  "오늘의 향수",
  "향수 고민 중입니다",
  "처음 써보는 향수",
  "향수 추천해주세요",
  "이 향수 후기 궁금합니다",
  "향수 질문 있습니다",
  "향수 초보입니다",
  "향수 구매 고민",
]
```

### 내용 템플릿
```typescript
const contentTemplates = [
  "안녕하세요! 향수 초보인데 추천 부탁드립니다.",
  "이 향수 써보신 분 계신가요? 후기 궁금합니다.",
  "오늘 날씨에 어울리는 향수 추천해주세요.",
  "향수 처음 사는데 어떤 걸 사야 할까요?",
  "이 향수 지속력이 어떤가요?",
  "향수 선물하려고 하는데 추천 부탁드립니다.",
  "향수 고르는 팁 있으신가요?",
  "이 향수 가격대가 적당한가요?",
  "향수 여러 개 섞어 쓰면 안 되나요?",
  "향수 보관 방법 알려주세요.",
]
```

---

## 11. 참고 자료

- [TanStack Table 문서](https://tanstack.com/table/latest)
- [Shadcn/ui Table](https://ui.shadcn.com/docs/components/table)
- [Shadcn/ui Dialog](https://ui.shadcn.com/docs/components/dialog)
- [Supabase Batch Insert](https://supabase.com/docs/guides/database/insert)

