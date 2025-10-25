'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { createClient } from '@/lib/supabase/client'
import { Database } from '@/lib/types/database'
import { ArrowLeft, Loader2 } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

type Category = Database['public']['Tables']['board_categories']['Row']
type Profile = Database['public']['Tables']['profiles']['Row']

export default function QuickCreatePage() {
  const [count, setCount] = useState(10)
  const [categoryId, setCategoryId] = useState('')
  const [userId, setUserId] = useState('random')
  const [categories, setCategories] = useState<Category[]>([])
  const [users, setUsers] = useState<Profile[]>([])
  const [isCreating, setIsCreating] = useState(false)
  const [progress, setProgress] = useState(0)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    fetchCategories()
    fetchUsers()
  }, [])

  const fetchCategories = async () => {
    const { data } = await supabase
      .from('board_categories')
      .select('*')
      .order('name')
    
    setCategories(data || [])
    if (data && data.length > 0) {
      setCategoryId(data[0].id)
    }
  }

  const fetchUsers = async () => {
    const { data } = await supabase
      .from('profiles')
      .select('id, nickname')
      .order('nickname')
      .limit(50)
    
    setUsers(data || [])
  }

  const generateRandomPost = (index: number, selectedUserId: string, selectedCategoryId: string) => {
    const titles = [
      '테스트 게시글',
      '향수 추천 부탁드립니다',
      '이 향수 어떤가요?',
      '향수 고민 중입니다',
      '오늘의 향수',
      '향수 질문 있습니다',
      '추천해주세요',
      '향수 후기',
      '처음 써보는 향수',
      '향수 구매 고민',
    ]

    const contents = [
      '테스트 내용입니다.',
      '향수 초보인데 추천 부탁드립니다.',
      '이 향수 써보신 분 계신가요?',
      '오늘 날씨에 어울리는 향수 추천해주세요.',
      '향수 처음 사는데 어떤 걸 사야 할까요?',
      '이 향수 지속력이 어떤가요?',
      '향수 선물하려고 하는데 추천 부탁드립니다.',
      '향수 고르는 팁 있으신가요?',
      '이 향수 가격대가 적당한가요?',
      '향수 보관 방법 알려주세요.',
    ]

    const title = `${titles[index % titles.length]} ${index + 1}`
    const content = contents[index % contents.length]

    return {
      user_id: selectedUserId,
      category_id: selectedCategoryId,
      title,
      content,
      view_count: 0,
      like_count: 0,
      comment_count: 0,
      is_pinned: false,
    }
  }

  const handleCreate = async () => {
    if (!categoryId) {
      alert('카테고리를 선택해주세요')
      return
    }

    if (count < 1 || count > 100) {
      alert('개수는 1-100 사이로 입력해주세요')
      return
    }

    try {
      setIsCreating(true)
      setProgress(0)
      console.log('게시글 생성 시작:', { count, categoryId, userId })

      // 랜덤 사용자 선택
      let selectedUserId = userId
      if (userId === 'random') {
        if (users.length === 0) {
          alert('사용자가 없습니다')
          return
        }
        selectedUserId = users[Math.floor(Math.random() * users.length)].id
      }

      // 게시글 생성 (10개씩 배치)
      const batchSize = 10
      const totalBatches = Math.ceil(count / batchSize)

      for (let i = 0; i < count; i += batchSize) {
        const currentBatch = Math.floor(i / batchSize) + 1
        const batchCount = Math.min(batchSize, count - i)
        
        console.log(`배치 ${currentBatch}/${totalBatches} 생성 중... (${batchCount}개)`)

        const posts = Array.from({ length: batchCount }, (_, idx) => {
          // 랜덤 사용자 선택 (배치마다)
          const randomUserId = userId === 'random'
            ? users[Math.floor(Math.random() * users.length)].id
            : selectedUserId

          return generateRandomPost(i + idx, randomUserId, categoryId)
        })

        const { error } = await supabase
          .from('community_posts')
          .insert(posts)

        if (error) {
          console.error('배치 생성 에러:', error)
          throw error
        }

        setProgress(Math.round(((i + batchCount) / count) * 100))
        
        // 1초 대기 (Rate Limit 방지)
        if (i + batchSize < count) {
          await new Promise(resolve => setTimeout(resolve, 1000))
        }
      }

      console.log('게시글 생성 완료')
      alert(`${count}개의 게시글이 생성되었습니다!`)
      router.push('/admin/posts')
    } catch (error) {
      console.error('게시글 생성 실패:', error)
      alert(`생성 실패: ${error instanceof Error ? error.message : '알 수 없는 오류'}`)
    } finally {
      setIsCreating(false)
      setProgress(0)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/admin/posts">
          <Button variant="outline" size="sm">
            <ArrowLeft className="w-4 h-4 mr-2" />
            돌아가기
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">빠른 게시글 생성</h1>
          <p className="text-gray-600 mt-2">
            테스트용 게시글을 빠르게 생성합니다
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>생성 옵션</CardTitle>
          <CardDescription>
            게시글 생성 옵션을 선택하세요
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* 개수 선택 */}
          <div className="space-y-2">
            <Label htmlFor="count">생성 개수 (1-100)</Label>
            <Input
              id="count"
              type="number"
              min={1}
              max={100}
              value={count}
              onChange={(e) => setCount(parseInt(e.target.value) || 1)}
              disabled={isCreating}
            />
            <p className="text-xs text-gray-500">
              1초에 10개씩 생성됩니다 (약 {Math.ceil(count / 10)}초 소요)
            </p>
          </div>

          {/* 카테고리 선택 */}
          <div className="space-y-2">
            <Label htmlFor="category">카테고리</Label>
            <Select value={categoryId} onValueChange={setCategoryId} disabled={isCreating}>
              <SelectTrigger>
                <SelectValue placeholder="카테고리 선택" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* 작성자 선택 */}
          <div className="space-y-2">
            <Label htmlFor="user">작성자</Label>
            <Select value={userId} onValueChange={setUserId} disabled={isCreating}>
              <SelectTrigger>
                <SelectValue placeholder="작성자 선택" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="random">랜덤 사용자</SelectItem>
                {users.map((user) => (
                  <SelectItem key={user.id} value={user.id}>
                    {user.nickname}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* 진행 상태 */}
          {isCreating && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>생성 중...</span>
                <span>{progress}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {/* 생성 버튼 */}
          <Button
            onClick={handleCreate}
            disabled={isCreating || !categoryId}
            className="w-full"
            size="lg"
          >
            {isCreating ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                생성 중... ({progress}%)
              </>
            ) : (
              `${count}개 게시글 생성하기`
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}


