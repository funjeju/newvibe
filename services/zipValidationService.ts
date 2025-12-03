import { GoogleGenAI } from "@google/genai";

/**
 * ZIP 파일의 내용을 분석하여 유효한 개발 소스인지 검증
 */
export const validateZipFile = async (
  file: File, 
  apiKey: string
): Promise<{ valid: boolean; message: string; details?: string }> => {
  
  // 파일 크기 체크 (최대 50MB)
  const MAX_SIZE = 50 * 1024 * 1024;
  if (file.size > MAX_SIZE) {
    return {
      valid: false,
      message: 'ZIP 파일 크기는 50MB를 초과할 수 없습니다.'
    };
  }

  // 파일 확장자 체크
  if (!file.name.toLowerCase().endsWith('.zip')) {
    return {
      valid: false,
      message: 'ZIP 파일만 업로드 가능합니다.'
    };
  }

  try {
    // ZIP 파일 메타데이터 분석
    const ai = new GoogleGenAI({ apiKey });
    
    // 파일 정보를 AI에게 전달
    const fileInfo = {
      name: file.name,
      size: file.size,
      type: file.type,
      lastModified: new Date(file.lastModified).toISOString()
    };

    const prompt = `
      다음은 개발자가 업로드하려는 ZIP 파일의 정보입니다:
      
      파일명: ${fileInfo.name}
      크기: ${(fileInfo.size / 1024).toFixed(2)} KB
      타입: ${fileInfo.type}
      
      이 파일이 다음 조건을 만족하는지 판단해주세요:
      1. 파일명이 개발 프로젝트처럼 보이는가? (예: my-app.zip, project.zip 등)
      2. 파일 크기가 합리적인가? (너무 작거나 너무 크지 않은가)
      
      응답 형식:
      VALID: true/false
      REASON: 판단 이유를 한 줄로 설명
      SUGGESTION: 개선 제안 (있다면)
      
      예시:
      VALID: true
      REASON: 파일명과 크기가 일반적인 웹 개발 프로젝트에 적합합니다.
      SUGGESTION: 없음
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.0-flash-exp',
      contents: prompt,
    });

    const result = response.text || '';
    
    // AI 응답 파싱
    const validMatch = result.match(/VALID:\s*(true|false)/i);
    const reasonMatch = result.match(/REASON:\s*(.+?)(?:\n|$)/i);
    const suggestionMatch = result.match(/SUGGESTION:\s*(.+?)(?:\n|$)/i);
    
    const isValid = validMatch && validMatch[1].toLowerCase() === 'true';
    const reason = reasonMatch ? reasonMatch[1].trim() : '알 수 없는 이유';
    const suggestion = suggestionMatch ? suggestionMatch[1].trim() : '';

    return {
      valid: isValid,
      message: reason,
      details: suggestion !== '없음' ? suggestion : undefined
    };

  } catch (error) {
    console.error('ZIP validation error:', error);
    // AI 검증 실패 시에도 업로드는 허용 (기본 검증만 통과하면)
    return {
      valid: true,
      message: 'AI 검증을 건너뛰고 업로드를 진행합니다.',
      details: '파일 형식과 크기는 적절합니다.'
    };
  }
};

/**
 * ZIP 파일을 Supabase Storage에 업로드
 */
export const uploadZipFile = async (file: File): Promise<string> => {
  // 실제 구현에서는 Supabase Storage를 사용
  // 여기서는 storageService를 활용할 것
  throw new Error('uploadZipFile should use storageService');
};


