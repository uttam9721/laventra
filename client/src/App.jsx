import { Component, Suspense, lazy, useState, useEffect, useCallback } from 'react';
import {
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
} from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  CheckCheck,
  Heart,
  Home,
  MessageCircle,
  Moon,
  Search,
  Sparkles,
  Sun,
  User,
  X,
} from 'lucide-react';
import { apiRequest } from './api/client';
import { getSocket } from './api/socket';
import { subscriptionsApi } from './api';
import {
  initWebFcmAndRegister,
  unregisterWebFcmOnLogout,
  listenForegroundFcm,
  resolveNotificationRoute,
} from './utils/fcm';
import { useAuth, isProfileComplete } from './context/AuthContext';
import {
  useInfiniteProfilesQuery,
  useShortlistQuery,
  useWhoLikedMeQuery,
  useInterestsQuery,
  useUserQuery,
  useConversationsQuery,
  useNotificationsQuery,
  usePlansQuery,
  useToggleLikeMutation,
  useSendInterestMutation,
  useSuperLikeMutation,
  useUpdateUserMutation,
  useSelectPlanMutation,
  useCancelSubscriptionMutation,
  useSendMessageMutation,
  useEditMessageMutation,
  useDeleteMessageMutation,
  useClearThreadMutation,
  useRespondInterestMutation,
  useMarkChatReadMutation,
  useUploadPhotoMutation,
  useVerifyProfileMutation,
  useSkipProfileMutation,
  useResetSkipsMutation,
} from './hooks/useLaventraData';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import HomePage from './components/HomePage';
import SeoHead from './components/SeoHead';
import LaventraLogoMark from './components/LaventraLogoMark';

const ProfileDetailPage = lazy(() => import('./components/ProfileDetailPage'));
const MatchesPage = lazy(() =>
  import('./components/SecondaryPages').then((m) => ({ default: m.MatchesPage })),
);
const LikedPage = lazy(() =>
  import('./components/SecondaryPages').then((m) => ({ default: m.LikedPage })),
);
const ChatPage = lazy(() =>
  import('./components/SecondaryPages').then((m) => ({ default: m.ChatPage })),
);
const ProfilePage = lazy(() =>
  import('./components/SecondaryPages').then((m) => ({ default: m.ProfilePage })),
);
const NotificationsPage = lazy(() =>
  import('./components/SecondaryPages').then((m) => ({ default: m.NotificationsPage })),
);
const LoggedOutPage = lazy(() =>
  import('./components/SecondaryPages').then((m) => ({ default: m.LoggedOutPage })),
);
const LoginPage = lazy(() =>
  import('./components/AuthPages').then((m) => ({ default: m.LoginPage })),
);
const RegisterPage = lazy(() =>
  import('./components/AuthPages').then((m) => ({ default: m.RegisterPage })),
);
const LegalPage = lazy(() => import('./components/LegalPages'));
const MembershipPage = lazy(() => import('./components/MembershipPage'));
const SettingsPage = lazy(() => import('./components/SettingsPage'));
const MarriageBiodataPage = lazy(() => import('./components/MarriageBiodataPage'));
import {
  SeoTopicPage,
  BlogIndexPage,
  BlogArticlePage,
} from './components/SeoLandingPages';
import Modal, {
  OtpLoginModal,
  PlanModal,
  PlanAccessModal,
  CancelMembershipModal,
  InfoModal,
} from './components/Modal';
import ToastContainer from './components/ToastContainer';

const ROUTE_TO_PAGE = {
  '/': 'home',
  '/matches': 'matches',
  '/liked': 'liked',
  '/who-liked-me': 'who-liked-me',
  '/chat': 'chat',
  '/profile': 'profile',
  '/settings': 'settings',
  '/marriage-biodata': 'biodata',
  '/notifications': 'notifications',
  '/membership': 'membership',
  '/login': 'login',
  '/register': 'register',
  '/loggedout': 'loggedout',
  '/terms': 'terms',
  '/refund-policy': 'refund',
  '/privacy-policy': 'privacy',
};

const PAGE_TO_ROUTE = {
  home: '/',
  matches: '/matches',
  liked: '/liked',
  'who-liked-me': '/who-liked-me',
  chat: '/chat',
  profile: '/profile',
  settings: '/settings',
  biodata: '/marriage-biodata',
  notifications: '/notifications',
  membership: '/membership',
  login: '/login',
  register: '/register',
  loggedout: '/loggedout',
  terms: '/terms',
  refund: '/refund-policy',
  privacy: '/privacy-policy',
};

class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected error' };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6">
          <div className="surface-card rounded-3xl p-8 max-w-md w-full text-center space-y-4">
            <h2 className="font-serif-brand text-2xl font-bold">Something went wrong</h2>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.href = '/';
              }}
              className="px-5 py-2.5 rounded-xl btn-primary text-xs font-bold"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const { isAuthenticated, logout } = useAuth();
  const [theme, setTheme] = useState(() => {
    try {
      const savedTheme = window.localStorage.getItem('laventra-theme');
      return savedTheme === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const [previousPage, setPreviousPage] = useState('home');
  const [activeChatId, setActiveChatId] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [navbarSearch, setNavbarSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [failedAvatarSrc, setFailedAvatarSrc] = useState('');
  const [modalState, setModalState] = useState(null);
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((msg, icon = 'sparkles') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, msg, icon }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2600);
  }, []);

  const {
    data: infiniteProfilesData,
    isLoading: infiniteProfilesLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteProfilesQuery(20);
  const homeProfiles =
    infiniteProfilesData?.pages?.length > 0
      ? infiniteProfilesData.pages.flatMap((page) => page.profiles || [])
      : [];
  const profiles = homeProfiles;
  const profilesLoading = infiniteProfilesLoading;
  const {
    data: user = null,
    isError: userError,
  } = useUserQuery();
  const rawTier = String(user?.subscriptionTier || user?.plan || 'free')
    .toLowerCase()
    .replace(/\s+plan$/, '');
  const userTier = rawTier === 'silver' ? 'basic' : rawTier === 'platinum' ? 'premium' : rawTier;
  const canSeeWhoLikedMe =
    Boolean(user?.subscription?.features?.seeWhoLikedYou) ||
    ['gold', 'premium', 'platinum'].includes(userTier);
  const activeRoutePage = location.pathname.startsWith('/profile/')
    ? 'detail'
    : ROUTE_TO_PAGE[location.pathname] || 'home';
  const { data: shortlist = [] } = useShortlistQuery();
  const { data: whoLikedMe = [] } = useWhoLikedMeQuery({
    enabled: canSeeWhoLikedMe && (activeRoutePage === 'who-liked-me' || activeRoutePage === 'liked'),
  });
  const { data: interests = { mutual: [], received: [], sent: [] } } =
    useInterestsQuery();
  const { data: conversations = [] } = useConversationsQuery(isAuthenticated);
  const { data: queriedNotifications = [] } = useNotificationsQuery(isAuthenticated);
  const {
    data: plans = [],
    isLoading: plansLoading,
    isError: plansError,
    refetch: refetchPlans,
  } = usePlansQuery({
    enabled:
      activeRoutePage === 'membership' ||
      modalState?.type === 'plan' ||
      modalState?.type === 'access',
  });

  const toggleLikeMutation = useToggleLikeMutation(showToast);
  const sendInterestMutation = useSendInterestMutation(showToast);

  const visibleNotifications = isAuthenticated ? queriedNotifications : [];
  const isNotifOpen = isAuthenticated && notifOpen;
  const unreadNotifCount =
    visibleNotifications.filter((n) => !n.read).length || (interests.received?.length || 0);

  const navbarSearchTerm = navbarSearch.trim().toLowerCase();
  const navbarSearchResults = navbarSearchTerm
    ? homeProfiles
        .filter((p) =>
          `${p.name || ''} ${p.city || ''} ${p.state || ''} ${p.profession || ''} ${p.religion || ''} ${p.community || ''} ${p.education || ''}`
            .toLowerCase()
            .includes(navbarSearchTerm)
        )
        .slice(0, 8)
    : [];

  const handleMarkAllNotifsRead = async () => {
    queryClient.setQueryData(['notifications'], (prev = []) =>
      prev.map((n) => ({ ...n, read: true })),
    );
    try {
      await apiRequest('/notifications/read-all', { method: 'PATCH' });
    } catch {
      // ignore
    }
  };
  const superLikeMutation = useSuperLikeMutation(showToast);
  const updateUserMutation = useUpdateUserMutation(showToast);
  const selectPlanMutation = useSelectPlanMutation(showToast);
  const cancelSubscriptionMutation = useCancelSubscriptionMutation(showToast);
  const sendMessageMutation = useSendMessageMutation();
  const editMessageMutation = useEditMessageMutation();
  const deleteMessageMutation = useDeleteMessageMutation();
  const clearThreadMutation = useClearThreadMutation();
  const respondInterestMutation = useRespondInterestMutation(showToast);
  const markChatReadMutation = useMarkChatReadMutation();
  const uploadPhotoMutation = useUploadPhotoMutation(showToast);
  const verifyProfileMutation = useVerifyProfileMutation(showToast);
  const skipProfileMutation = useSkipProfileMutation(showToast);
  const resetSkipsMutation = useResetSkipsMutation(showToast);

  const openAccessModal = useCallback((feature, details = {}) => {
    setModalState({ type: 'access', feature, ...details });
  }, []);

  const handleAccessError = (error) => {
    if (error?.code === 'PLAN_LIMIT_EXCEEDED' || error?.code === 'PLAN_UPGRADE_REQUIRED') {
      openAccessModal(error.details?.feature || 'directChat', error.details || {});
      return;
    }
    showToast(error?.message || 'Unable to complete this action.', 'info');
  };

  const openPlanSelection = useCallback((planId, billing = 'monthly', couponCode) => {
    if (!isAuthenticated) {
      setModalState(null);
      navigate('/login');
      showToast('Log in to choose your membership plan.', 'info');
      return;
    }
    if (selectPlanMutation.isPending) {
      showToast('A plan purchase is already in progress. Please wait.', 'info');
      return;
    }
    if (String(planId).toLowerCase() === 'free' && userTier !== 'free') {
      setModalState({ type: 'cancel-membership' });
      return;
    }
    setModalState({ type: 'plan', planId, billing, couponCode });
  }, [isAuthenticated, navigate, selectPlanMutation.isPending, showToast, userTier]);

  const handleSendInterest = (profileId) => {
    const limit = userTier === 'free' ? 20 : Infinity;
    if (Number.isFinite(limit)) {
      const usedToday = user?.subscription?.usage?.dailyLikes?.used ?? 0;
      if (usedToday >= limit) {
        openAccessModal('dailyLikes', {
          limit,
          used: usedToday,
          requiredPlan: 'basic',
        });
        return;
      }
    }
    sendInterestMutation.mutate(profileId, { onError: handleAccessError });
  };

  const handleSuperLike = (targetProfile) => {
    const pid = targetProfile?.id || targetProfile;
    if (!pid) return;
    if (userTier === 'free') {
      openAccessModal('superLike', { requiredPlan: 'basic' });
      return;
    }
    superLikeMutation.mutate(pid, { onError: handleAccessError });
  };

  const currentPage = location.pathname.startsWith('/profile/')
    ? 'detail'
    : ROUTE_TO_PAGE[location.pathname] || 'home';

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem('laventra-theme', theme);
    } catch {
      // Keep the selected theme for this session when storage is unavailable.
    }
  }, [theme]);

  const goToPage = useCallback(
    (page) => {
      setSidebarOpen(false);
      if (page !== 'detail') setPreviousPage(page);
      navigate(PAGE_TO_ROUTE[page] || '/');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [navigate]
  );

  const openProfileDetailPage = useCallback(
    (profileId) => {
      if (currentPage !== 'detail') setPreviousPage(currentPage);
      setSidebarOpen(false);
      navigate(`/profile/${profileId}`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [currentPage, navigate]
  );

  const handleJump = useCallback(
    (selector) => {
      setSidebarOpen(false);
      if (location.pathname !== '/') {
        navigate('/');
      }
      setTimeout(() => {
        const el = document.querySelector(selector);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    },
    [location.pathname, navigate]
  );

  const handleOpenChat = useCallback(
    (id) => {
      setActiveChatId(id);
      if (id) markChatReadMutation.mutate(id);
      goToPage('chat');
    },
    [goToPage, markChatReadMutation]
  );

  const handleLogoutClick = useCallback(async () => {
    if (isAuthenticated) {
      await unregisterWebFcmOnLogout();
      await logout();
      goToPage('home');
      showToast('Logged out successfully', 'log-out');
    } else {
      goToPage('login');
    }
  }, [isAuthenticated, logout, goToPage, showToast]);

  // Register Web FCM & handle foreground/click notifications when authenticated
  useEffect(() => {
    if (!isAuthenticated) return undefined;
    initWebFcmAndRegister();

    let unsubscribeFcm = () => {};
    listenForegroundFcm((payload) => {
      const title = payload?.notification?.title || payload?.data?.title || 'Notification';
      const body = payload?.notification?.body || payload?.data?.body || '';
      showToast(body ? `${title}: ${body}` : title, 'bell');
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['interests'] });
      queryClient.invalidateQueries({ queryKey: ['chats'] });
    }).then((unsub) => {
      if (typeof unsub === 'function') unsubscribeFcm = unsub;
    });

    const handleSwMessage = (event) => {
      if (event?.data?.type === 'LAVENTRA_NOTIF_CLICK') {
        const target = resolveNotificationRoute(event.data.data || {});
        navigate(event.data.route || target);
      }
    };
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', handleSwMessage);
    }

    return () => {
      unsubscribeFcm();
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', handleSwMessage);
      }
    };
  }, [isAuthenticated, navigate, queryClient, showToast]);

  // Notify Socket.IO which chat profile is currently active so duplicate push notifications are suppressed
  useEffect(() => {
    if (!isAuthenticated) return;
    const sock = getSocket();
    if (!sock) return;
    const isChatPage = location.pathname.includes('/chat');
    sock.emit('chat:active', { profileId: isChatPage ? activeChatId : null });
  }, [isAuthenticated, location.pathname, activeChatId]);

  const handleAuthSuccess = useCallback(
    (result) => {
      const targetUser = result?.normalizedUser || user;
      let pendingRedirect = '';
      try {
        pendingRedirect = sessionStorage.getItem('laventra_post_auth_redirect') || '';
        if (pendingRedirect) sessionStorage.removeItem('laventra_post_auth_redirect');
      } catch {
        // ignore
      }
      if (pendingRedirect) {
        navigate(pendingRedirect);
        showToast('Signed in! Your biodata is ready to download.', 'check-circle-2');
        return;
      }
      if (isProfileComplete(targetUser)) {
        goToPage('home');
        showToast('Welcome back to thelaventra!', 'check-circle-2');
      } else {
        goToPage('register');
        showToast(
          'Mobile verified! Complete your dating profile.',
          'sparkles'
        );
      }
    },
    [user, goToPage, navigate, showToast]
  );

  const isUserHydrating = isAuthenticated && !user && !userError;
  const profileCompleted = isProfileComplete(user);
  const shouldRedirectToRegister = isAuthenticated && Boolean(user) && !profileCompleted;
  const isAuthScreen =
    currentPage === 'login' ||
    currentPage === 'register' ||
    currentPage === 'terms' ||
    currentPage === 'refund' ||
    currentPage === 'privacy';

  const userHydrationLoader = (
    <main className="flex-1 flex flex-col items-center justify-center min-h-[82vh] px-4">
      <div className="relative surface-card rounded-[32px] px-8 py-10 flex flex-col items-center gap-5 text-center max-w-sm w-full overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute -top-16 -right-16 w-44 h-44 rounded-full blur-3xl opacity-25 pointer-events-none"
          style={{ background: 'radial-gradient(circle, #E12F77 0%, transparent 70%)' }}
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-16 -left-16 w-44 h-44 rounded-full blur-3xl opacity-20 pointer-events-none"
          style={{ background: 'radial-gradient(circle, #E5A910 0%, transparent 70%)' }}
        />

        {/* Orbital Ring + Laventra Emblem */}
        <div className="relative w-20 h-20 flex items-center justify-center">
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full border-2 border-transparent animate-spin"
            style={{
              borderTopColor: '#C2185B',
              borderRightColor: 'rgba(229, 169, 16, 0.75)',
              animationDuration: '1.15s',
            }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-1.5 rounded-full border border-dashed opacity-45 animate-spin"
            style={{
              borderColor: '#C2185B',
              animationDirection: 'reverse',
              animationDuration: '3.2s',
            }}
          />
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-sm"
            style={{ background: 'var(--brand-soft)' }}
          >
            <LaventraLogoMark className="w-9 h-9" />
          </div>
        </div>

        <div className="space-y-1">
          <div className="font-serif-brand text-xl font-bold tracking-tight">
            thelaventra
          </div>
          <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            Preparing your matches &amp; profile...
          </p>
        </div>

        {/* Sleek Shimmer Bar */}
        <div className="w-40 h-1.5 rounded-full overflow-hidden surface-subtle">
          <div className="h-full w-1/2 rounded-full brand-gradient animate-pulse mx-auto" />
        </div>
      </div>
    </main>
  );

  const matchCount = interests?.mutual?.length ?? 0;
  const likedCount = Array.isArray(shortlist) ? shortlist.length : profiles.filter((p) => p.liked).length;
  const chatCount = Array.isArray(conversations)
    ? conversations.length
    : Object.keys(conversations).length;

  return (
    <AppErrorBoundary>
    <SeoHead pathname={location.pathname} />
    <div className="min-h-screen min-w-0 flex overflow-x-clip">
      {isAuthenticated && !isAuthScreen && (
        <div className="hidden lg:block">
          <Sidebar
            open={sidebarOpen}
            onClose={() => setSidebarOpen(false)}
            currentPage={currentPage}
            onNavigate={goToPage}
            onJump={handleJump}
            loggedIn={isAuthenticated}
            user={user || { name: 'Guest', plan: 'Free' }}
            matchCount={matchCount}
            likedCount={likedCount}
            whoLikedMeCount={whoLikedMe.length}
            chatCount={chatCount}
            onOpenOtpModal={() => goToPage('login')}
            onLogoutClick={handleLogoutClick}
          />
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        {!isAuthScreen &&
          (isAuthenticated ? (
            <header className="hidden md:block sticky top-0 z-30 surface-card border-x-0 border-t-0 backdrop-blur-md">
              <div className="max-w-[100%] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  {/* Mobile sidebar button commented out — mobile uses Bottom Tab Bar
                  <button
                    type="button"
                    onClick={() => setSidebarOpen(true)}
                    className="lg:hidden w-9 h-9 rounded-xl btn-secondary flex items-center justify-center"
                    aria-label="Open sidebar"
                  >
                    <PanelLeft className="w-5 h-5" />
                  </button>
                  */}
                  <div className="font-serif-brand text-lg font-bold tracking-tight">
                    {currentPage === 'home'
                      ? 'Discover'
                      : currentPage === 'matches'
                      ? 'Matches'
                      : currentPage === 'liked'
                      ? 'Liked Profiles'
                      : currentPage === 'who-liked-me'
                      ? 'Who Liked You'
                      : currentPage === 'chat'
                      ? 'Messages'
                      : currentPage === 'profile'
                      ? 'My Profile'
                      : currentPage === 'settings'
                      ? 'Settings'
                      : currentPage === 'notifications'
                      ? 'Notifications'
                      : currentPage === 'membership'
                      ? 'Membership Plans'
                      : 'thelaventra'}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 relative">
                  {(currentPage === 'matches' || currentPage === 'liked' || currentPage === 'who-liked-me') && (
                    <div className="hidden sm:block w-48 md:w-64 lg:w-72 relative">
                    <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50 pointer-events-none" />
                    <input
                      type="text"
                      value={navbarSearch}
                      onFocus={() => setSearchFocused(true)}
                      onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && navbarSearch.trim()) {
                          setSearchFocused(false);
                          if (currentPage !== 'home' && currentPage !== 'liked' && currentPage !== 'matches') {
                            goToPage('home');
                          }
                        } else if (e.key === 'Escape') {
                          setSearchFocused(false);
                        }
                      }}
                      onChange={(e) => {
                        setNavbarSearch(e.target.value);
                        setSearchFocused(true);
                      }}
                      placeholder="Search name, city, profession..."
                      className="w-full pl-10 pr-8 py-2 rounded-xl input-surface text-sm"
                    />
                    {navbarSearch && (
                      <button
                        type="button"
                        onClick={() => setNavbarSearch('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100"
                        aria-label="Clear search"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {searchFocused && navbarSearchTerm && (
                      <div className="absolute left-0 right-0 top-11 surface-card rounded-2xl shadow-2xl border p-2 z-50 max-h-80 overflow-y-auto">
                        {navbarSearchResults.length > 0 ? (
                          navbarSearchResults.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => {
                                setSearchFocused(false);
                                openProfileDetailPage(p.id);
                              }}
                              className="w-full text-left flex items-center gap-3 p-2 rounded-xl hover:bg-pink-500/10 transition"
                            >
                              {p.photo ? (
                                <img
                                  src={p.photo}
                                  alt={p.name}
                                  className="w-9 h-9 rounded-lg object-cover shrink-0"
                                />
                              ) : (
                                <div className="w-9 h-9 rounded-lg brand-gradient text-white text-xs font-bold flex items-center justify-center shrink-0">
                                  {(p.name || 'M').slice(0, 2).toUpperCase()}
                                </div>
                              )}
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-semibold truncate">
                                  {p.name}{p.age ? `, ${p.age}` : ''}
                                </div>
                                <div className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                                  {[p.profession, p.city].filter(Boolean).join(' · ') || 'Member'}
                                </div>
                              </div>
                            </button>
                          ))
                        ) : (
                          <div className="py-4 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                            No profiles found for &ldquo;{navbarSearch.trim()}&rdquo;
                          </div>
                        )}
                      </div>
                    )}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
                    className="w-10 h-10 rounded-xl btn-secondary flex items-center justify-center shrink-0"
                    aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                    title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                  >
                    {theme === 'dark' ? (
                      <Sun className="w-4 h-4 text-amber-400" />
                    ) : (
                      <Moon className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.innerWidth < 768) {
                        setNotifOpen(false);
                        goToPage('notifications');
                      } else {
                        setNotifOpen((prev) => !prev);
                      }
                    }}
                    className="relative w-10 h-10 rounded-xl btn-secondary flex items-center justify-center"
                    aria-label="Notifications"
                    title="Notifications"
                  >
                    <Bell className="w-4 h-4" />
                    {unreadNotifCount > 0 && (
                      <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-pink-600 text-white text-[10px] font-bold flex items-center justify-center">
                        {unreadNotifCount > 9 ? '9+' : unreadNotifCount}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      goToPage('profile');
                    }}
                    className="w-10 h-10 rounded-full border-2 border-red-500 brand-gradient text-white flex items-center justify-center overflow-hidden shadow-sm hover:brightness-105 transition shrink-0"
                    aria-label="My Profile"
                    title={user?.name || user?.fullName || 'Open My Profile'}
                  >
                    {(() => {
                      const avatarSrc =
                        user?.photo ||
                        (Array.isArray(user?.photos) && user.photos[0]
                          ? typeof user.photos[0] === 'string'
                            ? user.photos[0]
                            : user.photos[0]?.url
                          : '') ||
                        '';
                      return avatarSrc && avatarSrc !== failedAvatarSrc ? (
                        <img
                          src={avatarSrc}
                          alt=""
                          onError={() => setFailedAvatarSrc(avatarSrc)}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User className="w-4 h-4" />
                      );
                    })()}
                  </button>

                  {isNotifOpen && (
                    <div className="absolute right-0 top-12 w-80 max-w-[calc(100vw-2rem)] surface-card rounded-2xl shadow-2xl border p-3 z-50">
                      <div className="flex items-center justify-between pb-2 mb-2 border-b" style={{ borderColor: 'var(--border-soft)' }}>
                        <span className="text-xs font-bold flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-pink-500" /> Notifications
                        </span>
                        {visibleNotifications.some((n) => !n.read) && (
                          <button
                            type="button"
                            onClick={handleMarkAllNotifsRead}
                            className="text-[11px] font-semibold text-pink-500 hover:underline flex items-center gap-1"
                          >
                            <CheckCheck className="w-3 h-3" /> Mark all read
                          </button>
                        )}
                      </div>
                      <div className="max-h-72 overflow-y-auto space-y-1.5">
                        {visibleNotifications.length > 0 ? (
                          visibleNotifications.slice(0, 8).map((n) => (
                            <button
                              key={n._id || n.id}
                              type="button"
                              onClick={() => {
                                setNotifOpen(false);
                                goToPage('matches');
                              }}
                              className={`w-full text-left p-2.5 rounded-xl transition hover:bg-pink-500/10 ${
                                !n.read ? 'bg-pink-500/5' : ''
                              }`}
                            >
                              <div className="text-xs font-semibold">{n.title || 'New Activity'}</div>
                              <div className="text-[11px] mt-0.5 line-clamp-2" style={{ color: 'var(--text-muted)' }}>
                                {n.body || n.message || 'Tap to view updates.'}
                              </div>
                            </button>
                          ))
                        ) : interests.received?.length > 0 ? (
                          interests.received.slice(0, 5).map((item) => (
                            <button
                              key={item.id || item._id}
                              type="button"
                              onClick={() => {
                                setNotifOpen(false);
                                goToPage('matches');
                              }}
                              className="w-full text-left p-2.5 rounded-xl bg-pink-500/5 hover:bg-pink-500/10 transition"
                            >
                              <div className="text-xs font-semibold">
                                {item.isSuperLike ? '★ Super Like Received!' : 'New Interest Received'}
                              </div>
                              <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                                {item.name || 'A member'} wants to connect with you.
                              </div>
                            </button>
                          ))
                        ) : (
                          <div className="py-6 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                            No new notifications yet.
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          goToPage('notifications');
                        }}
                        className="mt-2 w-full py-2 rounded-xl btn-secondary text-xs font-semibold"
                      >
                        View all notifications
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </header>
          ) : (
            <Header
            currentPage={currentPage}
            isAuthenticated={false}
            theme={theme}
            onToggleTheme={() =>
              setTheme((t) => (t === 'dark' ? 'light' : 'dark'))
            }
            onOpenSidebar={() => setSidebarOpen(true)}
            onJump={handleJump}
            onNavigate={goToPage}
            likedCount={likedCount}
            onOpenOtpModal={() => goToPage('login')}
          />
          ))}

        <Suspense fallback={userHydrationLoader}>
        <Routes>
          <Route
            path="/"
            element={
              shouldRedirectToRegister ? (
                <Navigate to="/register" replace />
              ) : isUserHydrating ? (
                userHydrationLoader
              ) : (
              <main className="flex-1 flex flex-col min-w-0">
              <HomePage
                profiles={homeProfiles}
                profilesLoading={profilesLoading || infiniteProfilesLoading}
                likedCount={likedCount}
                hasMoreProfiles={Boolean(hasNextPage)}
                isFetchingMore={isFetchingNextPage}
                onLoadMoreProfiles={fetchNextPage}
                interests={interests}
                plans={plans}
                plansLoading={plansLoading}
                plansError={plansError}
                onRetryPlans={refetchPlans}
                isAuthenticated={isAuthenticated}
                user={user}
                userPlan={user?.plan || 'Free'}
                userTier={userTier}
                onOpenUpgradeModal={openAccessModal}
                searchQuery={navbarSearch}
                onSearchChange={setNavbarSearch}
                unreadNotifCount={unreadNotifCount}
                onOpenNotifications={() => goToPage('notifications')}
                theme={theme}
                onSetTheme={setTheme}
                onOpenOtpModal={() => goToPage('login')}
                onOpenDetail={openProfileDetailPage}
                onToggleLike={(id) => toggleLikeMutation.mutate(id)}
                onSuperLike={handleSuperLike}
                onSendInterest={handleSendInterest}
                onSkipProfile={(id) => skipProfileMutation.mutate(id)}
                onResetSkips={() => resetSkipsMutation.mutate()}
                onOpenChat={handleOpenChat}
                onNavigate={goToPage}
                onJump={handleJump}
                onOpenPlanModal={(planId, billingCycle) =>
                  openPlanSelection(planId, billingCycle || 'monthly')
                }
                onOpenInfoModal={(title, body) =>
                  setModalState({ type: 'info', title, body })
                }
                onShowToast={showToast}
              />
              </main>
              )
            }
          />
          <Route
            path="/profile/:id"
            element={
              <main className={`flex-1 min-w-0 w-full px-4 sm:px-8 ${isAuthenticated ? 'pt-16 pb-8 lg:py-8' : 'py-8'}`}>
                <ProfileDetailPage
                  allProfiles={profiles}
                  interests={interests}
                  previousPage={previousPage}
                  onBack={() => goToPage(previousPage || 'home')}
                  onToggleLike={(id) => toggleLikeMutation.mutate(id)}
                  onSuperLike={handleSuperLike}
                  onSendInterest={handleSendInterest}
                  onOpenChat={handleOpenChat}
                  onOpenDetail={openProfileDetailPage}
                />
              </main>
            }
          />
          <Route
            path="/matches"
            element={
              !isAuthenticated ? (
                <Navigate to="/login" replace />
              ) : (
                <main className="flex-1 min-w-0 w-full px-3 sm:px-8 pt-3 pb-20 lg:py-8">
                  <MatchesPage
                    profiles={profiles}
                    interests={interests}
                    searchQuery={navbarSearch}
                    isLoading={profilesLoading}
                    onOpenDetail={openProfileDetailPage}
                    onOpenChat={handleOpenChat}
                    onToggleLike={(id) => toggleLikeMutation.mutate(id)}
                    onSendInterest={handleSendInterest}
                    onRespondInterest={(id, action) =>
                      respondInterestMutation.mutate({ id, action })
                    }
                    onSkipProfile={(id) => skipProfileMutation.mutate(id)}
                    onResetSkips={() => resetSkipsMutation.mutate()}
                    onNavigate={goToPage}
                  />
                </main>
              )
            }
          />
          <Route
            path="/liked"
            element={
              !isAuthenticated ? (
                <Navigate to="/login" replace />
              ) : (
                <main className="flex-1 min-w-0 w-full px-3 sm:px-8 pt-3 pb-20 lg:py-8">
                  <LikedPage
                    initialTab="liked"
                    profiles={profiles}
                    shortlist={shortlist}
                    whoLikedMe={whoLikedMe}
                    searchQuery={navbarSearch}
                    onOpenDetail={openProfileDetailPage}
                    onToggleLike={(id) => toggleLikeMutation.mutate(id)}
                    onSendInterest={handleSendInterest}
                    onSkipProfile={(id) => skipProfileMutation.mutate(id)}
                    onOpenChat={handleOpenChat}
                    onNavigate={goToPage}
                  />
                </main>
              )
            }
          />
          <Route
            path="/who-liked-me"
            element={
              !isAuthenticated ? (
                <Navigate to="/login" replace />
              ) : isUserHydrating ? (
                userHydrationLoader
              ) : shouldRedirectToRegister ? (
                <Navigate to="/register" replace />
              ) : (
                <main className="flex-1 min-w-0 w-full px-3 sm:px-8 pt-3 pb-20 lg:py-8">
                  <LikedPage
                    initialTab="who-liked-me"
                    profiles={profiles}
                    shortlist={shortlist}
                    whoLikedMe={whoLikedMe}
                    searchQuery={navbarSearch}
                    onOpenDetail={openProfileDetailPage}
                    onToggleLike={(id) => toggleLikeMutation.mutate(id)}
                    onSendInterest={handleSendInterest}
                    onSkipProfile={(id) => skipProfileMutation.mutate(id)}
                    onOpenChat={handleOpenChat}
                    onNavigate={goToPage}
                  />
                </main>
              )
            }
          />
          <Route
            path="/chat"
            element={
              !isAuthenticated ? (
                <Navigate to="/login" replace />
              ) : (
                <main className="flex-1 min-w-0 w-full px-3 sm:px-8 pt-3 pb-20 lg:py-8">
                  <ChatPage
                    profiles={profiles}
                    conversations={conversations}
                    activeChatId={activeChatId}
                    onSelectChat={(id) => {
                      setActiveChatId(id);
                      if (id) markChatReadMutation.mutate(id);
                    }}
                    onSendMessage={(profileId, text) =>
                      sendMessageMutation.mutate({ profileId, text }, { onError: handleAccessError })
                    }
                    onEditMessage={(profileId, messageId, text) =>
                      editMessageMutation.mutate({ profileId, messageId, text }, { onError: handleAccessError })
                    }
                    onDeleteMessage={(profileId, messageId, scope) =>
                      deleteMessageMutation.mutate({ profileId, messageId, scope }, { onError: handleAccessError })
                    }
                    onClearChat={(profileId) =>
                      clearThreadMutation.mutate({ profileId }, { onError: handleAccessError })
                    }
                    onOpenDetail={openProfileDetailPage}
                    canChat
                    onRequestUpgrade={() => openAccessModal('superLike', { requiredPlan: 'basic' })}
                  />
                </main>
              )
            }
          />
          <Route
            path="/profile"
            element={
              !isAuthenticated ? (
                <Navigate to="/login" replace />
              ) : (
                <main className="flex-1 min-w-0 w-full px-3 sm:px-8 pt-3 pb-20 lg:py-8">
                  <ProfilePage
                    user={user}
                    isAuthenticated={isAuthenticated}
                    onSaveUser={(updated) => updateUserMutation.mutateAsync(updated)}
                    onUploadPhoto={(file) => uploadPhotoMutation.mutate(file)}
                    onVerifyProfile={() => verifyProfileMutation.mutate()}
                    isUploadingPhoto={uploadPhotoMutation.isPending}
                    isVerifying={verifyProfileMutation.isPending}
                  />
                </main>
              )
            }
          />
          <Route
            path="/settings"
            element={
              !isAuthenticated ? (
                <Navigate to="/login" replace />
              ) : (
                <main className="flex-1 min-w-0 w-full px-3 sm:px-8 pt-3 pb-20 lg:py-8">
                  <SettingsPage
                    theme={theme}
                    onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
                    user={user}
                    onNavigate={goToPage}
                    onLogoutClick={handleLogoutClick}
                    onShowToast={showToast}
                    onAccountDeleted={async () => {
                      await logout({ skipApi: true });
                      goToPage('home');
                      showToast('Your account has been permanently deleted.', 'check-circle-2');
                    }}
                  />
                </main>
              )
            }
          />
          <Route
            path="/notifications"
            element={
              !isAuthenticated ? (
                <Navigate to="/login" replace />
              ) : (
                <main className="flex-1 min-w-0 w-full px-3 sm:px-8 pt-3 pb-20 lg:py-8">
                  <NotificationsPage
                    notifications={visibleNotifications}
                    receivedInterests={interests.received || []}
                    onMarkAllRead={handleMarkAllNotifsRead}
                    onBack={() => goToPage('home')}
                    onOpenMatches={() => goToPage('matches')}
                    onOpenDetail={openProfileDetailPage}
                  />
                </main>
              )
            }
          />
          <Route
            path="/loggedout"
            element={
              <main className={`flex-1 min-w-0 w-full px-4 sm:px-8 ${isAuthenticated ? 'pt-16 sm:py-8' : 'py-8'}`}>
                <LoggedOutPage
                  onOpenOtpModal={() => goToPage('login')}
                  onBackHome={() => goToPage('home')}
                />
              </main>
            }
          />
          <Route
            path="/login"
            element={
              isUserHydrating ? (
                userHydrationLoader
              ) : isAuthenticated ? (
                <Navigate
                  to={profileCompleted ? '/' : '/register'}
                  replace
                />
              ) : (
                <LoginPage
                  onLoginSuccess={handleAuthSuccess}
                  onGoRegister={() => goToPage('register')}
                  onBackHome={() => goToPage('home')}
                />
              )
            }
          />
          <Route
            path="/register"
            element={
              isUserHydrating ? (
                userHydrationLoader
              ) : isAuthenticated && profileCompleted ? (
                <Navigate to="/" replace />
              ) : (
                <RegisterPage
                  onToast={showToast}
                  onSaveProfile={(data) => updateUserMutation.mutateAsync(data)}
                  onUploadPhoto={(file) => uploadPhotoMutation.mutateAsync(file)}
                  onRegisterComplete={() => {
                    goToPage('home');
                    showToast(
                      'Welcome to thelaventra! Profile created.',
                      'check-circle-2'
                    );
                  }}
                  onGoLogin={() => goToPage('login')}
                  onBackHome={() => goToPage('home')}
                  onLogout={handleLogoutClick}
                />
              )
            }
          />
          <Route
            path="/membership"
            element={
              <MembershipPage
                plans={plans}
                plansLoading={plansLoading}
                plansError={plansError}
                onRetryPlans={refetchPlans}
                userPlan={user?.plan || 'Free'}
                subscription={user?.subscription}
                onOpenPlanModal={isAuthenticated ? openPlanSelection : () => goToPage('login')}
                onCancelPlan={() => setModalState({ type: 'cancel-membership' })}
                onActivateBoost={async () => {
                  try {
                    const res = await subscriptionsApi.activateBoost();
                    showToast(res?.message || 'Profile Boost activated!', 'sparkles');
                    queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });
                  } catch (err) {
                    if (err?.code === 'PLAN_UPGRADE_REQUIRED' || err?.code === 'PLAN_LIMIT_EXCEEDED') {
                      openAccessModal('profileBoost', err.details || { requiredPlan: 'gold' });
                    } else {
                      showToast(err?.message || 'Could not activate boost', 'alert-circle');
                    }
                  }
                }}
                isCancellingPlan={cancelSubscriptionMutation.isPending}
              />
            }
          />
          <Route
            path="/membership-plans"
            element={
              <MembershipPage
                plans={plans}
                plansLoading={plansLoading}
                plansError={plansError}
                onRetryPlans={refetchPlans}
                userPlan={user?.plan || 'Free'}
                subscription={user?.subscription}
                onOpenPlanModal={isAuthenticated ? openPlanSelection : () => goToPage('login')}
                onCancelPlan={() => setModalState({ type: 'cancel-membership' })}
                onActivateBoost={async () => {
                  try {
                    const res = await subscriptionsApi.activateBoost();
                    showToast(res?.message || 'Profile Boost activated!', 'sparkles');
                    queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });
                  } catch (err) {
                    if (err?.code === 'PLAN_UPGRADE_REQUIRED' || err?.code === 'PLAN_LIMIT_EXCEEDED') {
                      openAccessModal('profileBoost', err.details || { requiredPlan: 'gold' });
                    } else {
                      showToast(err?.message || 'Could not activate boost', 'alert-circle');
                    }
                  }
                }}
                isCancellingPlan={cancelSubscriptionMutation.isPending}
              />
            }
          />
          <Route
            path="/marriage-biodata"
            element={
              <MarriageBiodataPage
                isAuthenticated={isAuthenticated}
                onShowToast={showToast}
                onRequireAuth={(mode) => {
                  try {
                    sessionStorage.setItem('laventra_post_auth_redirect', '/marriage-biodata');
                  } catch {
                    // ignore
                  }
                  goToPage(mode === 'register' ? 'register' : 'login');
                }}
              />
            }
          />
          <Route path="/about-us" element={<SeoTopicPage path="/about-us" isAuthenticated={isAuthenticated} />} />
          <Route path="/faq" element={<SeoTopicPage path="/faq" isAuthenticated={isAuthenticated} />} />
          <Route path="/dating" element={<SeoTopicPage path="/dating" isAuthenticated={isAuthenticated} />} />
          <Route path="/dating-in-chandigarh" element={<SeoTopicPage path="/dating-in-chandigarh" isAuthenticated={isAuthenticated} />} />
          <Route path="/dating-in-bangalore" element={<SeoTopicPage path="/dating-in-bangalore" isAuthenticated={isAuthenticated} />} />
          <Route path="/dating-in-mumbai" element={<SeoTopicPage path="/dating-in-mumbai" isAuthenticated={isAuthenticated} />} />
          <Route path="/dating-in-kolkata" element={<SeoTopicPage path="/dating-in-kolkata" isAuthenticated={isAuthenticated} />} />
          <Route path="/dating-in-delhi" element={<SeoTopicPage path="/dating-in-delhi" isAuthenticated={isAuthenticated} />} />
          <Route path="/dating-in-noida" element={<SeoTopicPage path="/dating-in-noida" isAuthenticated={isAuthenticated} />} />
          <Route path="/matrimony" element={<SeoTopicPage path="/matrimony" isAuthenticated={isAuthenticated} />} />
          <Route path="/free-dating" element={<SeoTopicPage path="/free-dating" isAuthenticated={isAuthenticated} />} />
          <Route path="/online-matrimony" element={<SeoTopicPage path="/online-matrimony" isAuthenticated={isAuthenticated} />} />
          <Route path="/find-life-partner" element={<SeoTopicPage path="/find-life-partner" isAuthenticated={isAuthenticated} />} />
          <Route path="/serious-relationships" element={<SeoTopicPage path="/serious-relationships" isAuthenticated={isAuthenticated} />} />
          <Route path="/success-stories" element={<SeoTopicPage path="/success-stories" isAuthenticated={isAuthenticated} />} />
          <Route path="/safety-guidelines" element={<SeoTopicPage path="/safety-guidelines" isAuthenticated={isAuthenticated} />} />
          <Route path="/contact-us" element={<SeoTopicPage path="/contact-us" isAuthenticated={isAuthenticated} />} />
          <Route path="/blog" element={<BlogIndexPage />} />
          <Route path="/blog/:slug" element={<BlogArticlePage />} />
          <Route path="/terms" element={<LegalPage type="terms" />} />
          <Route path="/refund-policy" element={<LegalPage type="refund" />} />
          <Route path="/privacy-policy" element={<LegalPage type="privacy" />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </Suspense>
      </div>

      {/* Mobile App-Style Bottom Tab Bar (< lg) */}
      {isAuthenticated && !isAuthScreen && profileCompleted && (
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-30 surface-card border-x-0 border-b-0 backdrop-blur-md flex items-center justify-around px-1 py-1.5"
        >
          {[
            { key: 'home', label: 'Home', Icon: Home, badge: 0 },
            { key: 'matches', label: 'Matches', Icon: Sparkles, badge: matchCount },
            { key: 'liked', label: 'Liked', Icon: Heart, badge: likedCount },
            { key: 'chat', label: 'Chat', Icon: MessageCircle, badge: chatCount },
            { key: 'profile', label: 'Profile', Icon: User, badge: 0 },
          ].map(({ key, label, Icon: TabIcon, badge }) => {
            const active = currentPage === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => goToPage(key)}
                className={`relative flex flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-xl transition ${
                  active ? 'text-pink-600' : 'opacity-70 hover:opacity-100'
                }`}
              >
                <div className="relative">
                  <TabIcon className={`w-5 h-5 ${active && key === 'liked' ? 'fill-pink-600' : ''}`} />
                  {badge > 0 && (
                    <span className="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-pink-600 text-white text-[9px] font-bold flex items-center justify-center">
                      {badge > 9 ? '9+' : badge}
                    </span>
                  )}
                </div>
                <span className={`text-[10px] ${active ? 'font-bold' : 'font-medium'}`}>
                  {label}
                </span>
              </button>
            );
          })}
        </nav>
      )}

      <Modal isOpen={Boolean(modalState)} onClose={() => setModalState(null)} size={modalState?.type === 'access' ? 'wide' : 'md'}>
        {modalState?.type === 'otp' && (
          <OtpLoginModal
            onClose={() => setModalState(null)}
            onLoginSuccess={(res) => {
              setModalState(null);
              handleAuthSuccess(res);
            }}
          />
        )}
        {modalState?.type === 'plan' && (
          <PlanModal
            plan={plans.find((p) => p.id === modalState.planId || p.tier === modalState.planId)}
            billing={modalState.billing}
            isActivating={selectPlanMutation.isPending}
            onClose={() => setModalState(null)}
            onActivate={async (planId) => {
              await selectPlanMutation.mutateAsync({
                tier: planId,
                billing: modalState.billing,
                couponCode: modalState.couponCode,
              });
              setModalState(null);
            }}
          />
        )}
        {modalState?.type === 'access' && (
          <PlanAccessModal
            plans={plans}
            currentPlan={userTier}
            feature={modalState.feature}
            limit={modalState.limit}
            used={modalState.used}
            onRetryPlans={refetchPlans}
            onClose={() => setModalState(null)}
            onChoosePlan={(planId) => openPlanSelection(planId, 'monthly')}
          />
        )}
        {modalState?.type === 'cancel-membership' && (
          <CancelMembershipModal
            planName={user?.plan || 'Paid'}
            isCancelling={cancelSubscriptionMutation.isPending}
            onClose={() => setModalState(null)}
            onConfirm={async () => {
              await cancelSubscriptionMutation.mutateAsync();
              setModalState(null);
            }}
          />
        )}
        {modalState?.type === 'info' && (
          <InfoModal
            title={modalState.title}
            body={modalState.body}
            onClose={() => setModalState(null)}
          />
        )}
      </Modal>

      <ToastContainer toasts={toasts} />
    </div>
    </AppErrorBoundary>
  );
}
