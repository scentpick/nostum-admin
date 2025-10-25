'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { createClient } from '@/lib/supabase/client'
import { Database } from '@/lib/types/database'
import { Search, ChevronLeft, ChevronRight, Plus, Edit, Trash2 } from 'lucide-react'
import Link from 'next/link'

type Perfume = Database['public']['Tables']['perfumes']['Row']
type Brand = Database['public']['Tables']['brands']['Row']

interface PerfumeWithBrand extends Perfume {
  brand_name: string
  review_count: number
}

export default function PerfumesPage() {
  const [perfumes, setPerfumes] = useState<PerfumeWithBrand[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalCount, setTotalCount] = useState(0)

  const pageSize = 50
  const supabase = createClient()

  const fetchPerfumes = async (page: number = 1, search: string = '') => {
    try {
      setIsLoading(true)
      console.log('향수 조회 시작:', { page, search })

      const from = (page - 1) * pageSize
      const to = from + pageSize - 1

      let query = supabase
        .from('perfumes')
        .select(`
          *,
          brands(name_kr)
        `)
        .eq('is_deleted', false)

      if (search.trim()) {
        query = query.or(`name_kr.ilike.%${search}%,name.ilike.%${search}%`)
      }

      // 전체 데이터 조회
      const { data: allPerfumes, error } = await query
        .order('created_at', { ascending: false })

      if (error) {
        console.error('향수 조회 에러:', {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code
        })
        throw error
      }

      console.log('조회된 향수 수:', allPerfumes?.length)

      // 각 향수의 리뷰 수 조회
      const perfumesWithStats = await Promise.all(
        (allPerfumes || []).map(async (perfume: any) => {
          const { count } = await supabase
            .from('reviews')
            .select('id', { count: 'exact', head: true })
            .eq('perfume_id', perfume.id)
            .eq('is_deleted', false)

          // brands 데이터 추출
          const brandData = perfume.brands
          const brandName = brandData?.name_kr || '알 수 없음'

          return {
            ...perfume,
            brand_name: brandName,
            review_count: count || 0,
          }
        })
      )

      // 페이지네이션
      setPerfumes(perfumesWithStats.slice(from, to + 1))
      setTotalCount(perfumesWithStats.length)
      setTotalPages(Math.ceil(perfumesWithStats.length / pageSize))
      setCurrentPage(page)
    } catch (error) {
      console.error('향수 조회 실패:', error)
      alert(`향수 조회 실패: ${error instanceof Error ? error.message : '알 수 없는 오류'}`)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchPerfumes(1, searchQuery)
  }, [])

  const handleSearch = () => {
    if (searchQuery.trim() && searchQuery.trim().length < 2) {
      alert('검색어는 최소 2자 이상 입력해주세요')
      return
    }
    fetchPerfumes(1, searchQuery)
  }

  const handlePageChange = (page: number) => {
    fetchPerfumes(page, searchQuery)
  }

  if (isLoading && perfumes.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">향수 관리</h1>
          <p className="text-gray-600 mt-2">로딩 중...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">향수 관리</h1>
          <p className="text-gray-600 mt-2">
            전체 {totalCount.toLocaleString()}개의 향수
          </p>
        </div>
        <Link href="/admin/perfumes/new">
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            향수 추가
          </Button>
        </Link>
      </div>

      {/* 검색 바 */}
      <Card>
        <CardHeader>
          <CardTitle>향수 검색</CardTitle>
          <CardDescription>향수명 또는 브랜드로 검색하세요</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="향수명 또는 브랜드 검색 (최소 2자)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                className="pl-10"
              />
            </div>
            <Button onClick={handleSearch}>
              검색
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 향수 목록 테이블 */}
      <Card>
        <CardHeader>
          <CardTitle>향수 목록</CardTitle>
          <CardDescription>
            페이지 {currentPage} / {totalPages}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>이미지</TableHead>
                  <TableHead>브랜드</TableHead>
                  <TableHead>향수명 (한글)</TableHead>
                  <TableHead>가격</TableHead>
                  <TableHead>성별</TableHead>
                  <TableHead>리뷰</TableHead>
                  <TableHead>등록일</TableHead>
                  <TableHead>액션</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {perfumes.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center text-gray-500">
                      향수가 없습니다
                    </TableCell>
                  </TableRow>
                ) : (
                  perfumes.map((perfume) => (
                    <TableRow key={perfume.id}>
                      <TableCell>
                        {perfume.image_url ? (
                          <img 
                            src={perfume.image_url} 
                            alt={perfume.name_kr}
                            className="w-12 h-12 object-cover rounded"
                          />
                        ) : (
                          <div className="w-12 h-12 bg-gray-200 rounded flex items-center justify-center text-xs text-gray-400">
                            No Image
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="font-medium">{perfume.brand_name}</TableCell>
                      <TableCell>{perfume.name_kr}</TableCell>
                      <TableCell>
                        {perfume.price ? `${perfume.price.toLocaleString()}원` : '-'}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {perfume.gender === 'male' ? '남성' : 
                           perfume.gender === 'female' ? '여성' : 
                           perfume.gender === 'unisex' ? '유니섹스' : '-'}
                        </Badge>
                      </TableCell>
                      <TableCell>{perfume.review_count}</TableCell>
                      <TableCell>
                        {new Date(perfume.created_at).toLocaleDateString('ko-KR')}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Link href={`/admin/perfumes/${perfume.id}`}>
                            <Button variant="outline" size="sm">
                              <Edit className="w-4 h-4" />
                            </Button>
                          </Link>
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
    </div>
  )
}

