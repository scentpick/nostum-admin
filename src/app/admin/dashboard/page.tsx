'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { createClient } from '@/lib/supabase/client'
import { Database } from '@/lib/types/database'
import Link from 'next/link'

type Profile = Database['public']['Tables']['profiles']['Row']
type Post = Database['public']['Tables']['community_posts']['Row']
type Comment = Database['public']['Tables']['post_comments']['Row']
type Review = Database['public']['Tables']['reviews']['Row']

interface DashboardStats {
  totalUsers: number
  totalPosts: number
  totalComments: number
  totalReviews: number
  recentUsers: Profile[]
  recentPosts: Post[]
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    totalPosts: 0,
    totalComments: 0,
    totalReviews: 0,
    recentUsers: [],
    recentPosts: [],
  })
  const [isLoading, setIsLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        // 전체 통계 조회
        const [usersResult, postsResult, commentsResult, reviewsResult] = await Promise.all([
          supabase.from('profiles').select('id', { count: 'exact' }),
          supabase.from('community_posts').select('id', { count: 'exact' }).eq('is_deleted', false),
          supabase.from('post_comments').select('id', { count: 'exact' }).eq('is_deleted', false),
          supabase.from('reviews').select('id', { count: 'exact' }).eq('is_deleted', false),
        ])

        // 최근 사용자 조회
        const { data: recentUsers } = await supabase
          .from('profiles')
          .select('id, nickname, email, created_at, role')
          .order('created_at', { ascending: false })
          .limit(5)

        // 최근 게시글 조회
        const { data: recentPosts } = await supabase
          .from('community_posts')
          .select('id, title, view_count, like_count, comment_count, created_at, is_pinned')
          .eq('is_deleted', false)
          .order('created_at', { ascending: false })
          .limit(5)

        setStats({
          totalUsers: usersResult.count || 0,
          totalPosts: postsResult.count || 0,
          totalComments: commentsResult.count || 0,
          totalReviews: reviewsResult.count || 0,
          recentUsers: recentUsers || [],
          recentPosts: recentPosts || [],
        })
      } catch (error) {
        console.error('Dashboard data fetch error:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchDashboardData()
  }, [supabase])

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-gray-900">대시보드</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardHeader className="animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-1/2"></div>
              </CardHeader>
              <CardContent className="animate-pulse">
                <div className="h-8 bg-gray-200 rounded w-1/3"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">대시보드</h1>
        <p className="text-gray-600 mt-2">
          Nostum 플랫폼의 전체 현황을 확인하세요
        </p>
      </div>

      {/* 통계 카드 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">전체 사용자</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalUsers.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              활성 사용자 수
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">전체 게시글</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalPosts.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              활성 게시글 수
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">전체 댓글</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalComments.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              활성 댓글 수
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">전체 리뷰</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalReviews.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              활성 리뷰 수
            </p>
          </CardContent>
        </Card>
      </div>

      {/* 최근 활동 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 최근 가입 사용자 */}
        <Card>
          <CardHeader>
            <CardTitle>최근 가입 사용자</CardTitle>
            <CardDescription>
              최근 5명의 가입자
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {stats.recentUsers.map((user) => (
                <Link 
                  key={user.id} 
                  href={`/admin/users/${user.id}`}
                  className="flex items-center justify-between hover:bg-gray-50 p-2 rounded transition-colors"
                >
                  <div>
                    <p className="font-medium hover:text-blue-600">{user.nickname}</p>
                    <p className="text-sm text-gray-600">{user.email}</p>
                  </div>
                  <div className="text-right">
                    <Badge variant={user.role === 'admin' ? 'default' : 'secondary'}>
                      {user.role === 'admin' ? '관리자' : '사용자'}
                    </Badge>
                    <p className="text-xs text-gray-500 mt-1">
                      {new Date(user.created_at).toLocaleDateString('ko-KR')}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* 최근 게시글 */}
        <Card>
          <CardHeader>
            <CardTitle>최근 게시글</CardTitle>
            <CardDescription>
              최근 5개의 게시글
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {stats.recentPosts.map((post) => (
                <Link 
                  key={post.id} 
                  href={`/admin/posts/${post.id}`}
                  className="flex items-center justify-between hover:bg-gray-50 p-2 rounded transition-colors"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium truncate hover:text-blue-600">{post.title}</p>
                      {post.is_pinned && (
                        <Badge variant="outline" className="text-xs">
                          고정
                        </Badge>
                      )}
                    </div>
                    <div className="flex gap-4 text-xs text-gray-500 mt-1">
                      <span>조회 {post.view_count}</span>
                      <span>좋아요 {post.like_count}</span>
                      <span>댓글 {post.comment_count}</span>
                    </div>
                  </div>
                  <p className="text-xs text-gray-500">
                    {new Date(post.created_at).toLocaleDateString('ko-KR')}
                  </p>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

