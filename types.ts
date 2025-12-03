export enum Category {
  ALL = 'All',
  PRODUCTIVITY = 'Productivity',
  ENTERTAINMENT = 'Entertainment',
  UTILITIES = 'Utilities',
  AI_TOOLS = 'AI Tools',
  FINANCE = 'Finance',
  LIFESTYLE = 'Lifestyle'
}

export interface Comment {
  id: string;
  author: string;
  text: string;
  timestamp: number;
  replies: Comment[];
}

export interface AppEntry {
  id: string;
  name: string;
  description: string;
  category: Category;
  tags: string[]; // Tech stack or keywords
  thumbnailUrl: string;
  demoUrl: string; // URL to the hosted app
  author: string;
  user_id?: string; // User ID of the creator
  likes: number; // Kept for legacy or general popularity (can be derived from votes length)
  priceVotes: number[]; // Array of price votes
  comments: Comment[];
  createdAt: number;
}

export enum RequestStatus {
  PENDING = 'Pending',
  IN_PROGRESS = 'In Progress',
  COMPLETED = 'Completed'
}

export enum HelpStatus {
  HELP_NEEDED = 'help_needed',
  SOLVED = 'solved'
}

export interface AppRequest {
  id: string;
  title: string;
  description: string;
  author: string;
  user_id?: string; // User ID of the creator
  votes: number;
  status: RequestStatus;
  createdAt: number;
  developer_id?: string; // 메인 개발자 User ID
  developer_name?: string; // 메인 개발자 이름
  development_started_at?: number; // 개발 시작 시간
  developers?: Array<{ id: string; name: string; joined_at: number }>; // 참여 개발자들
  linked_app_id?: string; // 완성된 앱 ID
  reference_images?: string[]; // 참고 이미지 URLs
  reference_urls?: string[]; // 참고 URL 링크
}

export interface HelpRequest {
  id: string;
  appName: string;
  description: string; // The specific problem
  category: Category;
  tags: string[];
  thumbnailUrl: string;
  author: string;
  user_id?: string; // User ID of the creator
  status: HelpStatus;
  sourceUrl?: string; // Link to ZIP file download
  codeSnippet?: string; // Text content of code or error snippet
  errorMessage?: string; // Error message text
  attachmentUrl?: string; // Screenshot or error image
  comments: Comment[];
  createdAt: number;
}

export interface AppState {
  apps: AppEntry[];
  apiKey: string | null;
}