import React from 'react';
import { HelpRequest, HelpStatus } from '../types';
import { Button } from './Button';
import { translations, helpStatusLabels } from '../translations';

interface HelpCardProps {
  request: HelpRequest;
  onViewCode: (request: HelpRequest) => void;
  onClick: (request: HelpRequest) => void;
  lang: 'ko' | 'en';
}

export const HelpCard: React.FC<HelpCardProps> = ({ request, onViewCode, onClick, lang }) => {
  const t = translations[lang].help;
  const isSolved = request.status === HelpStatus.SOLVED;
  
  return (
    <div 
      onClick={() => onClick(request)}
      className={`group bg-dark-card rounded-xl border overflow-hidden hover:shadow-2xl transition-all duration-300 flex flex-col h-full cursor-pointer ${
        isSolved 
          ? 'border-green-900/30 hover:border-green-500/50 hover:shadow-green-900/20' 
          : 'border-red-900/30 hover:border-red-500/50 hover:shadow-red-900/20'
      }`}
    >
      
      {/* Thumbnail with Status Badge */}
      <div className="relative aspect-video overflow-hidden bg-slate-800 border-b border-slate-700/50">
        <img 
          src={request.thumbnailUrl} 
          alt={request.appName} 
          className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
        <div className="absolute top-2 left-2">
           <div className={`text-white text-xs font-bold px-2 py-1 rounded shadow-lg ${
             isSolved 
               ? 'bg-green-500' 
               : 'bg-red-500 animate-pulse'
           }`}>
             {helpStatusLabels[lang][request.status]}
           </div>
        </div>
        <div className="absolute bottom-3 left-4 right-4">
           <h3 className="text-lg font-bold text-white mb-0.5 shadow-sm">{request.appName}</h3>
           <p className="text-xs text-slate-300 flex items-center gap-1">
             <span className="w-2 h-2 rounded-full bg-red-500"></span>
             {request.author}
           </p>
        </div>
      </div>

      {/* Problem Description Area */}
      <div className="p-5 flex-1 flex flex-col">
        <div className="mb-4">
          <h4 className={`text-xs font-semibold uppercase tracking-wider mb-2 ${
            isSolved ? 'text-green-400' : 'text-red-400'
          }`}>
            {isSolved ? (lang === 'ko' ? '해결 완료' : 'Solved') : (lang === 'ko' ? '도움 필요' : 'Help Needed')}
          </h4>
          <p className="text-sm text-slate-300 line-clamp-3 leading-relaxed bg-slate-800/50 p-3 rounded-lg border border-slate-700/50">
            {request.description}
          </p>
        </div>

        {/* Tech Stack */}
        <div className="flex flex-wrap gap-1 mb-4">
          {request.tags.slice(0, 3).map((tag, idx) => (
             <span key={idx} className="px-1.5 py-0.5 rounded bg-slate-700/50 text-slate-400 text-[10px] border border-slate-600">
               {tag}
             </span>
          ))}
        </div>

        {/* Action Buttons */}
        <div className="mt-auto pt-4 border-t border-slate-700/50 grid grid-cols-2 gap-2">
          {request.sourceUrl && (
            <a 
              href={request.sourceUrl} 
              target="_blank" 
              rel="noreferrer"
              className="col-span-1"
              onClick={(e) => e.stopPropagation()}
            >
              <Button variant="secondary" className="w-full text-xs h-9">
                {t.downloadSource}
              </Button>
            </a>
          )}
          {request.codeSnippet && (
            <Button 
              variant="primary" 
              className={`text-xs h-9 ${!request.sourceUrl ? 'col-span-2' : ''}`}
              onClick={(e) => { e.stopPropagation(); onViewCode(request); }}
            >
              {t.viewCode}
            </Button>
          )}
        </div>
        
        {/* Comment Count */}
        <div className="mt-2 text-xs text-slate-500 flex items-center gap-1">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
          </svg>
          <span>{request.comments.length} {lang === 'ko' ? '댓글' : 'comments'}</span>
        </div>
      </div>
    </div>
  );
};