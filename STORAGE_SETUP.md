# Supabase Storage 설정 가이드

## 1. Storage 버킷 생성

1. **Supabase Dashboard** 접속: https://supabase.com/dashboard
2. 프로젝트 선택
3. 좌측 메뉴에서 **Storage** 클릭
4. **New bucket** 버튼 클릭
5. 버킷 설정:
   - **Name**: `thumbnails`
   - **Public bucket**: ✅ 체크 (공개 접근 허용)
   - **Allowed MIME types** (선택사항): 
     - `image/jpeg`
     - `image/jpg`
     - `image/png`
     - `image/gif`
     - `image/webp`
   - **Max file size**: `5MB` (선택사항)
6. **Create bucket** 클릭

## 2. Storage 정책 (Policy) 설정

버킷 생성 후, 아래 정책을 추가하세요:

### 2.1. 읽기 권한 (공개)
```sql
CREATE POLICY "Public Access"
ON storage.objects FOR SELECT
USING ( bucket_id = 'thumbnails' );
```

### 2.2. 업로드 권한 (인증된 사용자)
```sql
CREATE POLICY "Authenticated users can upload"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'thumbnails'
  AND auth.role() = 'authenticated'
);
```

### 2.3. 삭제 권한 (소유자만)
```sql
CREATE POLICY "Users can delete own images"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'thumbnails'
  AND auth.uid()::text = (storage.foldername(name))[1]
);
```

## 3. 확인

- Storage > thumbnails 버킷이 생성되었는지 확인
- Policies 탭에서 정책이 활성화되었는지 확인

## 4. 사용 방법

앱 등록 시:
1. **Submit App** 버튼 클릭
2. 썸네일 섹션에서:
   - **📤 이미지 업로드**: 로컬 이미지 파일 선택 (JPG, PNG, GIF, WebP)
   - **AI 생성**: Gemini API로 자동 생성 (API 키 필요)
3. 업로드된 이미지는 Supabase Storage에 저장되고 공개 URL로 접근 가능

## 5. 제한사항

- 최대 파일 크기: **5MB**
- 지원 형식: **JPG, PNG, GIF, WebP**
- 인증된 사용자만 업로드 가능


