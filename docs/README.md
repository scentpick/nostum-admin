# Nostum Admin 문서

> **작성일:** 2025-10-13  
> **버전:** 1.0

---

## 📚 문서 구조

```
docs/
├── README.md                          # 이 문서 (문서 가이드)
├── PROJECT_OVERVIEW.md                # 프로젝트 개요
├── DEVELOPMENT_ROADMAP.md             # 개발 로드맵
├── features/                          # 기능별 상세 명세
│   ├── USER_MANAGEMENT.md            # 사용자 관리
│   ├── POST_MANAGEMENT.md            # 게시글 관리
│   └── PERFUME_MANAGEMENT.md         # 향수 관리
└── patterns/                          # 개발 패턴
    ├── ADMIN_AUTH_PATTERN.md         # 인증 패턴
    └── DATA_MANAGEMENT_PATTERN.md    # 데이터 관리 패턴
```

---

## 📖 문서 가이드

### 1. 프로젝트 이해하기

**처음 시작한다면:**
1. [PROJECT_OVERVIEW.md](PROJECT_OVERVIEW.md) - 프로젝트 전체 개요
2. [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md) - 개발 일정 및 진행 상황
3. [../README.md](../README.md) - 설치 및 실행 방법

---

### 2. 기능 개발하기

**사용자 관리 개발:**
- [features/USER_MANAGEMENT.md](features/USER_MANAGEMENT.md)
- [patterns/ADMIN_AUTH_PATTERN.md](patterns/ADMIN_AUTH_PATTERN.md)
- [patterns/DATA_MANAGEMENT_PATTERN.md](patterns/DATA_MANAGEMENT_PATTERN.md)

**게시글 관리 개발:**
- [features/POST_MANAGEMENT.md](features/POST_MANAGEMENT.md)
- [patterns/DATA_MANAGEMENT_PATTERN.md](patterns/DATA_MANAGEMENT_PATTERN.md)

**향수 관리 개발:**
- [features/PERFUME_MANAGEMENT.md](features/PERFUME_MANAGEMENT.md)
- [patterns/DATA_MANAGEMENT_PATTERN.md](patterns/DATA_MANAGEMENT_PATTERN.md)

---

### 3. 패턴 참고하기

**인증이 필요한 경우:**
- [patterns/ADMIN_AUTH_PATTERN.md](patterns/ADMIN_AUTH_PATTERN.md)
  - 구글 OAuth 로그인
  - 관리자 권한 체크
  - 미들웨어 설정
  - 세션 관리

**데이터 작업이 필요한 경우:**
- [patterns/DATA_MANAGEMENT_PATTERN.md](patterns/DATA_MANAGEMENT_PATTERN.md)
  - Supabase 쿼리
  - 페이지네이션
  - 검색 & 필터
  - TanStack Table
  - React Hook Form

---

## 🎯 빠른 참조

### 자주 찾는 코드

#### 1. Supabase 클라이언트 생성
```typescript
// 브라우저 (Client Component)
import { createClient } from '@/lib/supabase/client'
const supabase = createClient()

// 서버 (Server Component)
import { createClient } from '@/lib/supabase/server'
const supabase = await createClient()
```

#### 2. 관리자 권한 체크
```typescript
const { data: { user } } = await supabase.auth.getUser()
const { data: profile } = await supabase
  .from('profiles')
  .select('role')
  .eq('id', user.id)
  .single()

if (profile?.role !== 'admin') {
  redirect('/login?error=unauthorized')
}
```

#### 3. 데이터 조회 (페이지네이션)
```typescript
const { data, error, count } = await supabase
  .from('profiles')
  .select('*', { count: 'exact' })
  .range(0, 49)
  .order('created_at', { ascending: false })
```

#### 4. 소프트 삭제
```typescript
await supabase
  .from('community_posts')
  .update({
    is_deleted: true,
    deleted_at: new Date().toISOString(),
    deleted_by: adminId
  })
  .eq('id', postId)
```

---

## 🔍 문서 검색 팁

### 키워드로 찾기

| 찾고 싶은 내용 | 문서 |
|--------------|------|
| 로그인, OAuth, 권한 | [ADMIN_AUTH_PATTERN.md](patterns/ADMIN_AUTH_PATTERN.md) |
| 데이터 조회, 페이지네이션 | [DATA_MANAGEMENT_PATTERN.md](patterns/DATA_MANAGEMENT_PATTERN.md) |
| 사용자 목록, 권한 변경 | [USER_MANAGEMENT.md](features/USER_MANAGEMENT.md) |
| 게시글 목록, 삭제, 생성 | [POST_MANAGEMENT.md](features/POST_MANAGEMENT.md) |
| 향수 추가, 브랜드 관리 | [PERFUME_MANAGEMENT.md](features/PERFUME_MANAGEMENT.md) |
| 개발 일정, TODO | [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md) |
| 기술 스택, 프로젝트 구조 | [PROJECT_OVERVIEW.md](PROJECT_OVERVIEW.md) |

---

## 📝 문서 작성 규칙

### 1. 문서 헤더
모든 문서는 다음 헤더로 시작:
```markdown
# 문서 제목

> **작성일:** YYYY-MM-DD  
> **버전:** X.X  
> **상태:** 개발 중 / 완료 / 예정
```

### 2. 코드 블록
- 언어 명시: ` ```typescript `, ` ```sql `
- 주석으로 설명 추가
- 실행 가능한 코드 예시

### 3. 결정 필요 사항
```markdown
### 🤔 **결정 필요: 제목**
**질문:** 구체적인 질문

**옵션 A:**
- 장점
- 단점

**옵션 B:**
- 장점
- 단점

**추천:** 옵션 A (이유)
```

---

## 🔗 외부 참고 자료

### 공식 문서
- [Next.js 문서](https://nextjs.org/docs)
- [Supabase 문서](https://supabase.com/docs)
- [TanStack Table](https://tanstack.com/table/latest)
- [React Hook Form](https://react-hook-form.com/)
- [Shadcn/ui](https://ui.shadcn.com/)

### 관련 프로젝트 문서
- [nostum_app/docs/](../../nostum_app/docs/) - 메인 앱 문서
- [nostum_app/docs/DATABASE_SCHEMA_FINAL.md](../../nostum_app/docs/DATABASE_SCHEMA_FINAL.md) - DB 스키마

---

## 📌 문서 업데이트 이력

| 날짜 | 변경 내용 | 작성자 |
|------|----------|--------|
| 2025-10-13 | 초기 문서 생성 | AI Assistant |

---

## 💡 문서 개선 제안

문서에 대한 피드백이나 개선 제안이 있다면:
1. 구체적인 문제점 또는 개선 사항 설명
2. 어떤 문서를 개선해야 하는지 명시
3. 가능하면 예시 제공

---

**이 문서는 프로젝트 진행에 따라 지속적으로 업데이트됩니다.**


