-- VibeApp Showroom - 데이터베이스 마이그레이션
-- 이 스크립트를 Supabase SQL Editor에서 실행하세요

-- 1. app_requests 테이블에 새 컬럼 추가
ALTER TABLE app_requests 
ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS developer_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS developer_name text,
ADD COLUMN IF NOT EXISTS development_started_at timestamptz,
ADD COLUMN IF NOT EXISTS developers jsonb DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS linked_app_id uuid REFERENCES apps(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS reference_images text[] DEFAULT ARRAY[]::text[],
ADD COLUMN IF NOT EXISTS reference_urls text[] DEFAULT ARRAY[]::text[];

-- 2. help_requests 테이블에 새 컬럼 추가
ALTER TABLE help_requests 
ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS status text DEFAULT 'help_needed',
ADD COLUMN IF NOT EXISTS error_message text,
ADD COLUMN IF NOT EXISTS attachment_url text;

-- 3. Storage 버킷 생성 (이미 있다면 에러가 발생하지만 무시하셔도 됩니다)
INSERT INTO storage.buckets (id, name, public)
VALUES 
  ('source-codes', 'source-codes', true),
  ('attachments', 'attachments', true),
  ('reference-images', 'reference-images', true)
ON CONFLICT (id) DO NOTHING;

-- 4. Storage 정책 설정 (모든 사용자가 업로드/읽기 가능)
CREATE POLICY IF NOT EXISTS "Allow public uploads to source-codes"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'source-codes');

CREATE POLICY IF NOT EXISTS "Allow public access to source-codes"
ON storage.objects FOR SELECT
USING (bucket_id = 'source-codes');

CREATE POLICY IF NOT EXISTS "Allow public uploads to attachments"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'attachments');

CREATE POLICY IF NOT EXISTS "Allow public access to attachments"
ON storage.objects FOR SELECT
USING (bucket_id = 'attachments');

CREATE POLICY IF NOT EXISTS "Allow public uploads to reference-images"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'reference-images');

CREATE POLICY IF NOT EXISTS "Allow public access to reference-images"
ON storage.objects FOR SELECT
USING (bucket_id = 'reference-images');

-- 5. user_api_keys 테이블 생성 (사용자별 API 키 안전 보관)
CREATE TABLE IF NOT EXISTS user_api_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  api_key text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Row Level Security (RLS) 활성화 - 본인 키만 접근 가능!
ALTER TABLE user_api_keys ENABLE ROW LEVEL SECURITY;

-- 본인의 API 키만 조회 가능
CREATE POLICY "Users can view their own API key"
ON user_api_keys FOR SELECT
USING (auth.uid() = user_id);

-- 본인의 API 키만 생성 가능
CREATE POLICY "Users can insert their own API key"
ON user_api_keys FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- 본인의 API 키만 수정 가능
CREATE POLICY "Users can update their own API key"
ON user_api_keys FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- 본인의 API 키만 삭제 가능
CREATE POLICY "Users can delete their own API key"
ON user_api_keys FOR DELETE
USING (auth.uid() = user_id);

-- 완료!
-- 이제 앱에서 "제가 개발해볼게요" 버튼이 정상적으로 작동합니다.
-- API 키는 사용자별로 안전하게 보관되며, 본인만 접근할 수 있습니다.

