'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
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
import { ArrowLeft, Loader2, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { useRouter, useParams } from 'next/navigation'

type Brand = Database['public']['Tables']['brands']['Row']
type Perfume = Database['public']['Tables']['perfumes']['Row']

export default function EditPerfumePage() {
  const params = useParams()
  const router = useRouter()
  const perfumeId = params.id as string
  const supabase = createClient()
  
  const [brands, setBrands] = useState<Brand[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [formData, setFormData] = useState({
    brand_id: '',
    name_kr: '',
    name: '',
    description: '',
    tommy_description: '',
    image_url: '',
    price: '',
    gender: 'unisex' as 'male' | 'female' | 'unisex',
    release_year: '',
  })
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState('')
  const [isUploading, setIsUploading] = useState(false)

  useEffect(() => {
    fetchBrands()
    fetchPerfume()
  }, [perfumeId])

  const fetchBrands = async () => {
    const { data } = await supabase
      .from('brands')
      .select('*')
      .order('name_kr')
    
    if (data) {
      setBrands(data)
    }
  }

  const fetchPerfume = async () => {
    try {
      const { data, error } = await supabase
        .from('perfumes')
        .select('*')
        .eq('id', perfumeId)
        .single()

      if (error) throw error

      setFormData({
        brand_id: data.brand_id || '',
        name_kr: data.name_kr || '',
        name: data.name || '',
        description: data.description || '',
        tommy_description: data.tommy_description || '',
        image_url: data.image_url || '',
        price: data.price?.toString() || '',
        gender: data.gender || 'unisex',
        release_year: data.release_year?.toString() || '',
      })
    } catch (error) {
      console.error('향수 조회 실패:', error)
      alert('향수를 찾을 수 없습니다.')
      router.push('/admin/perfumes')
    } finally {
      setIsLoading(false)
    }
  }

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setImageFile(file)
      const reader = new FileReader()
      reader.onloadend = () => {
        setImagePreview(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const uploadImage = async (): Promise<string | null> => {
    if (!imageFile) return formData.image_url

    try {
      setIsUploading(true)
      const fileExt = imageFile.name.split('.').pop()
      const fileName = `${Math.random().toString(36).substring(2)}.${fileExt}`
      const filePath = `perfumes/${fileName}`

      const { error: uploadError } = await supabase.storage
        .from('perfume-images')
        .upload(filePath, imageFile, {
          cacheControl: '3600',
          upsert: false
        })

      if (uploadError) {
        console.error('Storage 업로드 에러:', uploadError)
        throw uploadError
      }

      const { data: { publicUrl } } = supabase.storage
        .from('perfume-images')
        .getPublicUrl(filePath)

      return publicUrl
    } catch (error: any) {
      console.error('이미지 업로드 실패:', error)
      
      if (error.message?.includes('row-level security')) {
        alert('이미지 업로드 권한이 없습니다.\n\n해결 방법:\n1. Supabase 대시보드 → Storage → perfume-images 버킷 생성\n2. Policies 탭에서 INSERT, SELECT 정책 추가 (authenticated 사용자 허용)')
      } else {
        alert(`이미지 업로드에 실패했습니다: ${error.message || '알 수 없는 오류'}`)
      }
      return null
    } finally {
      setIsUploading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.brand_id || !formData.name_kr) {
      alert('브랜드, 한글명은 필수입니다')
      return
    }

    try {
      setIsSaving(true)
      console.log('향수 수정:', formData)

      // 이미지 업로드
      let finalImageUrl = formData.image_url
      if (imageFile) {
        const uploadedUrl = await uploadImage()
        if (!uploadedUrl) {
          setIsSaving(false)
          return
        }
        finalImageUrl = uploadedUrl
      }

      const { data, error } = await supabase
        .from('perfumes')
        .update({
          brand_id: formData.brand_id,
          name_kr: formData.name_kr,
          name: formData.name || null,
          description: formData.description || null,
          tommy_description: formData.tommy_description || null,
          image_url: finalImageUrl,
          price: formData.price ? parseInt(formData.price) : null,
          gender: formData.gender,
          release_year: formData.release_year ? parseInt(formData.release_year) : null,
        })
        .eq('id', perfumeId)
        .select()

      if (error) {
        console.error('향수 수정 에러:', error)
        throw error
      }

      console.log('향수 수정 성공:', data)
      alert('향수가 수정되었습니다!')
      router.push('/admin/perfumes')
    } catch (error) {
      console.error('향수 수정 실패:', error)
      alert(`향수 수정 실패: ${error instanceof Error ? error.message : '알 수 없는 오류'}`)
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async () => {
    try {
      setIsDeleting(true)
      const { data: { user } } = await supabase.auth.getUser()

      const { error } = await supabase
        .from('perfumes')
        .update({
          is_deleted: true,
          deleted_at: new Date().toISOString(),
          deleted_by: user?.id
        })
        .eq('id', perfumeId)

      if (error) throw error

      alert('향수가 삭제되었습니다.')
      router.push('/admin/perfumes')
    } catch (error) {
      console.error('삭제 실패:', error)
      alert('삭제에 실패했습니다.')
    } finally {
      setIsDeleting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-gray-900">로딩 중...</h1>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/admin/perfumes">
            <Button variant="outline" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              목록으로
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">향수 수정</h1>
            <p className="text-gray-600 mt-2">
              향수 정보를 수정합니다
            </p>
          </div>
        </div>
        <Button
          variant="destructive"
          onClick={() => setIsDeleteDialogOpen(true)}
        >
          <Trash2 className="w-4 h-4 mr-2" />
          삭제
        </Button>
      </div>

      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>향수 정보</CardTitle>
            <CardDescription>
              향수의 기본 정보를 입력하세요 (* 필수 항목)
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* 브랜드 */}
            <div className="space-y-2">
              <Label htmlFor="brand">브랜드 *</Label>
              <Select 
                value={formData.brand_id} 
                onValueChange={(value) => handleChange('brand_id', value)}
                disabled={isSaving}
              >
                <SelectTrigger>
                  <SelectValue placeholder="브랜드 선택" />
                </SelectTrigger>
                <SelectContent>
                  {brands.map((brand) => (
                    <SelectItem key={brand.id} value={brand.id}>
                      {brand.name_kr}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* 한글명 */}
            <div className="space-y-2">
              <Label htmlFor="name_kr">향수명 (한글) *</Label>
              <Input
                id="name_kr"
                value={formData.name_kr}
                onChange={(e) => handleChange('name_kr', e.target.value)}
                placeholder="예: 샤넬 넘버5"
                disabled={isSaving}
                required
              />
            </div>

            {/* 영문명 */}
            <div className="space-y-2">
              <Label htmlFor="name">향수명 (영문)</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => handleChange('name', e.target.value)}
                placeholder="예: Chanel No.5"
                disabled={isSaving}
              />
            </div>

            {/* 이미지 URL */}
            <div className="space-y-2">
              <Label htmlFor="image_url">이미지 URL *</Label>
              <Input
                id="image_url"
                value={formData.image_url}
                onChange={(e) => handleChange('image_url', e.target.value)}
                placeholder="https://example.com/image.jpg"
                disabled={isSaving}
                required
              />
              {formData.image_url && (
                <div className="mt-2">
                  <img 
                    src={formData.image_url} 
                    alt="미리보기" 
                    className="w-32 h-32 object-cover rounded border"
                    onError={(e) => {
                      e.currentTarget.src = ''
                      e.currentTarget.alt = '이미지 로드 실패'
                    }}
                  />
                </div>
              )}
            </div>

            {/* 설명 */}
            <div className="space-y-2">
              <Label htmlFor="description">설명</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => handleChange('description', e.target.value)}
                placeholder="향수에 대한 설명을 입력하세요"
                disabled={isSaving}
                rows={4}
              />
            </div>

            {/* Tommy 설명 */}
            <div className="space-y-2">
              <Label htmlFor="tommy_description">Tommy AI 설명</Label>
              <Textarea
                id="tommy_description"
                value={formData.tommy_description}
                onChange={(e) => handleChange('tommy_description', e.target.value)}
                placeholder="Tommy AI가 생성한 설명"
                disabled={isSaving}
                rows={3}
              />
            </div>

            {/* 가격 */}
            <div className="space-y-2">
              <Label htmlFor="price">가격 (원)</Label>
              <Input
                id="price"
                type="number"
                value={formData.price}
                onChange={(e) => handleChange('price', e.target.value)}
                placeholder="150000"
                disabled={isSaving}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* 성별 */}
              <div className="space-y-2">
                <Label htmlFor="gender">성별</Label>
                <Select 
                  value={formData.gender} 
                  onValueChange={(value) => handleChange('gender', value)}
                  disabled={isSaving}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">남성</SelectItem>
                    <SelectItem value="female">여성</SelectItem>
                    <SelectItem value="unisex">유니섹스</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* 출시년도 */}
              <div className="space-y-2">
                <Label htmlFor="release_year">출시년도</Label>
                <Input
                  id="release_year"
                  type="number"
                  value={formData.release_year}
                  onChange={(e) => handleChange('release_year', e.target.value)}
                  placeholder="2020"
                  disabled={isSaving}
                  min={1900}
                  max={new Date().getFullYear()}
                />
              </div>
            </div>

            {/* 제출 버튼 */}
            <div className="flex gap-2 pt-4">
              <Link href="/admin/perfumes" className="flex-1">
                <Button 
                  type="button" 
                  variant="outline" 
                  className="w-full"
                  disabled={isSaving}
                >
                  취소
                </Button>
              </Link>
              <Button 
                type="submit" 
                className="flex-1"
                disabled={isSaving}
                onClick={handleSubmit}
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    저장 중...
                  </>
                ) : (
                  '저장'
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>

      {/* 삭제 확인 다이얼로그 */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>향수 삭제</DialogTitle>
            <DialogDescription>
              이 향수를 삭제하시겠습니까?
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-gray-600 mb-2">
              <strong>향수명:</strong> {formData.name_kr}
            </p>
            <p className="text-sm text-gray-600">
              ⚠️ 이 작업은 소프트 삭제로 처리됩니다.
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

