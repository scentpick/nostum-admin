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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { createClient } from '@/lib/supabase/client'
import { Database } from '@/lib/types/database'
import { ArrowLeft, FileText, MessageSquare, Star, Heart } from 'lucide-react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'

type Profile = Database['public']['Tables']['profiles']['Row']
type Post = Database['public']['Tables']['community_posts']['Row']
type Comment = Database['public']['Tables']['post_comments']['Row']
type Review = Database['public']['Tables']['reviews']['Row']

interface PostWithCategory extends Post {
  category_name: string
}

interface CommentWithPost extends Comment {
  post_title: string
  post_id: string
}

interface ReviewWithPerfume extends Review {
  perfume_name: string
  perfume_id: string
}

interface PostLike {
  id: string
  post_id: string
  created_at: string
  post_title: string
}

interface CommentLike {
  id: string
  comment_id: string
  created_at: string
  comment_content: string
}

export default function UserDetailPage() {
  const params = useParams()
  const router = useRouter()
  const userId = params.id as string
  
  const [user, setUser] = useState<Profile | null>(null)
  const [posts, setPosts] = useState<PostWithCategory[]>([])
  const [comments, setComments] = useState<CommentWithPost[]>([])
  const [reviews, setReviews] = useState<ReviewWithPerfume[]>([])
  const [postLikes, setPostLikes] = useState<PostLike[]>([])
  const [commentLikes, setCommentLikes] = useState<CommentLike[]>([])
  const [isLoading, setIsLoading] = useState(true)
  
  const supabase = createClient()

  useEffect(() => {
    if (userId) {
      fetchUserDetail()
      fetchPosts()
      fetchComments()
      fetchReviews()
      fetchLikes()
    }
  }, [userId])

  const fetchUserDetail = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single()

      if (error) throw error

      setUser(data)
    } catch (error) {
      console.error('사용자 조회 실패:', error)
      alert('사용자를 찾을 수 없습니다.')
      router.push('/admin/users')
    } finally {
      setIsLoading(false)
    }
  }

  const fetchPosts = async () => {
    try {
      const { data, error } = await supabase
        .from('community_posts')
        .select(`
          *,
          category:board_categories!category_id(name)
        `)
        .eq('user_id', userId)
        .eq('is_deleted', false)
        .order('created_at', { ascending: false })

      if (error) throw error

      setPosts((data || []).map(post => ({
        ...post,
        category_name: post.category?.name || '미분류',
      })))
    } catch (error) {
      console.error('게시글 조회 실패:', error)
    }
  }

  const fetchComments = async () => {
    try {
      const { data, error } = await supabase
        .from('post_comments')
        .select(`
          *,
          post:community_posts!post_id(id, title)
        `)
        .eq('user_id', userId)
        .eq('is_deleted', false)
        .order('created_at', { ascending: false })

      if (error) throw error

      setComments((data || []).map(comment => ({
        ...comment,
        post_title: comment.post?.title || '삭제된 게시글',
        post_id: comment.post?.id || '',
      })))
    } catch (error) {
      console.error('댓글 조회 실패:', error)
    }
  }

  const fetchReviews = async () => {
    try {
      const { data, error } = await supabase
        .from('reviews')
        .select(`
          *,
          perfume:perfumes!perfume_id(id, name_kr)
        `)
        .eq('user_id', userId)
        .eq('is_deleted', false)
        .order('created_at', { ascending: false })

      if (error) {
        console.error('리뷰 조회 에러:', {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code
        })
        // 리뷰가 없거나 에러가 발생해도 계속 진행
        setReviews([])
        return
      }

      setReviews((data || []).map(review => ({
        ...review,
        perfume_name: review.perfume?.name_kr || '알 수 없음',
        perfume_id: review.perfume?.id || '',
      })))
    } catch (error) {
      console.error('리뷰 조회 실패:', error)
      setReviews([])
    }
  }

  const fetchLikes = async () => {
    try {
      // 게시글 좋아요
      const { data: postLikesData, error: postLikesError } = await supabase
        .from('post_likes')
        .select(`
          id,
          post_id,
          created_at,
          post:community_posts!post_id(title)
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false })

      if (postLikesError) {
        console.error('게시글 좋아요 조회 에러:', postLikesError)
        setPostLikes([])
      } else {
        setPostLikes((postLikesData || []).map(like => ({
          ...like,
          post_title: like.post?.title || '삭제된 게시글',
        })))
      }

      // 댓글 좋아요
      const { data: commentLikesData, error: commentLikesError } = await supabase
        .from('comment_likes')
        .select(`
          id,
          comment_id,
          created_at,
          comment:post_comments!comment_id(content)
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false })

      if (commentLikesError) {
        console.error('댓글 좋아요 조회 에러:', commentLikesError)
        setCommentLikes([])
      } else {
        setCommentLikes((commentLikesData || []).map(like => ({
          ...like,
          comment_content: like.comment?.content || '삭제된 댓글',
        })))
      }
    } catch (error) {
      console.error('좋아요 조회 실패:', error)
      setPostLikes([])
      setCommentLikes([])
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-gray-900">로딩 중...</h1>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-gray-900">사용자를 찾을 수 없습니다</h1>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* 헤더 */}
      <div className="flex items-center gap-4">
        <Link href="/admin/users">
          <Button variant="outline" size="sm">
            <ArrowLeft className="w-4 h-4 mr-2" />
            목록으로
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">사용자 상세</h1>
        </div>
      </div>

      {/* 사용자 정보 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <CardTitle className="text-2xl">{user.nickname}</CardTitle>
                {'is_deleted' in user && user.is_deleted ? (
                  <Badge variant="destructive">삭제됨</Badge>
                ) : (
                  <Badge variant="outline">활성</Badge>
                )}
              </div>
              <CardDescription className="mt-2">
                {user.email || '-'}
                {'is_deleted' in user && user.is_deleted && 'deleted_at' in user && user.deleted_at && (
                  <> · 삭제일: {new Date(user.deleted_at as string).toLocaleDateString('ko-KR')}</>
                )}
              </CardDescription>
            </div>
            <Badge variant={user.role === 'admin' ? 'default' : 'secondary'} className="text-lg px-4 py-2">
              {user.role === 'admin' ? '관리자' : '사용자'}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <p className="text-sm text-gray-600">가입일</p>
              <p className="text-lg font-medium">
                {new Date(user.created_at).toLocaleDateString('ko-KR')}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600">게시글</p>
              <p className="text-lg font-medium">{posts.length}개</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">댓글</p>
              <p className="text-lg font-medium">{comments.length}개</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">리뷰</p>
              <p className="text-lg font-medium">{reviews.length}개</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 탭 */}
      <Tabs defaultValue="posts" className="w-full">
        <TabsList>
          <TabsTrigger value="posts">
            게시글 ({posts.length})
          </TabsTrigger>
          <TabsTrigger value="comments">
            댓글 ({comments.length})
          </TabsTrigger>
          <TabsTrigger value="reviews">
            리뷰 ({reviews.length})
          </TabsTrigger>
          <TabsTrigger value="likes">
            좋아요 ({postLikes.length + commentLikes.length})
          </TabsTrigger>
        </TabsList>

        {/* 게시글 탭 */}
        <TabsContent value="posts">
          <Card>
            <CardHeader>
              <CardTitle>작성한 게시글</CardTitle>
              <CardDescription>이 사용자가 작성한 게시글입니다</CardDescription>
            </CardHeader>
            <CardContent>
              {posts.length === 0 ? (
                <p className="text-center text-gray-500 py-8">작성한 게시글이 없습니다</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>제목</TableHead>
                      <TableHead>카테고리</TableHead>
                      <TableHead>조회</TableHead>
                      <TableHead>댓글</TableHead>
                      <TableHead>좋아요</TableHead>
                      <TableHead>작성일</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {posts.map((post) => (
                      <TableRow key={post.id}>
                        <TableCell className="font-medium">
                          <Link href={`/admin/posts/${post.id}`} className="hover:text-blue-600">
                            {post.title}
                          </Link>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{post.category_name}</Badge>
                        </TableCell>
                        <TableCell>{post.view_count}</TableCell>
                        <TableCell>{post.comment_count}</TableCell>
                        <TableCell>{post.like_count}</TableCell>
                        <TableCell>
                          {new Date(post.created_at).toLocaleDateString('ko-KR')}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 댓글 탭 */}
        <TabsContent value="comments">
          <Card>
            <CardHeader>
              <CardTitle>작성한 댓글</CardTitle>
              <CardDescription>이 사용자가 작성한 댓글입니다</CardDescription>
            </CardHeader>
            <CardContent>
              {comments.length === 0 ? (
                <p className="text-center text-gray-500 py-8">작성한 댓글이 없습니다</p>
              ) : (
                <div className="space-y-4">
                  {comments.map((comment) => (
                    <div key={comment.id} className="border-b pb-4 last:border-b-0">
                      <div className="flex justify-between items-start mb-2">
                        <Link 
                          href={`/admin/posts/${comment.post_id}`}
                          className="text-sm font-medium text-blue-600 hover:underline"
                        >
                          {comment.post_title}
                        </Link>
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
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 리뷰 탭 */}
        <TabsContent value="reviews">
          <Card>
            <CardHeader>
              <CardTitle>작성한 리뷰</CardTitle>
              <CardDescription>이 사용자가 작성한 향수 리뷰입니다</CardDescription>
            </CardHeader>
            <CardContent>
              {reviews.length === 0 ? (
                <p className="text-center text-gray-500 py-8">작성한 리뷰가 없습니다</p>
              ) : (
                <div className="space-y-4">
                  {reviews.map((review) => (
                    <div key={review.id} className="border rounded-lg p-4">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <p className="font-medium">{review.perfume_name}</p>
                          {review.title && (
                            <p className="text-sm text-gray-600 mt-1">{review.title}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                          <span className="font-medium">{review.rating}</span>
                        </div>
                      </div>
                      <p className="text-sm text-gray-700 whitespace-pre-wrap mb-2">
                        {review.content}
                      </p>
                      <div className="flex justify-between items-center text-xs text-gray-500">
                        <span>{new Date(review.created_at).toLocaleDateString('ko-KR')}</span>
                        <span>도움됨 {review.helpful_count || 0}</span>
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
              <CardDescription>이 사용자가 좋아요를 누른 게시글과 댓글입니다</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* 게시글 좋아요 */}
              <div>
                <h3 className="font-medium mb-3 flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  게시글 좋아요 ({postLikes.length})
                </h3>
                {postLikes.length === 0 ? (
                  <p className="text-sm text-gray-500">좋아요한 게시글이 없습니다</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>게시글</TableHead>
                        <TableHead>좋아요 날짜</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {postLikes.map((like) => (
                        <TableRow key={like.id}>
                          <TableCell>
                            <Link 
                              href={`/admin/posts/${like.post_id}`}
                              className="text-blue-600 hover:underline"
                            >
                              {like.post_title}
                            </Link>
                          </TableCell>
                          <TableCell>
                            {new Date(like.created_at).toLocaleDateString('ko-KR')}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </div>

              {/* 댓글 좋아요 */}
              <div>
                <h3 className="font-medium mb-3 flex items-center gap-2">
                  <MessageSquare className="w-4 h-4" />
                  댓글 좋아요 ({commentLikes.length})
                </h3>
                {commentLikes.length === 0 ? (
                  <p className="text-sm text-gray-500">좋아요한 댓글이 없습니다</p>
                ) : (
                  <div className="space-y-2">
                    {commentLikes.map((like) => (
                      <div key={like.id} className="border rounded p-3">
                        <p className="text-sm text-gray-700 mb-1">
                          {like.comment_content.length > 100 
                            ? like.comment_content.substring(0, 100) + '...' 
                            : like.comment_content}
                        </p>
                        <p className="text-xs text-gray-500">
                          {new Date(like.created_at).toLocaleDateString('ko-KR')}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

