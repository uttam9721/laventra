import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { subscriptionsApi } from '../api';
import HomePage from '../components/HomePage';
import { BlogArticlePage, SeoTopicPage } from '../components/SeoLandingPages';

const ProfileDetailPage = lazy(() => import('../components/ProfileDetailPage'));
const MatchesPage = lazy(() =>
  import('../components/SecondaryPages').then((m) => ({ default: m.MatchesPage })),
);
const LikedPage = lazy(() =>
  import('../components/SecondaryPages').then((m) => ({ default: m.LikedPage })),
);
const ChatPage = lazy(() =>
  import('../components/SecondaryPages').then((m) => ({ default: m.ChatPage })),
);
const ProfilePage = lazy(() =>
  import('../components/SecondaryPages').then((m) => ({ default: m.ProfilePage })),
);
const NotificationsPage = lazy(() =>
  import('../components/SecondaryPages').then((m) => ({ default: m.NotificationsPage })),
);
const LoggedOutPage = lazy(() =>
  import('../components/SecondaryPages').then((m) => ({ default: m.LoggedOutPage })),
);
const LoginPage = lazy(() =>
  import('../components/AuthPages').then((m) => ({ default: m.LoginPage })),
);
const RegisterPage = lazy(() =>
  import('../components/AuthPages').then((m) => ({ default: m.RegisterPage })),
);
const LegalPage = lazy(() => import('../components/LegalPages'));
const SettingsPage = lazy(() => import('../components/SettingsPage'));

const AboutPage = lazy(() => import('../pages/AboutPage'));
const DatingPage = lazy(() => import('../pages/DatingPage'));
const BioCardPage = lazy(() => import('../pages/BioCardPage'));
const PricingPage = lazy(() => import('../pages/PricingPage'));
const SafetyPage = lazy(() => import('../pages/SafetyPage'));
const FaqPage = lazy(() => import('../pages/FaqPage'));
const BlogPage = lazy(() => import('../pages/BlogPage'));

export default function AppRoutes({
  isAuthenticated,
  isUserHydrating,
  shouldRedirectToRegister,
  profileCompleted,
  userHydrationLoader,
  user,
  userTier,
  theme,
  setTheme,
  previousPage,
  navbarSearch,
  setNavbarSearch,
  unreadNotifCount,
  visibleNotifications,
  profiles,
  homeProfiles,
  profilesLoading,
  infiniteProfilesLoading,
  hasNextPage,
  isFetchingNextPage,
  fetchNextPage,
  likedCount,
  shortlist,
  whoLikedMe,
  interests,
  conversations,
  activeChatId,
  setActiveChatId,
  plans,
  plansLoading,
  plansError,
  refetchPlans,
  queryClient,
  goToPage,
  openProfileDetailPage,
  handleJump,
  handleOpenChat,
  handleLogoutClick,
  handleAuthSuccess,
  handleSendInterest,
  handleSuperLike,
  handleAccessError,
  handleMarkAllNotifsRead,
  openAccessModal,
  openPlanSelection,
  setModalState,
  showToast,
  logout,
  toggleLikeMutation,
  respondInterestMutation,
  skipProfileMutation,
  resetSkipsMutation,
  markChatReadMutation,
  sendMessageMutation,
  editMessageMutation,
  deleteMessageMutation,
  clearThreadMutation,
  updateUserMutation,
  uploadPhotoMutation,
  verifyProfileMutation,
  cancelSubscriptionMutation,
}) {
  const handleActivateBoost = async () => {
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
  };

  const membershipElement = (
    <PricingPage
      plans={plans}
      plansLoading={plansLoading}
      plansError={plansError}
      onRetryPlans={refetchPlans}
      userPlan={user?.plan || 'Free'}
      subscription={user?.subscription}
      onOpenPlanModal={isAuthenticated ? openPlanSelection : () => goToPage('login')}
      onCancelPlan={() => setModalState({ type: 'cancel-membership' })}
      onActivateBoost={handleActivateBoost}
      isCancellingPlan={cancelSubscriptionMutation.isPending}
    />
  );

  return (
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
              <Navigate to={profileCompleted ? '/' : '/register'} replace />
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
                  showToast('Welcome to thelaventra! Profile created.', 'check-circle-2');
                }}
                onGoLogin={() => goToPage('login')}
                onBackHome={() => goToPage('home')}
                onLogout={handleLogoutClick}
              />
            )
          }
        />
        <Route path="/membership" element={membershipElement} />
        <Route path="/membership-plans" element={membershipElement} />
        <Route
          path="/marriage-biodata"
          element={
            <BioCardPage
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
        <Route path="/about-us" element={<AboutPage />} />
        <Route path="/faq" element={<FaqPage />} />
        <Route path="/dating" element={<DatingPage isAuthenticated={isAuthenticated} />} />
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
        <Route path="/safety-guidelines" element={<SafetyPage />} />
        <Route path="/contact-us" element={<SeoTopicPage path="/contact-us" isAuthenticated={isAuthenticated} />} />
        <Route path="/blog" element={<BlogPage />} />
        <Route path="/blog/:slug" element={<BlogArticlePage />} />
        <Route path="/terms" element={<LegalPage type="terms" />} />
        <Route path="/refund-policy" element={<LegalPage type="refund" />} />
        <Route path="/privacy-policy" element={<LegalPage type="privacy" />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
