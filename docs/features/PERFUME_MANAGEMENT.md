# 향수 관리 기능 명세

> **작성일:** 2025-10-13  
> **버전:** 1.0  
> **상태:** 개발 예정

---

## 1. 개요

관리자가 Nostum 앱의 향수 데이터베이스를 조회하고 관리할 수 있는 기능

---

## 2. 주요 기능

### 2.1 향수 목록

#### 표시 정보
| 컬럼 | 타입 | 설명 |
|------|------|------|
| ID | UUID | 향수 고유 ID |
| 이미지 | Image | 향수 이미지 썸네일 |
| 브랜드 | String | 브랜드명 |
| 이름 (한글) | String | 향수 한글명 |
| 이름 (영문) | String | 향수 영문명 |
| 가격 | Number | 가격 (원) |
| 성별 | Badge | 남성 / 여성 / 유니섹스 |
| 리뷰 수 | Number | 리뷰 개수 |
| 찜한 수 | Number | 찜하기 개수 |
| 등록일 | Date | 등록일 |

#### 기능
- ✅ 페이지네이션 (50개/페이지)
- ✅ 검색 (이름, 브랜드)
- ✅ 필터 (브랜드, 성별, 가격대)
- ✅ 정렬 (이름순, 가격순, 등록일순, 리뷰순)
- ✅ 로딩 상태
- ✅ 빈 상태 (데이터 없음)

---

### 2.2 향수 추가

#### 폼 필드
```typescript
interface PerfumeForm {
  // 기본 정보
  brand_id: string              // 브랜드 선택
  name_ko: string               // 한글명 (필수)
  name_en: string               // 영문명 (필수)
  description?: string          // 설명
  tommy_description?: string    // Tommy AI 설명
  
  // 이미지
  image_url: string             // 이미지 URL (필수)
  
  // 가격 & 용량
  price?: number                // 가격 (원)
  volume?: number               // 용량 (ml)
  
  // 분류
  gender: 'male' | 'female' | 'unisex'  // 성별
  release_year?: number         // 출시년도
  
  // 향 정보
  top_notes?: string[]          // 탑 노트
  middle_notes?: string[]       // 미들 노트
  base_notes?: string[]         // 베이스 노트
  accords?: string[]            // 어코드
}
```

#### UI
```
┌─────────────────────────────────┐
│ 향수 추가                        │
├─────────────────────────────────┤
│ 브랜드: [선택 ▼]                │
│ 한글명: [                    ]  │
│ 영문명: [                    ]  │
│ 이미지 URL: [                ]  │
│ 가격: [                    ] 원 │
│ 용량: [                    ] ml │
│ 성별: ○ 남성 ○ 여성 ○ 유니섹스  │
│                                 │
│ 탑 노트: [태그 입력]            │
│ 미들 노트: [태그 입력]          │
│ 베이스 노트: [태그 입력]        │
│                                 │
│ [취소]  [저장]                  │
└─────────────────────────────────┘
```

---

### 2.3 향수 수정

#### 기능
- 모든 필드 수정 가능
- 이미지 URL 변경
- 노트/어코드 수정
- 수정 이력 저장 (updated_at)

---

### 2.4 향수 삭제

#### 소프트 삭제
```sql
UPDATE perfumes 
SET 
  is_deleted = true,
  deleted_at = NOW(),
  deleted_by = 'admin-id'
WHERE id = 'perfume-id';
```

#### 확인 다이얼로그
```
┌─────────────────────────────────┐
│ 향수 삭제                        │
├─────────────────────────────────┤
│ "Chanel No.5"를 삭제하시겠습니까? │
│                                 │
│ ⚠️ 연관된 리뷰, 찜하기도         │
│    함께 처리됩니다.              │
│                                 │
│ [취소]  [삭제]                  │
└─────────────────────────────────┘
```

---

## 3. 브랜드 관리

### 3.1 브랜드 목록

#### 표시 정보
| 컬럼 | 타입 | 설명 |
|------|------|------|
| ID | UUID | 브랜드 고유 ID |
| 이름 (한글) | String | 브랜드 한글명 |
| 이름 (영문) | String | 브랜드 영문명 |
| 향수 수 | Number | 등록된 향수 개수 |
| 등록일 | Date | 등록일 |

#### 기능
- 브랜드 목록 조회
- 브랜드 추가
- 브랜드 수정
- 브랜드 삭제 (향수가 없는 경우만)

---

### 3.2 브랜드 추가

#### 폼 필드
```typescript
interface BrandForm {
  name_ko: string    // 한글명 (필수)
  name_en: string    // 영문명 (필수)
  description?: string
  logo_url?: string
}
```

---

### 3.3 브랜드 병합 (선택 기능)

#### 목적
중복된 브랜드를 하나로 합치기

#### 예시
```
"샤넬" + "Chanel" → "샤넬 (Chanel)"
```

#### 쿼리
```sql
-- 모든 향수의 브랜드를 변경
UPDATE perfumes 
SET brand_id = 'target-brand-id'
WHERE brand_id = 'source-brand-id';

-- 원본 브랜드 삭제
DELETE FROM brands WHERE id = 'source-brand-id';
```

---

## 4. 데이터베이스

### 4.1 향수 조회 쿼리

```sql
-- 향수 목록 (통계 포함)
SELECT 
  p.id,
  p.name_ko,
  p.name_en,
  p.image_url,
  p.price,
  p.volume,
  p.gender,
  p.created_at,
  b.name_ko as brand_name_ko,
  b.name_en as brand_name_en,
  COUNT(DISTINCT r.id) as review_count,
  COUNT(DISTINCT uf.id) as favorite_count
FROM perfumes p
LEFT JOIN brands b ON p.brand_id = b.id
LEFT JOIN reviews r ON p.id = r.perfume_id AND r.is_deleted = false
LEFT JOIN user_favorites uf ON p.id = uf.perfume_id AND uf.category = 'wishlist'
WHERE p.is_deleted = false
GROUP BY p.id, b.name_ko, b.name_en
ORDER BY p.created_at DESC
LIMIT 50 OFFSET 0;
```

### 4.2 향수 추가 쿼리

```sql
INSERT INTO perfumes (
  brand_id,
  name_ko,
  name_en,
  description,
  image_url,
  price,
  volume,
  gender,
  release_year,
  top_notes,
  middle_notes,
  base_notes,
  accords
) VALUES (
  'brand-id',
  '샤넬 넘버5',
  'Chanel No.5',
  '클래식한 플로럴 향수',
  'https://example.com/image.jpg',
  150000,
  100,
  'female',
  1921,
  ARRAY['알데하이드', '네롤리'],
  ARRAY['재스민', '로즈'],
  ARRAY['샌달우드', '바닐라'],
  ARRAY['플로럴', '파우더리']
) RETURNING id;
```

---

## 5. 컴포넌트 구조

```
src/app/(admin)/perfumes/
├── page.tsx                       # 향수 목록
├── new/
│   └── page.tsx                   # 향수 추가
├── [id]/
│   └── page.tsx                   # 향수 수정
├── components/
│   ├── PerfumeTable.tsx          # TanStack Table
│   ├── PerfumeSearch.tsx         # 검색 바
│   ├── PerfumeFilters.tsx        # 필터
│   ├── PerfumeForm.tsx           # 추가/수정 폼
│   ├── NoteInput.tsx             # 노트 입력 (태그)
│   ├── AccordSelect.tsx          # 어코드 선택
│   └── DeleteDialog.tsx          # 삭제 확인
└── hooks/
    ├── usePerfumes.ts            # 향수 조회
    └── usePerfumeForm.ts         # 폼 관리

src/app/(admin)/brands/
├── page.tsx                       # 브랜드 목록
├── components/
│   ├── BrandTable.tsx            # 브랜드 테이블
│   ├── BrandForm.tsx             # 추가/수정 폼
│   └── MergeBrandDialog.tsx      # 병합 모달
└── hooks/
    └── useBrands.ts              # 브랜드 조회
```

---

## 6. 타입 정의

```typescript
// src/lib/types/perfume.ts
export interface AdminPerfume {
  id: string
  name_ko: string
  name_en: string
  image_url: string
  price?: number
  volume?: number
  gender: 'male' | 'female' | 'unisex'
  created_at: string
  brand_name_ko: string
  brand_name_en: string
  review_count: number
  favorite_count: number
}

export interface PerfumeFormData {
  brand_id: string
  name_ko: string
  name_en: string
  description?: string
  tommy_description?: string
  image_url: string
  price?: number
  volume?: number
  gender: 'male' | 'female' | 'unisex'
  release_year?: number
  top_notes?: string[]
  middle_notes?: string[]
  base_notes?: string[]
  accords?: string[]
}

export interface Brand {
  id: string
  name_ko: string
  name_en: string
  description?: string
  logo_url?: string
  perfume_count: number
  created_at: string
}
```

---

## 7. 개발 순서

### Phase 1: 향수 목록 (Day 5 오전)
1. [ ] 페이지 생성 (`page.tsx`)
2. [ ] TanStack Table 설정
3. [ ] Supabase 쿼리 (목록 조회)
4. [ ] 검색 & 필터
5. [ ] 페이지네이션

### Phase 2: 향수 추가 (Day 5 오전)
1. [ ] 추가 페이지 (`new/page.tsx`)
2. [ ] React Hook Form + Zod
3. [ ] 브랜드 선택 드롭다운
4. [ ] 노트 입력 컴포넌트
5. [ ] Supabase INSERT 쿼리

### Phase 3: 향수 수정 & 삭제 (Day 5 오전)
1. [ ] 수정 페이지 (`[id]/page.tsx`)
2. [ ] 기존 데이터 불러오기
3. [ ] 수정 폼
4. [ ] 삭제 기능

### Phase 4: 브랜드 관리 (Day 5 오후)
1. [ ] 브랜드 목록 페이지
2. [ ] 브랜드 추가/수정/삭제
3. [ ] 브랜드 병합 (선택)

---

## 8. 결정 필요 사항

### 🤔 **1. 이미지 업로드 방식**
**질문:** 향수 이미지를 어떻게 업로드할까요?

**옵션 A: URL 입력**
- 외부 이미지 URL 직접 입력
- 간단하고 빠름
- 링크 깨질 수 있음

**옵션 B: Supabase Storage**
- 파일 직접 업로드
- 안정적
- 용량 제한

**옵션 C: 둘 다 지원**
- URL 입력 또는 파일 업로드
- 유연함
- 복잡도 증가

**추천:** 옵션 A (MVP), 나중에 옵션 C

---

### 🤔 **2. 노트 & 어코드 입력 방식**
**질문:** 노트와 어코드를 어떻게 입력받을까요?

**옵션 A: 자유 입력 (태그)**
- 사용자가 직접 입력
- 자유도 높음
- 오타 가능성

**옵션 B: 미리 정의된 목록**
- 드롭다운에서 선택
- 일관성 유지
- 새로운 노트 추가 어려움

**옵션 C: 자동완성**
- 입력하면 기존 노트 제안
- 새로운 노트도 추가 가능
- 구현 복잡

**추천:** 옵션 A (MVP), 나중에 옵션 C

---

### 🤔 **3. 향수 데이터 출처**
**질문:** 향수 데이터를 어디서 가져올까요?

**옵션 A: 수동 입력**
- 관리자가 직접 입력
- 정확도 높음
- 시간 많이 소요

**옵션 B: 크롤링 (Fragrantica 등)**
- 자동으로 데이터 수집
- 빠름
- 저작권 이슈 가능

**옵션 C: API 사용**
- 향수 데이터 API 활용
- 안정적
- 비용 발생 가능

**추천:** 옵션 A (MVP), Phase 2에서 옵션 B/C 검토

---

### 🤔 **4. 향수 일괄 추가**
**질문:** 향수를 여러 개 한 번에 추가할 수 있게 할까요?

**기능:**
- CSV 파일 업로드
- 일괄 추가

**추천:** Phase 2에서 추가

---

## 9. 검증 규칙 (Zod)

```typescript
import { z } from 'zod'

export const perfumeFormSchema = z.object({
  brand_id: z.string().uuid('브랜드를 선택해주세요'),
  name_ko: z.string().min(1, '한글명을 입력해주세요'),
  name_en: z.string().min(1, '영문명을 입력해주세요'),
  description: z.string().optional(),
  tommy_description: z.string().optional(),
  image_url: z.string().url('올바른 URL을 입력해주세요'),
  price: z.number().positive().optional(),
  volume: z.number().positive().optional(),
  gender: z.enum(['male', 'female', 'unisex']),
  release_year: z.number().min(1900).max(new Date().getFullYear()).optional(),
  top_notes: z.array(z.string()).optional(),
  middle_notes: z.array(z.string()).optional(),
  base_notes: z.array(z.string()).optional(),
  accords: z.array(z.string()).optional(),
})

export const brandFormSchema = z.object({
  name_ko: z.string().min(1, '한글명을 입력해주세요'),
  name_en: z.string().min(1, '영문명을 입력해주세요'),
  description: z.string().optional(),
  logo_url: z.string().url().optional(),
})
```

---

## 10. 참고 자료

- [React Hook Form 문서](https://react-hook-form.com/)
- [Zod 문서](https://zod.dev/)
- [Shadcn/ui Form](https://ui.shadcn.com/docs/components/form)
- [Shadcn/ui Select](https://ui.shadcn.com/docs/components/select)
- [Supabase Storage](https://supabase.com/docs/guides/storage)


