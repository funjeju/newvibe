import { supabase } from '../lib/supabase';

/**
 * 이미지 파일을 Supabase Storage에 업로드
 * @param file 업로드할 이미지 파일
 * @param bucket 버킷 이름 (기본값: 'thumbnails')
 * @returns 업로드된 이미지의 공개 URL
 */
export const uploadImage = async (
  file: File,
  bucket: string = 'thumbnails'
): Promise<string> => {
  try {
    // 파일 확장자 추출
    const fileExt = file.name.split('.').pop();
    // 고유한 파일명 생성 (타임스탬프 + 랜덤)
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
    const filePath = `${fileName}`;

    // Supabase Storage에 업로드
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false
      });

    if (error) {
      throw error;
    }

    // 공개 URL 가져오기
    const { data: urlData } = supabase.storage
      .from(bucket)
      .getPublicUrl(filePath);

    return urlData.publicUrl;
  } catch (error: any) {
    console.error('Image upload error:', error);
    throw new Error(`이미지 업로드 실패: ${error.message}`);
  }
};

/**
 * 이미지 파일 삭제
 * @param url 이미지 URL
 * @param bucket 버킷 이름
 */
export const deleteImage = async (
  url: string,
  bucket: string = 'thumbnails'
): Promise<void> => {
  try {
    // URL에서 파일 경로 추출
    const urlParts = url.split('/');
    const fileName = urlParts[urlParts.length - 1];

    const { error } = await supabase.storage
      .from(bucket)
      .remove([fileName]);

    if (error) {
      throw error;
    }
  } catch (error: any) {
    console.error('Image delete error:', error);
    throw new Error(`이미지 삭제 실패: ${error.message}`);
  }
};

/**
 * 이미지 파일 유효성 검사
 * @param file 검사할 파일
 * @param maxSizeMB 최대 파일 크기 (MB)
 */
export const validateImageFile = (
  file: File,
  maxSizeMB: number = 5
): { valid: boolean; error?: string } => {
  // 파일 타입 검사
  const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
  if (!validTypes.includes(file.type)) {
    return {
      valid: false,
      error: '지원하는 이미지 형식: JPG, PNG, GIF, WebP'
    };
  }

  // 파일 크기 검사
  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  if (file.size > maxSizeBytes) {
    return {
      valid: false,
      error: `파일 크기는 ${maxSizeMB}MB 이하여야 합니다`
    };
  }

  return { valid: true };
};

/**
 * ZIP 파일을 Supabase Storage에 업로드
 * @param file 업로드할 ZIP 파일
 * @returns 업로드된 ZIP 파일의 공개 URL
 */
export const uploadZipFile = async (file: File): Promise<string> => {
  try {
    // 고유한 파일명 생성
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.zip`;
    const filePath = `source-codes/${fileName}`;

    // Supabase Storage에 업로드 (source-codes 버킷)
    const { data, error } = await supabase.storage
      .from('source-codes')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false
      });

    if (error) {
      throw error;
    }

    // 공개 URL 가져오기
    const { data: urlData } = supabase.storage
      .from('source-codes')
      .getPublicUrl(filePath);

    return urlData.publicUrl;
  } catch (error: any) {
    console.error('ZIP upload error:', error);
    throw new Error(`ZIP 파일 업로드 실패: ${error.message}`);
  }
};

/**
 * ZIP 파일 유효성 검사
 */
export const validateZipFile = (
  file: File,
  maxSizeMB: number = 50
): { valid: boolean; error?: string } => {
  // 파일 타입 검사
  if (file.type !== 'application/zip' && file.type !== 'application/x-zip-compressed' && !file.name.endsWith('.zip')) {
    return {
      valid: false,
      error: 'ZIP 파일만 업로드 가능합니다'
    };
  }

  // 파일 크기 검사
  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  if (file.size > maxSizeBytes) {
    return {
      valid: false,
      error: `파일 크기는 ${maxSizeMB}MB 이하여야 합니다`
    };
  }

  return { valid: true };
};

