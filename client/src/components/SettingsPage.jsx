import { useState } from 'react';
import {
  Sun,
  Moon,
  Globe,
  User,
  Crown,
  Bell,
  Shield,
  FileText,
  LogOut,
  ChevronRight,
  Settings,
  Lock,
  Ban,
  Trash2,
  Eye,
  PhoneOff,
  Image as ImageIcon,
  MessageSquarePlus,
} from 'lucide-react';
import { SubmitTestimonialModal } from './TestimonialsSection';
import { useLanguage } from '../context/LanguageContext';
import {
  useUpdateSettingsMutation,
  useBlockedProfilesQuery,
  useUnblockProfileMutation,
  useDeleteAccountMutation,
} from '../hooks/useLaventraData';
import ProfileImage from './ProfileImage';

const LANGUAGES = [
  { id: 'en', label: 'English', sub: 'Default interface' },
  { id: 'hi', label: 'हिन्दी', sub: 'Hindi interface' },
  { id: 'hg', label: 'Hinglish', sub: 'Hindi + English' },
  { id: 'pa', label: 'ਪੰਜਾਬੀ', sub: 'Punjabi interface' },
  { id: 'or', label: 'ଓଡ଼ିଆ', sub: 'Odia interface' },
  { id: 'kn', label: 'ಕನ್ನಡ', sub: 'Kannada interface' },
  { id: 'te', label: 'తెలుగు', sub: 'Telugu interface' },
  { id: 'ta', label: 'தமிழ்', sub: 'Tamil interface' },
];

const PHOTO_PRIVACY_OPTIONS = [
  { id: 'everyone', label: 'Everyone' },
  { id: 'matches_only', label: 'Matches Only' },
  { id: 'on_request', label: 'On Request' },
];

function SettingToggle({ label, description, checked, disabled, onChange, icon: Icon }) {
  return (
    <div className="flex items-center justify-between gap-4 p-3.5 rounded-2xl surface-subtle">
      <div className="flex items-center gap-3 min-w-0">
        {Icon && (
          <span
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'var(--brand-soft)', color: 'var(--brand-primary)' }}
          >
            <Icon className="w-4 h-4" />
          </span>
        )}
        <div className="min-w-0">
          <div className="text-sm font-semibold">{label}</div>
          {description && (
            <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {description}
            </div>
          )}
        </div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={Boolean(checked)}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors disabled:opacity-60 ${
          checked ? 'bg-pink-600' : 'bg-slate-400/50'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
}

export default function SettingsPage({
  theme = 'light',
  onToggleTheme,
  user,
  onNavigate,
  onLogoutClick,
  onShowToast,
  onAccountDeleted,
}) {
  const { language, setLanguage } = useLanguage();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);

  const updateSettingsMutation = useUpdateSettingsMutation(onShowToast);
  const { data: blockedProfiles = [], isLoading: blockedLoading } = useBlockedProfilesQuery();
  const unblockMutation = useUnblockProfileMutation(onShowToast);
  const deleteAccountMutation = useDeleteAccountMutation();

  const planName = user?.plan || 'Free';
  const privacy = {
    profileVisible: user?.privacy?.profileVisible ?? true,
    photoPrivacy: user?.privacy?.photoPrivacy || 'everyone',
    hidePhoneNumber: user?.privacy?.hidePhoneNumber ?? true,
  };
  const notifPrefs = {
    pushEnabled: user?.notificationPrefs?.pushEnabled ?? true,
    newInterests: user?.notificationPrefs?.newInterests ?? true,
    superLikes: user?.notificationPrefs?.superLikes ?? true,
    acceptedInterests: user?.notificationPrefs?.acceptedInterests ?? true,
    messages: user?.notificationPrefs?.messages ?? true,
    profileViews: user?.notificationPrefs?.profileViews ?? true,
    subscriptionExpiry: user?.notificationPrefs?.subscriptionExpiry ?? true,
  };

  const handleToggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    onToggleTheme?.();
    updateSettingsMutation.mutate({ themePreference: nextTheme });
  };

  const handlePrivacyChange = (patch) => {
    updateSettingsMutation.mutate({
      privacy: {
        ...privacy,
        ...patch,
      },
    });
  };

  const handleNotifChange = (key, val) => {
    updateSettingsMutation.mutate({
      notificationPrefs: {
        ...notifPrefs,
        [key]: val,
      },
    });
  };

  const handleDeleteAccount = async () => {
    try {
      await deleteAccountMutation.mutateAsync();
      setConfirmDelete(false);
      await onAccountDeleted?.();
    } catch (err) {
      onShowToast?.(err?.message || 'Unable to delete account right now.', 'alert-circle');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-up">
      {/* Header */}
      <div>
        <h1 className="md:hidden font-serif-brand text-2xl font-bold flex items-center gap-2.5">
          <span
            className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
            style={{ background: 'var(--brand-soft)', color: 'var(--brand-primary)' }}
          >
            <Settings className="w-5 h-5" />
          </span>
          <span>Settings</span>
        </h1>
        <p className="text-xs sm:text-sm mt-1 md:mt-0" style={{ color: 'var(--text-muted)' }}>
          Manage your language, privacy, notifications, and account preferences.
        </p>
      </div>

      {/* Appearance & Theme (Mobile only — Desktop navbar already has theme toggle) */}
      <section className="md:hidden surface-card rounded-3xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span
              className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
              style={{ background: 'var(--brand-soft)', color: 'var(--brand-primary)' }}
            >
              {theme === 'dark' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
            </span>
            <div>
              <h2 className="font-bold text-base">Appearance</h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Currently using {theme === 'dark' ? 'Dark' : 'Light'} mode
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleToggleTheme}
            className="px-4 py-2.5 rounded-xl btn-secondary text-xs font-bold flex items-center gap-2 shrink-0"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-4 h-4 text-amber-400" />
                <span>Switch to Light</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-pink-600" />
                <span>Switch to Dark</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* Language (Balanced 4x2 grid) */}
      <section className="surface-card rounded-3xl p-5 sm:p-6 space-y-3">
        <div className="flex items-center gap-2 text-base font-bold">
          <Globe className="w-4 h-4 text-pink-600" />
          <span>Language</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {LANGUAGES.map((item) => {
            const active = language === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setLanguage(item.id);
                  onShowToast?.(`Language changed to ${item.label}`, 'globe');
                }}
                className={`p-3.5 rounded-2xl border text-left transition ${
                  active ? 'border-pink-500 shadow-xs' : 'border-transparent surface-subtle hover:border-pink-500/30'
                }`}
                style={active ? { background: 'var(--brand-soft)' } : undefined}
              >
                <div className="font-bold text-sm truncate">{item.label}</div>
                <div className="text-[11px] mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
                  {item.sub}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Privacy & Visibility */}
      <section className="surface-card rounded-3xl p-5 sm:p-6 space-y-3.5">
        <div className="flex items-center gap-2 text-base font-bold">
          <Lock className="w-4 h-4 text-pink-600" />
          <span>Privacy &amp; Visibility</span>
        </div>

        <SettingToggle
          icon={Eye}
          label="Show my profile in Discover"
          description="Turn off to temporarily hide your profile from new searches."
          checked={privacy.profileVisible}
          disabled={updateSettingsMutation.isPending}
          onChange={(val) => handlePrivacyChange({ profileVisible: val })}
        />

        <SettingToggle
          icon={PhoneOff}
          label="Hide mobile number"
          description="Keep your contact number private until mutual connection."
          checked={privacy.hidePhoneNumber}
          disabled={updateSettingsMutation.isPending}
          onChange={(val) => handlePrivacyChange({ hidePhoneNumber: val })}
        />

        <div className="p-3.5 rounded-2xl surface-subtle space-y-2.5">
          <div className="flex items-center gap-3">
            <span
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: 'var(--brand-soft)', color: 'var(--brand-primary)' }}
            >
              <ImageIcon className="w-4 h-4" />
            </span>
            <div>
              <div className="text-sm font-semibold">Photo Visibility</div>
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Control who can view your full profile photos
              </div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {PHOTO_PRIVACY_OPTIONS.map((opt) => {
              const active = privacy.photoPrivacy === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={updateSettingsMutation.isPending}
                  onClick={() => handlePrivacyChange({ photoPrivacy: opt.id })}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold transition ${
                    active ? 'btn-primary shadow-xs' : 'btn-secondary'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Notification Preferences */}
      <section className="surface-card rounded-3xl p-5 sm:p-6 space-y-3">
        <div className="flex items-center gap-2 text-base font-bold">
          <Bell className="w-4 h-4 text-pink-600" />
          <span>Notification Preferences</span>
        </div>

        <div className="grid sm:grid-cols-2 gap-2.5">
          <SettingToggle
            label="Push Notifications"
            description="Master toggle for web & mobile push alerts"
            checked={notifPrefs.pushEnabled}
            disabled={updateSettingsMutation.isPending}
            onChange={(val) => handleNotifChange('pushEnabled', val)}
          />
          <SettingToggle
            label="Super Likes"
            description="Alerts when someone sends you a Super Like"
            checked={notifPrefs.superLikes}
            disabled={updateSettingsMutation.isPending}
            onChange={(val) => handleNotifChange('superLikes', val)}
          />
          <SettingToggle
            label="New Interests"
            description="When someone sends you an interest"
            checked={notifPrefs.newInterests}
            disabled={updateSettingsMutation.isPending}
            onChange={(val) => handleNotifChange('newInterests', val)}
          />
          <SettingToggle
            label="Accepted Interests"
            description="When your interest is accepted"
            checked={notifPrefs.acceptedInterests}
            disabled={updateSettingsMutation.isPending}
            onChange={(val) => handleNotifChange('acceptedInterests', val)}
          />
          <SettingToggle
            label="Chat Messages"
            description="Alerts for new chat replies"
            checked={notifPrefs.messages}
            disabled={updateSettingsMutation.isPending}
            onChange={(val) => handleNotifChange('messages', val)}
          />
          <SettingToggle
            label="Profile Views"
            description="Alerts when members view your profile"
            checked={notifPrefs.profileViews}
            disabled={updateSettingsMutation.isPending}
            onChange={(val) => handleNotifChange('profileViews', val)}
          />
          <SettingToggle
            label="Subscription Expiry Reminders"
            description="3-day advance renewal reminders"
            checked={notifPrefs.subscriptionExpiry}
            disabled={updateSettingsMutation.isPending}
            onChange={(val) => handleNotifChange('subscriptionExpiry', val)}
          />
        </div>
      </section>

      {/* Blocked Profiles */}
      <section className="surface-card rounded-3xl p-5 sm:p-6 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-base font-bold">
            <Ban className="w-4 h-4 text-rose-500" />
            <span>Blocked Profiles</span>
          </div>
          <span className="text-xs px-2.5 py-0.5 rounded-full surface-subtle font-semibold">
            {blockedProfiles.length}
          </span>
        </div>

        {blockedLoading ? (
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Loading blocked profiles...
          </p>
        ) : blockedProfiles.length === 0 ? (
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            No blocked profiles. Members you block will appear here so you can unblock them anytime.
          </p>
        ) : (
          <div className="space-y-2">
            {blockedProfiles.map((bp) => (
              <div
                key={bp.id}
                className="p-3 rounded-2xl surface-subtle flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <ProfileImage
                    src={bp.photo}
                    alt={bp.name}
                    className="w-10 h-10 rounded-full object-cover object-top shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate">{bp.name}</div>
                    <div className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                      {[bp.profession, bp.city].filter(Boolean).join(' · ') || 'Member'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={unblockMutation.isPending}
                  onClick={() => unblockMutation.mutate(bp.id)}
                  className="px-3 py-1.5 rounded-xl btn-secondary text-xs font-semibold shrink-0"
                >
                  Unblock
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Account & Shortcuts + Policies */}
      <div className="grid md:grid-cols-2 gap-6">
        <section className="surface-card rounded-3xl p-5 sm:p-6 space-y-2">
          <h2 className="font-bold text-base mb-3">Account &amp; Membership</h2>

          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="w-full p-3.5 rounded-2xl surface-subtle hover:border-pink-500/40 border border-transparent flex items-center justify-between transition"
          >
            <span className="flex items-center gap-3">
              <User className="w-4 h-4 text-pink-600" />
              <span className="text-sm font-semibold">Edit Profile &amp; Verification</span>
            </span>
            <ChevronRight className="w-4 h-4 opacity-50" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('membership')}
            className="w-full p-3.5 rounded-2xl surface-subtle hover:border-pink-500/40 border border-transparent flex items-center justify-between transition"
          >
            <span className="flex items-center gap-3">
              <Crown className="w-4 h-4 text-amber-500" />
              <span className="text-sm font-semibold">Membership &amp; Plans</span>
              <span className="text-[11px] px-2 py-0.5 rounded-full font-bold bg-pink-600 text-white">
                {planName}
              </span>
            </span>
            <ChevronRight className="w-4 h-4 opacity-50" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('notifications')}
            className="w-full p-3.5 rounded-2xl surface-subtle hover:border-pink-500/40 border border-transparent flex items-center justify-between transition"
          >
            <span className="flex items-center gap-3">
              <Bell className="w-4 h-4 text-pink-600" />
              <span className="text-sm font-semibold">Notifications</span>
            </span>
            <ChevronRight className="w-4 h-4 opacity-50" />
          </button>
        </section>

        <section className="surface-card rounded-3xl p-5 sm:p-6 space-y-2">
          <h2 className="font-bold text-base mb-3">Privacy &amp; Policies</h2>

          <button
            type="button"
            onClick={() => onNavigate('privacy')}
            className="w-full p-3.5 rounded-2xl surface-subtle hover:border-pink-500/40 border border-transparent flex items-center justify-between transition"
          >
            <span className="flex items-center gap-3">
              <Shield className="w-4 h-4 text-emerald-500" />
              <span className="text-sm font-semibold">Privacy Policy</span>
            </span>
            <ChevronRight className="w-4 h-4 opacity-50" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('terms')}
            className="w-full p-3.5 rounded-2xl surface-subtle hover:border-pink-500/40 border border-transparent flex items-center justify-between transition"
          >
            <span className="flex items-center gap-3">
              <FileText className="w-4 h-4 text-pink-600" />
              <span className="text-sm font-semibold">Terms of Service</span>
            </span>
            <ChevronRight className="w-4 h-4 opacity-50" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('refund')}
            className="w-full p-3.5 rounded-2xl surface-subtle hover:border-pink-500/40 border border-transparent flex items-center justify-between transition"
          >
            <span className="flex items-center gap-3">
              <FileText className="w-4 h-4 text-pink-600" />
              <span className="text-sm font-semibold">Refund Policy</span>
            </span>
            <ChevronRight className="w-4 h-4 opacity-50" />
          </button>
        </section>
      </div>

      {/* Session & Account Actions */}
      <section className="surface-card rounded-3xl p-5 sm:p-6 space-y-3">
        <div className="grid sm:grid-cols-2 lg:grid-cols-1 gap-3">
          <button
            type="button"
            onClick={onLogoutClick}
            className="lg:hidden w-full py-3 rounded-2xl flex items-center justify-center gap-2 text-sm font-bold text-rose-500 bg-rose-500/12 hover:bg-rose-500/20 border border-rose-500/25 transition"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmDelete((prev) => !prev)}
            className="w-full py-3 rounded-2xl flex items-center justify-center gap-2 text-sm font-bold btn-secondary text-rose-500"
          >
            <Trash2 className="w-4 h-4" />
            <span>Delete Account</span>
          </button>
        </div>

        {confirmDelete && (
          <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs leading-relaxed">
              <div className="font-bold text-rose-500">
                Permanently delete your account?
              </div>
              <div style={{ color: 'var(--text-muted)' }}>
                This removes your profile, matches, interests, and chat history permanently.
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-3.5 py-2 rounded-xl btn-secondary text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteAccountMutation.isPending}
                onClick={handleDeleteAccount}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-60 transition"
              >
                {deleteAccountMutation.isPending ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        )}
      </section>
      {/* Share Experience / Review */}
      <section className="surface-card rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-base font-bold">
            <MessageSquarePlus className="w-4 h-4 text-pink-600" />
            <span>Share Your Experience</span>
          </div>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Leave a review about your journey on Laventra. Approved reviews are featured on our homepage.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setReviewOpen(true)}
          className="px-4 py-2.5 rounded-xl btn-primary text-xs font-bold shrink-0 self-start sm:self-auto"
        >
          Write a Review
        </button>
      </section>

      <SubmitTestimonialModal
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
        defaultName={user?.name || user?.fullName || ''}
      />
    </div>
  );
}
