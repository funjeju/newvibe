import React, { useState } from 'react';
import { Comment } from '../types';
import { Button } from './Button';

interface CommentLabels {
  title: string;
  reply: string;
  placeholder: string;
  nickname: string;
  post: string;
  cancel: string;
  noComments: string;
}

interface CommentSectionProps {
  comments: Comment[];
  onAddComment: (text: string, author: string, parentId: string | null) => void;
  labels: CommentLabels;
}

const CommentForm: React.FC<{
  onSubmit: (text: string, author: string) => void;
  onCancel?: () => void;
  autoFocus?: boolean;
  labels: CommentLabels;
}> = ({ onSubmit, onCancel, autoFocus, labels }) => {
  const [text, setText] = useState('');
  const [author, setAuthor] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || !author.trim()) return;
    onSubmit(text, author);
    setText('');
    setAuthor('');
  };

  return (
    <form onSubmit={handleSubmit} className="mt-4 space-y-3 bg-slate-800/50 p-4 rounded-lg border border-slate-700">
      <div className="space-y-3">
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">
            {labels.nickname}
          </label>
          <input
            type="text"
            placeholder={labels.nickname}
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:ring-2 focus:ring-brand-500 outline-none"
            required
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">
            {labels.placeholder}
          </label>
          <textarea
            placeholder={labels.placeholder}
            value={text}
            onChange={(e) => setText(e.target.value)}
            autoFocus={autoFocus}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:ring-2 focus:ring-brand-500 outline-none resize-none min-h-[120px]"
            required
          />
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel} className="text-sm">
            {labels.cancel}
          </Button>
        )}
        <Button type="submit" variant="primary" className="text-sm">
          {labels.post}
        </Button>
      </div>
    </form>
  );
};

const CommentItem: React.FC<{
  comment: Comment;
  onReply: (text: string, author: string, parentId: string) => void;
  labels: CommentLabels;
  depth?: number;
}> = ({ comment, onReply, labels, depth = 0 }) => {
  const [isReplying, setIsReplying] = useState(false);

  return (
    <div className={`flex flex-col ${depth > 0 ? 'ml-4 pl-4 border-l-2 border-slate-700/50' : ''} mt-4`}>
      <div className="flex items-center gap-2 mb-1">
        <span className="font-bold text-slate-300 text-sm">{comment.author}</span>
        <span className="text-slate-500 text-xs">
          {new Date(comment.timestamp).toLocaleDateString()}
        </span>
      </div>
      <p className="text-slate-300 text-sm mb-2 leading-relaxed">{comment.text}</p>
      
      <div className="flex items-center gap-4">
        <button 
          onClick={() => setIsReplying(!isReplying)}
          className="text-xs text-brand-400 hover:text-brand-300 font-medium flex items-center gap-1"
        >
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
          </svg>
          {labels.reply}
        </button>
      </div>

      {isReplying && (
        <div className="pl-4">
          <CommentForm 
            onSubmit={(text, author) => {
              onReply(text, author, comment.id);
              setIsReplying(false);
            }} 
            onCancel={() => setIsReplying(false)}
            autoFocus
            labels={labels}
          />
        </div>
      )}

      {comment.replies.length > 0 && (
        <div className="space-y-2">
          {comment.replies.map(reply => (
            <CommentItem 
              key={reply.id} 
              comment={reply} 
              onReply={onReply} 
              labels={labels}
              depth={depth + 1} 
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const CommentSection: React.FC<CommentSectionProps> = ({ comments, onAddComment, labels }) => {
  return (
    <div className="w-full bg-slate-900/50 p-6 rounded-xl border border-slate-700/50">
      <div className="text-sm text-slate-400 mb-4">
        💬 {labels.title} <span className="text-slate-500">({comments.reduce((acc, c) => acc + 1 + countReplies(c), 0)})</span>
      </div>
      
      <div className="mb-6">
        <CommentForm onSubmit={(text, author) => onAddComment(text, author, null)} labels={labels} />
      </div>

      <div className="space-y-1 divide-y divide-slate-800/50">
        {comments.map(comment => (
          <CommentItem 
            key={comment.id} 
            comment={comment} 
            onReply={onAddComment} 
            labels={labels}
          />
        ))}
        {comments.length === 0 && (
           <div className="text-center py-8 text-slate-500 text-sm">
             {labels.noComments}
           </div>
        )}
      </div>
    </div>
  );
};

// Helper to count nested comments
const countReplies = (comment: Comment): number => {
  if (!comment.replies) return 0;
  return comment.replies.length + comment.replies.reduce((acc, c) => acc + countReplies(c), 0);
};