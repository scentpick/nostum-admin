'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
import { Search, Plus, Edit, Trash2 } from 'lucide-react'

type Brand = Database['public']['Tables']['brands']['Row']

interface BrandWithCount extends Brand {
  perfume_count: number
}

export default function BrandsPage() {
  const [brands, setBrands] = useState<BrandWithCount[]>([])
  const [filteredBrands, setFilteredBrands] = useState<BrandWithCount[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [selectedBrand, setSelectedBrand] = useState<BrandWithCount | null>(null)
  const [formData, setFormData] = useState({
    name_kr: '',
    name: '',
    description: '',
  })

  const supabase = createClient()

  const fetchBrands = async () => {
    try {
      setIsLoading(true)
      console.log('브랜드 조회 시작')

      const { data: brandsData, error } = await supabase
        .from('brands')
        .select('*')
        .order('name_kr')

      if (error) throw error

      // 각 브랜드의 향수 개수 조회
      const brandsWithCount = await Promise.all(
        (brandsData || []).map(async (brand) => {
          const { count } = await supabase
            .from('perfumes')
            .select('id', { count: 'exact', head: true })
            .eq('brand_id', brand.id)
            .eq('is_deleted', false)

          return {
            ...brand,
            perfume_count: count || 0,
          }
        })
      )

      setBrands(brandsWithCount)
      setFilteredBrands(brandsWithCount)
    } catch (error) {
      console.error('브랜드 조회 실패:', error)
      alert(`브랜드 조회 실패: ${error instanceof Error ? error.message : '알 수 없는 오류'}`)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchBrands()
  }, [])

  const handleSearch = () => {
    if (!searchQuery.trim()) {
      setFilteredBrands(brands)
      return
    }

    const filtered = brands.filter(
      (brand) =>
        brand.name_kr.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ((brand as any).name?.toLowerCase() || '').includes(searchQuery.toLowerCase())
    )
    setFilteredBrands(filtered)
  }

  const openCreateDialog = () => {
    setFormData({ name_kr: '', name: '', description: '' })
    setIsCreateDialogOpen(true)
  }

  const openEditDialog = (brand: BrandWithCount) => {
    setSelectedBrand(brand)
    setFormData({
      name_kr: brand.name_kr,
      name: brand.name || '',
      description: brand.description || '',
    })
    setIsEditDialogOpen(true)
  }

  const openDeleteDialog = (brand: BrandWithCount) => {
    setSelectedBrand(brand)
    setIsDeleteDialogOpen(true)
  }

  const handleCreate = async () => {
    if (!formData.name_kr) {
      alert('한글명은 필수입니다')
      return
    }

    try {
      const { error } = await supabase
        .from('brands')
        .insert({
          name_kr: formData.name_kr,
          name: formData.name || null,
          description: formData.description || null,
        })

      if (error) throw error

      alert('브랜드가 추가되었습니다!')
      setIsCreateDialogOpen(false)
      fetchBrands()
    } catch (error) {
      console.error('브랜드 추가 실패:', error)
      alert(`브랜드 추가 실패: ${error instanceof Error ? error.message : '알 수 없는 오류'}`)
    }
  }

  const handleEdit = async () => {
    if (!selectedBrand || !formData.name_kr) {
      alert('한글명은 필수입니다')
      return
    }

    try {
      const { error } = await supabase
        .from('brands')
        .update({
          name_kr: formData.name_kr,
          name: formData.name || null,
          description: formData.description || null,
        })
        .eq('id', selectedBrand.id)

      if (error) throw error

      alert('브랜드가 수정되었습니다!')
      setIsEditDialogOpen(false)
      fetchBrands()
    } catch (error) {
      console.error('브랜드 수정 실패:', error)
      alert(`브랜드 수정 실패: ${error instanceof Error ? error.message : '알 수 없는 오류'}`)
    }
  }

  const handleDelete = async () => {
    if (!selectedBrand) return

    if (selectedBrand.perfume_count > 0) {
      alert(`이 브랜드에 ${selectedBrand.perfume_count}개의 향수가 등록되어 있어 삭제할 수 없습니다.`)
      return
    }

    try {
      const { error } = await supabase
        .from('brands')
        .delete()
        .eq('id', selectedBrand.id)

      if (error) throw error

      alert('브랜드가 삭제되었습니다!')
      setIsDeleteDialogOpen(false)
      fetchBrands()
    } catch (error) {
      console.error('브랜드 삭제 실패:', error)
      alert(`브랜드 삭제 실패: ${error instanceof Error ? error.message : '알 수 없는 오류'}`)
    }
  }

  useEffect(() => {
    handleSearch()
  }, [searchQuery])

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-gray-900">브랜드 관리</h1>
        <p className="text-gray-600">로딩 중...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">브랜드 관리</h1>
          <p className="text-gray-600 mt-2">
            전체 {brands.length.toLocaleString()}개의 브랜드
          </p>
        </div>
        <Button onClick={openCreateDialog}>
          <Plus className="w-4 h-4 mr-2" />
          브랜드 추가
        </Button>
      </div>

      {/* 검색 바 */}
      <Card>
        <CardHeader>
          <CardTitle>브랜드 검색</CardTitle>
          <CardDescription>브랜드명으로 검색하세요</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="브랜드명 검색"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* 브랜드 목록 테이블 */}
      <Card>
        <CardHeader>
          <CardTitle>브랜드 목록</CardTitle>
          <CardDescription>
            {filteredBrands.length}개의 브랜드
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>브랜드명 (한글)</TableHead>
                  <TableHead>브랜드명 (영문)</TableHead>
                  <TableHead>설명</TableHead>
                  <TableHead>향수 수</TableHead>
                  <TableHead>등록일</TableHead>
                  <TableHead>액션</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredBrands.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-gray-500">
                      브랜드가 없습니다
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredBrands.map((brand) => (
                    <TableRow key={brand.id}>
                      <TableCell className="font-medium">{brand.name_kr}</TableCell>
                      <TableCell>{(brand as any).name || '-'}</TableCell>
                      <TableCell className="max-w-xs truncate">
                        {brand.description || '-'}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{brand.perfume_count}</Badge>
                      </TableCell>
                      <TableCell>
                        {new Date(brand.created_at).toLocaleDateString('ko-KR')}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEditDialog(brand)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => openDeleteDialog(brand)}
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
        </CardContent>
      </Card>

      {/* 브랜드 추가 다이얼로그 */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>브랜드 추가</DialogTitle>
            <DialogDescription>
              새로운 브랜드를 추가합니다
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="create_name_kr">브랜드명 (한글) *</Label>
              <Input
                id="create_name_kr"
                value={formData.name_kr}
                onChange={(e) => setFormData({ ...formData, name_kr: e.target.value })}
                placeholder="예: 샤넬"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="create_name">브랜드명 (영문)</Label>
              <Input
                id="create_name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="예: Chanel"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="create_description">설명</Label>
              <Input
                id="create_description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="브랜드 설명"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
              취소
            </Button>
            <Button onClick={handleCreate}>추가</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 브랜드 수정 다이얼로그 */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>브랜드 수정</DialogTitle>
            <DialogDescription>
              브랜드 정보를 수정합니다
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit_name_kr">브랜드명 (한글) *</Label>
              <Input
                id="edit_name_kr"
                value={formData.name_kr}
                onChange={(e) => setFormData({ ...formData, name_kr: e.target.value })}
                placeholder="예: 샤넬"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit_name">브랜드명 (영문)</Label>
              <Input
                id="edit_name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="예: Chanel"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit_description">설명</Label>
              <Input
                id="edit_description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="브랜드 설명"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              취소
            </Button>
            <Button onClick={handleEdit}>저장</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 브랜드 삭제 다이얼로그 */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>브랜드 삭제</DialogTitle>
            <DialogDescription>
              이 브랜드를 삭제하시겠습니까?
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            {selectedBrand && (
              <>
                <p className="text-sm text-gray-600 mb-2">
                  <strong>브랜드명:</strong> {selectedBrand.name_kr}
                </p>
                <p className="text-sm text-gray-600 mb-2">
                  <strong>향수 수:</strong> {selectedBrand.perfume_count}개
                </p>
                {selectedBrand.perfume_count > 0 && (
                  <p className="text-sm text-red-600">
                    ⚠️ 이 브랜드에 등록된 향수가 있어 삭제할 수 없습니다.
                  </p>
                )}
              </>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
              취소
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={selectedBrand ? selectedBrand.perfume_count > 0 : false}
            >
              삭제
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

