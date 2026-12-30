import { Link, useLocation } from 'react-router-dom';
import { PanelLeft, Moon, Sun, Languages } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import LaventraLogoMark from './LaventraLogoMark';

const PAGE_TITLES = {
  home: 'thelaventra',
  detail: 'Profile Details',
  matches: 'Matches',
  liked: 'Liked Profiles',
  chat: 'thelaventra Chat',
  profile: 'My Profile',
  biodata: 'Biodata Maker',
  loggedout: 'Logged Out',
};

export default function Header({
  currentPage,
  isAuthenticated,
  theme,
  onToggleTheme,
  onOpenSidebar,
  onJump,
  onNavigate,
}) {
  const { language, setLanguage, t } = useLanguage();
  const { pathname } = useLocation();

  return (
    <header className="sticky top-0 z-30 surface-card border-x-0 border-t-0 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          {isAuthenticated && (
            <button
              type="button"
              onClick={onOpenSidebar}
              className="lg:hidden w-9 h-9 rounded-xl btn-secondary flex items-center justify-center"
              aria-label="Open sidebar"
            >
              <PanelLeft className="w-5 h-5" />
            </button>
          )}

          <button
            type="button"
            onClick={() => onNavigate('home')}
            className={`flex items-center gap-2 text-left ${isAuthenticated ? 'lg:hidden' : ''
              }`}
          >
            <LaventraLogoMark className="w-8 h-8 shrink-0" />
            <span className="font-serif-brand text-base sm:text-lg font-bold truncate">
              {PAGE_TITLES[currentPage] || 'thelaventra'}
            </span>
          </button>

          {/* Desktop Member Quick Links (shown when logged in) */}
          {isAuthenticated && (
            <nav
              className="hidden lg:flex items-center gap-5 text-sm font-medium ml-2"
              aria-label="Member navigation"
            >
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className={`hover:text-pink-600 transition ${currentPage === 'home' ? 'text-pink-600 font-semibold' : ''
                  }`}
              >
                {t('home')}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('matches')}
                className={`hover:text-pink-600 transition ${currentPage === 'matches' ? 'text-pink-600 font-semibold' : ''
                  }`}
              >
                {t('matches')}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('liked')}
                className={`hover:text-pink-600 transition ${currentPage === 'liked' ? 'text-pink-600 font-semibold' : ''
                  }`}
              >
                {t('liked')}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('chat')}
                className={`hover:text-pink-600 transition ${currentPage === 'chat' ? 'text-pink-600 font-semibold' : ''
                  }`}
              >
                {t('chat')}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('biodata')}
                className={`hover:text-pink-600 transition ${currentPage === 'biodata' ? 'text-pink-600 font-semibold' : ''
                  }`}
              >
                Biodata
              </button>
              <button
                type="button"
                onClick={() => onJump('#membership')}
                className="hover:text-pink-600 transition"
              >
                {t('membership')}
              </button>
            </nav>
          )}
        </div>

        {/* Centered Public Pre-Login Navigation */}
        {!isAuthenticated && (
          <nav
            className="hidden lg:flex items-center gap-6 mx-auto text-sm font-medium"
            aria-label="Primary navigation"
          >
            {[
              { to: '/about-us', label: 'About' },
              { to: '/dating', label: 'Dating' },
              { to: '/matrimony', label: 'Matrimony' },
              { to: '/marriage-biodata', label: 'Biodata' },
              { to: '/membership', label: 'Pricing' },
              { to: '/safety-guidelines', label: 'Safety' },
              { to: '/faq', label: 'FAQ' },
              { to: '/blog', label: 'Blog' },
            ].map((item) => {
              const active =
                pathname === item.to || pathname.startsWith(`${item.to}/`);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`transition outline-none focus:outline-none ${
                    active
                      ? 'text-pink-500 font-semibold'
                      : 'opacity-85 hover:opacity-100 hover:text-pink-500'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        )}

        {/* Right Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div className="hidden sm:flex items-center gap-1 px-2.5 py-1.5 rounded-xl btn-secondary text-xs font-semibold">
            <Languages className="w-3.5 h-3.5 opacity-75" />
            <select
              aria-label={t('language')}
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="bg-transparent focus:outline-none cursor-pointer"
            >
              <option value="en" className="text-black">EN</option>
              <option value="hi" className="text-black">हिन्दी</option>
              <option value="hg" className="text-black">Hinglish</option>
              <option value="pa" className="text-black">ਪੰਜਾਬੀ</option>
              <option value="or" className="text-black">ଓଡ଼ିଆ</option>
              <option value="kn" className="text-black">ಕನ್ನಡ</option>
              <option value="te" className="text-black">తెలుగు</option>
              <option value="ta" className="text-black">தமிழ்</option>
            </select>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            title="Toggle Dark/Light Mode"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl btn-secondary flex items-center justify-center shrink-0"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>
          {!isAuthenticated ? (
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl btn-secondary text-xs sm:text-sm font-semibold whitespace-nowrap"
              >
                {t('login')}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl btn-primary text-xs sm:text-sm font-semibold whitespace-nowrap"
              >
                {t('shuruKarein')}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="px-4 py-2 rounded-xl btn-primary text-xs sm:text-sm font-semibold"
            >
              {t('profile')}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
