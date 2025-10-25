# Supabase Storage 설정 가이드

## 이미지 업로드 기능을 사용하려면

향수 이미지 업로드 기능을 사용하려면 Supabase Storage 버킷을 설정해야 합니다.

---

## 📋 설정 방법

### 1️⃣ Supabase 대시보드 접속
1. [Supabase Dashboard](https://supabase.com/dashboard) 접속
2. 프로젝트 선택

### 2️⃣ SQL Editor에서 설정 스크립트 실행
1. 좌측 메뉴에서 **SQL Editor** 클릭
2. **New query** 클릭
3. `nostum_app/database/migrations/07_setup_storage_bucket.sql` 파일 내용 복사
4. 붙여넣기 후 **RUN** 클릭

### 3️⃣ 설정 완료 확인
SQL 실행 후 다음과 같은 결과가 나오면 성공입니다:
```
status                    | bucket_count | policy_count
-------------------------+--------------+-------------
Storage bucket created   | 1            | 4
```

---

## 🎯 설정된 내용

### Storage Bucket
- **이름**: `perfume-images`
- **Public 설정**: Yes (모든 사용자가 이미지 조회 가능)

### RLS Policies
1. **Upload Policy**: 인증된 사용자(authenticated)만 이미지 업로드 가능
2. **View Policy**: 모든 사용자(public)가 이미지 조회 가능
3. **Delete Policy**: 인증된 사용자만 이미지 삭제 가능
4. **Update Policy**: 인증된 사용자만 이미지 업데이트 가능

---

## 💡 사용 방법

### 향수 추가/수정 시
1. **이미지 URL 입력** (기존 방식)
   - 외부 이미지 URL을 직접 입력
   
2. **이미지 파일 업로드** (신규 방식)
   - 로컬 파일 선택 → 자동 업로드 → URL 생성

둘 중 하나만 사용하면 됩니다!

---

## ⚠️ 문제 해결

### "이미지 업로드 권한이 없습니다" 에러 발생 시
1. Storage 버킷이 생성되었는지 확인
2. RLS 정책이 제대로 적용되었는지 확인
3. 로그인한 사용자가 `authenticated` 상태인지 확인

### Storage 버킷 수동 생성 방법
1. Supabase Dashboard → **Storage** 메뉴
2. **New bucket** 클릭
3. **Name**: `perfume-images`
4. **Public bucket**: ✅ 체크
5. **Create bucket** 클릭

---

## 📁 파일 구조

업로드된 이미지는 다음과 같이 저장됩니다:
```
perfume-images/
└── perfumes/
    ├── a1b2c3d4.jpg
    ├── e5f6g7h8.png
    └── i9j0k1l2.webp
```

각 파일명은 랜덤하게 생성되어 충돌을 방지합니다.

---

## 🔗 참고 자료

- [Supabase Storage 문서](https://supabase.com/docs/guides/storage)
- [Storage RLS 설정](https://supabase.com/docs/guides/storage/security/access-control)


