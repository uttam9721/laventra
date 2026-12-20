import { Component, useState, useEffect, useCallback } from 'react';
import {
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
} from 'react-router-dom';
import { PanelLeft } from 'lucide-react';
import { useAuth, isProfileComplete } from './context/AuthContext';
import {
  useProfilesQuery,
  useInfiniteProfilesQuery,
  useShortlistQuery,
  useInterestsQuery,
  useUserQuery,
  useConversationsQuery,
  usePlansQuery,
  useToggleLikeMutation,
  useSendInterestMutation,
  useSuperLikeMutation,
  useUpdateUserMutation,
  useSelectPlanMutation,
  useCancelSubscriptionMutation,
  useSendMessageMutation,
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
import ProfileDetailPage from './components/ProfileDetailPage';
import {
  MatchesPage,
  LikedPage,
  ChatPage,
  ProfilePage,
  LoggedOutPage,
} from './components/SecondaryPages';
import { LoginPage, RegisterPage } from './components/AuthPages';
import LegalPage from './components/LegalPages';
import MembershipPage from './components/MembershipPage';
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
  '/chat': 'chat',
  '/profile': 'profile',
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
  chat: '/chat',
  profile: '/profile',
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
  const [modalState, setModalState] = useState(null);
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((msg, icon = 'sparkles') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, msg, icon }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2600);
  }, []);

  const { data: profiles = [], isLoading: profilesLoading } = useProfilesQuery();
  const {
    data: infiniteProfilesData,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteProfilesQuery(20);
  const homeProfiles =
    infiniteProfilesData?.pages?.length > 0
      ? infiniteProfilesData.pages.flatMap((page) => page.profiles || [])
      : profiles;
  const { data: shortlist = [] } = useShortlistQuery();
  const { data: interests = { mutual: [], received: [], sent: [] } } =
    useInterestsQuery();
  const { data: user = null } = useUserQuery();
  const userTier = String(user?.subscriptionTier || user?.plan || 'free')
    .toLowerCase()
    .replace(/\s+plan$/, '');
  const { data: conversations = [] } = useConversationsQuery(userTier !== 'free');
  const {
    data: plans = [],
    isLoading: plansLoading,
    isError: plansError,
    refetch: refetchPlans,
  } = usePlansQuery();

  const toggleLikeMutation = useToggleLikeMutation(showToast);
  const sendInterestMutation = useSendInterestMutation(showToast);
  const superLikeMutation = useSuperLikeMutation(showToast);
  const updateUserMutation = useUpdateUserMutation(showToast);
  const selectPlanMutation = useSelectPlanMutation(showToast);
  const cancelSubscriptionMutation = useCancelSubscriptionMutation(showToast);
  const sendMessageMutation = useSendMessageMutation();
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

  const openPlanSelection = useCallback((planId, billing = 'monthly') => {
    if (selectPlanMutation.isPending) {
      showToast('A plan purchase is already in progress. Please wait.', 'info');
      return;
    }
    if (String(planId).toLowerCase() === 'free' && userTier !== 'free') {
      setModalState({ type: 'cancel-membership' });
      return;
    }
    setModalState({ type: 'plan', planId, billing });
  }, [selectPlanMutation.isPending, showToast, userTier]);

  const handleSendInterest = (profileId) => {
    const limit = userTier === 'free' ? 5 : userTier === 'silver' ? 30 : Infinity;
    if (Number.isFinite(limit)) {
      const utcDayStart = new Date();
      utcDayStart.setUTCHours(0, 0, 0, 0);
      const interestHistory = interests.history?.length
        ? interests.history
        : [...(interests.sent || []), ...(interests.mutual || [])];
      const sentToday = interestHistory.filter((item) =>
        item.direction === 'sent' && item.createdAt && new Date(item.createdAt) >= utcDayStart
      ).length;
      if (sentToday >= limit) {
        openAccessModal('dailyInterests', {
          limit,
          used: sentToday,
          requiredPlan: userTier === 'free' ? 'silver' : 'gold',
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
      openAccessModal('superLike', { requiredPlan: 'silver' });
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
      if (userTier === 'free') {
        openAccessModal('directChat', { requiredPlan: 'silver' });
        return;
      }
      setActiveChatId(id);
      if (id) markChatReadMutation.mutate(id);
      goToPage('chat');
    },
    [goToPage, markChatReadMutation, openAccessModal, userTier]
  );

  const handleLogoutClick = useCallback(async () => {
    if (isAuthenticated) {
      await logout();
      goToPage('home');
      showToast('Logged out successfully', 'log-out');
    } else {
      goToPage('login');
    }
  }, [isAuthenticated, logout, goToPage, showToast]);

  const handleAuthSuccess = useCallback(
    (result) => {
      const targetUser = result?.normalizedUser || user;
      if (isProfileComplete(targetUser)) {
        goToPage('matches');
        showToast('Welcome back to Laventra!', 'check-circle-2');
      } else {
        goToPage('register');
        showToast(
          'Mobile verified! Complete your matrimonial profile.',
          'sparkles'
        );
      }
    },
    [user, goToPage, showToast]
  );

  const profileCompleted = isProfileComplete(user);
  const isAuthScreen =
    currentPage === 'login' ||
    currentPage === 'register' ||
    currentPage === 'terms' ||
    currentPage === 'refund' ||
    currentPage === 'privacy' ||
    (isAuthenticated && !profileCompleted);

  const matchCount = interests?.mutual?.length ?? 0;
  const likedCount = shortlist.length || profiles.filter((p) => p.liked).length;
  const chatCount = Array.isArray(conversations)
    ? conversations.length
    : Object.keys(conversations).length;

  return (
    <AppErrorBoundary>
    <div className="min-h-screen min-w-0 flex overflow-x-clip">
      {isAuthenticated && !isAuthScreen && (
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
          chatCount={chatCount}
          onOpenOtpModal={() => goToPage('login')}
          onLogoutClick={handleLogoutClick}
          theme={theme}
          onToggleTheme={() =>
            setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
          }
        />
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        {!isAuthScreen &&
          (isAuthenticated ? (
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="fixed top-3 left-3 z-30 lg:hidden w-9 h-9 rounded-xl btn-secondary flex items-center justify-center"
              aria-label="Open sidebar"
            >
              <PanelLeft className="w-5 h-5" />
            </button>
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

        <Routes>
          <Route
            path="/"
            element={
              isAuthenticated && !profileCompleted ? (
                <Navigate to="/register" replace />
              ) : (
              <HomePage
                profiles={homeProfiles}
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
                theme={theme}
                onSetTheme={setTheme}
                onOpenOtpModal={() => goToPage('login')}
                onOpenDetail={openProfileDetailPage}
                onToggleLike={(id) => toggleLikeMutation.mutate(id)}
                onSuperLike={handleSuperLike}
                onSendInterest={handleSendInterest}
                onOpenChat={handleOpenChat}
                onNavigate={goToPage}
                onJump={handleJump}
                onOpenPlanModal={(planId) =>
                  openPlanSelection(planId, 'monthly')
                }
                onOpenInfoModal={(title, body) =>
                  setModalState({ type: 'info', title, body })
                }
                onShowToast={showToast}
              />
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
                <main className="flex-1 min-w-0 w-full px-4 sm:px-8 pt-16 pb-8 lg:py-8">
                  <MatchesPage
                    profiles={profiles}
                    interests={interests}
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
                <main className="flex-1 min-w-0 w-full px-4 sm:px-8 pt-16 pb-8 lg:py-8">
                  <LikedPage
                    profiles={profiles}
                    shortlist={shortlist}
                    onOpenDetail={openProfileDetailPage}
                    onToggleLike={(id) => toggleLikeMutation.mutate(id)}
                    onSendInterest={handleSendInterest}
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
                <main className="flex-1 min-w-0 w-full px-4 sm:px-8 pt-16 pb-8 lg:py-8">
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
                    onOpenDetail={openProfileDetailPage}
                    canChat={userTier !== 'free'}
                    onRequestUpgrade={() => openAccessModal('directChat', { requiredPlan: 'silver' })}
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
                <main className="flex-1 min-w-0 w-full px-4 sm:px-8 pt-16 pb-8 lg:py-8">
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
              isAuthenticated ? (
                <Navigate
                  to={profileCompleted ? '/matches' : '/register'}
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
              isAuthenticated && profileCompleted ? (
                <Navigate to="/matches" replace />
              ) : (
                <RegisterPage
                  onToast={showToast}
                  onSaveProfile={(data) => updateUserMutation.mutateAsync(data)}
                  onUploadPhoto={(file) => uploadPhotoMutation.mutateAsync(file)}
                  onRegisterComplete={() => {
                    goToPage('matches');
                    showToast(
                      'Welcome to Laventra! Profile created.',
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
              !isAuthenticated ? (
                <Navigate to="/login" replace />
              ) : (
                <MembershipPage
                  plans={plans}
                  plansLoading={plansLoading}
                  plansError={plansError}
                  onRetryPlans={refetchPlans}
                  userPlan={user?.plan || 'Free'}
                  onOpenPlanModal={openPlanSelection}
                  onCancelPlan={() => setModalState({ type: 'cancel-membership' })}
                  isCancellingPlan={cancelSubscriptionMutation.isPending}
                />
              )
            }
          />
          <Route path="/terms" element={<LegalPage type="terms" />} />
          <Route path="/refund-policy" element={<LegalPage type="refund" />} />
          <Route path="/privacy-policy" element={<LegalPage type="privacy" />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>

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
