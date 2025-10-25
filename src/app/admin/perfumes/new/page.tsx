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
import { createClient } from '@/lib/supabase/client'
import { Database } from '@/lib/types/database'
import { ArrowLeft, Loader2 } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

type Brand = Database['public']['Tables']['brands']['Row']

export default function NewPerfumePage() {
  const router = useRouter()
  const supabase = createClient()
  
  const [brands, setBrands] = useState<Brand[]>([])
  const [isLoading, setIsLoading] = useState(false)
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
  }, [])

  const fetchBrands = async () => {
    const { data, error } = await supabase
      .from('brands')
      .select('*')
      .order('name_kr')
    
    if (!error && data) {
      setBrands(data)
      if (data.length > 0) {
        setFormData(prev => ({ ...prev, brand_id: data[0].id }))
      }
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

    if (!formData.image_url && !imageFile) {
      alert('이미지 URL 또는 이미지 파일을 입력해주세요')
      return
    }

    try {
      setIsLoading(true)
      console.log('향수 생성:', formData)

      // 이미지 업로드
      let finalImageUrl = formData.image_url
      if (imageFile) {
        const uploadedUrl = await uploadImage()
        if (!uploadedUrl) {
          setIsLoading(false)
          return
        }
        finalImageUrl = uploadedUrl
      }

      const { data, error } = await supabase
        .from('perfumes')
        .insert({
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
        .select()

      if (error) {
        console.error('향수 생성 에러:', error)
        throw error
      }

      console.log('향수 생성 성공:', data)
      alert('향수가 추가되었습니다!')
      router.push('/admin/perfumes')
    } catch (error) {
      console.error('향수 생성 실패:', error)
      alert(`향수 추가 실패: ${error instanceof Error ? error.message : '알 수 없는 오류'}`)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/admin/perfumes">
          <Button variant="outline" size="sm">
            <ArrowLeft className="w-4 h-4 mr-2" />
            목록으로
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">향수 추가</h1>
          <p className="text-gray-600 mt-2">
            새로운 향수를 추가합니다
          </p>
        </div>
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
                disabled={isLoading}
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
              <p className="text-xs text-gray-500">
                브랜드가 없다면 먼저 <Link href="/admin/brands" className="text-blue-600 hover:underline">브랜드 관리</Link>에서 추가하세요
              </p>
            </div>

            {/* 한글명 */}
            <div className="space-y-2">
              <Label htmlFor="name_kr">향수명 (한글) *</Label>
              <Input
                id="name_kr"
                value={formData.name_kr}
                onChange={(e) => handleChange('name_kr', e.target.value)}
                placeholder="예: 샤넬 넘버5"
                disabled={isLoading}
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
                disabled={isLoading}
              />
            </div>

            {/* 이미지 URL 또는 업로드 */}
            <div className="space-y-2">
              <Label>이미지 *</Label>
              <div className="space-y-4">
                {/* 이미지 URL 입력 */}
                <div>
                  <Label htmlFor="image_url" className="text-sm text-gray-600">이미지 URL</Label>
                  <Input
                    id="image_url"
                    value={formData.image_url}
                    onChange={(e) => handleChange('image_url', e.target.value)}
                    placeholder="https://example.com/image.jpg"
                    disabled={isLoading || !!imageFile}
                  />
                </div>

                {/* 구분선 */}
                <div className="flex items-center gap-2">
                  <div className="flex-1 border-t border-gray-300"></div>
                  <span className="text-sm text-gray-500">또는</span>
                  <div className="flex-1 border-t border-gray-300"></div>
                </div>

                {/* 이미지 파일 업로드 */}
                <div>
                  <Label htmlFor="image_file" className="text-sm text-gray-600">이미지 파일 업로드</Label>
                  <Input
                    id="image_file"
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    disabled={isLoading || !!formData.image_url}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    JPG, PNG, GIF 등 이미지 파일을 업로드하세요
                  </p>
                </div>

                {/* 미리보기 */}
                {(imagePreview || formData.image_url) && (
                  <div className="mt-2">
                    <Label className="text-sm text-gray-600">미리보기</Label>
                    <img 
                      src={imagePreview || formData.image_url} 
                      alt="미리보기" 
                      className="w-32 h-32 object-cover rounded border mt-2"
                      onError={(e) => {
                        e.currentTarget.src = ''
                        e.currentTarget.alt = '이미지 로드 실패'
                      }}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* 설명 */}
            <div className="space-y-2">
              <Label htmlFor="description">설명</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => handleChange('description', e.target.value)}
                placeholder="향수에 대한 설명을 입력하세요"
                disabled={isLoading}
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
                disabled={isLoading}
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
                disabled={isLoading}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* 성별 */}
              <div className="space-y-2">
                <Label htmlFor="gender">성별</Label>
                <Select 
                  value={formData.gender} 
                  onValueChange={(value) => handleChange('gender', value)}
                  disabled={isLoading}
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
                  disabled={isLoading}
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
                  disabled={isLoading}
                >
                  취소
                </Button>
              </Link>
              <Button 
                type="submit" 
                className="flex-1"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    추가 중...
                  </>
                ) : (
                  '향수 추가'
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  )
}

