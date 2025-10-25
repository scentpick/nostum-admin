# 데이터 관리 패턴

> **작성일:** 2025-10-13  
> **버전:** 1.0  
> **상태:** 개발 예정

---

## 1. 개요

Nostum Admin에서 사용하는 데이터 조회, 생성, 수정, 삭제 패턴

---

## 2. 데이터 조회 패턴

### 2.1 기본 조회 (Server Component)

```typescript
// src/app/(admin)/users/page.tsx
import { createClient } from '@/lib/supabase/server'

export default async function UsersPage() {
  const supabase = await createClient()
  
  const { data: users, error } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(50)
  
  if (error) {
    return <div>에러: {error.message}</div>
  }
  
  return <UserTable users={users} />
}
```

---

### 2.2 페이지네이션

#### Offset 기반 (추천)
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

// 총 페이지 수
const totalPages = Math.ceil(count / pageSize)
```

#### Cursor 기반 (대량 데이터)
```typescript
const lastCreatedAt = '2025-01-01T00:00:00Z'

const { data, error } = await supabase
  .from('profiles')
  .select('*')
  .lt('created_at', lastCreatedAt)
  .order('created_at', { ascending: false })
  .limit(50)
```

---

### 2.3 검색

#### 단순 검색 (ILIKE)
```typescript
const searchTerm = 'john'

const { data, error } = await supabase
  .from('profiles')
  .select('*')
  .or(`nickname.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%`)
```

#### 전문 검색 (GIN + Trigram)
```typescript
// 게시글 검색 (인덱스 활용)
const { data, error } = await supabase
  .from('community_posts')
  .select('*')
  .textSearch('title', searchTerm, {
    type: 'websearch',
    config: 'korean'
  })
```

---

### 2.4 필터

```typescript
// 단일 필터
const { data } = await supabase
  .from('profiles')
  .select('*')
  .eq('role', 'admin')

// 다중 필터
const { data } = await supabase
  .from('community_posts')
  .select('*')
  .eq('category_id', categoryId)
  .eq('is_deleted', false)
  .gte('created_at', startDate)
  .lte('created_at', endDate)
```

---

### 2.5 조인 (JOIN)

```typescript
// 게시글 + 작성자 + 카테고리
const { data, error } = await supabase
  .from('community_posts')
  .select(`
    *,
    author:profiles!user_id (
      id,
      nickname,
      role
    ),
    category:board_categories!category_id (
      id,
      name,
      slug
    )
  `)
  .eq('is_deleted', false)
```

---

### 2.6 집계 (COUNT, SUM)

```typescript
// 사용자별 게시글 수
const { data, error } = await supabase
  .from('profiles')
  .select(`
    id,
    nickname,
    posts:community_posts(count)
  `)

// 결과: [{ id: '...', nickname: 'user1', posts: [{ count: 5 }] }]
```

---

## 3. 데이터 생성 패턴

### 3.1 단일 생성

```typescript
'use client'

import { createClient } from '@/lib/supabase/client'

export default function CreatePostForm() {
  const supabase = createClient()
  
  const handleSubmit = async (formData: FormData) => {
    const { data, error } = await supabase
      .from('community_posts')
      .insert({
        user_id: userId,
        category_id: categoryId,
        title: formData.get('title'),
        content: formData.get('content'),
      })
      .select()
      .single()
    
    if (error) {
      alert('에러: ' + error.message)
      return
    }
    
    alert('생성 완료!')
  }
  
  return <form onSubmit={handleSubmit}>...</form>
}
```

---

### 3.2 일괄 생성

```typescript
// 여러 게시글 한 번에 생성
const posts = [
  { user_id: '...', category_id: '...', title: '제목1', content: '내용1' },
  { user_id: '...', category_id: '...', title: '제목2', content: '내용2' },
  // ... 최대 1000개
]

const { data, error } = await supabase
  .from('community_posts')
  .insert(posts)
  .select()

// 속도 제한 (1초에 10개씩)
for (let i = 0; i < posts.length; i += 10) {
  const batch = posts.slice(i, i + 10)
  await supabase.from('community_posts').insert(batch)
  await new Promise(resolve => setTimeout(resolve, 1000))
}
```

---

### 3.3 React Hook Form 사용

```typescript
'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

const schema = z.object({
  title: z.string().min(1, '제목을 입력해주세요'),
  content: z.string().min(1, '내용을 입력해주세요'),
})

type FormData = z.infer<typeof schema>

export default function PostForm() {
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema)
  })
  
  const onSubmit = async (data: FormData) => {
    const supabase = createClient()
    const { error } = await supabase
      .from('community_posts')
      .insert(data)
    
    if (error) {
      alert('에러: ' + error.message)
    }
  }
  
  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <input {...register('title')} />
      {errors.title && <p>{errors.title.message}</p>}
      
      <textarea {...register('content')} />
      {errors.content && <p>{errors.content.message}</p>}
      
      <button type="submit">생성</button>
    </form>
  )
}
```

---

## 4. 데이터 수정 패턴

### 4.1 단일 수정

```typescript
const { data, error } = await supabase
  .from('profiles')
  .update({ role: 'admin' })
  .eq('id', userId)
  .select()
  .single()
```

---

### 4.2 일괄 수정

```typescript
// 여러 게시글 한 번에 삭제 (소프트 삭제)
const postIds = ['id1', 'id2', 'id3']

const { data, error } = await supabase
  .from('community_posts')
  .update({
    is_deleted: true,
    deleted_at: new Date().toISOString(),
    deleted_by: adminId
  })
  .in('id', postIds)
```

---

### 4.3 낙관적 업데이트 (Optimistic Update)

```typescript
'use client'

import { useState } from 'react'

export default function RoleToggle({ user }) {
  const [role, setRole] = useState(user.role)
  const [loading, setLoading] = useState(false)
  
  const handleToggle = async () => {
    const newRole = role === 'user' ? 'admin' : 'user'
    
    // 1. 즉시 UI 업데이트 (낙관적)
    setRole(newRole)
    setLoading(true)
    
    // 2. 서버 업데이트
    const supabase = createClient()
    const { error } = await supabase
      .from('profiles')
      .update({ role: newRole })
      .eq('id', user.id)
    
    setLoading(false)
    
    // 3. 에러 시 롤백
    if (error) {
      setRole(role) // 원래 값으로 복구
      alert('에러: ' + error.message)
    }
  }
  
  return (
    <button onClick={handleToggle} disabled={loading}>
      {role} {loading && '(처리 중...)'}
    </button>
  )
}
```

---

## 5. 데이터 삭제 패턴

### 5.1 소프트 삭제 (추천)

```typescript
// 게시글 소프트 삭제
const { data, error } = await supabase
  .from('community_posts')
  .update({
    is_deleted: true,
    deleted_at: new Date().toISOString(),
    deleted_by: adminId
  })
  .eq('id', postId)
```

---

### 5.2 하드 삭제 (주의)

```typescript
// 실제 데이터 삭제 (복구 불가)
const { data, error } = await supabase
  .from('community_posts')
  .delete()
  .eq('id', postId)

// 확인 다이얼로그 필수
if (confirm('정말 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.')) {
  // 삭제 실행
}
```

---

## 6. TanStack Table 패턴

### 6.1 기본 설정

```typescript
'use client'

import {
  useReactTable,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  ColumnDef,
} from '@tanstack/react-table'

interface User {
  id: string
  nickname: string
  email: string
  role: string
  created_at: string
}

const columns: ColumnDef<User>[] = [
  {
    accessorKey: 'nickname',
    header: '닉네임',
  },
  {
    accessorKey: 'email',
    header: '이메일',
  },
  {
    accessorKey: 'role',
    header: '역할',
    cell: ({ row }) => (
      <span className={row.original.role === 'admin' ? 'text-red-500' : ''}>
        {row.original.role}
      </span>
    ),
  },
  {
    accessorKey: 'created_at',
    header: '가입일',
    cell: ({ row }) => new Date(row.original.created_at).toLocaleDateString(),
  },
]

export default function UserTable({ users }: { users: User[] }) {
  const table = useReactTable({
    data: users,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  })
  
  return (
    <div>
      <table>
        <thead>
          {table.getHeaderGroups().map(headerGroup => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map(header => (
                <th key={header.id}>
                  {header.isPlaceholder ? null : (
                    <div
                      onClick={header.column.getToggleSortingHandler()}
                      className="cursor-pointer"
                    >
                      {flexRender(
                        header.column.columnDef.header,
                        header.getContext()
                      )}
                      {{
                        asc: ' 🔼',
                        desc: ' 🔽',
                      }[header.column.getIsSorted() as string] ?? null}
                    </div>
                  )}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map(row => (
            <tr key={row.id}>
              {row.getVisibleCells().map(cell => (
                <td key={cell.id}>
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      
      {/* 페이지네이션 */}
      <div>
        <button
          onClick={() => table.previousPage()}
          disabled={!table.getCanPreviousPage()}
        >
          이전
        </button>
        <span>
          {table.getState().pagination.pageIndex + 1} / {table.getPageCount()}
        </span>
        <button
          onClick={() => table.nextPage()}
          disabled={!table.getCanNextPage()}
        >
          다음
        </button>
      </div>
    </div>
  )
}
```

---

### 6.2 일괄 선택

```typescript
const columns: ColumnDef<User>[] = [
  {
    id: 'select',
    header: ({ table }) => (
      <input
        type="checkbox"
        checked={table.getIsAllRowsSelected()}
        onChange={table.getToggleAllRowsSelectedHandler()}
      />
    ),
    cell: ({ row }) => (
      <input
        type="checkbox"
        checked={row.getIsSelected()}
        onChange={row.getToggleSelectedHandler()}
      />
    ),
  },
  // ... 다른 컬럼
]

// 선택된 행 가져오기
const selectedRows = table.getSelectedRowModel().rows
const selectedIds = selectedRows.map(row => row.original.id)
```

---

## 7. 로딩 & 에러 상태

### 7.1 로딩 상태

```typescript
'use client'

import { useState, useEffect } from 'react'

export default function UsersPage() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  
  useEffect(() => {
    const fetchUsers = async () => {
      const supabase = createClient()
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
      
      if (!error) {
        setUsers(data)
      }
      setLoading(false)
    }
    
    fetchUsers()
  }, [])
  
  if (loading) {
    return <div>로딩 중...</div>
  }
  
  return <UserTable users={users} />
}
```

---

### 7.2 에러 처리

```typescript
const [error, setError] = useState<string | null>(null)

const fetchData = async () => {
  try {
    const { data, error } = await supabase.from('profiles').select('*')
    
    if (error) throw error
    
    setUsers(data)
  } catch (err) {
    setError(err instanceof Error ? err.message : '알 수 없는 에러')
  }
}

if (error) {
  return <div className="text-red-500">에러: {error}</div>
}
```

---

## 8. 실시간 업데이트 (선택)

```typescript
'use client'

import { useEffect } from 'react'

export default function RealtimeUsers() {
  const [users, setUsers] = useState([])
  const supabase = createClient()
  
  useEffect(() => {
    // 초기 데이터 로드
    const fetchUsers = async () => {
      const { data } = await supabase.from('profiles').select('*')
      setUsers(data || [])
    }
    fetchUsers()
    
    // 실시간 구독
    const channel = supabase
      .channel('profiles-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setUsers(prev => [...prev, payload.new])
          } else if (payload.eventType === 'UPDATE') {
            setUsers(prev => prev.map(u => 
              u.id === payload.new.id ? payload.new : u
            ))
          } else if (payload.eventType === 'DELETE') {
            setUsers(prev => prev.filter(u => u.id !== payload.old.id))
          }
        }
      )
      .subscribe()
    
    return () => {
      supabase.removeChannel(channel)
    }
  }, [supabase])
  
  return <UserTable users={users} />
}
```

---

## 9. 참고 자료

- [Supabase JavaScript Client](https://supabase.com/docs/reference/javascript/introduction)
- [TanStack Table 문서](https://tanstack.com/table/latest)
- [React Hook Form 문서](https://react-hook-form.com/)
- [Zod 문서](https://zod.dev/)


