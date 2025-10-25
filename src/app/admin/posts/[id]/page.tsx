'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { createClient } from '@/lib/supabase/client'
import { Database } from '@/lib/types/database'
import { ArrowLeft, Trash2, Pin, PinOff, Eye, MessageSquare, Heart, AlertTriangle } from 'lucide-react'
import Link from 'next/link'
import { useRouter, useParams } from 'next/navigation'

type Post = Database['public']['Tables']['community_posts']['Row']
type Comment = Database['public']['Tables']['post_comments']['Row']
type Report = Database['public']['Tables']['reports']['Row']

interface PostDetail extends Post {
  author_nickname: string
  author_email: string
  category_name: string
}

interface CommentWithAuthor extends Comment {
  author_nickname: string
}

interface LikeWithUser {
  id: string
  user_id: string
  created_at: string
  user_nickname: string
}

interface ReportWithUser extends Report {
  reporter_nickname: string
}

export default function PostDetailPage() {
  const params = useParams()
  const router = useRouter()
  const postId = params.id as string
  
  const [post, setPost] = useState<PostDetail | null>(null)
  const [comments, setComments] = useState<CommentWithAuthor[]>([])
  const [likes, setLikes] = useState<LikeWithUser[]>([])
  const [reports, setReports] = useState<ReportWithUser[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  
  const supabase = createClient()

  useEffect(() => {
    if (postId) {
      fetchPostDetail()
      fetchComments()
      fetchLikes()
      fetchReports()
    }
  }, [postId])

  const fetchPostDetail = async () => {
    try {
      const { data, error } = await supabase
        .from('community_posts')
        .select(`
          *,
          author:profiles!user_id(nickname, email),
          category:board_categories!category_id(name)
        `)
        .eq('id', postId)
        .single()

      if (error) throw error

      setPost({
        ...data,
        author_nickname: data.author?.nickname || '알 수 없음',
        author_email: data.author?.email || '-',
        category_name: data.category?.name || '미분류',
      })
    } catch (error) {
      console.error('게시글 조회 실패:', error)
      alert('게시글을 찾을 수 없습니다.')
      router.push('/admin/posts')
    } finally {
      setIsLoading(false)
    }
  }

  const fetchComments = async () => {
    try {
      const { data, error } = await supabase
        .from('post_comments')
        .select(`
          *,
          author:profiles!user_id(nickname)
        `)
        .eq('post_id', postId)
        .eq('is_deleted', false)
        .order('created_at', { ascending: true })

      if (error) throw error

      setComments((data || []).map(comment => ({
        ...comment,
        author_nickname: comment.author?.nickname || '알 수 없음',
      })))
    } catch (error) {
      console.error('댓글 조회 실패:', error)
    }
  }

  const fetchLikes = async () => {
    try {
      const { data, error } = await supabase
        .from('post_likes')
        .select(`
          id,
          user_id,
          created_at,
          user:profiles!user_id(nickname)
        `)
        .eq('post_id', postId)
        .order('created_at', { ascending: false })

      if (error) throw error

      setLikes((data || []).map(like => ({
        ...like,
        user_nickname: like.user?.nickname || '알 수 없음',
      })))
    } catch (error) {
      console.error('좋아요 조회 실패:', error)
    }
  }

  const fetchReports = async () => {
    try {
      const { data, error } = await supabase
        .from('reports')
        .select(`
          *,
          reporter:profiles!reporter_id(nickname)
        `)
        .eq('target_id', postId)
        .eq('target_type', 'post')
        .order('created_at', { ascending: false })

      if (error) throw error

      setReports((data || []).map(report => ({
        ...report,
        reporter_nickname: report.reporter?.nickname || '알 수 없음',
      })))
    } catch (error) {
      console.error('신고 조회 실패:', error)
    }
  }

  const handlePin = async () => {
    if (!post) return

    try {
      const { error } = await supabase
        .from('community_posts')
        .update({ is_pinned: !post.is_pinned })
        .eq('id', postId)

      if (error) throw error

      await fetchPostDetail()
      alert(post.is_pinned ? '공지사항 고정이 해제되었습니다.' : '공지사항으로 고정되었습니다.')
    } catch (error) {
      console.error('고정 실패:', error)
      alert('고정 처리에 실패했습니다.')
    }
  }

  const handleDelete = async () => {
    try {
      setIsDeleting(true)
      const { data: { user } } = await supabase.auth.getUser()

      const { error } = await supabase
        .from('community_posts')
        .update({
          is_deleted: true,
          deleted_at: new Date().toISOString(),
          deleted_by: user?.id
        })
        .eq('id', postId)

      if (error) throw error

      alert('게시글이 삭제되었습니다.')
      router.push('/admin/posts')
    } catch (error) {
      console.error('삭제 실패:', error)
      alert('삭제에 실패했습니다.')
    } finally {
      setIsDeleting(false)
    }
  }

  const handleDeleteComment = async (commentId: string) => {
    if (!confirm('이 댓글을 삭제하시겠습니까?')) return

    try {
      const { data: { user } } = await supabase.auth.getUser()

      const { error } = await supabase
        .from('post_comments')
        .update({
          is_deleted: true,
          deleted_at: new Date().toISOString(),
          deleted_by: user?.id
        })
        .eq('id', commentId)

      if (error) throw error

      await fetchComments()
      alert('댓글이 삭제되었습니다.')
    } catch (error) {
      console.error('댓글 삭제 실패:', error)
      alert('댓글 삭제에 실패했습니다.')
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-gray-900">로딩 중...</h1>
      </div>
    )
  }

  if (!post) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-gray-900">게시글을 찾을 수 없습니다</h1>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/admin/posts">
            <Button variant="outline" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              목록으로
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">게시글 상세</h1>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={handlePin}
          >
            {post.is_pinned ? (
              <><PinOff className="w-4 h-4 mr-2" />고정 해제</>
            ) : (
              <><Pin className="w-4 h-4 mr-2" />공지 고정</>
            )}
          </Button>
          <Button
            variant="destructive"
            onClick={() => setIsDeleteDialogOpen(true)}
          >
            <Trash2 className="w-4 h-4 mr-2" />
            삭제
          </Button>
        </div>
      </div>

      {/* 게시글 정보 */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            {post.is_pinned && (
              <Badge variant="default">공지사항</Badge>
            )}
            <Badge variant="outline">{post.category_name}</Badge>
            {post.is_deleted ? (
              <Badge variant="destructive">삭제됨</Badge>
            ) : (
              <Badge variant="outline">활성</Badge>
            )}
          </div>
          <CardTitle className="text-2xl mt-2">{post.title}</CardTitle>
          <CardDescription>
            작성자: {post.author_nickname} ({post.author_email}) · 
            작성일: {new Date(post.created_at).toLocaleString('ko-KR')}
            {post.is_deleted && post.deleted_at && (
              <> · 삭제일: {new Date(post.deleted_at).toLocaleString('ko-KR')}</>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="prose max-w-none">
            <p className="whitespace-pre-wrap">{post.content}</p>
          </div>
          
          <div className="flex gap-6 pt-4 border-t">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Eye className="w-4 h-4" />
              조회 {post.view_count}
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Heart className="w-4 h-4" />
              좋아요 {post.like_count}
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <MessageSquare className="w-4 h-4" />
              댓글 {post.comment_count}
            </div>
            {reports.length > 0 && (
              <div className="flex items-center gap-2 text-sm text-red-600">
                <AlertTriangle className="w-4 h-4" />
                신고 {reports.length}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 탭 */}
      <Tabs defaultValue="comments" className="w-full">
        <TabsList>
          <TabsTrigger value="comments">
            댓글 ({comments.length})
          </TabsTrigger>
          <TabsTrigger value="likes">
            좋아요 ({likes.length})
          </TabsTrigger>
          <TabsTrigger value="reports">
            신고 ({reports.length})
          </TabsTrigger>
        </TabsList>

        {/* 댓글 탭 */}
        <TabsContent value="comments">
          <Card>
            <CardHeader>
              <CardTitle>댓글 목록</CardTitle>
              <CardDescription>이 게시글에 달린 댓글입니다</CardDescription>
            </CardHeader>
            <CardContent>
              {comments.length === 0 ? (
                <p className="text-center text-gray-500 py-8">댓글이 없습니다</p>
              ) : (
                <div className="space-y-4">
                  {comments.map((comment) => (
                    <div key={comment.id} className="border-b pb-4 last:border-b-0">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="font-medium">{comment.author_nickname}</span>
                            <span className="text-xs text-gray-500">
                              {new Date(comment.created_at).toLocaleString('ko-KR')}
                            </span>
                          </div>
                          <p className="text-sm text-gray-700 whitespace-pre-wrap">
                            {comment.content}
                          </p>
                          {comment.image_url && (
                            <img 
                              src={comment.image_url} 
                              alt="댓글 이미지" 
                              className="mt-2 max-w-xs rounded"
                            />
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteComment(comment.id)}
                        >
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 좋아요 탭 */}
        <TabsContent value="likes">
          <Card>
            <CardHeader>
              <CardTitle>좋아요 목록</CardTitle>
              <CardDescription>이 게시글에 좋아요를 누른 사용자입니다</CardDescription>
            </CardHeader>
            <CardContent>
              {likes.length === 0 ? (
                <p className="text-center text-gray-500 py-8">좋아요가 없습니다</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>사용자</TableHead>
                      <TableHead>좋아요 날짜</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {likes.map((like) => (
                      <TableRow key={like.id}>
                        <TableCell className="font-medium">{like.user_nickname}</TableCell>
                        <TableCell>
                          {new Date(like.created_at).toLocaleString('ko-KR')}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 신고 탭 */}
        <TabsContent value="reports">
          <Card>
            <CardHeader>
              <CardTitle>신고 목록</CardTitle>
              <CardDescription>이 게시글에 대한 신고 내역입니다</CardDescription>
            </CardHeader>
            <CardContent>
              {reports.length === 0 ? (
                <p className="text-center text-gray-500 py-8">신고가 없습니다</p>
              ) : (
                <div className="space-y-4">
                  {reports.map((report) => (
                    <div key={report.id} className="border rounded-lg p-4">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <span className="font-medium">{report.reporter_nickname}</span>
                          <span className="text-xs text-gray-500 ml-2">
                            {new Date(report.created_at).toLocaleString('ko-KR')}
                          </span>
                        </div>
                        <Badge variant={
                          report.status === 'pending' ? 'secondary' :
                          report.status === 'approved' ? 'destructive' :
                          'default'
                        }>
                          {report.status === 'pending' ? '대기' :
                           report.status === 'approved' ? '승인' :
                           '거부'}
                        </Badge>
                      </div>
                      <div className="space-y-1">
                        <p className="text-sm font-medium text-gray-700">
                          신고 사유: {report.reason}
                        </p>
                        {report.description && (
                          <p className="text-sm text-gray-600">
                            상세 내용: {report.description}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* 삭제 확인 다이얼로그 */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>게시글 삭제</DialogTitle>
            <DialogDescription>
              이 게시글을 삭제하시겠습니까?
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-gray-600 mb-2">
              <strong>제목:</strong> {post.title}
            </p>
            <p className="text-sm text-gray-600">
              ⚠️ 이 작업은 소프트 삭제로 처리되며, 필요시 복구할 수 있습니다.
            </p>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsDeleteDialogOpen(false)}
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

