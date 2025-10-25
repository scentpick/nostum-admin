'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import Link from 'next/link'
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
import { Search, ChevronLeft, ChevronRight } from 'lucide-react'

type Profile = Database['public']['Tables']['profiles']['Row']

interface UserWithStats extends Profile {
  post_count: number
  comment_count: number
  review_count: number
}

export default function UsersPage() {
  const [users, setUsers] = useState<UserWithStats[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'deleted'>('active')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [selectedUser, setSelectedUser] = useState<UserWithStats | null>(null)
  const [isRoleDialogOpen, setIsRoleDialogOpen] = useState(false)
  const [isChangingRole, setIsChangingRole] = useState(false)
  const [isNicknameDialogOpen, setIsNicknameDialogOpen] = useState(false)
  const [newNickname, setNewNickname] = useState('')
  const [isChangingNickname, setIsChangingNickname] = useState(false)

  const pageSize = 50
  const supabase = createClient()

  const fetchUsers = async (page: number = 1, search: string = '') => {
    try {
      setIsLoading(true)

      // 페이지네이션
      const from = (page - 1) * pageSize
      const to = from + pageSize - 1

      // 검색 조건이 있을 때와 없을 때 다르게 처리
      let count = 0
      let profilesData = []

      if (search.trim()) {
        // 검색어가 있는 경우 - nickname과 email 검색
        const { data, error: profilesError } = await supabase
          .from('profiles')
          .select('*')
          .or(`nickname.ilike.%${search}%,email.ilike.%${search}%`)
          .order('created_at', { ascending: false })

        if (profilesError) {
          console.error('Profiles error:', {
            message: profilesError.message,
            details: profilesError.details,
            hint: profilesError.hint,
            code: profilesError.code
          })
          throw new Error(`Profiles error: ${profilesError.message || JSON.stringify(profilesError)}`)
        }

        // 전체 데이터에서 페이지네이션 적용
        const allData = data || []
        count = allData.length
        profilesData = allData.slice(from, to + 1)
      } else {
        // 검색어가 없는 경우 (전체 조회) - 먼저 전체 데이터 조회
        const { data: allProfiles, error: allError } = await supabase
          .from('profiles')
          .select('*')
          .order('created_at', { ascending: false })

        if (allError) {
          console.error('All profiles error:', {
            message: allError.message,
            details: allError.details,
            hint: allError.hint,
            code: allError.code
          })
          throw new Error(`Profiles error: ${allError.message || JSON.stringify(allError)}`)
        }

        // 전체 개수 계산 및 페이지네이션
        const allData = allProfiles || []
        count = allData.length
        profilesData = allData.slice(from, to + 1)
      }

      // 각 사용자의 통계 조회
      const usersWithStats = await Promise.all(
        (profilesData || []).map(async (profile) => {
          const [postsResult, commentsResult, reviewsResult] = await Promise.all([
            supabase
              .from('community_posts')
              .select('id', { count: 'exact', head: true })
              .eq('user_id', profile.id)
              .eq('is_deleted', false),
            supabase
              .from('post_comments')
              .select('id', { count: 'exact', head: true })
              .eq('user_id', profile.id)
              .eq('is_deleted', false),
            supabase
              .from('reviews')
              .select('id', { count: 'exact', head: true })
              .eq('user_id', profile.id)
              .eq('is_deleted', false),
          ])

          return {
            ...profile,
            post_count: postsResult.count || 0,
            comment_count: commentsResult.count || 0,
            review_count: reviewsResult.count || 0,
          }
        })
      )

      setUsers(usersWithStats)
      setTotalCount(count || 0)
      setTotalPages(Math.ceil((count || 0) / pageSize))
      setCurrentPage(page)
    } catch (error) {
      console.error('사용자 조회 실패:', error)
      alert(`사용자 조회 실패: ${error instanceof Error ? error.message : JSON.stringify(error)}`)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers(1, searchQuery)
  }, [])

  const handleSearch = () => {
    fetchUsers(1, searchQuery)
  }

  const handlePageChange = (page: number) => {
    fetchUsers(page, searchQuery)
  }

  const handleRoleChange = async () => {
    if (!selectedUser) return

    try {
      setIsChangingRole(true)
      const newRole = selectedUser.role === 'admin' ? 'user' : 'admin'

      const { error } = await supabase
        .from('profiles')
        .update({ role: newRole })
        .eq('id', selectedUser.id)

      if (error) throw error

      // 목록 새로고침
      await fetchUsers(currentPage, searchQuery)
      setIsRoleDialogOpen(false)
      setSelectedUser(null)
    } catch (error) {
      console.error('권한 변경 실패:', error)
      alert('권한 변경에 실패했습니다.')
    } finally {
      setIsChangingRole(false)
    }
  }

  const openRoleDialog = (user: UserWithStats) => {
    setSelectedUser(user)
    setIsRoleDialogOpen(true)
  }

  const openNicknameDialog = (user: UserWithStats) => {
    setSelectedUser(user)
    setNewNickname(user.nickname)
    setIsNicknameDialogOpen(true)
  }

  const handleNicknameChange = async () => {
    console.log('=== 닉네임 변경 시작 ===')
    console.log('선택된 사용자:', selectedUser)
    console.log('현재 닉네임:', selectedUser?.nickname)
    console.log('새 닉네임:', newNickname)
    
    if (!selectedUser || !newNickname.trim()) {
      console.log('❌ 유효성 검사 실패')
      return
    }

    try {
      setIsChangingNickname(true)
      console.log('1️⃣ 중복 닉네임 체크 시작...')

      // 중복 닉네임 체크 (single() 제거)
      const { data: existingUsers, error: checkError } = await supabase
        .from('profiles')
        .select('id')
        .eq('nickname', newNickname.trim())
        .neq('id', selectedUser.id)

      console.log('중복 체크 결과:', existingUsers)
      console.log('중복 체크 에러:', checkError)

      if (existingUsers && existingUsers.length > 0) {
        console.log('❌ 중복 닉네임 발견')
        alert('이미 사용 중인 닉네임입니다.')
        setIsChangingNickname(false)
        return
      }

      console.log('2️⃣ 닉네임 업데이트 시작...')
      console.log('업데이트 대상 ID:', selectedUser.id)
      console.log('업데이트 값:', newNickname.trim())

      // 닉네임 업데이트
      const { data: updateData, error } = await supabase
        .from('profiles')
        .update({ 
          nickname: newNickname.trim(),
          nickname_updated_at: new Date().toISOString()
        })
        .eq('id', selectedUser.id)
        .select()

      console.log('업데이트 결과:', updateData)
      console.log('업데이트 에러:', error)

      if (error) {
        console.error('❌ 닉네임 변경 에러:', {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code
        })
        
        if (error.code === '23505') {
          alert('이미 사용 중인 닉네임입니다.')
        } else {
          alert(`닉네임 변경 실패: ${error.message}`)
        }
        return
      }

      console.log('3️⃣ 다이얼로그 닫기...')
      setIsNicknameDialogOpen(false)
      setSelectedUser(null)
      setNewNickname('')

      console.log('4️⃣ 업데이트 확인 - 직접 조회...')
      const { data: verifyData, error: verifyError } = await supabase
        .from('profiles')
        .select('id, nickname')
        .eq('id', selectedUser.id)
        .single()
      
      console.log('업데이트 확인 결과:', verifyData)
      console.log('업데이트 확인 에러:', verifyError)

      console.log('5️⃣ 목록 새로고침 시작...')
      await fetchUsers(currentPage, searchQuery)
      console.log('✅ 목록 새로고침 완료')
      
      alert('닉네임이 변경되었습니다.')
    } catch (error) {
      console.error('❌ 닉네임 변경 실패 (catch):', error)
      alert(`닉네임 변경에 실패했습니다: ${error instanceof Error ? error.message : '알 수 없는 오류'}`)
    } finally {
      console.log('=== 닉네임 변경 종료 ===')
      setIsChangingNickname(false)
    }
  }

  if (isLoading && users.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">사용자 관리</h1>
          <p className="text-gray-600 mt-2">로딩 중...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">사용자 관리</h1>
        <p className="text-gray-600 mt-2">
          전체 {totalCount.toLocaleString()}명의 사용자
        </p>
      </div>

      {/* 검색 바 */}
      <Card>
        <CardHeader>
          <CardTitle>사용자 검색</CardTitle>
          <CardDescription>닉네임 또는 이메일로 검색하세요</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="닉네임 또는 이메일 검색 (최소 2자)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                className="pl-10"
              />
            </div>
            <Button onClick={handleSearch} disabled={searchQuery.length < 2 && searchQuery.length > 0}>
              검색
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 사용자 목록 테이블 */}
      <Card>
        <CardHeader>
          <CardTitle>사용자 목록</CardTitle>
          <CardDescription>
            페이지 {currentPage} / {totalPages}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>닉네임</TableHead>
                  <TableHead>이메일</TableHead>
                  <TableHead>역할</TableHead>
                  <TableHead>상태</TableHead>
                  <TableHead>가입일</TableHead>
                  <TableHead>게시글</TableHead>
                  <TableHead>댓글</TableHead>
                  <TableHead>리뷰</TableHead>
                  <TableHead>액션</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center text-gray-500">
                      사용자가 없습니다
                    </TableCell>
                  </TableRow>
                ) : (
                  users.map((user) => (
                    <TableRow key={user.id} className={'is_deleted' in user && user.is_deleted ? 'bg-gray-50' : ''}>
                      <TableCell className="font-medium">
                        <Link href={`/admin/users/${user.id}`} className="hover:text-blue-600">
                          {user.nickname}
                        </Link>
                      </TableCell>
                      <TableCell className="text-sm text-gray-600">{user.email || '-'}</TableCell>
                      <TableCell>
                        <Badge variant={user.role === 'admin' ? 'default' : 'secondary'}>
                          {user.role === 'admin' ? '관리자' : '사용자'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {'is_deleted' in user && user.is_deleted ? (
                          <div>
                            <Badge variant="destructive">삭제됨</Badge>
                            {'deleted_at' in user && user.deleted_at && (
                              <p className="text-xs text-gray-500 mt-1">
                                {new Date(user.deleted_at as string).toLocaleDateString('ko-KR')}
                              </p>
                            )}
                          </div>
                        ) : (
                          <Badge variant="outline">활성</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {new Date(user.created_at).toLocaleDateString('ko-KR')}
                      </TableCell>
                      <TableCell>{user.post_count}</TableCell>
                      <TableCell>{user.comment_count}</TableCell>
                      <TableCell>{user.review_count}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openNicknameDialog(user)}
                          >
                            닉네임 수정
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openRoleDialog(user)}
                          >
                            권한 변경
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
                {Math.min(currentPage * pageSize, totalCount)} / {totalCount}명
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

      {/* 닉네임 수정 다이얼로그 */}
      <Dialog open={isNicknameDialogOpen} onOpenChange={setIsNicknameDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>닉네임 수정</DialogTitle>
            <DialogDescription>
              {selectedUser?.nickname}님의 닉네임을 변경합니다
            </DialogDescription>
          </DialogHeader>
          {selectedUser && (
            <div className="py-4">
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-700">현재 닉네임</label>
                  <p className="text-sm text-gray-600 mt-1">{selectedUser.nickname}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">새 닉네임</label>
                  <Input
                    value={newNickname}
                    onChange={(e) => setNewNickname(e.target.value)}
                    placeholder="새 닉네임을 입력하세요"
                    className="mt-1"
                    disabled={isChangingNickname}
                  />
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsNicknameDialogOpen(false)
                setNewNickname('')
              }}
              disabled={isChangingNickname}
            >
              취소
            </Button>
            <Button 
              onClick={handleNicknameChange} 
              disabled={isChangingNickname || !newNickname.trim() || newNickname === selectedUser?.nickname}
            >
              {isChangingNickname ? '변경 중...' : '확인'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 권한 변경 다이얼로그 */}
      <Dialog open={isRoleDialogOpen} onOpenChange={setIsRoleDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>권한 변경</DialogTitle>
            <DialogDescription>
              {selectedUser?.nickname}님의 권한을 변경하시겠습니까?
            </DialogDescription>
          </DialogHeader>
          {selectedUser && (
            <div className="py-4">
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">현재 권한:</span>
                  <Badge variant={selectedUser.role === 'admin' ? 'default' : 'secondary'}>
                    {selectedUser.role === 'admin' ? '관리자' : '사용자'}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">변경될 권한:</span>
                  <Badge variant={selectedUser.role === 'admin' ? 'secondary' : 'default'}>
                    {selectedUser.role === 'admin' ? '사용자' : '관리자'}
                  </Badge>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsRoleDialogOpen(false)}
              disabled={isChangingRole}
            >
              취소
            </Button>
            <Button onClick={handleRoleChange} disabled={isChangingRole}>
              {isChangingRole ? '변경 중...' : '확인'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

