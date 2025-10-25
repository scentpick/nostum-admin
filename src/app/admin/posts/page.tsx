'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { createClient } from '@/lib/supabase/client'
import { Database } from '@/lib/types/database'
import { Search, ChevronLeft, ChevronRight, Trash2, Pin, PinOff, Plus } from 'lucide-react'
import Link from 'next/link'

type Post = Database['public']['Tables']['community_posts']['Row']

interface PostWithAuthor extends Post {
  author_nickname: string
  category_name: string
}

export default function PostsPage() {
  const [posts, setPosts] = useState<PostWithAuthor[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterType, setFilterType] = useState<'all' | 'pinned' | string>('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [selectedPosts, setSelectedPosts] = useState<string[]>([])
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isPinDialogOpen, setIsPinDialogOpen] = useState(false)
  const [selectedPostForPin, setSelectedPostForPin] = useState<PostWithAuthor | null>(null)
  const [pinCategoryIds, setPinCategoryIds] = useState<string[]>([])
  const [categories, setCategories] = useState<any[]>([])

  const pageSize = 50
  const supabase = createClient()

  useEffect(() => {
    fetchCategories()
  }, [])

  const fetchCategories = async () => {
    const { data } = await supabase
      .from('board_categories')
      .select('*')
      .order('name')
    
    setCategories(data || [])
  }

  const fetchPosts = async (page: number = 1, search: string = '', filter: string = 'all') => {
    try {
      setIsLoading(true)
      console.log('게시글 조회 시작:', { page, search })

      const from = (page - 1) * pageSize
      const to = from + pageSize - 1

      let query = supabase
        .from('community_posts')
        .select(`
          *,
          author:profiles!user_id(nickname),
          category:board_categories!category_id(name, id)
        `)
        .eq('is_deleted', false)

      // 필터 적용
      if (filter === 'pinned') {
        query = query.eq('is_pinned', true)
      } else if (filter !== 'all') {
        // 특정 카테고리 필터
        query = query.eq('category_id', filter)
      }

      if (search.trim()) {
        query = query.or(`title.ilike.%${search}%,content.ilike.%${search}%`)
      }

      // 전체 데이터 조회
      const { data: allPosts, error } = await query
        .order('is_pinned', { ascending: false })
        .order('created_at', { ascending: false })

      if (error) {
        console.error('게시글 조회 에러:', error)
        throw error
      }

      console.log('조회된 게시글 수:', allPosts?.length)

      // 페이지네이션
      const allData = allPosts || []
      const postsWithAuthor = allData.map(post => ({
        ...post,
        author_nickname: post.author?.nickname || '알 수 없음',
        category_name: post.category?.name || '미분류',
      }))

      setPosts(postsWithAuthor.slice(from, to + 1))
      setTotalCount(allData.length)
      setTotalPages(Math.ceil(allData.length / pageSize))
      setCurrentPage(page)
    } catch (error) {
      console.error('게시글 조회 실패:', error)
      alert(`게시글 조회 실패: ${error instanceof Error ? error.message : '알 수 없는 오류'}`)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchPosts(1, searchQuery, filterType)
  }, [filterType])

  const handleSearch = () => {
    if (searchQuery.trim() && searchQuery.trim().length < 2) {
      alert('검색어는 최소 2자 이상 입력해주세요')
      return
    }
    fetchPosts(1, searchQuery, filterType)
  }

  const handlePageChange = (page: number) => {
    fetchPosts(page, searchQuery, filterType)
  }

  const handleFilterChange = (filter: string) => {
    setFilterType(filter)
    setCurrentPage(1)
  }

  const togglePostSelection = (postId: string) => {
    setSelectedPosts(prev =>
      prev.includes(postId)
        ? prev.filter(id => id !== postId)
        : [...prev, postId]
    )
  }

  const toggleAllSelection = () => {
    if (selectedPosts.length === posts.length) {
      setSelectedPosts([])
    } else {
      setSelectedPosts(posts.map(p => p.id))
    }
  }

  const handleDelete = async () => {
    if (selectedPosts.length === 0) return

    try {
      setIsDeleting(true)
      console.log('게시글 삭제 시작:', selectedPosts)

      const { data: { user } } = await supabase.auth.getUser()

      const { error } = await supabase
        .from('community_posts')
        .update({
          is_deleted: true,
          deleted_at: new Date().toISOString(),
          deleted_by: user?.id
        })
        .in('id', selectedPosts)

      if (error) {
        console.error('삭제 에러:', error)
        throw error
      }

      console.log('삭제 성공')
      setIsDeleteDialogOpen(false)
      setSelectedPosts([])
      await fetchPosts(currentPage, searchQuery)
      alert(`${selectedPosts.length}개의 게시글이 삭제되었습니다.`)
    } catch (error) {
      console.error('게시글 삭제 실패:', error)
      alert(`삭제 실패: ${error instanceof Error ? error.message : '알 수 없는 오류'}`)
    } finally {
      setIsDeleting(false)
    }
  }

  const openPinDialog = (post: PostWithAuthor) => {
    setSelectedPostForPin(post)
    // 공지사항 카테고리 제외한 모든 게시판 선택
    const nonNoticeCategories = categories.filter(c => c.name !== '공지사항').map(c => c.id)
    setPinCategoryIds(nonNoticeCategories)
    setIsPinDialogOpen(true)
  }

  const togglePinCategory = (categoryId: string) => {
    setPinCategoryIds(prev =>
      prev.includes(categoryId)
        ? prev.filter(id => id !== categoryId)
        : [...prev, categoryId]
    )
  }

  const handlePin = async () => {
    if (!selectedPostForPin || pinCategoryIds.length === 0) {
      alert('최소 하나의 게시판을 선택해주세요')
      return
    }

    try {
      console.log('공지사항 고정:', { 
        postId: selectedPostForPin.id, 
        categoryIds: pinCategoryIds
      })

      // 공지사항을 고정으로 설정
      const { error } = await supabase
        .from('community_posts')
        .update({ 
          is_pinned: true
        })
        .eq('id', selectedPostForPin.id)

      if (error) {
        console.error('고정 에러:', error)
        throw error
      }

      console.log('고정 성공')
      setIsPinDialogOpen(false)
      setSelectedPostForPin(null)
      setPinCategoryIds([])
      await fetchPosts(currentPage, searchQuery, filterType)
      alert(`${pinCategoryIds.length}개 게시판에 공지사항으로 고정되었습니다.`)
    } catch (error) {
      console.error('공지사항 고정 실패:', error)
      alert(`고정 실패: ${error instanceof Error ? error.message : '알 수 없는 오류'}`)
    }
  }

  const handleUnpin = async (postId: string) => {
    try {
      const { error } = await supabase
        .from('community_posts')
        .update({ is_pinned: false })
        .eq('id', postId)

      if (error) throw error

      await fetchPosts(currentPage, searchQuery, filterType)
      alert('공지사항 고정이 해제되었습니다.')
    } catch (error) {
      console.error('고정 해제 실패:', error)
      alert(`고정 해제 실패: ${error instanceof Error ? error.message : '알 수 없는 오류'}`)
    }
  }

  if (isLoading && posts.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">게시글 관리</h1>
          <p className="text-gray-600 mt-2">로딩 중...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">게시글 관리</h1>
          <p className="text-gray-600 mt-2">
            전체 {totalCount.toLocaleString()}개의 게시글
          </p>
        </div>
        <Link href="/admin/posts/quick-create">
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            빠른 생성
          </Button>
        </Link>
      </div>

      {/* 필터 & 검색 */}
      <Card>
        <CardHeader>
          <CardTitle>필터 & 검색</CardTitle>
          <CardDescription>게시판을 필터링하고 검색하세요</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* 필터 버튼 */}
          <div className="flex gap-2 flex-wrap">
            <Button
              variant={filterType === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => handleFilterChange('all')}
            >
              전체
            </Button>
            <Button
              variant={filterType === 'pinned' ? 'default' : 'outline'}
              size="sm"
              onClick={() => handleFilterChange('pinned')}
            >
              공지사항
            </Button>
            {categories.map((category) => (
              <Button
                key={category.id}
                variant={filterType === category.id ? 'default' : 'outline'}
                size="sm"
                onClick={() => handleFilterChange(category.id)}
              >
                {category.name}
              </Button>
            ))}
          </div>

          {/* 검색 바 */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="제목 또는 내용 검색 (최소 2자)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                className="pl-10"
              />
            </div>
            <Button onClick={handleSearch}>
              검색
            </Button>
            {selectedPosts.length > 0 && (
              <Button
                variant="destructive"
                onClick={() => setIsDeleteDialogOpen(true)}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                선택 삭제 ({selectedPosts.length})
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 게시글 목록 테이블 */}
      <Card>
        <CardHeader>
          <CardTitle>게시글 목록</CardTitle>
          <CardDescription>
            페이지 {currentPage} / {totalPages}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <input
                      type="checkbox"
                      checked={selectedPosts.length === posts.length && posts.length > 0}
                      onChange={toggleAllSelection}
                      className="cursor-pointer"
                    />
                  </TableHead>
                  <TableHead>제목</TableHead>
                  <TableHead>카테고리</TableHead>
                  <TableHead>작성자</TableHead>
                  <TableHead>상태</TableHead>
                  <TableHead>조회</TableHead>
                  <TableHead>댓글</TableHead>
                  <TableHead>좋아요</TableHead>
                  <TableHead>작성일</TableHead>
                  <TableHead>액션</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {posts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center text-gray-500">
                      게시글이 없습니다
                    </TableCell>
                  </TableRow>
                ) : (
                  posts.map((post) => (
                    <TableRow key={post.id} className={post.is_deleted ? 'bg-gray-50' : ''}>
                      <TableCell>
                        <input
                          type="checkbox"
                          checked={selectedPosts.includes(post.id)}
                          onChange={() => togglePostSelection(post.id)}
                          className="cursor-pointer"
                        />
                      </TableCell>
                      <TableCell className="font-medium max-w-xs truncate">
                        <Link href={`/admin/posts/${post.id}`} className="hover:text-blue-600">
                          <div className="flex items-center gap-2">
                            {post.is_pinned && (
                              <Pin className="w-4 h-4 text-blue-500" />
                            )}
                            {post.title}
                          </div>
                        </Link>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{post.category_name}</Badge>
                      </TableCell>
                      <TableCell>{post.author_nickname}</TableCell>
                      <TableCell>
                        {post.is_deleted ? (
                          <div>
                            <Badge variant="destructive">삭제됨</Badge>
                            {post.deleted_at && (
                              <p className="text-xs text-gray-500 mt-1">
                                {new Date(post.deleted_at).toLocaleDateString('ko-KR')}
                              </p>
                            )}
                          </div>
                        ) : (
                          <Badge variant="outline">활성</Badge>
                        )}
                      </TableCell>
                      <TableCell>{post.view_count}</TableCell>
                      <TableCell>{post.comment_count}</TableCell>
                      <TableCell>{post.like_count}</TableCell>
                      <TableCell>
                        {new Date(post.created_at).toLocaleDateString('ko-KR')}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          {/* 공지사항 카테고리만 고정 가능 */}
                          {post.category_name === '공지사항' && (
                            post.is_pinned ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleUnpin(post.id)}
                                title="고정 해제"
                              >
                                <PinOff className="w-4 h-4" />
                              </Button>
                            ) : (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => openPinDialog(post)}
                                title="공지사항 고정"
                              >
                                <Pin className="w-4 h-4" />
                              </Button>
                            )
                          )}
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => {
                              setSelectedPosts([post.id])
                              setIsDeleteDialogOpen(true)
                            }}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* 페이지네이션 */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <div className="text-sm text-gray-600">
                {(currentPage - 1) * pageSize + 1}-
                {Math.min(currentPage * pageSize, totalCount)} / {totalCount}개
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className="w-4 h-4" />
                  이전
                </Button>
                <div className="flex items-center gap-2">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    const pageNum = currentPage <= 3 
                      ? i + 1 
                      : currentPage >= totalPages - 2
                      ? totalPages - 4 + i
                      : currentPage - 2 + i
                    
                    if (pageNum < 1 || pageNum > totalPages) return null
                    
                    return (
                      <Button
                        key={pageNum}
                        variant={currentPage === pageNum ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => handlePageChange(pageNum)}
                      >
                        {pageNum}
                      </Button>
                    )
                  })}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                >
                  다음
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 공지사항 고정 다이얼로그 */}
      <Dialog open={isPinDialogOpen} onOpenChange={setIsPinDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>공지사항 고정</DialogTitle>
            <DialogDescription>
              {selectedPostForPin?.title}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div>
              <Label>고정할 게시판 선택 (복수 선택 가능)</Label>
              <div className="mt-3 space-y-2">
                {categories
                  .filter(c => c.name !== '공지사항')
                  .map((category) => (
                    <div key={category.id} className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id={`category-${category.id}`}
                        checked={pinCategoryIds.includes(category.id)}
                        onChange={() => togglePinCategory(category.id)}
                        className="w-4 h-4 cursor-pointer"
                      />
                      <label
                        htmlFor={`category-${category.id}`}
                        className="text-sm font-medium cursor-pointer"
                      >
                        {category.name}
                      </label>
                    </div>
                  ))}
              </div>
            </div>
            <p className="text-sm text-gray-600">
              💡 선택한 게시판들의 상단에 공지사항으로 표시됩니다.
            </p>
            <p className="text-xs text-gray-500">
              ℹ️ 현재: {pinCategoryIds.length}개 게시판 선택됨
            </p>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsPinDialogOpen(false)
                setSelectedPostForPin(null)
                setPinCategoryIds([])
              }}
            >
              취소
            </Button>
            <Button 
              onClick={handlePin}
              disabled={pinCategoryIds.length === 0}
            >
              {pinCategoryIds.length}개 게시판에 고정
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 삭제 확인 다이얼로그 */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>게시글 삭제</DialogTitle>
            <DialogDescription>
              선택한 {selectedPosts.length}개의 게시글을 삭제하시겠습니까?
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-gray-600">
              ⚠️ 이 작업은 소프트 삭제로 처리되며, 필요시 복구할 수 있습니다.
            </p>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsDeleteDialogOpen(false)
                setSelectedPosts([])
              }}
              disabled={isDeleting}
            >
              취소
            </Button>
            <Button 
              variant="destructive"
              onClick={handleDelete} 
              disabled={isDeleting}
            >
              {isDeleting ? '삭제 중...' : '삭제'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

