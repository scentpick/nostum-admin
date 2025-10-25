# 결정 사항 최종 정리

> **작성일:** 2025-10-13  
> **상태:** nostum_app 문서 기반 결정 완료

---

## ✅ 확정된 결정 사항 (5개)

### 1. 페이지네이션 방식
**결정:** ✅ **Offset 기반 (LIMIT/OFFSET)**

**근거:** nostum_app/docs/patterns/PAGINATION_PATTERN.md
- 앱과 동일한 방식 사용
- 페이지당 50개 (관리자용, 앱은 10개)
- `range(from, to)` 방식
- 페이지 번호 표시
- 블록 단위 이동 지원

**구현 코드:**
```typescript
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

### 2. 테스트 데이터 생성 방식
**결정:** ✅ **프론트엔드에서 일괄 생성**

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

### 3. 이미지 업로드 방식
**결정:** ✅ **Supabase Storage + URL 입력 병행**

**근거:** nostum_app/docs/patterns/IMAGE_UPLOAD_PATTERN.md
- 앱과 동일한 Storage 버킷 사용
- 통합된 이미지 관리
- 일관된 보안 정책

**Storage 구조:**
```
images/
├── avatars/       # 프로필 이미지
├── posts/         # 게시글 이미지
├── reviews/       # 리뷰 이미지
├── comments/      # 댓글 이미지
└── perfumes/      # 향수 이미지 (관리자 전용)
```

**MVP 구현:**
- 향수 추가 시: URL 입력 (빠른 데이터 입력)
- 향후: Storage 업로드 기능 추가

---

### 4. 검색 방식
**결정:** ✅ **Supabase ILIKE 쿼리**

**근거:** nostum_app/docs/patterns/SEARCH_PATTERN.md
- 최소 2자 이상 검색
- Rate Limiting: 5초에 3번

**검색 필드:**
- 사용자: 닉네임 + 이메일
- 게시글: 제목 + 내용 + 작성자
- 향수: 한글명 + 영문명 + 브랜드명

**구현 예시:**
```typescript
const { data, error } = await supabase
  .from('community_posts')
  .select('*')
  .or(`title.ilike.%${query}%,content.ilike.%${query}%`)
  .eq('is_deleted', false)
```

---

### 5. 랜덤 데이터 품질
**결정:** ✅ **간단한 텍스트 템플릿**

**이유:**
- MVP에 충분
- 빠른 구현
- 필요시 나중에 개선

**템플릿 예시:**
```typescript
const titles = [
  "테스트 게시글 1",
  "테스트 게시글 2",
  "향수 추천 테스트",
  "리뷰 작성 테스트",
]

const contents = [
  "테스트 내용입니다.",
  "이것은 테스트 게시글입니다.",
  "데이터 테스트를 위한 내용입니다.",
]
```

---

## 🤔 MVP에서 보류된 사항 (Phase 2 이후)

### 6. 권한 관리 세분화
- **현재:** `role = 'admin'` (모든 권한)
- **향후:** super_admin, content_admin, user_admin, data_admin
- **시기:** Phase 2

### 7. 로그 기록 시스템
- **기능:** 관리자 액션 로그 (admin_logs 테이블)
- **시기:** Phase 2

### 8. 통계 차트
- **기능:** 일별 가입자, 게시글, 카테고리 분포
- **시기:** Phase 2

### 9. 사용자 상세 페이지
- **기능:** /admin/users/[id] 상세 조회
- **시기:** Phase 2

### 10. 계정 정지 기능
- **기능:** 7일/30일/영구 정지, 정지 사유
- **시기:** Phase 2

### 11. 게시글 수정 기능
- **기능:** 관리자가 게시글 내용 직접 수정
- **시기:** Phase 2

### 12. 향수 일괄 추가
- **기능:** CSV 파일 업로드
- **시기:** Phase 2

---

## 📋 개발 가이드라인

### MVP 개발 시 준수 사항

1. **페이지네이션**
   - 모든 목록: 50개/페이지
   - Offset 기반 사용
   - 페이지 번호 표시

2. **검색**
   - 최소 2자 검색
   - ILIKE 쿼리 사용
   - Rate Limiting 적용

3. **이미지**
   - URL 입력 방식
   - 향후 Storage 업로드 추가 대비

4. **테스트 데이터**
   - 간단한 템플릿
   - 1초에 10개씩 생성
   - 최대 100개 제한

5. **권한**
   - 현재는 admin 하나만
   - 세분화는 Phase 2

---

## 🎯 다음 작업

**Day 4 개발 시작 가능:**

### 사용자 관리 (오전)
- [x] 페이지네이션: Offset 기반, 50개/페이지 ✅
- [x] 검색: 닉네임 + 이메일, ILIKE ✅
- [ ] 권한 변경: user ↔ admin

### 게시글 관리 (오후)
- [x] 페이지네이션: Offset 기반, 50개/페이지 ✅
- [x] 검색: 제목 + 내용, ILIKE ✅
- [x] 랜덤 생성: 간단한 템플릿, 10개/초 ✅
- [ ] 삭제/고정 기능

### 향수 관리 (Day 5)
- [x] 이미지: URL 입력 ✅
- [ ] 노트 입력: 자유 태그
- [ ] 추가/수정 폼

---

**모든 주요 결정이 완료되어 즉시 개발을 시작할 수 있습니다!** 🚀


