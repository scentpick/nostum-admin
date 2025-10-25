# 관리자 인증 패턴

> **작성일:** 2025-10-13  
> **버전:** 1.0  
> **상태:** 구현 완료

---

## 1. 개요

Nostum Admin에서 사용하는 인증 패턴 및 권한 체크 방식

---

## 2. 인증 방식

### 2.1 구글 OAuth

#### 선택 이유
- 이메일/비밀번호 관리 불필요
- 보안성 높음
- 사용자 편의성

#### 설정 (Supabase)
```typescript
// .env.local
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

---

## 3. 클라이언트 설정

### 3.1 브라우저용 클라이언트

```typescript
// src/lib/supabase/client.ts
import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
```

**사용 예시:**
```typescript
'use client'

import { createClient } from '@/lib/supabase/client'

export default function ClientComponent() {
  const supabase = createClient()
  
  const handleLogin = async () => {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`
      }
    })
  }
  
  return <button onClick={handleLogin}>로그인</button>
}
```

---

### 3.2 서버용 클라이언트

```typescript
// src/lib/supabase/server.ts
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // Server Component에서 호출된 경우 무시
          }
        },
      },
    }
  )
}
```

**사용 예시:**
```typescript
// Server Component
import { createClient } from '@/lib/supabase/server'

export default async function ServerComponent() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  return <div>{user?.email}</div>
}
```

---

## 4. 로그인 플로우

### 4.1 로그인 페이지

```typescript
// src/app/(auth)/login/page.tsx
'use client'

import { createClient } from '@/lib/supabase/client'
import { useRouter, useSearchParams } from 'next/navigation'

export default function LoginPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = createClient()
  
  const handleGoogleLogin = async () => {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`
      }
    })
  }
  
  // 에러 메시지 표시
  const error = searchParams.get('error')
  
  return (
    <div>
      {error === 'unauthorized' && (
        <p>관리자 권한이 필요합니다.</p>
      )}
      <button onClick={handleGoogleLogin}>
        구글로 로그인
      </button>
    </div>
  )
}
```

---

### 4.2 OAuth 콜백

```typescript
// src/app/auth/callback/route.ts
import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')

  if (code) {
    const supabase = await createClient()
    await supabase.auth.exchangeCodeForSession(code)
    
    // 사용자 정보 조회
    const { data: { user } } = await supabase.auth.getUser()
    
    if (user) {
      // profiles 테이블에서 role 확인
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single()
      
      // 관리자 권한 체크
      if (profile?.role === 'admin') {
        return NextResponse.redirect(new URL('/admin/dashboard', request.url))
      } else {
        return NextResponse.redirect(new URL('/login?error=unauthorized', request.url))
      }
    }
  }

  return NextResponse.redirect(new URL('/login', request.url))
}
```

---

## 5. 미들웨어 (권한 체크)

### 5.1 미들웨어 설정

```typescript
// src/middleware.ts
import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value)
            supabaseResponse.cookies.set(name, value, options)
          })
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()

  // /admin/* 경로 보호
  if (request.nextUrl.pathname.startsWith('/admin')) {
    if (!user) {
      return NextResponse.redirect(new URL('/login', request.url))
    }

    // 관리자 권한 체크
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (profile?.role !== 'admin') {
      return NextResponse.redirect(new URL('/login?error=unauthorized', request.url))
    }
  }

  // 로그인한 관리자가 /login 접근 시 대시보드로 리다이렉트
  if (request.nextUrl.pathname === '/login' && user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (profile?.role === 'admin') {
      return NextResponse.redirect(new URL('/admin/dashboard', request.url))
    }
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
```

---

## 6. 권한 체크 패턴

### 6.1 Server Component에서 권한 체크

```typescript
// src/app/(admin)/dashboard/page.tsx
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export default async function DashboardPage() {
  const supabase = await createClient()
  
  // 사용자 확인
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    redirect('/login')
  }
  
  // 관리자 권한 확인
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()
  
  if (profile?.role !== 'admin') {
    redirect('/login?error=unauthorized')
  }
  
  // 대시보드 렌더링
  return <div>대시보드</div>
}
```

---

### 6.2 Client Component에서 권한 체크

```typescript
'use client'

import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

export default function ClientComponent() {
  const router = useRouter()
  const supabase = createClient()
  const [isAdmin, setIsAdmin] = useState(false)
  const [loading, setLoading] = useState(true)
  
  useEffect(() => {
    const checkAuth = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        router.push('/login')
        return
      }
      
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single()
      
      if (profile?.role !== 'admin') {
        router.push('/login?error=unauthorized')
        return
      }
      
      setIsAdmin(true)
      setLoading(false)
    }
    
    checkAuth()
  }, [router, supabase])
  
  if (loading) return <div>로딩 중...</div>
  if (!isAdmin) return null
  
  return <div>컨텐츠</div>
}
```

---

## 7. 로그아웃

```typescript
'use client'

import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

export default function LogoutButton() {
  const router = useRouter()
  const supabase = createClient()
  
  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }
  
  return <button onClick={handleLogout}>로그아웃</button>
}
```

---

## 8. 보안 고려사항

### 8.1 환경 변수
- `.env.local`에 저장
- Git에 커밋하지 않음 (`.gitignore`)
- 프로덕션에서는 환경 변수 설정

### 8.2 세션 관리
- Supabase가 자동으로 세션 관리
- 쿠키에 저장 (HttpOnly, Secure)
- 자동 갱신

### 8.3 권한 체크
- 모든 보호된 라우트에서 권한 체크
- 미들웨어에서 1차 체크
- 페이지/API에서 2차 체크

### 8.4 CSRF 방지
- Supabase가 자동으로 처리
- PKCE 플로우 사용

---

## 9. 트러블슈팅

### 9.1 "cookies() should be awaited" 에러

**문제:**
```
Error: Route "/auth/callback" used `cookies().getAll()`. 
`cookies()` should be awaited before using its value.
```

**해결:**
```typescript
// ❌ 잘못된 코드
const cookieStore = cookies()

// ✅ 올바른 코드
const cookieStore = await cookies()
```

---

### 9.2 무한 리다이렉트

**문제:**
로그인 후 `/admin/dashboard`와 `/login` 사이에서 무한 리다이렉트

**해결:**
- 미들웨어에서 조건 확인
- 로그인한 관리자는 `/login` 접근 시 대시보드로
- 비로그인 사용자는 `/admin/*` 접근 시 로그인으로

---

### 9.3 권한 체크 실패

**문제:**
`profiles` 테이블에 `role` 컬럼이 없음

**해결:**
```sql
-- profiles 테이블에 role 컬럼 추가
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'user';

-- 관리자 권한 부여
UPDATE profiles 
SET role = 'admin' 
WHERE email = 'admin@example.com';
```

---

## 10. 참고 자료

- [Supabase Auth 문서](https://supabase.com/docs/guides/auth)
- [Next.js Middleware 문서](https://nextjs.org/docs/app/building-your-application/routing/middleware)
- [Supabase SSR 문서](https://supabase.com/docs/guides/auth/server-side/nextjs)


