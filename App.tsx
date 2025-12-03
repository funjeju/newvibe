import React, { useState, useEffect } from 'react';
import { AppEntry, Category, Comment, AppRequest, RequestStatus, HelpRequest, HelpStatus } from './types';
import { Button } from './components/Button';
import { AppCard } from './components/AppCard';
import { HelpCard } from './components/HelpCard';
import { RegisterModal } from './components/RegisterModal';
import { CreateHelpModal } from './components/CreateHelpModal';
import { CommentSection } from './components/CommentSection';
import { AICurator } from './components/AICurator';
import { RequestCard } from './components/RequestCard';
import { CreateRequestModal } from './components/CreateRequestModal';
import { CodeViewerModal } from './components/CodeViewerModal';
import { PriceVotingModal } from './components/PriceVotingModal';
import { AuthModal } from './components/AuthModal';
import { translations, categoryLabels, statusLabels, helpStatusLabels } from './translations';
import { calculateValuation, formatCurrency } from './utils/valuation';
import * as SupabaseService from './services/supabaseService';
import * as AuthService from './services/authService';
import type { AuthUser } from './services/authService';
import { isAdmin } from './utils/adminConfig';
import { supabase } from './lib/supabase';

// Mock Data Initializer (Korean Default)
const INITIAL_APPS_KO: AppEntry[] = [
  {
    id: '1',
    name: 'NeonTasker',
    description: 'AI 인사이트와 사이버펑크 미학으로 삶을 정리해주는 미래형 생산성 도구입니다.',
    category: Category.PRODUCTIVITY,
    tags: ['React', 'Tailwind', 'AI'],
    thumbnailUrl: 'https://picsum.photos/seed/neontasker/500/500',
    demoUrl: '#',
    author: 'AlexCode',
    likes: 124,
    priceVotes: [10, 12, 12, 15, 9, 8, 25, 5, 12, 11],
    comments: [
      {
        id: 'c1',
        author: 'SarahDev',
        text: 'UI가 정말 멋지네요! 발광 효과는 어떻게 구현했나요?',
        timestamp: Date.now() - 86400000,
        replies: [
          {
             id: 'c1-r1',
             author: 'AlexCode',
             text: '감사합니다! Tailwind의 box-shadow를 활용했습니다.',
             timestamp: Date.now() - 80000000,
             replies: []
          }
        ]
      }
    ],
    createdAt: Date.now()
  },
  {
    id: '2',
    name: 'BeatSync VR',
    description: '브라우저에서 직접 실행되는 가상 현실 음악 시각화 도구입니다. 로컬 파일을 동기화하세요.',
    category: Category.ENTERTAINMENT,
    tags: ['WebXR', 'Three.js', 'AudioAPI'],
    thumbnailUrl: 'https://picsum.photos/seed/beatsync/500/500',
    demoUrl: '#',
    author: 'VibeMaster',
    likes: 89,
    priceVotes: [5, 5, 0, 10, 2],
    comments: [],
    createdAt: Date.now() - 100000
  },
  {
    id: '3',
    name: 'FinFlow',
    description: '단순 선형 회귀를 사용하여 저축 목표를 위한 예측 모델링을 제공하는 개인 금융 추적기입니다.',
    category: Category.FINANCE,
    tags: ['Python', 'Flask', 'Chart.js'],
    thumbnailUrl: 'https://picsum.photos/seed/finflow/500/500',
    demoUrl: '#',
    author: 'MoneyWizard',
    likes: 210,
    priceVotes: [20, 25, 22, 18, 20, 100, 0, 21], // Outliers 100 and 0 should be trimmed
    comments: [],
    createdAt: Date.now() - 200000
  }
];

const INITIAL_REQUESTS: AppRequest[] = [
  {
    id: 'r1',
    title: '자동 식단 관리 AI',
    description: '냉장고에 있는 재료 사진만 찍으면 자동으로 일주일 식단을 짜주고, 부족한 재료는 장바구니에 담아주는 앱이 있었으면 좋겠어요.',
    author: 'HealthLife',
    votes: 45,
    status: RequestStatus.PENDING,
    createdAt: Date.now() - 500000
  },
  {
    id: 'r2',
    title: '꿈 기록 & 해몽 저널',
    description: '매일 꿈을 음성으로 기록하면 텍스트로 변환해주고, AI가 프로이트 심리학 기반으로 해석해주는 앱 만들어주세요!',
    author: 'Dreamer',
    votes: 82,
    status: RequestStatus.IN_PROGRESS,
    createdAt: Date.now() - 1200000
  }
];

const INITIAL_HELP_REQUESTS: HelpRequest[] = [
  {
    id: 'h1',
    appName: 'WeatherVibe',
    description: '날씨 API를 연동했는데 비동기 처리 문제인지 데이터가 화면에 바로 렌더링되지 않습니다. useEffect 의존성 배열 문제일까요?',
    category: Category.UTILITIES,
    tags: ['React', 'API', 'Async'],
    thumbnailUrl: 'https://picsum.photos/seed/weatherbug/500/500',
    author: 'JuniorDev',
    status: HelpStatus.HELP_NEEDED,
    codeSnippet: `useEffect(() => {
  const fetchData = async () => {
    const res = await fetch(API_URL);
    const data = await res.json();
    setWeather(data);
  };
  fetchData();
}, []); // 데이터가 갱신이 안됩니다 ㅠㅠ`,
    sourceUrl: 'https://github.com/example/weather-vibe',
    comments: [],
    createdAt: Date.now() - 300000
  },
  {
    id: 'h2',
    appName: 'RetroGame',
    description: '캔버스로 벽돌깨기 게임을 만들고 있는데 충돌 감지 로직에서 공이 가끔 벽돌을 통과해버리는 버그가 있습니다.',
    category: Category.ENTERTAINMENT,
    tags: ['HTML5 Canvas', 'JS', 'GameDev'],
    thumbnailUrl: 'https://picsum.photos/seed/retrogame/500/500',
    author: 'GameMaker',
    status: HelpStatus.HELP_NEEDED,
    comments: [],
    createdAt: Date.now() - 600000
  }
];

const App: React.FC = () => {
  const [lang, setLang] = useState<'ko' | 'en'>('ko');
  const [activeTab, setActiveTab] = useState<'showcase' | 'help' | 'requests'>('showcase');
  
  // App Showcase State
  const [apps, setApps] = useState<AppEntry[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<Category>(Category.ALL);
  const [selectedApp, setSelectedApp] = useState<AppEntry | null>(null);
  const [likedAppIds, setLikedAppIds] = useState<Set<string>>(new Set());

  // Voting State
  const [votingApp, setVotingApp] = useState<AppEntry | null>(null);

  // Help Me State
  const [helpRequests, setHelpRequests] = useState<HelpRequest[]>([]);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [viewingCode, setViewingCode] = useState<HelpRequest | null>(null);
  const [selectedHelpRequest, setSelectedHelpRequest] = useState<HelpRequest | null>(null);

  // Request Board State
  const [requests, setRequests] = useState<AppRequest[]>([]);
  const [votedRequestIds, setVotedRequestIds] = useState<Set<string>>(new Set());
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<AppRequest | null>(null);

  // General State
  const [apiKey, setApiKey] = useState<string>('');
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  
  // Auth State
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);

  // Edit State
  const [editingApp, setEditingApp] = useState<AppEntry | null>(null);

  const t = translations[lang];

  // Load data from Supabase on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        // Load Apps
        const appsData = await SupabaseService.fetchApps();
        setApps(appsData);

        // Load Help Requests
        const helpData = await SupabaseService.fetchHelpRequests();
        setHelpRequests(helpData);

        // Load App Requests
        const requestsData = await SupabaseService.fetchAppRequests();
        setRequests(requestsData);

        // Load User Likes
        const likes = await SupabaseService.fetchUserLikes();
        setLikedAppIds(likes);

        // Load User Votes
        const votes = await SupabaseService.fetchUserRequestVotes();
        setVotedRequestIds(votes);
      } catch (error) {
        console.error('Error loading data:', error);
      }
    };

    loadData();

    // Initialize auth state
    AuthService.getCurrentUser().then(async (user) => {
      setCurrentUser(user);
      // Load user's API key from Supabase when logged in
      if (user) {
        try {
          const userApiKey = await SupabaseService.getUserApiKey();
          if (userApiKey) setApiKey(userApiKey);
        } catch (error) {
          console.error('Error loading API key:', error);
        }
      }
    });

    // Listen for auth changes
    const { data: authListener } = AuthService.onAuthStateChange(async (user) => {
      setCurrentUser(user);
      // Load or clear API key based on auth state
      if (user) {
        try {
          const userApiKey = await SupabaseService.getUserApiKey();
          if (userApiKey) setApiKey(userApiKey);
        } catch (error) {
          console.error('Error loading API key:', error);
        }
      } else {
        setApiKey(''); // Clear API key on logout
      }
    });

    return () => {
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  const toggleLanguage = () => {
    setLang(prev => prev === 'ko' ? 'en' : 'ko');
  };

  const handleSignOut = async () => {
    const { error } = await AuthService.signOut();
    if (!error) {
      setCurrentUser(null);
    }
  };

  const handleRegisterApp = async (newApp: Omit<AppEntry, 'id' | 'likes' | 'createdAt'>) => {
    if (!currentUser) {
      setShowAuthModal(true);
      return;
    }
    
    try {
      // If editing mode
      if (editingApp) {
        const updatedApp = await SupabaseService.updateApp(editingApp.id, newApp);
        setApps(apps.map(app => app.id === editingApp.id ? updatedApp : app));
        setEditingApp(null);
      } else {
        // Create new app - add user_id
        const appWithUserId = {
          ...newApp,
          user_id: currentUser.id
        };
        const appEntry = await SupabaseService.createApp(appWithUserId);
        setApps([appEntry, ...apps]);
      }
    } catch (error) {
      console.error('Error registering app:', error);
      alert('앱 등록 중 오류가 발생했습니다.');
    }
  };

  const handleEditApp = (app: AppEntry) => {
    setEditingApp(app);
    setShowRegisterModal(true);
  };

  const handleDeleteApp = async (app: AppEntry) => {
    if (!currentUser) {
      alert('로그인이 필요합니다.');
      return;
    }
    
    // 관리자이거나 본인의 앱인 경우에만 삭제 가능
    const isOwner = currentUser.id === app.user_id;
    const isAdminUser = isAdmin(currentUser.email, currentUser.id);
    
    if (!isOwner && !isAdminUser) {
      alert('권한이 없습니다.');
      return;
    }
    
    if (!confirm(`정말로 "${app.name}"을(를) 삭제하시겠습니까?`)) {
      return;
    }
    
    try {
      await SupabaseService.deleteApp(app.id);
      setApps(apps.filter(a => a.id !== app.id));
    } catch (error) {
      console.error('Error deleting app:', error);
      alert('앱 삭제 중 오류가 발생했습니다.');
    }
  };

  const handleCreateHelp = async (data: any) => {
    if (!currentUser) {
      setShowAuthModal(true);
      return;
    }
    
    try {
      const helpData = {
        ...data,
        user_id: currentUser.id
      };
      const newHelp = await SupabaseService.createHelpRequest(helpData);
      setHelpRequests([newHelp, ...helpRequests]);
    } catch (error) {
      console.error('Error creating help request:', error);
      alert('도움 요청 생성 중 오류가 발생했습니다.');
    }
  };

  const handleCreateRequest = async (
    title: string, 
    description: string, 
    author: string,
    referenceImages?: string[],
    referenceUrls?: string[]
  ) => {
    if (!currentUser) {
      setShowAuthModal(true);
      return;
    }
    
    try {
      const { data, error } = await supabase
        .from('app_requests')
        .insert({
          title,
          description,
          author,
          user_id: currentUser.id,
          reference_images: referenceImages || [],
          reference_urls: referenceUrls || []
        })
        .select()
        .single();
      
      if (error) throw error;
      
      const newRequest = {
        id: data.id,
        title: data.title,
        description: data.description,
        author: data.author,
        user_id: data.user_id,
        votes: data.votes || 0,
        reference_images: data.reference_images || [],
        reference_urls: data.reference_urls || [],
        status: data.status,
        createdAt: new Date(data.created_at).getTime()
      };
      
      setRequests([newRequest, ...requests]);
      
      const newVoted = new Set(votedRequestIds);
      newVoted.add(newRequest.id);
      setVotedRequestIds(newVoted);
      
      // Auto-vote
      await SupabaseService.toggleRequestVote(newRequest.id, false);
    } catch (error) {
      console.error('Error creating request:', error);
      alert('요청 생성 중 오류가 발생했습니다.');
    }
  };

  const handleSaveKey = async (key: string) => {
    if (!currentUser) {
      alert(lang === 'ko' ? '로그인이 필요합니다.' : 'Login required.');
      setShowAuthModal(true);
      return;
    }

    try {
      await SupabaseService.saveUserApiKey(key);
      setApiKey(key);
      setShowKeyModal(false);
      alert(lang === 'ko' ? 'API 키가 안전하게 저장되었습니다.' : 'API key saved securely.');
    } catch (error) {
      console.error('Error saving API key:', error);
      alert(lang === 'ko' ? 'API 키 저장 중 오류가 발생했습니다.' : 'Error saving API key.');
    }
  };

  // Open the Price Voting Modal
  const handleOpenVote = (e: React.MouseEvent, app: AppEntry) => {
    e.stopPropagation();
    setVotingApp(app);
  };

  const handleSubmitVote = async (price: number) => {
    if (!votingApp) return;

    try {
      await SupabaseService.submitPriceVote(votingApp.id, price);
      
      setApps(prevApps => prevApps.map(a => {
        if (a.id === votingApp.id) {
          return { ...a, priceVotes: [...(a.priceVotes || []), price] };
        }
        return a;
      }));
      
      // Also update selectedApp if it's the same
      if (selectedApp && selectedApp.id === votingApp.id) {
          setSelectedApp(prev => prev ? { ...prev, priceVotes: [...(prev.priceVotes || []), price] } : null);
      }

      setVotingApp(null);
    } catch (error) {
      console.error('Error submitting vote:', error);
      alert('투표 중 오류가 발생했습니다.');
    }
  };

  const toggleVote = async (id: string) => {
    const isVoted = votedRequestIds.has(id);
    
    try {
      await SupabaseService.toggleRequestVote(id, isVoted);
      
      setRequests(prev => prev.map(r => {
        if (r.id === id) return { ...r, votes: isVoted ? r.votes - 1 : r.votes + 1 };
        return r;
      }));

      const newVotedIds = new Set(votedRequestIds);
      if (isVoted) newVotedIds.delete(id);
      else newVotedIds.add(id);

      setVotedRequestIds(newVotedIds);
    } catch (error) {
      console.error('Error toggling vote:', error);
    }
  };

  const addComment = async (text: string, author: string, parentId: string | null) => {
    if (!selectedApp) return;
    
    if (!currentUser) {
      setShowAuthModal(true);
      return;
    }

    try {
      const newComment = await SupabaseService.createComment(text, author, selectedApp.id, 'app', parentId);

      const updateComments = (comments: Comment[]): Comment[] => {
         if (parentId === null) return [newComment, ...comments];
         return comments.map(c => {
           if (c.id === parentId) return { ...c, replies: [newComment, ...c.replies] };
           if (c.replies.length > 0) return { ...c, replies: updateComments(c.replies) };
           return c;
         });
      };

      const updatedAppComments = updateComments(selectedApp.comments);
      
      setSelectedApp({ ...selectedApp, comments: updatedAppComments });

      setApps(prevApps => prevApps.map(a => {
        if (a.id === selectedApp.id) return { ...a, comments: updatedAppComments };
        return a;
      }));
    } catch (error) {
      console.error('Error adding comment:', error);
      alert('댓글 추가 중 오류가 발생했습니다.');
    }
  };

  const addHelpComment = async (text: string, author: string, parentId: string | null) => {
    if (!selectedHelpRequest) return;
    
    if (!currentUser) {
      setShowAuthModal(true);
      return;
    }

    try {
      const newComment = await SupabaseService.createComment(text, author, selectedHelpRequest.id, 'help', parentId);

      const updateComments = (comments: Comment[]): Comment[] => {
         if (parentId === null) return [newComment, ...comments];
         return comments.map(c => {
           if (c.id === parentId) return { ...c, replies: [newComment, ...c.replies] };
           if (c.replies.length > 0) return { ...c, replies: updateComments(c.replies) };
           return c;
         });
      };

      const updatedHelpComments = updateComments(selectedHelpRequest.comments);
      
      setSelectedHelpRequest({ ...selectedHelpRequest, comments: updatedHelpComments });

      setHelpRequests(prevHelps => prevHelps.map(h => {
        if (h.id === selectedHelpRequest.id) return { ...h, comments: updatedHelpComments };
        return h;
      }));
    } catch (error) {
      console.error('Error adding comment:', error);
      alert('댓글 추가 중 오류가 발생했습니다.');
    }
  };

  const filteredApps = selectedCategory === Category.ALL 
    ? apps 
    : apps.filter(app => app.category === selectedCategory);

  return (
    <div className="min-h-screen bg-background text-foreground font-sans selection:bg-brand-500 selection:text-white">
      {/* Navbar */}
      <nav className="fixed top-0 w-full z-40 glass-panel border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActiveTab('showcase')}>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-400 to-purple-600 flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-brand-500/20">
              V
            </div>
            <span className="font-bold text-xl tracking-tight text-foreground">{t.nav.title}<span className="text-primary">{t.nav.titleSuffix}</span></span>
          </div>
          
          <div className="flex items-center space-x-4">
            <button onClick={toggleLanguage} className="text-xs font-bold text-muted-foreground hover:text-foreground uppercase px-2 transition-colors">
               {lang === 'ko' ? 'EN' : 'KR'}
            </button>
            {currentUser && (
              <button 
                onClick={() => setShowKeyModal(true)}
                className={`text-xs px-3 py-1.5 rounded-full border transition-all hidden sm:block ${apiKey ? 'border-green-500/30 text-green-400 bg-green-500/10' : 'border-border text-muted-foreground hover:text-foreground'}`}
              >
                {apiKey ? t.nav.apiKeyActive : t.nav.setApiKey}
              </button>
            )}
            
            {currentUser ? (
              <>
                <Button onClick={() => setShowRegisterModal(true)} icon={
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                }>
                  {t.nav.submitApp}
                </Button>
                <div className="relative group">
                  <button className="flex items-center space-x-2 px-3 py-1.5 rounded-full bg-secondary border border-border hover:border-primary transition-colors">
                    {currentUser.avatarUrl ? (
                      <img src={currentUser.avatarUrl} alt={currentUser.displayName} className="w-6 h-6 rounded-full" />
                    ) : (
                      <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-white text-xs font-bold">
                        {currentUser.displayName?.charAt(0).toUpperCase() || 'U'}
                      </div>
                    )}
                    <span className="text-sm font-medium text-foreground hidden md:block">{currentUser.displayName}</span>
                  </button>
                  <div className="absolute right-0 mt-2 w-48 bg-card border border-border rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
                    <div className="p-3 border-b border-border">
                      <p className="text-sm font-medium text-foreground">{currentUser.displayName}</p>
                      <p className="text-xs text-muted-foreground truncate">{currentUser.email}</p>
                    </div>
                    <button 
                      onClick={handleSignOut}
                      className="w-full px-4 py-2 text-left text-sm text-red-400 hover:bg-secondary transition-colors"
                    >
                      {lang === 'ko' ? '로그아웃' : 'Sign Out'}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <Button onClick={() => setShowAuthModal(true)}>
                {lang === 'ko' ? '로그인' : 'Sign In'}
              </Button>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section & Tabs */}
      <div className="pt-32 pb-12 px-4 text-center max-w-4xl mx-auto">
        <h1 className="text-5xl md:text-6xl font-bold text-foreground mb-6 tracking-tight animate-in fade-in slide-in-from-bottom-4 duration-500">
          {t.hero.titlePrefix}<span className="text-white">{t.hero.titleHighlight}</span>{t.hero.titleSuffix}
        </h1>
        <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto animate-in fade-in slide-in-from-bottom-5 duration-700">
          {t.hero.subtitle}
        </p>

        {/* Main Tab Switcher */}
        <div className="flex justify-center mb-10 animate-in fade-in slide-in-from-bottom-6 duration-1000">
          <div className="bg-secondary p-1 rounded-full inline-flex border border-border">
             <button
               onClick={() => setActiveTab('showcase')}
               className={`px-6 py-2 rounded-full text-sm font-medium transition-all ${activeTab === 'showcase' ? 'bg-primary text-white shadow-md' : 'text-muted-foreground hover:text-foreground'}`}
             >
               {t.hero.tabShowcase}
             </button>
             <button
               onClick={() => setActiveTab('help')}
               className={`px-6 py-2 rounded-full text-sm font-medium transition-all ${activeTab === 'help' ? 'bg-red-500 text-white shadow-md' : 'text-muted-foreground hover:text-foreground'}`}
             >
               {t.hero.tabHelp}
             </button>
             <button
               onClick={() => setActiveTab('requests')}
               className={`px-6 py-2 rounded-full text-sm font-medium transition-all ${activeTab === 'requests' ? 'bg-primary text-white shadow-md' : 'text-muted-foreground hover:text-foreground'}`}
             >
               {t.hero.tabRequests}
             </button>
          </div>
        </div>
        
        {/* Categories (Only visible in Showcase) */}
        {activeTab === 'showcase' && (
          <div className="flex flex-wrap justify-center gap-2 mt-2 animate-in fade-in duration-500">
            {Object.values(Category).map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
                  selectedCategory === cat 
                    ? 'bg-foreground text-background shadow-lg shadow-white/10' 
                    : 'bg-card border border-border text-muted-foreground hover:border-muted hover:text-foreground'
                }`}
              >
                {categoryLabels[lang][cat]}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        
        {/* Showcase View */}
        {activeTab === 'showcase' && (
          <div className="animate-in fade-in duration-500">
            {filteredApps.length === 0 ? (
              <div className="text-center py-20 opacity-50">
                <p className="text-xl">{t.hero.noApps}</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {filteredApps.map((app) => (
                  <AppCard 
                    key={app.id} 
                    app={app} 
                    onClick={(app) => setSelectedApp(app)} 
                    onLike={handleOpenVote}
                    isLiked={likedAppIds.has(app.id)}
                    likeLabel={t.card.likes}
                    currentUserId={currentUser?.id}
                    currentUserEmail={currentUser?.email}
                    onEdit={handleEditApp}
                    onDelete={handleDeleteApp}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Help Me View */}
        {activeTab === 'help' && (
          <div className="animate-in fade-in duration-500">
             <div className="flex justify-between items-end mb-8 border-b border-border pb-6">
                <div>
                   <h2 className="text-2xl font-bold text-foreground mb-2 flex items-center gap-2"><span className="text-red-500">🆘</span> {t.help.title}</h2>
                   <p className="text-muted-foreground text-sm">{t.help.subtitle}</p>
                </div>
                <Button onClick={() => setShowHelpModal(true)} variant="secondary" className="border-red-500/50 text-red-400 hover:bg-red-500/10">
                   {t.help.submit}
                </Button>
             </div>
             
             {helpRequests.length === 0 ? (
               <div className="text-center py-20 bg-card rounded-2xl border border-border border-dashed">
                 <p className="text-muted-foreground mb-4">{t.help.noRequests}</p>
               </div>
             ) : (
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                 {helpRequests.map((req) => (
                   <HelpCard 
                     key={req.id} 
                     request={req} 
                     lang={lang}
                     onViewCode={(r) => setViewingCode(r)}
                     onClick={(r) => setSelectedHelpRequest(r)}
                   />
                 ))}
               </div>
             )}
          </div>
        )}

        {/* Requests View */}
        {activeTab === 'requests' && (
          <div className="max-w-4xl mx-auto animate-in fade-in duration-500">
             <div className="flex justify-between items-end mb-8 border-b border-border pb-6">
                <div>
                   <h2 className="text-2xl font-bold text-foreground mb-2">{t.requests.title}</h2>
                   <p className="text-muted-foreground text-sm">{t.requests.subtitle}</p>
                </div>
                <Button onClick={() => setShowRequestModal(true)}>
                   {t.requests.submit}
                </Button>
             </div>

             <div className="space-y-4">
                {requests.length === 0 ? (
                  <div className="text-center py-20 bg-card rounded-2xl border border-border border-dashed">
                     <p className="text-muted-foreground mb-4">{t.requests.noRequests}</p>
                     <Button variant="secondary" onClick={() => setShowRequestModal(true)}>{t.requests.submit}</Button>
                  </div>
                ) : (
                  // Sort by latest first, then by votes
                  [...requests].sort((a, b) => {
                    // 최신순 우선 정렬
                    const timeDiff = b.createdAt - a.createdAt;
                    // 같은 날이면 추천순으로
                    if (Math.abs(timeDiff) < 86400000) { // 24시간 이내
                      return b.votes - a.votes;
                    }
                    return timeDiff;
                  }).map((request) => (
                    <RequestCard 
                       key={request.id}
                       request={request}
                       onVote={toggleVote}
                       isVoted={votedRequestIds.has(request.id)}
                       lang={lang}
                       onClick={(r) => setSelectedRequest(r)}
                    />
                  ))
                )}
             </div>
          </div>
        )}

      </main>

      {/* AI Curator */}
      <AICurator 
        apps={apps} 
        apiKey={apiKey || null} 
        onOpenSettings={() => setShowKeyModal(true)} 
        lang={lang}
        onAppClick={(app) => setSelectedApp(app)}
      />

      {/* Modals */}
      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onSuccess={() => {
          setShowAuthModal(false);
        }}
        lang={lang}
      />
      
      <RegisterModal 
        isOpen={showRegisterModal}
        onClose={() => {
          setShowRegisterModal(false);
          setEditingApp(null);
        }}
        onRegister={handleRegisterApp}
        apiKey={apiKey || null}
        onOpenSettings={() => {
            setShowRegisterModal(false);
            setShowKeyModal(true);
        }}
        lang={lang}
        editMode={!!editingApp}
        initialData={editingApp || undefined}
      />
      
      <CreateRequestModal
         isOpen={showRequestModal}
         onClose={() => setShowRequestModal(false)}
         onSubmit={handleCreateRequest}
         lang={lang}
      />
      
      <CreateHelpModal
        isOpen={showHelpModal}
        onClose={() => setShowHelpModal(false)}
        onSubmit={handleCreateHelp}
        apiKey={apiKey || null}
        onOpenSettings={() => {
            setShowHelpModal(false);
            setShowKeyModal(true);
        }}
        lang={lang}
      />

      <CodeViewerModal
         isOpen={!!viewingCode}
         onClose={() => setViewingCode(null)}
         code={viewingCode?.codeSnippet || ''}
         title={viewingCode?.appName || ''}
         lang={lang}
      />

      <PriceVotingModal 
         isOpen={!!votingApp}
         onClose={() => setVotingApp(null)}
         app={votingApp}
         onVote={handleSubmitVote}
         lang={lang}
      />

      {/* API Key Modal */}
      {showKeyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setShowKeyModal(false)} />
          <div className="relative bg-card p-6 rounded-2xl border border-border shadow-2xl w-full max-w-md">
            <h3 className="text-xl font-bold text-foreground mb-4">{t.keyModal.title}</h3>
            
            {!currentUser ? (
              <div className="text-center py-8">
                <div className="text-6xl mb-4">🔐</div>
                <p className="text-muted-foreground mb-6">
                  {lang === 'ko' 
                    ? 'API 키 저장은 로그인 후 사용 가능합니다.\n본인의 API 키는 본인만 사용할 수 있습니다.' 
                    : 'Please login to save your API key.\nYour API key is only accessible by you.'}
                </p>
                <Button 
                  onClick={() => {
                    setShowKeyModal(false);
                    setShowAuthModal(true);
                  }}
                >
                  {lang === 'ko' ? '로그인하기' : 'Login'}
                </Button>
              </div>
            ) : (
              <>
                <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3 mb-4">
                  <p className="text-blue-300 text-sm">
                    🔒 {lang === 'ko' 
                      ? '본인의 API 키는 안전하게 암호화되어 저장되며, 다른 사용자는 절대 볼 수 없습니다.' 
                      : 'Your API key is securely encrypted and only accessible by you.'}
                  </p>
                </div>
                <p className="text-muted-foreground text-sm mb-4">
                  {t.keyModal.desc}
                </p>
                <div className="space-y-4">
                  <input 
                    type="password"
                    placeholder={t.keyModal.placeholder}
                    className="w-full bg-secondary border border-border rounded-lg px-4 py-2 text-foreground focus:ring-2 focus:ring-primary outline-none"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                  />
                  <div className="flex justify-end space-x-3 pt-2">
                    <Button variant="ghost" onClick={() => setShowKeyModal(false)}>{t.keyModal.close}</Button>
                    <Button onClick={() => handleSaveKey(apiKey)}>{t.keyModal.save}</Button>
                  </div>
                  <div className="text-xs text-muted-foreground mt-2 text-center">
                    <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="text-primary hover:underline">{t.keyModal.linkText}</a>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* App Detail Modal */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/90 backdrop-blur-md" onClick={() => setSelectedApp(null)} />
          <div className="relative bg-card rounded-2xl border border-border shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col md:flex-row max-h-[90vh]">
            
            {/* Top Right Buttons */}
            <div className="absolute top-4 right-4 z-10 flex gap-2">
              {currentUser && (isAdmin(currentUser.email, currentUser.id) || currentUser.id === selectedApp.user_id) && (
                <>
                  <button 
                    onClick={() => {
                      handleEditApp(selectedApp);
                      setSelectedApp(null);
                    }}
                    className="bg-blue-500/90 hover:bg-blue-600 p-2 rounded-full text-white transition-colors"
                    title="수정"
                  >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </button>
                  <button 
                    onClick={() => {
                      handleDeleteApp(selectedApp);
                      setSelectedApp(null);
                    }}
                    className="bg-red-500/90 hover:bg-red-600 p-2 rounded-full text-white transition-colors"
                    title="삭제"
                  >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </>
              )}
              <button 
                  onClick={() => setSelectedApp(null)}
                  className="bg-black/50 p-2 rounded-full text-white hover:bg-black/70 transition-colors"
              >
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
              </button>
            </div>

            {/* Left Image Section */}
            <div className="w-full md:w-1/2 bg-black flex items-center justify-center p-4 md:p-0 relative">
               <img 
                 src={selectedApp.thumbnailUrl} 
                 alt={selectedApp.name} 
                 className="max-h-[50vh] md:max-h-full w-full object-contain md:object-cover"
               />
               <div className="absolute bottom-4 left-4">
                   <Button 
                      variant="secondary"
                      className="gap-2 bg-green-500/10 text-green-400 border-green-500/50"
                      onClick={(e) => handleOpenVote(e, selectedApp)}
                   >
                     <span className="font-bold">{formatCurrency(calculateValuation(selectedApp.priceVotes))}</span>
                     <span className="text-xs opacity-70">/mo</span>
                   </Button>
               </div>
            </div>

            {/* Right Content Section */}
            <div className="w-full md:w-1/2 p-8 overflow-y-auto bg-card flex flex-col custom-scrollbar">
              <div className="mb-6">
                 <div className="flex flex-wrap gap-2 mb-3">
                   <span className="inline-block px-2 py-1 bg-primary/10 text-primary text-xs font-semibold rounded border border-primary/20">
                      {categoryLabels[lang][selectedApp.category]}
                   </span>
                   {selectedApp.tags.map((tag, idx) => (
                      <span key={idx} className="inline-block px-2 py-1 bg-secondary text-muted-foreground text-xs rounded border border-border">
                        #{tag}
                      </span>
                   ))}
                 </div>
                 <h2 className="text-3xl font-bold text-foreground mb-2">{selectedApp.name}</h2>
                 <p className="text-muted-foreground text-sm">{t.detail.by} {selectedApp.author} • {new Date(selectedApp.createdAt).toLocaleDateString()}</p>
              </div>

              <div className="prose prose-invert prose-slate mb-8">
                 <p className="text-slate-300 leading-relaxed">
                    {selectedApp.description}
                 </p>
              </div>

              <div className="mb-8">
                 <div className="p-4 rounded-lg bg-secondary/50 border border-border">
                    <h4 className="text-sm font-semibold text-foreground mb-2">{t.detail.experience}</h4>
                    <p className="text-xs text-muted-foreground mb-4">
                      {t.detail.launchDesc}
                    </p>
                    <a 
                      href={selectedApp.demoUrl} 
                      target="_blank" 
                      rel="noreferrer"
                      className="block w-full"
                    >
                      <Button className="w-full text-lg h-12">
                        {t.detail.launchBtn}
                      </Button>
                    </a>
                 </div>
              </div>

              {/* Comments Section */}
              <div className="border-t border-border pt-6">
                  <CommentSection 
                    comments={selectedApp.comments} 
                    onAddComment={addComment} 
                    labels={t.comments}
                  />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Help Request Detail Modal */}
      {selectedHelpRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/90 backdrop-blur-md" onClick={() => setSelectedHelpRequest(null)} />
          <div className={`relative bg-card rounded-2xl border shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col md:flex-row max-h-[90vh] ${
            selectedHelpRequest.status === HelpStatus.SOLVED 
              ? 'border-green-500/30' 
              : 'border-red-500/30'
          }`}>
            
            {/* Top Right Buttons */}
            <div className="absolute top-4 right-4 z-10 flex gap-2">
              <button 
                  onClick={() => setSelectedHelpRequest(null)}
                  className="bg-black/50 p-2 rounded-full text-white hover:bg-black/70 transition-colors"
              >
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
              </button>
            </div>

            {/* Left Image Section */}
            <div className="w-full md:w-1/2 bg-black flex items-center justify-center p-4 md:p-0 relative">
               <img 
                 src={selectedHelpRequest.thumbnailUrl} 
                 alt={selectedHelpRequest.appName} 
                 className="max-h-[50vh] md:max-h-full w-full object-contain md:object-cover"
               />
               <div className="absolute top-4 left-4">
                 <div className={`text-white text-sm font-bold px-3 py-1.5 rounded shadow-lg flex items-center gap-2 ${
                   selectedHelpRequest.status === HelpStatus.SOLVED 
                     ? 'bg-green-500' 
                     : 'bg-red-500 animate-pulse'
                 }`}>
                   {helpStatusLabels[lang][selectedHelpRequest.status]}
                 </div>
               </div>
            </div>

            {/* Right Content Section */}
            <div className="w-full md:w-1/2 p-8 overflow-y-auto bg-card flex flex-col custom-scrollbar">
              <div className="mb-6">
                 <div className="flex flex-wrap gap-2 mb-3">
                   <span className={`inline-block px-2 py-1 text-xs font-semibold rounded border ${
                     selectedHelpRequest.status === HelpStatus.SOLVED
                       ? 'bg-green-500/10 text-green-400 border-green-500/20'
                       : 'bg-red-500/10 text-red-400 border-red-500/20'
                   }`}>
                      {categoryLabels[lang][selectedHelpRequest.category]}
                   </span>
                   {selectedHelpRequest.tags.map((tag, idx) => (
                      <span key={idx} className="inline-block px-2 py-1 bg-secondary text-muted-foreground text-xs rounded border border-border">
                        #{tag}
                      </span>
                   ))}
                 </div>
                 <h2 className="text-3xl font-bold text-foreground mb-2">{selectedHelpRequest.appName}</h2>
                 <p className="text-muted-foreground text-sm">{t.detail.by} {selectedHelpRequest.author} • {new Date(selectedHelpRequest.createdAt).toLocaleDateString()}</p>
              </div>

              {selectedHelpRequest.status === HelpStatus.SOLVED && (
                <div className="mb-6 p-4 bg-green-500/10 border border-green-500/30 rounded-lg">
                  <div className="flex items-center gap-2 text-green-400">
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span className="font-semibold">
                      {lang === 'ko' ? '해결 완료!' : 'Solved!'}
                    </span>
                  </div>
                  <p className="text-sm text-green-300 mt-2">
                    {lang === 'ko' 
                      ? '이 문제는 해결되었습니다. 댓글에서 해결 방법을 확인하세요.' 
                      : 'This issue has been resolved. Check the comments for the solution.'}
                  </p>
                </div>
              )}

              <div className="prose prose-invert prose-slate mb-8">
                 <h3 className={`text-lg font-semibold mb-3 ${
                   selectedHelpRequest.status === HelpStatus.SOLVED ? 'text-green-400' : 'text-red-400'
                 }`}>
                   {selectedHelpRequest.status === HelpStatus.SOLVED
                     ? (lang === 'ko' ? '해결된 문제' : 'Resolved Issue')
                     : (lang === 'ko' ? '도움이 필요한 내용' : 'Help Needed')
                   }
                 </h3>
                 <p className="text-slate-300 leading-relaxed">
                    {selectedHelpRequest.description}
                 </p>
              </div>

              {/* Action Buttons */}
              {(selectedHelpRequest.sourceUrl || selectedHelpRequest.codeSnippet) && (
                <div className="mb-6 flex gap-3">
                  {selectedHelpRequest.sourceUrl && (
                    <a 
                      href={selectedHelpRequest.sourceUrl} 
                      target="_blank" 
                      rel="noreferrer"
                      className="flex-1"
                    >
                      <Button variant="secondary" className="w-full">
                        {lang === 'ko' ? '소스 다운로드' : 'Download Source'}
                      </Button>
                    </a>
                  )}
                  {selectedHelpRequest.codeSnippet && (
                    <Button 
                      variant="primary"
                      className="flex-1"
                      onClick={() => setViewingCode(selectedHelpRequest)}
                    >
                      {lang === 'ko' ? '코드 보기' : 'View Code'}
                    </Button>
                  )}
                </div>
              )}

              {/* Comments Section */}
              <div className="border-t border-border pt-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <svg className="w-5 h-5 text-brand-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                    </svg>
                    {t.comments.title}
                  </h3>

                  {/* Mark as Solved Button (본인만 가능) */}
                  {currentUser && 
                   currentUser.id === selectedHelpRequest.user_id && 
                   selectedHelpRequest.status === HelpStatus.HELP_NEEDED && (
                    <Button 
                      variant="primary"
                      className="bg-green-500 hover:bg-green-600 flex items-center gap-2"
                      onClick={async () => {
                        try {
                          const { error } = await supabase
                            .from('help_requests')
                            .update({ status: HelpStatus.SOLVED })
                            .eq('id', selectedHelpRequest.id);
                          
                          if (error) throw error;
                          
                          // Update local state
                          setHelpRequests(prev => prev.map(r => 
                            r.id === selectedHelpRequest.id 
                              ? { ...r, status: HelpStatus.SOLVED }
                              : r
                          ));
                          setSelectedHelpRequest({ ...selectedHelpRequest, status: HelpStatus.SOLVED });
                          
                          alert(lang === 'ko' ? '해결 완료로 표시되었습니다! 🎉' : 'Marked as solved! 🎉');
                        } catch (error) {
                          console.error('Error updating status:', error);
                          alert(lang === 'ko' ? '상태 변경 중 오류가 발생했습니다.' : 'Error updating status.');
                        }
                      }}
                    >
                      ✅ {lang === 'ko' ? '해결됨' : 'Solved'}
                    </Button>
                  )}
                </div>

                <CommentSection 
                  comments={selectedHelpRequest.comments} 
                  onAddComment={addHelpComment} 
                  labels={t.comments}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Request Detail Modal */}
      {selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/90 backdrop-blur-md" onClick={() => setSelectedRequest(null)} />
          <div className="relative bg-card rounded-2xl border border-primary/30 shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
            
            {/* Header */}
            <div className="p-6 border-b border-border">
              <button 
                onClick={() => setSelectedRequest(null)}
                className="absolute top-4 right-4 bg-black/50 p-2 rounded-full text-white hover:bg-black/70 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>

              <div className="flex items-center gap-2 mb-3 flex-wrap">
                <span className={`text-xs px-2 py-1 rounded border ${
                  selectedRequest.status === RequestStatus.PENDING ? 'bg-slate-700 text-slate-300' :
                  selectedRequest.status === RequestStatus.IN_PROGRESS ? 'bg-yellow-500/20 text-yellow-500 border-yellow-500/50' :
                  'bg-green-500/20 text-green-500 border-green-500/50'
                }`}>
                  {statusLabels[lang][selectedRequest.status]}
                </span>
                {selectedRequest.developer_name && selectedRequest.status === RequestStatus.IN_PROGRESS && (
                  <span className="text-xs px-2 py-1 rounded bg-blue-500/20 text-blue-400 border border-blue-500/50">
                    👨‍💻 {selectedRequest.developer_name}
                  </span>
                )}
              </div>

              <h2 className="text-2xl font-bold text-foreground mb-2">{selectedRequest.title}</h2>
              <p className="text-muted-foreground text-sm">
                {translations[lang].detail.by} {selectedRequest.author} • {new Date(selectedRequest.createdAt).toLocaleDateString()}
              </p>
            </div>

            {/* Content */}
            <div className="p-6 overflow-y-auto custom-scrollbar flex-1">
              <div className="prose prose-invert prose-slate mb-6">
                <h3 className="text-lg font-semibold text-foreground mb-3">
                  {lang === 'ko' ? '상세 설명' : 'Description'}
                </h3>
                <p className="text-slate-300 leading-relaxed whitespace-pre-wrap">
                  {selectedRequest.description}
                </p>
              </div>

              {/* Reference Materials */}
              {((selectedRequest.reference_images && selectedRequest.reference_images.length > 0) || 
                (selectedRequest.reference_urls && selectedRequest.reference_urls.length > 0)) && (
                <div className="mb-6 p-4 bg-slate-800/50 border border-slate-700 rounded-lg">
                  <h3 className="text-lg font-semibold text-foreground mb-3 flex items-center gap-2">
                    📎 {lang === 'ko' ? '참고 자료' : 'Reference Materials'}
                  </h3>
                  
                  {/* Reference Images */}
                  {selectedRequest.reference_images && selectedRequest.reference_images.length > 0 && (
                    <div className="mb-4">
                      <p className="text-sm text-slate-400 mb-2">
                        📸 {lang === 'ko' ? '참고 이미지' : 'Images'}
                      </p>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                        {selectedRequest.reference_images.map((url, idx) => (
                          <a 
                            key={idx} 
                            href={url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="block aspect-square rounded-lg overflow-hidden border border-slate-600 hover:border-brand-500 transition-colors"
                          >
                            <img 
                              src={url} 
                              alt={`Reference ${idx + 1}`}
                              className="w-full h-full object-cover hover:scale-105 transition-transform"
                            />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Reference URLs */}
                  {selectedRequest.reference_urls && selectedRequest.reference_urls.length > 0 && (
                    <div>
                      <p className="text-sm text-slate-400 mb-2">
                        🔗 {lang === 'ko' ? '참고 링크' : 'Links'}
                      </p>
                      <div className="space-y-2">
                        {selectedRequest.reference_urls.map((url, idx) => (
                          <a 
                            key={idx}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block p-2 bg-slate-700/50 rounded border border-slate-600 hover:border-brand-500 text-brand-400 hover:text-brand-300 text-sm truncate transition-colors"
                          >
                            {url}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Development Status */}
              {selectedRequest.status === RequestStatus.IN_PROGRESS && selectedRequest.developer_name && selectedRequest.development_started_at && (
                <div className="mb-6 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                  <div className="flex items-start gap-3">
                    <div className="text-2xl">👨‍💻</div>
                    <div className="flex-1">
                      <h4 className="font-semibold text-yellow-400 mb-1">
                        {lang === 'ko' ? '개발 진행 중' : 'In Development'}
                      </h4>
                      <p className="text-sm text-slate-300 mb-2">
                        {lang === 'ko' 
                          ? `${selectedRequest.developer_name}님이 ${new Date(selectedRequest.development_started_at).toLocaleDateString()} ${new Date(selectedRequest.development_started_at).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}부터 개발에 착수했습니다.`
                          : `${selectedRequest.developer_name} started development on ${new Date(selectedRequest.development_started_at).toLocaleDateString()} at ${new Date(selectedRequest.development_started_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}.`
                        }
                      </p>
                      {selectedRequest.developers && selectedRequest.developers.length > 1 && (
                        <div className="mt-3 pt-3 border-t border-yellow-500/20">
                          <p className="text-xs text-yellow-400 font-semibold mb-2">
                            {lang === 'ko' ? '참여 개발자' : 'Participating Developers'} ({selectedRequest.developers.length})
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {selectedRequest.developers.map((dev, idx) => (
                              <div key={idx} className="inline-flex items-center gap-1 bg-blue-500/20 border border-blue-500/30 rounded-full px-3 py-1 text-xs text-blue-300">
                                <span className="w-5 h-5 rounded-full bg-gradient-to-br from-brand-400 to-purple-500 flex items-center justify-center text-[10px] text-white font-bold">
                                  {dev.name?.charAt(0).toUpperCase()}
                                </span>
                                <span>{dev.name}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Vote Section */}
              <div className="flex items-center gap-4 p-4 bg-secondary/50 rounded-lg border border-border">
                <Button 
                  variant={votedRequestIds.has(selectedRequest.id) ? 'primary' : 'secondary'}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleVote(selectedRequest.id);
                  }}
                  className="flex items-center gap-2"
                >
                  <svg className={`w-5 h-5 ${votedRequestIds.has(selectedRequest.id) ? 'fill-white' : 'fill-none stroke-current'}`} viewBox="0 0 24 24" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
                  </svg>
                  <span className="font-bold">{selectedRequest.votes}</span>
                  <span className="text-sm">{lang === 'ko' ? '추천' : 'Votes'}</span>
                </Button>
                <span className="text-sm text-muted-foreground">
                  {lang === 'ko' ? '이 아이디어가 마음에 드나요?' : 'Like this idea?'}
                </span>
              </div>

              {/* Action Buttons */}
              {currentUser && (
                <div className="mt-6 space-y-3">
                  {selectedRequest.status === RequestStatus.PENDING && (
                    <Button 
                      className="w-full" 
                      variant="primary"
                      onClick={async () => {
                        try {
                          const developers = [{ 
                            id: currentUser.id, 
                            name: currentUser.displayName || '개발자', 
                            joined_at: Date.now() 
                          }];
                          
                          const updated = await SupabaseService.updateAppRequest(selectedRequest.id, {
                            status: RequestStatus.IN_PROGRESS,
                            developer_id: currentUser.id,
                            developer_name: currentUser.displayName,
                            development_started_at: Date.now(),
                            developers: developers
                          });
                          setRequests(prev => prev.map(r => r.id === updated.id ? updated : r));
                          setSelectedRequest(updated);
                        } catch (error: any) {
                          console.error('Error:', error);
                          alert(`상태 변경 중 오류가 발생했습니다.\n\n${error?.message || error}\n\nSupabase에서 테이블 컬럼을 추가해야 할 수 있습니다.`);
                        }
                      }}
                    >
                      💪 {lang === 'ko' ? '제가 개발해볼게요!' : "I'll develop this!"}
                    </Button>
                  )}
                  
                  {selectedRequest.status === RequestStatus.IN_PROGRESS && 
                   selectedRequest.developer_id !== currentUser.id &&
                   !selectedRequest.developers?.some(d => d.id === currentUser.id) && (
                    <Button 
                      className="w-full" 
                      variant="secondary"
                      onClick={async () => {
                        try {
                          const newDeveloper = { 
                            id: currentUser.id, 
                            name: currentUser.displayName || '개발자', 
                            joined_at: Date.now() 
                          };
                          
                          const updatedDevelopers = [...(selectedRequest.developers || []), newDeveloper];
                          
                          const updated = await SupabaseService.updateAppRequest(selectedRequest.id, {
                            developers: updatedDevelopers
                          });
                          setRequests(prev => prev.map(r => r.id === updated.id ? updated : r));
                          setSelectedRequest(updated);
                        } catch (error: any) {
                          console.error('Error:', error);
                          alert(`참여 중 오류가 발생했습니다.\n\n${error?.message || error}`);
                        }
                      }}
                    >
                      🙋 {lang === 'ko' ? '저도 개발해볼게요!' : "I'll join development!"}
                    </Button>
                  )}
                  
                  {selectedRequest.status === RequestStatus.IN_PROGRESS && 
                   selectedRequest.developer_id === currentUser.id && (
                    <div className="space-y-3">
                      <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                        <p className="text-sm text-slate-300 mb-3">
                          {lang === 'ko' 
                            ? '💡 앱을 완성했나요? 쇼룸에 앱을 등록한 후 아래에서 선택하여 연결하세요!' 
                            : '💡 Finished the app? Register it in the showcase and link it below!'}
                        </p>
                        <select 
                          className="w-full bg-secondary border border-border rounded-lg px-4 py-2 text-foreground mb-3"
                          id="completed-app-select"
                        >
                          <option value="">{lang === 'ko' ? '완성된 앱 선택...' : 'Select completed app...'}</option>
                          {apps.filter(app => app.user_id === currentUser.id).map(app => (
                            <option key={app.id} value={app.id}>{app.name}</option>
                          ))}
                        </select>
                        <Button
                          className="w-full"
                          variant="primary"
                          onClick={async () => {
                            const select = document.getElementById('completed-app-select') as HTMLSelectElement;
                            const appId = select?.value;
                            
                            if (!appId) {
                              alert(lang === 'ko' ? '앱을 선택해주세요.' : 'Please select an app.');
                              return;
                            }
                            
                            if (!confirm(lang === 'ko' ? '개발을 완료하고 이 앱을 연결하시겠습니까?' : 'Complete development and link this app?')) return;
                            
                            try {
                              const updated = await SupabaseService.updateAppRequest(selectedRequest.id, {
                                status: RequestStatus.COMPLETED,
                                linked_app_id: appId
                              });
                              setRequests(prev => prev.map(r => r.id === updated.id ? updated : r));
                              setSelectedRequest(updated);
                            } catch (error) {
                              console.error('Error:', error);
                              alert('연결 중 오류가 발생했습니다.');
                            }
                          }}
                        >
                          ✅ {lang === 'ko' ? '개발 완료' : 'Complete Development'}
                        </Button>
                      </div>
                    </div>
                  )}

                  {selectedRequest.status === RequestStatus.COMPLETED && selectedRequest.linked_app_id && (
                    <Button
                      className="w-full"
                      variant="primary"
                      onClick={() => {
                        const linkedApp = apps.find(app => app.id === selectedRequest.linked_app_id);
                        if (linkedApp) {
                          setSelectedRequest(null);
                          setSelectedApp(linkedApp);
                        }
                      }}
                    >
                      ✨ {lang === 'ko' ? '완성된 앱 보기' : 'View Completed App'}
                    </Button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default App;