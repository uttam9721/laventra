import {
  Sun,
  Moon,
  Globe,
  Type,
  User,
  Crown,
  Bell,
  Shield,
  FileText,
  LogOut,
  ChevronRight,
  Settings,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useFontFamily } from '../context/FontContext';

const LANGUAGES = [
  { id: 'en', label: 'English', sub: 'Default interface' },
  { id: 'hi', label: 'हिन्दी', sub: 'Hindi interface' },
  { id: 'hg', label: 'Hinglish', sub: 'Conversational Hindi + English' },
  { id: 'pa', label: 'ਪੰਜਾਬੀ', sub: 'Punjabi interface' },
  { id: 'or', label: 'ଓଡ଼ିଆ', sub: 'Odia interface' },
  { id: 'kn', label: 'ಕನ್ನಡ', sub: 'Kannada interface' },
  { id: 'te', label: 'తెలుగు', sub: 'Telugu interface' },
  { id: 'ta', label: 'தமிழ்', sub: 'Tamil interface' },
];

const FONTS = [
  { id: 'classic', label: 'Classic', sub: 'Editorial serif & clean sans' },
  { id: 'modern', label: 'Modern', sub: 'Crisp contemporary sans' },
  { id: 'editorial', label: 'Editorial', sub: 'Refined literary typography' },
];

export default function SettingsPage({
  theme = 'light',
  onToggleTheme,
  user,
  onNavigate,
  onLogoutClick,
}) {
  const { language, setLanguage } = useLanguage();
  const { fontFamily, setFontFamily } = useFontFamily();

  const planName = user?.plan || 'Free';

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-brand text-2xl sm:text-3xl font-bold flex items-center gap-2.5">
            <span
              className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
              style={{ background: 'var(--brand-soft)', color: 'var(--brand-primary)' }}
            >
              <Settings className="w-5 h-5" />
            </span>
            <span>Settings</span>
          </h1>
          <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
            Manage your appearance, language, account, and privacy preferences.
          </p>
        </div>
      </div>

      {/* Appearance & Theme */}
      <section className="surface-card rounded-3xl p-5 sm:p-6 space-y-5">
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
                Switch between Light and Dark theme
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="px-4 py-2 rounded-xl btn-secondary text-xs font-bold flex items-center gap-2"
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

        <div className="border-t pt-5 space-y-3" style={{ borderColor: 'var(--border-soft)' }}>
          <div className="flex items-center gap-2 text-sm font-bold">
            <Type className="w-4 h-4 text-pink-600" />
            <span>Typography Style</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {FONTS.map((f) => {
              const active = fontFamily === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFontFamily(f.id)}
                  className={`p-3.5 rounded-2xl border text-left transition ${
                    active ? 'border-pink-500 shadow-xs' : 'border-transparent surface-subtle hover:border-pink-500/30'
                  }`}
                  style={active ? { background: 'var(--brand-soft)' } : undefined}
                >
                  <div className="font-bold text-sm">{f.label}</div>
                  <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {f.sub}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Language */}
      <section className="surface-card rounded-3xl p-5 sm:p-6 space-y-3">
        <div className="flex items-center gap-2 text-base font-bold">
          <Globe className="w-4 h-4 text-pink-600" />
          <span>Language</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {LANGUAGES.map((item) => {
            const active = language === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setLanguage(item.id)}
                className={`p-3.5 rounded-2xl border text-left transition ${
                  active ? 'border-pink-500 shadow-xs' : 'border-transparent surface-subtle hover:border-pink-500/30'
                }`}
                style={active ? { background: 'var(--brand-soft)' } : undefined}
              >
                <div className="font-bold text-sm">{item.label}</div>
                <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {item.sub}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Account & Shortcuts */}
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

      {/* Privacy & Legal */}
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

      {/* Logout */}
      <div className="surface-card rounded-3xl p-5 sm:p-6">
        <button
          type="button"
          onClick={onLogoutClick}
          className="w-full py-3 rounded-2xl flex items-center justify-center gap-2 text-sm font-bold text-rose-600 bg-rose-500/10 hover:bg-rose-500/20 transition"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
}
