import React, { useState, useRef } from 'react';
import { GoogleGenAI } from "@google/genai";
import { Button } from './Button';
import { Category } from '../types';
import { translations } from '../translations';
import { uploadZipFile, validateZipFile, uploadImage, validateImageFile } from '../services/storageService';
import { validateZipFile as aiValidateZip } from '../services/zipValidationService';

interface CreateHelpModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: any) => void;
  apiKey: string | null;
  onOpenSettings: () => void;
  lang: 'ko' | 'en';
}

export const CreateHelpModal: React.FC<CreateHelpModalProps> = ({ 
  isOpen, 
  onClose, 
  onSubmit, 
  apiKey,
  onOpenSettings,
  lang 
}) => {
  const [appName, setAppName] = useState('');
  const [description, setDescription] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [codeSnippet, setCodeSnippet] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [isUploadingZip, setIsUploadingZip] = useState(false);
  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [zipFileName, setZipFileName] = useState('');
  const [isAskingAI, setIsAskingAI] = useState(false);
  const zipInputRef = useRef<HTMLInputElement>(null);
  const attachmentInputRef = useRef<HTMLInputElement>(null);
  const thumbnailInputRef = useRef<HTMLInputElement>(null);
  
  const th = translations[lang].help;

  if (!isOpen) return null;

  const handleAskAI = async () => {
    if (!apiKey) {
      onOpenSettings();
      return;
    }
    
    if (!appName || !description) {
      alert(lang === 'ko' ? '앱 이름과 문제 설명을 입력해주세요.' : 'Please enter app name and problem description.');
      return;
    }
    
    setIsAskingAI(true);
    
    try {
      const ai = new GoogleGenAI({ apiKey });
      
      let context = `앱 이름: ${appName}\n문제: ${description}\n`;
      if (errorMessage) context += `\n에러 메시지:\n${errorMessage}\n`;
      if (codeSnippet) context += `\n문제 코드:\n${codeSnippet}\n`;
      if (zipFileName) context += `\n소스 코드: ${zipFileName} (ZIP 파일 첨부됨)\n`;
      if (attachmentUrl) context += `\n스크린샷: 첨부됨\n`;
      
      const prompt = lang === 'ko' 
        ? `다음은 개발자가 겪고 있는 문제입니다:\n\n${context}\n\n이 문제를 해결하기 위한 단계별 가이드를 제공해주세요. 가능한 원인과 해결 방법을 구체적으로 설명해주세요.`
        : `Here's a developer's problem:\n\n${context}\n\nProvide a step-by-step guide to solve this issue. Explain possible causes and solutions in detail.`;
      
      const response = await ai.models.generateContent({
        model: 'gemini-2.0-flash-exp',
        contents: prompt,
      });
      
      const solution = response.text || '';
      
      // AI 응답을 알림으로 표시
      alert(`🤖 AI 분석 결과:\n\n${solution.substring(0, 500)}${solution.length > 500 ? '...\n\n(전체 내용은 게시물로 올린 후 댓글에서 확인하세요)' : ''}`);
      
    } catch (error) {
      console.error('AI Error:', error);
      alert('AI 분석 중 오류가 발생했습니다.');
    } finally {
      setIsAskingAI(false);
    }
  };

  const handleZipUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);

    // 기본 유효성 검사
    const validation = validateZipFile(file);
    if (!validation.valid) {
      setUploadError(validation.error || 'ZIP 파일이 유효하지 않습니다');
      return;
    }

    setIsUploadingZip(true);

    try {
      // AI 검증
      if (apiKey) {
        const aiValidation = await aiValidateZip(file, apiKey);
        if (!aiValidation.valid) {
          if (!confirm(`AI 검증 결과: ${aiValidation.message}\n\n그래도 업로드하시겠습니까?`)) {
            setIsUploadingZip(false);
            return;
          }
        }
      }

      // 파일 업로드
      const url = await uploadZipFile(file);
      setSourceUrl(url);
      setZipFileName(file.name);
    } catch (err: any) {
      setUploadError(err.message || 'ZIP 파일 업로드 중 오류가 발생했습니다');
    } finally {
      setIsUploadingZip(false);
    }
  };

  const handleAttachmentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);

    const validation = validateImageFile(file);
    if (!validation.valid) {
      setUploadError(validation.error || '이미지가 유효하지 않습니다');
      return;
    }

    setIsUploadingAttachment(true);

    try {
      const url = await uploadImage(file, 'attachments');
      setAttachmentUrl(url);
    } catch (err: any) {
      setUploadError(err.message || '이미지 업로드 중 오류가 발생했습니다');
    } finally {
      setIsUploadingAttachment(false);
    }
  };

  const handleThumbnailUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);

    const validation = validateImageFile(file);
    if (!validation.valid) {
      setUploadError(validation.error || '이미지가 유효하지 않습니다');
      return;
    }

    setIsGenerating(true);

    try {
      const url = await uploadImage(file, 'thumbnails');
      setThumbnailUrl(url);
    } catch (err: any) {
      setUploadError(err.message || '썸네일 업로드 중 오류가 발생했습니다');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!appName || !description) {
      alert(lang === 'ko' ? '앱 이름과 문제 설명을 입력해주세요.' : 'Please enter app name and problem description.');
      return;
    }

    const finalThumbnail = thumbnailUrl || `https://picsum.photos/seed/${appName}help/400/400`;

    onSubmit({
      appName,
      description,
      category: Category.UTILITIES, // 기본값
      tags: [],
      author: 'Anonymous', // 익명으로 처리
      sourceUrl,
      codeSnippet,
      errorMessage,
      attachmentUrl,
      thumbnailUrl: finalThumbnail
    });

    // Reset
    setAppName('');
    setDescription('');
    setSourceUrl('');
    setCodeSnippet('');
    setErrorMessage('');
    setAttachmentUrl('');
    setThumbnailUrl('');
    setZipFileName('');
    setUploadError(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-dark-card w-full max-w-2xl rounded-2xl border border-slate-700 shadow-2xl flex flex-col max-h-[90vh]">
        <div className="p-6 border-b border-slate-700 flex justify-between items-center">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <span className="text-red-500">🆘</span> {th.createTitle}
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="overflow-y-auto p-6 space-y-6 custom-scrollbar">
          {uploadError && (
            <div className="bg-red-500/10 border border-red-500/50 text-red-200 p-3 rounded-lg text-sm">
              {uploadError}
            </div>
          )}
          {/* 간소화된 폼 */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">
                {lang === 'ko' ? '앱/프로젝트 이름' : 'App/Project Name'}
              </label>
              <input 
                type="text" 
                value={appName}
                onChange={(e) => setAppName(e.target.value)}
                className="w-full bg-slate-800 border border-slate-600 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-brand-500 outline-none"
                placeholder={lang === 'ko' ? 'MyApp' : 'MyApp'}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-red-300 mb-1">
                {lang === 'ko' ? '어떤 문제가 있나요?' : 'What\'s the problem?'}
              </label>
              <textarea 
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-slate-800 border border-slate-600 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-red-500 outline-none h-24 resize-none"
                placeholder={lang === 'ko' ? '예: 로그인 버튼을 눌러도 아무 반응이 없어요...' : 'e.g., Login button does nothing when clicked...'}
              />
            </div>
          </div>

          {/* 썸네일 & 첨부 파일 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4 flex flex-col">
               
               <div className="flex-1 flex flex-col">
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  {lang === 'ko' ? '📸 스크린샷 (선택사항)' : '📸 Screenshot (Optional)'}
                </label>
                <input 
                  ref={thumbnailInputRef}
                  type="file" 
                  accept="image/*"
                  onChange={handleThumbnailUpload}
                  className="hidden"
                />
                <div className="flex-1 bg-slate-800 rounded-lg border-2 border-dashed border-slate-600 flex flex-col items-center justify-center relative overflow-hidden group min-h-[180px]">
                  {thumbnailUrl ? (
                    <>
                      <img src={thumbnailUrl} alt="Preview" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                         <Button type="button" variant="ghost" onClick={() => thumbnailInputRef.current?.click()} className="text-xs">
                           📁 {lang === 'ko' ? '변경' : 'Change'}
                         </Button>
                         <Button type="button" variant="ghost" onClick={() => setThumbnailUrl('')} className="text-xs text-red-400">
                           🗑️
                         </Button>
                      </div>
                    </>
                  ) : (
                    <div className="text-center p-4">
                      <Button 
                        type="button" 
                        variant="secondary" 
                        onClick={() => thumbnailInputRef.current?.click()}
                        className="text-xs"
                      >
                         📁 {lang === 'ko' ? '이미지 업로드' : 'Upload Image'}
                      </Button>
                      <p className="text-xs text-slate-500 mt-2">
                        {lang === 'ko' ? '문제 상황 스크린샷' : 'Problem screenshot'}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t border-slate-700">
             <h3 className="font-semibold text-white flex items-center gap-2">
               📦 {lang === 'ko' ? '소스 코드 & 에러 정보' : 'Source Code & Error Info'}
             </h3>
             
             {/* ZIP 파일 업로드 */}
             <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  {lang === 'ko' ? 'ZIP 파일 업로드' : 'Upload ZIP File'}
                  <span className="text-xs text-slate-500 ml-2">(선택사항 - 전체 소스코드)</span>
                </label>
                <input 
                  ref={zipInputRef}
                  type="file" 
                  accept=".zip"
                  onChange={handleZipUpload}
                  className="hidden"
                />
                <div className="flex items-center gap-3">
                  <Button 
                    type="button"
                    variant="secondary"
                    onClick={() => zipInputRef.current?.click()}
                    isLoading={isUploadingZip}
                    className="text-sm"
                  >
                    📁 {lang === 'ko' ? 'ZIP 선택' : 'Choose ZIP'}
                  </Button>
                  {zipFileName && (
                    <span className="text-sm text-green-400 flex items-center gap-2">
                      ✓ {zipFileName}
                      <button
                        type="button"
                        onClick={() => {
                          setSourceUrl('');
                          setZipFileName('');
                        }}
                        className="text-red-400 hover:text-red-300"
                      >
                        ✕
                      </button>
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {lang === 'ko' 
                    ? 'AI가 파일을 검사하여 유효한 개발 소스인지 확인합니다 (최대 50MB)'
                    : 'AI will verify if it\'s valid development source code (max 50MB)'}
                </p>
             </div>

             {/* 에러 메시지 */}
             <div>
                <label className="block text-sm font-medium text-red-300 mb-1">
                  {lang === 'ko' ? '에러 메시지' : 'Error Message'}
                  <span className="text-xs text-slate-500 ml-2">(선택사항)</span>
                </label>
                <textarea 
                  value={errorMessage}
                  onChange={(e) => setErrorMessage(e.target.value)}
                  className="w-full bg-slate-800 border border-red-600 rounded-lg px-4 py-2 text-white font-mono text-xs focus:ring-2 focus:ring-red-500 outline-none h-24 resize-none"
                  placeholder={lang === 'ko' ? '받은 에러 메시지를 여기에 붙여넣으세요...' : 'Paste your error message here...'}
                />
             </div>

             {/* 코드 스니펫 */}
             <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">
                  {lang === 'ko' ? '문제가 있는 코드' : 'Problematic Code'}
                  <span className="text-xs text-slate-500 ml-2">(선택사항)</span>
                </label>
                <textarea 
                  value={codeSnippet}
                  onChange={(e) => setCodeSnippet(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-600 rounded-lg px-4 py-2 text-white font-mono text-xs focus:ring-2 focus:ring-brand-500 outline-none h-32 resize-none"
                  placeholder={lang === 'ko' ? '문제가 있는 코드 부분을 붙여넣으세요...' : 'Paste the problematic code snippet...'}
                />
             </div>

             {/* 스크린샷 업로드 */}
             <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  {lang === 'ko' ? '에러 스크린샷' : 'Error Screenshot'}
                  <span className="text-xs text-slate-500 ml-2">(선택사항)</span>
                </label>
                <input 
                  ref={attachmentInputRef}
                  type="file" 
                  accept="image/*"
                  onChange={handleAttachmentUpload}
                  className="hidden"
                />
                <div className="flex items-center gap-3">
                  <Button 
                    type="button"
                    variant="secondary"
                    onClick={() => attachmentInputRef.current?.click()}
                    isLoading={isUploadingAttachment}
                    className="text-sm"
                  >
                    🖼️ {lang === 'ko' ? '이미지 선택' : 'Choose Image'}
                  </Button>
                  {attachmentUrl && (
                    <span className="text-sm text-green-400 flex items-center gap-2">
                      ✓ {lang === 'ko' ? '업로드 완료' : 'Uploaded'}
                      <button
                        type="button"
                        onClick={() => setAttachmentUrl('')}
                        className="text-red-400 hover:text-red-300"
                      >
                        ✕
                      </button>
                    </span>
                  )}
                </div>
                {attachmentUrl && (
                  <img src={attachmentUrl} alt="Preview" className="mt-2 max-h-32 rounded border border-slate-600" />
                )}
             </div>
          </div>
        </div>

        <div className="p-6 border-t border-slate-700 flex justify-between items-center">
          <Button variant="ghost" onClick={onClose}>
            {lang === 'ko' ? '취소' : 'Cancel'}
          </Button>
          <div className="flex gap-3">
            <Button 
              variant="secondary" 
              onClick={handleAskAI}
              isLoading={isAskingAI}
              className="flex items-center gap-2"
            >
              🤖 {lang === 'ko' ? 'AI에게 오류 수정 요청하기' : 'Ask AI to fix'}
            </Button>
            <Button 
              variant="primary" 
              onClick={handleSubmit}
            >
              📝 {lang === 'ko' ? '게시물로 올리기' : 'Post to board'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};