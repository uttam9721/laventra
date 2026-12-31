import { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { matchesApi } from '../api';
import AdvancedFilterModal, { DEFAULT_ADVANCED_FILTERS } from './AdvancedFilterModal';
import BoostAndNearbyBar from './BoostAndNearbyBar';

function normalizeSearchCandidate(c) {
  const photos = Array.isArray(c.photos) ? c.photos : c.photo ? [c.photo] : [];
  return {
    ...c,
    id: String(c.id || c._id || ''),
    photos,
    photo: photos[0] || '',
    liked: Boolean(c.liked || c.isShortlisted),
  };
}
import {
  Sparkles,
  ArrowRight,
  Search,
  ShieldCheck,
  Users,
  Lock,
  BadgeCheck,
  Heart,
  Send,
  Check,
  MessageCircle,
  ChevronDown,
  RotateCcw,
  X,
  Info,
  SlidersHorizontal,
  Bell,
  Home,
  User,
} from 'lucide-react';
import {
  IMG_GREEN,
  IMG_PINK,
  IMG_HERO_COUPLE,
  FAQS,
} from '../data/laventraData';
import { useLanguage } from '../context/LanguageContext';
import ProfileImage from './ProfileImage';
import LaventraLogoMark from './LaventraLogoMark';
// import heroCoupleBanner from '../assets/images/hero-couple-banner.jpg'; // kept for old hero reference
import welcomeCoupleImg from '../assets/images/welcome-couple.jpg';

const COMMUNITIES = ['All', 'Hindu', 'Sikh', 'Muslim'];
const FILTERS_SESSION_KEY = 'laventra_active_filters_v1';

function readSavedFilters() {
  try {
    const raw = sessionStorage.getItem(FILTERS_SESSION_KEY);
    if (!raw) return null;
    return { ...DEFAULT_ADVANCED_FILTERS, ...JSON.parse(raw) };
  } catch {
    return null;
  }
}

function hasActiveAdvancedFilters(f) {
  if (!f) return false;
  if (f.gender || f.city || f.state || (f.country && f.country !== 'India')) return true;
  if (f.ageMin !== DEFAULT_ADVANCED_FILTERS.ageMin || f.ageMax !== DEFAULT_ADVANCED_FILTERS.ageMax) return true;
  if (f.heightMinInches !== DEFAULT_ADVANCED_FILTERS.heightMinInches || f.heightMaxInches !== DEFAULT_ADVANCED_FILTERS.heightMaxInches) return true;
  if (f.education || f.profession || f.relationshipGoal || f.maritalStatus) return true;
  if (f.languages?.length || f.interests?.length) return true;
  if (f.hasPhoto || f.recentlyActive || f.verifiedOnly || f.recentlyJoined || f.mostActive || f.likedMeOnly || f.mutualInterestsOnly) return true;
  if (f.incomeMinLpa || f.incomeMaxLpa || f.religion || f.diet || f.smoking || f.drinking || f.distanceKm) return true;
  if (Number(f.minCompatibility || 0) > 0 || (f.sortBy && f.sortBy !== 'recommended')) return true;
  return false;
}

function buildFilterChips(f) {
  if (!f) return [];
  const chips = [];
  if (f.gender) chips.push({ key: 'gender', label: `Gender: ${f.gender}` });
  if (f.ageMin !== DEFAULT_ADVANCED_FILTERS.ageMin || f.ageMax !== DEFAULT_ADVANCED_FILTERS.ageMax) {
    chips.push({ key: 'age', label: `Age: ${f.ageMin}–${f.ageMax}` });
  }
  if (f.city) chips.push({ key: 'city', label: `City: ${f.city}` });
  if (f.state) chips.push({ key: 'state', label: `State: ${f.state}` });
  if (f.distanceKm) chips.push({ key: 'distanceKm', label: `Within ${f.distanceKm} km` });
  if (f.heightMinInches !== DEFAULT_ADVANCED_FILTERS.heightMinInches || f.heightMaxInches !== DEFAULT_ADVANCED_FILTERS.heightMaxInches) {
    chips.push({ key: 'height', label: `Height filtered` });
  }
  if (f.education) chips.push({ key: 'education', label: f.education });
  if (f.profession) chips.push({ key: 'profession', label: f.profession });
  if (f.relationshipGoal) chips.push({ key: 'relationshipGoal', label: f.relationshipGoal });
  if (f.maritalStatus) chips.push({ key: 'maritalStatus', label: f.maritalStatus });
  if (f.religion) chips.push({ key: 'religion', label: f.religion });
  if (f.diet) chips.push({ key: 'diet', label: f.diet });
  if (f.smoking) chips.push({ key: 'smoking', label: `Smoking: ${f.smoking}` });
  if (f.drinking) chips.push({ key: 'drinking', label: `Drinking: ${f.drinking}` });
  if (f.incomeMinLpa || f.incomeMaxLpa) chips.push({ key: 'income', label: `Income: ${f.incomeMinLpa || 0}–${f.incomeMaxLpa || '∞'} LPA` });
  if (f.languages?.length) chips.push({ key: 'languages', label: `Languages (${f.languages.length})` });
  if (f.interests?.length) chips.push({ key: 'interests', label: `Interests (${f.interests.length})` });
  if (f.hasPhoto) chips.push({ key: 'hasPhoto', label: 'Has photo' });
  if (f.recentlyActive) chips.push({ key: 'recentlyActive', label: 'Recently active' });
  if (f.verifiedOnly) chips.push({ key: 'verifiedOnly', label: 'Verified only' });
  if (f.recentlyJoined) chips.push({ key: 'recentlyJoined', label: 'Recently joined' });
  if (f.likedMeOnly) chips.push({ key: 'likedMeOnly', label: 'Liked me' });
  if (f.mutualInterestsOnly) chips.push({ key: 'mutualInterestsOnly', label: 'Mutual interests' });
  if (Number(f.minCompatibility || 0) > 0) chips.push({ key: 'minCompatibility', label: `${f.minCompatibility}%+ match` });
  if (f.sortBy && f.sortBy !== 'recommended') chips.push({ key: 'sortBy', label: `Sort: ${f.sortBy}` });
  return chips;
}

export default function HomePage({
  profiles,
  profilesLoading = false,
  likedCount,
  hasMoreProfiles = false,
  isFetchingMore = false,
  onLoadMoreProfiles,
  interests = { mutual: [], sent: [], received: [] },
  plans = [],
  plansLoading = false,
  plansError = false,
  onRetryPlans,
  isAuthenticated,
  userPlan,
  userTier = 'free',
  onOpenUpgradeModal,
  theme,
  onSetTheme,
  onOpenOtpModal,
  onOpenDetail,
  onToggleLike,
  onSuperLike,
  onSendInterest,
  onSkipProfile,
  onResetSkips,
  onOpenChat,
  onNavigate,
  // onJump,
  onOpenPlanModal,
  onOpenInfoModal,
  onShowToast,
  user,
  searchQuery = '',
  unreadNotifCount = 0,
  onOpenNotifications,
}) {
  const { t } = useLanguage();
  /* Old hero state commented out
  const [heroReligion, setHeroReligion] = useState('All');
  const [heroCity, setHeroCity] = useState('');
  const [heroBgImage, setHeroBgImage] = useState(heroCoupleBanner);

  useEffect(() => {
    let active = true;
    apiRequest('/content/public', { auth: false })
      .then((res) => {
        if (!active) return;
        const items = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
        const heroItem = items.find(
          (c) =>
            c?.id === 'c-1' ||
            String(c?.item || '').toLowerCase().includes('homepage hero'),
        );
        if (heroItem?.imageUrl) {
          setHeroBgImage(heroItem.imageUrl);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  */
  const [community, setCommunity] = useState('All');
  const [search, setSearch] = useState('');
  const [activeShowcase, setActiveShowcase] = useState('discover');
  const [billing, setBilling] = useState('monthly');
  const [showCompare, setShowCompare] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);
  const [appLinkPhone, setAppLinkPhone] = useState('');
  const [visibleCount, setVisibleCount] = useState(20);
  const loadMoreRef = useRef(null);
  const [mobileDragX, setMobileDragX] = useState(0);
  const [mobileDragging, setMobileDragging] = useState(false);
  const [advancedFiltersOpen, setAdvancedFiltersOpen] = useState(false);
  const [appliedFilters, setAppliedFilters] = useState(() => readSavedFilters() || { ...DEFAULT_ADVANCED_FILTERS });
  const [serverSearchState, setServerSearchState] = useState({
    active: false,
    loading: false,
    error: '',
    items: [],
    total: 0,
    page: 1,
    totalPages: 1,
  });
  const mobileDragRef = useRef(null);
  const memberName = user?.name || user?.fullName || '';
  const normalizedUserPlan = String(userPlan || 'Free').toLowerCase().replace(/\s+plan$/, '');
  const hasPaidPlan = isAuthenticated && normalizedUserPlan !== 'free';
  const firstName = memberName.trim().split(/\s+/)[0] || '';
  // const profileFields = [user?.city, user?.profession, user?.education, user?.religion, user?.dob, user?.about, user?.photos?.length];
  // const profileProgress = Math.round((profileFields.filter(Boolean).length / profileFields.length) * 100);

  /* Old hero search handler commented out
  const handleHeroSearch = (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      onOpenOtpModal();
      return;
    }
    setCommunity(heroReligion);
    setSearch(heroCity);
    onJump('#matches');
  };
  */

  const sentProfileIds = new Set(
    [...(interests?.sent || []), ...(interests?.mutual || [])].map((item) =>
      String(item.profileId || item.id || item._id || '')
    )
  );
  const q = (searchQuery || search).trim().toLowerCase();
  const userCityLower = String(user?.city || '').trim().toLowerCase();
  const userStateLower = String(user?.state || '').trim().toLowerCase();

  const runServerSearch = useCallback(
    async (filtersObj, queryText = '', pageNum = 1, append = false) => {
      const filtersActive = hasActiveAdvancedFilters(filtersObj) || Boolean(queryText.trim());
      if (!filtersActive) {
        setServerSearchState({ active: false, loading: false, error: '', items: [], total: 0, page: 1, totalPages: 1 });
        return;
      }

      const params = {
        page: pageNum,
        limit: 20,
        ...(queryText.trim() ? { query: queryText.trim() } : {}),
        ...(filtersObj.gender ? { gender: filtersObj.gender } : {}),
        ...(filtersObj.ageMin !== DEFAULT_ADVANCED_FILTERS.ageMin ? { ageMin: filtersObj.ageMin } : {}),
        ...(filtersObj.ageMax !== DEFAULT_ADVANCED_FILTERS.ageMax ? { ageMax: filtersObj.ageMax } : {}),
        ...(filtersObj.city ? { city: filtersObj.city } : {}),
        ...(filtersObj.state ? { state: filtersObj.state } : {}),
        ...(filtersObj.country && filtersObj.country !== 'India' ? { country: filtersObj.country } : {}),
        ...(filtersObj.heightMinInches !== DEFAULT_ADVANCED_FILTERS.heightMinInches ? { heightMinInches: filtersObj.heightMinInches } : {}),
        ...(filtersObj.heightMaxInches !== DEFAULT_ADVANCED_FILTERS.heightMaxInches ? { heightMaxInches: filtersObj.heightMaxInches } : {}),
        ...(filtersObj.education ? { education: filtersObj.education } : {}),
        ...(filtersObj.profession ? { profession: filtersObj.profession } : {}),
        ...(filtersObj.relationshipGoal ? { relationshipGoal: filtersObj.relationshipGoal } : {}),
        ...(filtersObj.maritalStatus ? { maritalStatus: filtersObj.maritalStatus } : {}),
        ...(filtersObj.languages?.length ? { languages: filtersObj.languages.join(',') } : {}),
        ...(filtersObj.hasPhoto ? { hasPhoto: 'true' } : {}),
        ...(filtersObj.recentlyActive ? { recentlyActive: 'true' } : {}),
        ...(filtersObj.incomeMinLpa ? { incomeMinLpa: filtersObj.incomeMinLpa } : {}),
        ...(filtersObj.incomeMaxLpa ? { incomeMaxLpa: filtersObj.incomeMaxLpa } : {}),
        ...(filtersObj.religion ? { religion: filtersObj.religion } : {}),
        ...(filtersObj.diet ? { diet: filtersObj.diet } : {}),
        ...(filtersObj.smoking ? { smoking: filtersObj.smoking } : {}),
        ...(filtersObj.drinking ? { drinking: filtersObj.drinking } : {}),
        ...(filtersObj.verifiedOnly ? { verifiedOnly: 'true' } : {}),
        ...(filtersObj.distanceKm ? { distanceKm: filtersObj.distanceKm } : {}),
        ...(filtersObj.interests?.length ? { interests: filtersObj.interests.join(',') } : {}),
        ...(filtersObj.recentlyJoined ? { recentlyJoined: 'true' } : {}),
        ...(filtersObj.mostActive ? { mostActive: 'true' } : {}),
        ...(filtersObj.likedMeOnly ? { likedMeOnly: 'true' } : {}),
        ...(filtersObj.mutualInterestsOnly ? { mutualInterestsOnly: 'true' } : {}),
        ...(Number(filtersObj.minCompatibility || 0) > 0 ? { minCompatibility: filtersObj.minCompatibility } : {}),
        ...(filtersObj.sortBy && filtersObj.sortBy !== 'recommended' ? { sortBy: filtersObj.sortBy } : {}),
      };

      setServerSearchState((prev) => ({ ...prev, active: true, loading: true, error: '' }));
      try {
        const res = await matchesApi.search(params);
        const rows = Array.isArray(res?.data) ? res.data : [];
        const normalized = rows.map(normalizeSearchCandidate);
        const pagination = res?.pagination || {};
        setServerSearchState((prev) => ({
          active: true,
          loading: false,
          error: '',
          items: append ? [...prev.items, ...normalized] : normalized,
          total: Number(pagination.total ?? normalized.length),
          page: Number(pagination.page ?? pageNum),
          totalPages: Number(pagination.totalPages ?? 1),
        }));
      } catch (err) {
        if (err?.code === 'PLAN_UPGRADE_REQUIRED') {
          onOpenUpgradeModal?.('advancedFilters', err.details || {});
        }
        setServerSearchState((prev) => ({
          ...prev,
          active: true,
          loading: false,
          error: err?.message || 'Could not load matching profiles.',
        }));
      }
    },
    [onOpenUpgradeModal],
  );

  useEffect(() => {
    if (!isAuthenticated) return;
    try {
      sessionStorage.setItem(FILTERS_SESSION_KEY, JSON.stringify(appliedFilters));
    } catch {
      // ignore
    }
    const timer = setTimeout(() => {
      runServerSearch(appliedFilters, searchQuery || search, 1, false);
    }, 220);
    return () => clearTimeout(timer);
  }, [isAuthenticated, appliedFilters, searchQuery, search, runServerSearch]);

  const activeFilterChips = buildFilterChips(appliedFilters);
  const removeFilterChip = (chipKey) => {
    setAppliedFilters((prev) => {
      const next = { ...prev };
      if (chipKey === 'age') {
        next.ageMin = DEFAULT_ADVANCED_FILTERS.ageMin;
        next.ageMax = DEFAULT_ADVANCED_FILTERS.ageMax;
      } else if (chipKey === 'height') {
        next.heightMinInches = DEFAULT_ADVANCED_FILTERS.heightMinInches;
        next.heightMaxInches = DEFAULT_ADVANCED_FILTERS.heightMaxInches;
      } else if (chipKey === 'income') {
        next.incomeMinLpa = '';
        next.incomeMaxLpa = '';
      } else if (chipKey === 'languages' || chipKey === 'interests') {
        next[chipKey] = [];
      } else if (typeof DEFAULT_ADVANCED_FILTERS[chipKey] === 'boolean') {
        next[chipKey] = false;
      } else {
        next[chipKey] = DEFAULT_ADVANCED_FILTERS[chipKey];
      }
      return next;
    });
  };
  const clearAllFilters = () => {
    setSearch('');
    setCommunity('All');
    setAppliedFilters({ ...DEFAULT_ADVANCED_FILTERS });
  };
  const filterChips = ['All', 'Near Me', ...COMMUNITIES.filter((c) => c !== 'All')];
  const filteredProfiles = profiles.filter((p) => {
    if (isAuthenticated && sentProfileIds.has(String(p.id))) {
      return false;
    }
    if (community === 'Near Me') {
      if (!p.sameLocation) {
        const candCity = String(p.city || '').trim().toLowerCase();
        const candState = String(p.state || '').trim().toLowerCase();
        const cityHit =
          Boolean(userCityLower && candCity) &&
          (candCity === userCityLower ||
            candCity.includes(userCityLower) ||
            userCityLower.includes(candCity));
        const stateHit =
          Boolean(userStateLower && candState) && candState === userStateLower;
        if (!cityHit && !stateHit) return false;
      }
    } else if (community !== 'All' && p.religion !== community) {
      return false;
    }
    if (
      q &&
      !`${p.name} ${p.city} ${p.profession} ${p.community} ${p.religion}`
        .toLowerCase()
        .includes(q)
    ) {
      return false;
    }
    return true;
  });

  const handleAppLinkSubmit = (e) => {
    e.preventDefault();
    const phone = appLinkPhone.trim();
    if (!phone) return;
    setAppLinkPhone('');
    onShowToast(`App download request saved for ${phone}. Android app launching soon!`, 'smartphone');
  };

  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return;
        if (visibleCount < filteredProfiles.length) {
          setVisibleCount((prev) => prev + 20);
        } else if (hasMoreProfiles && onLoadMoreProfiles && !isFetchingMore) {
          onLoadMoreProfiles();
        }
      },
      { rootMargin: '260px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [visibleCount, filteredProfiles.length, hasMoreProfiles, onLoadMoreProfiles, isFetchingMore]);

  const displayedProfiles = serverSearchState.active
    ? serverSearchState.items
    : filteredProfiles.slice(0, visibleCount);

  const activeMobileProfile = filteredProfiles[0] || null;
  const nextMobileProfile = filteredProfiles[1] || null;

  if (isAuthenticated) {
    return (
      <div className="flex-1 flex flex-col">
        <div className="max-w-[100%] w-full mx-auto px-3 sm:px-6 pt-3 pb-20 md:py-8 space-y-4 md:space-y-8 animate-fade-up">
          {/* MOBILE APP-STYLE SWIPE VIEW (< md) */}
          <div className="md:hidden space-y-3">
            {/* Discover + Bell Header */}
            <div className="flex items-center justify-between">
              <h1 className="font-serif-brand text-3xl font-extrabold tracking-tight">Discover</h1>
              <button
                type="button"
                onClick={() => onOpenNotifications?.()}
                aria-label="Notifications"
                className="relative w-10 h-10 rounded-full surface-card border flex items-center justify-center shrink-0"
              >
                <Bell className="w-4 h-4" />
                {unreadNotifCount > 0 && (
                  <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-pink-500" />
                )}
              </button>
            </div>

            {/* Filter Row: Filters button (All/Near me/Community moved into Filters & Nearby bar) */}
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setAdvancedFiltersOpen(true)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
                  activeFilterChips.length > 0 ? 'btn-primary' : 'surface-card'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Filters{activeFilterChips.length ? ` (${activeFilterChips.length})` : ''}</span>
              </button>
            </div>

            {activeMobileProfile ? (
              <div className="relative">
                {nextMobileProfile && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 top-1.5 h-[calc(100dvh-285px)] min-h-[340px] max-h-[480px] rounded-3xl overflow-hidden scale-[0.96] opacity-55 pointer-events-none surface-card"
                  >
                    <ProfileImage
                      src={nextMobileProfile.photo}
                      alt={nextMobileProfile.name}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                )}

                <div
                  onPointerDown={(e) => {
                    mobileDragRef.current = e.clientX;
                    setMobileDragging(true);
                  }}
                  onPointerMove={(e) => {
                    if (!mobileDragging || mobileDragRef.current === null) return;
                    setMobileDragX(e.clientX - mobileDragRef.current);
                  }}
                  onPointerUp={() => {
                    if (!mobileDragging) return;
                    if (mobileDragX > 90 && activeMobileProfile) {
                      if (!activeMobileProfile.liked) onToggleLike(activeMobileProfile.id);
                      onSendInterest(activeMobileProfile.id);
                    } else if (mobileDragX < -90 && activeMobileProfile) {
                      onSkipProfile?.(activeMobileProfile.id);
                    }
                    setMobileDragging(false);
                    setMobileDragX(0);
                    mobileDragRef.current = null;
                  }}
                  onPointerCancel={() => {
                    setMobileDragging(false);
                    setMobileDragX(0);
                    mobileDragRef.current = null;
                  }}
                  style={{
                    transform: `translateX(${mobileDragX}px) rotate(${mobileDragX * 0.04}deg)`,
                    transition: mobileDragging ? 'none' : 'transform 0.22s ease',
                    touchAction: 'pan-y',
                  }}
                  className="relative h-[calc(100dvh-285px)] min-h-[340px] max-h-[480px] rounded-3xl overflow-hidden border select-none shadow-xl bg-[#190D15]"
                >
                  <ProfileImage
                    src={activeMobileProfile.photo}
                    alt={activeMobileProfile.name}
                    className="w-full h-full object-cover object-top pointer-events-none"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0C0509]/95 via-[#0E060B]/40 to-transparent pointer-events-none" />

                  {mobileDragX > 40 && (
                    <div className="absolute top-8 left-5 z-20 px-3.5 py-1 rounded-xl border-4 border-emerald-400 text-emerald-400 font-black text-lg tracking-widest -rotate-12 pointer-events-none">
                      LIKE
                    </div>
                  )}
                  {mobileDragX < -40 && (
                    <div className="absolute top-8 right-5 z-20 px-3.5 py-1 rounded-xl border-4 border-rose-400 text-rose-400 font-black text-lg tracking-widest rotate-12 pointer-events-none">
                      PASS
                    </div>
                  )}

                  {/* Top story bar */}
                  <div className="absolute top-3 left-3.5 right-3.5 flex gap-1.5 pointer-events-none">
                    <div className="flex-1 h-1 rounded-full bg-white" />
                  </div>
                  {activeMobileProfile.photosLocked && (
                    <span className="absolute top-6 left-3.5 px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-xs text-white text-[11px] font-semibold inline-flex items-center gap-1 pointer-events-none">
                      <Lock className="w-3 h-3" /> Private Photos
                    </span>
                  )}

                  {/* Bottom overlay info */}
                  <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                    <button
                      type="button"
                      onClick={() => onOpenDetail(activeMobileProfile.id)}
                      className="text-left w-full"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-serif-brand text-2xl font-extrabold leading-tight truncate">
                          {activeMobileProfile.name}{activeMobileProfile.age ? `, ${activeMobileProfile.age}` : ''}
                        </span>
                        {activeMobileProfile.verified && (
                          <span className="w-5 h-5 rounded-full bg-amber-400 text-[#1E1018] inline-flex items-center justify-center shrink-0">
                            <BadgeCheck className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-pink-100/90 mt-1 truncate">
                        {activeMobileProfile.profession || 'Professional'} · {activeMobileProfile.city || 'India'}
                      </div>
                      <div className="text-[11.5px] text-pink-100/75 mt-0.5 truncate">
                        {[activeMobileProfile.religion, activeMobileProfile.height, activeMobileProfile.education]
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    </button>

                    {/* Frosted Match Score Card */}
                    <button
                      type="button"
                      onClick={() => onOpenDetail(activeMobileProfile.id)}
                      className="mt-3 w-full rounded-2xl bg-[#1E1219]/85 border border-white/15 px-3.5 py-2.5 flex items-center justify-between gap-3 text-left"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-xl font-extrabold text-rose-400 shrink-0">
                          {activeMobileProfile.match}%
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white">Match score</div>
                          <div className="text-[11px] text-pink-100/70 truncate">
                            {[activeMobileProfile.community, activeMobileProfile.city].filter(Boolean).join(' · ') || 'Shared values & family goals'}
                          </div>
                        </div>
                      </div>
                      <span className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                        <Info className="w-4 h-4 text-white" />
                      </span>
                    </button>
                  </div>
                </div>

                {/* 4 Circular Action Buttons Dock */}
                <div className="flex items-center justify-center gap-3.5 mt-3">
                  <button
                    type="button"
                    onClick={() => onResetSkips?.()}
                    aria-label="Rewind skipped profiles"
                    className="w-11 h-11 rounded-full surface-card border border-amber-400/40 flex items-center justify-center shadow-sm active:scale-95 transition"
                  >
                    <RotateCcw className="w-4 h-4 text-amber-400" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onSkipProfile?.(activeMobileProfile.id)}
                    aria-label="Pass profile"
                    className="w-13 h-13 rounded-full surface-card border flex items-center justify-center shadow-sm active:scale-95 transition"
                  >
                    <X className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleLike(activeMobileProfile.id)}
                    aria-label={activeMobileProfile.liked ? 'Unlike profile' : 'Like profile'}
                    title={activeMobileProfile.liked ? 'Liked (Tap to unlike)' : 'Like profile'}
                    className={`w-15 h-15 rounded-full flex items-center justify-center shadow-lg active:scale-95 transition ${activeMobileProfile.liked
                      ? 'bg-[#E11D64] text-white ring-4 ring-pink-300/60'
                      : 'surface-card border border-pink-400/50 text-[#E11D64]'
                      }`}
                  >
                    <Heart
                      className={`w-6 h-6 ${activeMobileProfile.liked ? 'fill-white text-white' : 'text-[#E11D64]'
                        }`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (onSuperLike) {
                        onSuperLike(activeMobileProfile);
                        return;
                      }
                      if (!activeMobileProfile.liked) onToggleLike(activeMobileProfile.id);
                      onSendInterest(activeMobileProfile.id);
                    }}
                    aria-label="Super Like"
                    className="w-13 h-13 rounded-full surface-card border border-amber-400/45 flex items-center justify-center shadow-sm active:scale-95 transition"
                  >
                    <Sparkles className="w-5 h-5 text-amber-400" />
                  </button>
                </div>
              </div>
            ) : profilesLoading && !profiles.length ? (
              <div className="surface-card rounded-[28px] overflow-hidden animate-pulse">
                <div className="h-[430px] bg-black/10" />
              </div>
            ) : (
              <div className="surface-card rounded-3xl p-6 text-center space-y-3">
                <div className="font-serif-brand text-xl font-bold">
                  {profiles.length === 0 ? 'No new profiles in Discover right now' : "You're all caught up!"}
                </div>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {profiles.length === 0
                    ? 'Profiles you already matched, sent interest to, or skipped are hidden here.'
                    : 'Try switching filters or bring back skipped profiles.'}
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  {profiles.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setCommunity('All')}
                      className="px-4 py-2 rounded-xl btn-primary text-xs font-bold"
                    >
                      Show All
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onNavigate('matches')}
                      className="px-4 py-2 rounded-xl btn-primary text-xs font-bold"
                    >
                      View Matches
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onResetSkips?.()}
                    className="px-4 py-2 rounded-xl btn-secondary text-xs font-bold"
                  >
                    Reset Skipped
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* MEMBER DASHBOARD HEADER (Desktop md+) */}
          <section className="hidden md:flex relative isolate overflow-hidden brand-gradient rounded-3xl px-6 py-4 sm:px-7 sm:py-5 text-white flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xl">
            <div aria-hidden="true" className="absolute -right-20 -top-24 w-72 h-72 rounded-full bg-amber-300/10 blur-2xl" />
            <div className="relative space-y-1.5 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>{userPlan || 'Free'} Plan{user?.verified ? ' · Verified Member' : ''}</span>
              </div>
              <h1 className="font-serif-brand text-2xl sm:text-3xl font-bold leading-tight tracking-tight">
                {t('welcomeBack')}{firstName ? `, ${firstName}` : ''}
              </h1>
              {/*
              <p className="text-sm sm:text-base text-pink-100/90 leading-relaxed">
                {t('dashboardIntro')}
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <button type="button" onClick={() => onNavigate('matches')} className="px-5 py-3 rounded-2xl bg-white text-[#7B2A6B] hover:bg-amber-50 font-bold text-sm transition shadow-md inline-flex items-center gap-2">
                  {t('exploreMatches')} <ArrowRight className="w-4 h-4" />
                </button>
                <button type="button" onClick={() => onNavigate('profile')} className="px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/15 ring-1 ring-white/20 font-semibold text-sm transition">
                  {t('editProfile')}
                </button>
              </div>
              */}
            </div>

            <div className="relative grid grid-cols-3 gap-2 sm:gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('matches')}
                className="rounded-2xl bg-white/12 hover:bg-white/20 border border-white/15 px-4 py-3 text-left transition"
              >
                <div className="font-serif-brand text-2xl font-bold text-amber-300">
                  {interests?.mutual?.length ?? 0}
                </div>
                <div className="text-[11px] text-pink-100/85 mt-0.5">
                  {t('matches')}
                </div>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('liked')}
                className="rounded-2xl bg-white/12 hover:bg-white/20 border border-white/15 px-4 py-3 text-left transition"
              >
                <div className="font-serif-brand text-2xl font-bold text-amber-300">
                  {typeof likedCount === 'number'
                    ? likedCount
                    : profiles.filter((p) => p.liked).length}
                </div>
                <div className="text-[11px] text-pink-100/85 mt-0.5">
                  {t('liked')}
                </div>
              </button>
              {/*
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="rounded-2xl bg-white text-[#9D174D] hover:bg-pink-50 px-4 py-3 text-left transition shadow-md"
              >
                <div className="font-bold text-xs uppercase tracking-wider">
                  {t('profile')}
                </div>
                <div className="text-[11px] font-semibold mt-1 flex items-center gap-1">
                  <span>Edit</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </button>
              */}
            </div>
          </section>

          {/*
          <section className="hidden md:flex surface-card rounded-3xl p-5 sm:p-6 flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-3 mb-2">
                <div>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{t('yourJourney')}</p>
                  <h2 className="font-semibold text-sm mt-0.5">{t('profileStrength')}</h2>
                </div>
                <span className="font-bold text-sm" style={{ color: 'var(--brand-primary)' }}>{profileProgress}%</span>
              </div>
              <div className="h-2 rounded-full surface-subtle overflow-hidden" role="progressbar" aria-label={t('profileStrength')} aria-valuenow={profileProgress} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full rounded-full brand-gradient transition-all" style={{ width: `${profileProgress}%` }} />
              </div>
              <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>{t('profileStrengthHint')}</p>
            </div>
            <button type="button" onClick={() => onNavigate('profile')} className="px-4 py-2.5 rounded-xl btn-secondary text-sm font-semibold shrink-0">
              {t('completeProfile')}
            </button>
          </section>
          */}

          {/* BROWSE PROFILES (Desktop md+) */}
          <section id="matches" className="hidden md:block space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/*
              <div>
                <span className="px-3 py-1 rounded-full text-xs font-bold badge-verified">
                  Verified Profiles
                </span>
                <h2 className="font-serif-brand text-2xl sm:text-3xl font-bold mt-2">
                  {t('handpickedMatches')}
                </h2>
                <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
                  {t('matchSectionIntro')}
                </p>
              </div>
              */}

              <div className="flex flex-wrap items-center gap-2 w-full justify-between">
                <div className="relative flex-1 min-w-[220px] max-w-sm">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search name, city..."
                    className="pl-9 pr-3.5 py-2 rounded-xl input-surface text-sm w-full"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setAdvancedFiltersOpen(true)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border transition ${
                    activeFilterChips.length > 0 ? 'btn-primary border-transparent' : 'btn-secondary'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Filters{activeFilterChips.length ? ` (${activeFilterChips.length})` : ''}</span>
                </button>
                {/* Outside filter chips moved inside Filters modal
                <div className="flex flex-wrap gap-1.5">
                  {filterChips.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        if (c === 'Near Me' && !userCityLower && !userStateLower) {
                          onShowToast?.('Add your city in Profile to filter Near Me matches', 'info');
                        }
                        setCommunity(c);
                      }}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${community === c ? 'btn-primary' : 'btn-secondary'
                        }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
                */}
              </div>
              {/*
              {filteredProfiles.length > 6 && (
                <button type="button" onClick={() => onNavigate('matches')} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl btn-secondary text-sm font-semibold self-start">
                  {t('seeAllMatches')} <ArrowRight className="w-4 h-4" />
                </button>
              )}
              */}
            </div>

            {/* Nearby GPS & Profile Boost Bar */}
            <BoostAndNearbyBar
              onShowToast={onShowToast}
              onOpenUpgradeModal={onOpenUpgradeModal}
              onNearbyResults={(items, meta) => {
                setServerSearchState({
                  active: true,
                  loading: false,
                  error: '',
                  items: (items || []).map(normalizeSearchCandidate),
                  total: meta?.total ?? (items || []).length,
                  page: 1,
                  totalPages: 1,
                });
              }}
              onClearNearby={() => {
                runServerSearch(appliedFilters, searchQuery || search, 1, false);
              }}
            />

            {/* Active Filter Chips + Total Matching Count */}
            {(activeFilterChips.length > 0 || serverSearchState.active) && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 rounded-2xl surface-subtle text-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-bold mr-1" style={{ color: 'var(--text-muted)' }}>
                    {serverSearchState.loading
                      ? 'Searching...'
                      : `${serverSearchState.total} matching ${serverSearchState.total === 1 ? 'profile' : 'profiles'}`}
                  </span>
                  {activeFilterChips.map((chip) => (
                    <button
                      key={chip.key}
                      type="button"
                      onClick={() => removeFilterChip(chip.key)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full surface-card border text-[11px] font-semibold hover:border-rose-400"
                    >
                      <span>{chip.label}</span>
                      <X className="w-3 h-3 opacity-60" />
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="text-xs font-bold text-rose-500 hover:underline shrink-0"
                >
                  Clear All
                </button>
              </div>
            )}

            {serverSearchState.error && (
              <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 font-semibold">
                {serverSearchState.error}
              </div>
            )}

            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5 lg:gap-6">
              {profilesLoading && !profiles.length ? (
                [1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="surface-card rounded-3xl overflow-hidden animate-pulse"
                  >
                    <div className="aspect-[4/3] bg-black/10" />
                    <div className="p-5 space-y-3">
                      <div className="h-5 w-2/3 rounded bg-black/10" />
                      <div className="h-3.5 w-1/2 rounded bg-black/10" />
                      <div className="h-10 w-full rounded-xl bg-black/10" />
                    </div>
                  </div>
                ))
              ) : !filteredProfiles.length ? (
                <div className="sm:col-span-2 xl:col-span-3 surface-card rounded-3xl p-10 text-center space-y-3">
                  <div className="font-serif-brand text-xl font-bold">
                    {profiles.length === 0
                      ? 'No new profiles in Discover right now'
                      : 'No matching profiles found'}
                  </div>
                  <p className="text-sm max-w-md mx-auto" style={{ color: 'var(--text-muted)' }}>
                    {profiles.length === 0
                      ? 'Profiles you already matched, sent interest to, or skipped are hidden here. Reset skipped profiles or check your Matches.'
                      : 'Try clearing your community or search filter to see available profiles.'}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                    {profiles.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => {
                          setCommunity('All');
                          setSearch('');
                        }}
                        className="px-5 py-2 rounded-xl btn-primary text-xs font-bold"
                      >
                        Show All Profiles
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onNavigate('matches')}
                        className="px-5 py-2 rounded-xl btn-primary text-xs font-bold"
                      >
                        View Matches
                      </button>
                    )}
                    {onResetSkips && (
                      <button
                        type="button"
                        onClick={() => onResetSkips()}
                        className="px-5 py-2 rounded-xl btn-secondary text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Reset Skipped Profiles
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                displayedProfiles.map((p) => {
                  const isMutual = interests.mutual?.some((item) => String(item.profileId || item.id) === String(p.id));
                  const hasSentInterest = interests.sent?.some((item) => String(item.profileId || item.id) === String(p.id));
                  const status = isMutual ? 'mutual' : hasSentInterest ? 'sent' : p.status;
                  return (
                    <article
                      key={p.id}
                      onClick={() => onOpenDetail(p.id)}
                      className="surface-card rounded-3xl overflow-hidden flex flex-col group hover:-translate-y-1 transition cursor-pointer"
                    >
                      <div className="relative aspect-[4/3] overflow-hidden">
                        <ProfileImage
                          src={p.photo}
                          alt={p.name}
                          className="w-full h-full object-cover object-top group-hover:scale-105 transition duration-500"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/15" />
                        {p.photosLocked && (
                          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-black/70 text-white backdrop-blur-xs flex items-center gap-1">
                            <Lock className="w-3 h-3" /> Private Photos
                          </span>
                        )}
                        {p.verified && (
                          <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-semibold badge-verified flex items-center gap-1">
                            <BadgeCheck className="w-3.5 h-3.5" /> Verified
                          </span>
                        )}
                        <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full text-xs font-semibold badge-match">
                          ✦ {p.match}% Match
                        </span>
                        {p.online && (
                          <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full text-[11px] bg-black/65 text-emerald-300 font-medium">
                            ● Online
                          </span>
                        )}
                      </div>
                      <div className="p-5 flex-1 flex flex-col">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-serif-brand text-xl font-bold group-hover:text-pink-600 transition">
                              {p.name}{p.age ? `, ${p.age}` : ''}
                            </h3>
                            <div
                              className="text-xs font-medium mt-0.5"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              {p.religion} · {p.community}
                            </div>
                          </div>
                        </div>
                        <div
                          className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          <span>📍 {p.city}</span>
                          <span>📏 {p.height}</span>
                          <span>💼 {p.profession}</span>
                        </div>
                        <p
                          className="mt-3 text-xs sm:text-sm leading-relaxed line-clamp-2 flex-1"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {p.bio}
                        </p>
                        <div
                          className="mt-4 pt-3 border-t flex flex-wrap items-center gap-1.5"
                          style={{ borderColor: 'var(--border-soft)' }}
                        >
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleLike(p.id);
                            }}
                            title={p.liked ? 'Unlike Profile' : 'Like Profile'}
                            className={`px-2.5 py-2.5 rounded-xl border-0 text-xs font-semibold flex items-center gap-1 transition ${p.liked
                              ? 'bg-red-500/15 text-red-500'
                              : 'surface-subtle hover:bg-red-500/10'
                              }`}
                          >
                            <Heart className={`w-3.5 h-3.5 ${p.liked ? 'fill-red-500 text-red-500' : ''}`} />
                            <span>{p.liked ? 'Liked' : 'Like'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (onSuperLike) {
                                onSuperLike(p);
                                return;
                              }
                              if (!p.liked) onToggleLike(p.id);
                              if (status === 'none') onSendInterest(p.id);
                            }}
                            title="Super Like"
                            className="px-2.5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 via-rose-500 to-pink-600 text-white shadow-sm hover:brightness-105 transition text-xs font-semibold flex items-center gap-1"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Super</span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenChat(p.id);
                            }}
                            title="Chat"
                            className="px-2.5 py-2.5 rounded-xl btn-secondary text-xs font-semibold flex items-center gap-1"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>Chat</span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (status === 'mutual') onOpenChat(p.id);
                              else onSendInterest(p.id);
                            }}
                            className={`flex-1 min-w-[110px] py-2.5 rounded-xl ${status !== 'none'
                              ? 'surface-subtle opacity-80'
                              : 'btn-primary'
                              } text-xs font-semibold flex items-center justify-center gap-1.5`}
                          >
                            {status === 'mutual' ? (
                              <>
                                <MessageCircle className="w-3.5 h-3.5" /> Mutual Match
                              </>
                            ) : status === 'sent' ? (
                              <>
                                <Check className="w-3.5 h-3.5" /> Interest Sent
                              </>
                            ) : (
                              <>
                                <Send className="w-3.5 h-3.5" /> Send Interest
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>

            {serverSearchState.active && serverSearchState.page < serverSearchState.totalPages && (
              <div className="mt-6 flex justify-center">
                <button
                  type="button"
                  disabled={serverSearchState.loading}
                  onClick={() =>
                    runServerSearch(appliedFilters, searchQuery || search, serverSearchState.page + 1, true)
                  }
                  className="px-6 py-2.5 rounded-xl btn-secondary text-xs font-bold"
                >
                  {serverSearchState.loading ? 'Loading...' : 'Load more matches'}
                </button>
              </div>
            )}

            {!serverSearchState.active && (visibleCount < filteredProfiles.length || hasMoreProfiles || isFetchingMore) && (
              <div ref={loadMoreRef} className="mt-6 min-h-[24px] flex justify-center">
                {isFetchingMore && (
                  <span className="px-4 py-2 rounded-full surface-subtle text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                    Loading more matches...
                  </span>
                )}
              </div>
            )}
          </section>
        </div>

        <AdvancedFilterModal
          isOpen={advancedFiltersOpen}
          onClose={() => setAdvancedFiltersOpen(false)}
          initialFilters={appliedFilters}
          onApply={(nextFilters) => setAppliedFilters(nextFilters)}
          userTier={userTier}
          totalResults={serverSearchState.active ? serverSearchState.total : filteredProfiles.length}
          onRequireUpgrade={(requiredPlan, featureKey) => {
            setAdvancedFiltersOpen(false);
            onOpenUpgradeModal?.('advancedFilters', {
              requiredPlan,
              lockedFilters: featureKey ? [featureKey] : [],
            });
          }}
        />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col">
      {/* NEW CLEAN HERO SECTION */}
      <section id="top" className="relative overflow-hidden py-12 sm:py-16 lg:py-20">
        <div
          aria-hidden="true"
          className="absolute -top-24 -left-24 w-96 h-96 rounded-full blur-3xl opacity-20 pointer-events-none"
          style={{ background: 'radial-gradient(circle, #E12F77 0%, transparent 70%)' }}
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-24 right-0 w-[420px] h-[420px] rounded-full blur-3xl opacity-15 pointer-events-none"
          style={{ background: 'radial-gradient(circle, #F59E0B 0%, transparent 70%)' }}
        />

        <div className="relative z-10 max-w-[90%] mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full surface-card border border-pink-500/20 text-xs font-semibold shadow-xs">
              <Sparkles className="w-3.5 h-3.5 text-pink-500" />
              <span>Verified Indian Dating &amp; Meaningful Connections</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-extrabold leading-[1.08] tracking-tight">
              {t('heroNewTitle')}
            </h1>

            <p
              className="text-sm sm:text-base max-w-lg leading-relaxed"
              style={{ color: 'var(--text-muted)' }}
            >
              {t('heroNewSubtitle')}
            </p>

            <div className="pt-1 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  isAuthenticated ? onNavigate('profile') : onNavigate('register')
                }
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-gradient-to-r from-[#C2185B] to-[#9D174D] hover:brightness-110 text-white font-bold text-sm shadow-lg shadow-pink-600/25 transition"
              >
                <span>{isAuthenticated ? t('profile') : t('createFreeProfile')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('biodata')}
                className="px-6 py-3.5 rounded-full btn-secondary font-bold text-sm shadow-xs transition"
              >
                {t('createBioCard')}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                OTP &amp; ID Verified
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MessageCircle className="w-4 h-4 text-pink-500" />
                Mutual-Match Chat
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-amber-500" />
                Private Phone &amp; GPS
              </span>
            </div>
          </div>

          <div className="lg:col-span-6 flex justify-center lg:justify-end">
            <div className="relative">
              <div
                aria-hidden="true"
                className="absolute -inset-3 rounded-[50%] bg-gradient-to-tr from-pink-500/25 via-rose-400/10 to-amber-400/25 blur-xl pointer-events-none"
              />
              <div className="relative w-[300px] sm:w-[400px] lg:w-[450px] aspect-[4/4.25] rounded-[50%] overflow-hidden shadow-2xl ring-2 ring-pink-500/25">
                <img
                  src={welcomeCoupleImg}
                  alt="Happy Indian couple at sunset on TheLaventra"
                  width="450"
                  height="478"
                  loading="eager"
                  fetchPriority="high"
                  decoding="async"
                  className="w-full h-full object-cover object-center"
                />
              </div>

              <div className="hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-2xl surface-card border border-white/15 shadow-xl absolute top-6 -left-6 backdrop-blur-md">
                <BadgeCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                <div className="text-xs font-bold">ID &amp; Selfie Verified</div>
              </div>

              <div className="hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-2xl surface-card border border-white/15 shadow-xl absolute bottom-8 -right-4 backdrop-blur-md">
                <Heart className="w-4 h-4 text-pink-500 fill-current shrink-0" />
                <div className="text-xs font-bold">Zero-Spam Mutual Chat</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* OLD HERO SECTION COMMENTED OUT
      <section id="top-old" className="relative">
        <div className="relative min-h-[540px] lg:min-h-[600px] flex items-center text-white overflow-hidden">
          <img
            src={heroBgImage}
            alt="Happy Indian couple in traditional wear on TheLaventra"
            width="1200"
            height="800"
            loading="eager"
            fetchPriority="high"
            decoding="async"
            onError={() => {
              if (heroBgImage !== heroCoupleBanner) {
                setHeroBgImage(heroCoupleBanner);
              }
            }}
            className="absolute inset-0 w-full h-full object-cover object-[50%_18%]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#1F0413]/92 via-[#4A0E2E]/60 to-[#2B071A]/20" />

          <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 pt-12 pb-24 lg:pt-16 lg:pb-28">
            <div className="max-w-2xl space-y-5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md text-xs font-semibold tracking-wide border border-white/15">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                {t('heroBadge')}
              </div>

              <h1 className="font-serif-brand text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.1] tracking-tight">
                {t('heroTitle1')}{' '}
                <span className="text-amber-300 italic">{t('heroTitle2')}</span>
              </h1>

              <p className="text-sm sm:text-base text-pink-100/90 max-w-xl leading-relaxed">
                {t('heroSubtitle')}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    isAuthenticated ? onNavigate('profile') : onNavigate('register')
                  }
                  className="px-6 py-3 rounded-2xl bg-white text-[#9D174D] font-bold text-sm shadow-xl hover:bg-pink-50 transition flex items-center gap-2"
                >
                  <span>
                    {isAuthenticated ? t('profile') : t('registerFree')}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    isAuthenticated ? onJump('#matches') : onOpenOtpModal()
                  }
                  className="px-5 py-3 rounded-2xl bg-white/12 hover:bg-white/20 text-white font-semibold text-sm border border-white/25 transition flex items-center gap-2"
                >
                  <Search className="w-4 h-4 text-amber-300" />
                  <span>{t('browseProfiles')}</span>
                </button>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/15 max-w-md">
                <div>
                  <div className="font-serif-brand text-2xl sm:text-3xl font-bold text-amber-300">
                    100%
                  </div>
                  <div className="text-xs text-pink-50 mt-0.5">
                    {t('idVerified')}
                  </div>
                </div>
                <div>
                  <div className="font-serif-brand text-2xl sm:text-3xl font-bold text-amber-300">
                    50K+
                  </div>
                  <div className="text-xs text-pink-50 mt-0.5">
                    {t('families')}
                  </div>
                </div>
                <div>
                  <div className="font-serif-brand text-2xl sm:text-3xl font-bold text-amber-300">
                    ₹49
                  </div>
                  <div className="text-xs text-pink-50 mt-0.5">
                    {t('plansFrom')}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-5xl mx-auto px-4 sm:px-6 -mt-12 relative z-10">
          <form
            onSubmit={handleHeroSearch}
            className="surface-card rounded-3xl p-4 sm:p-5 grid sm:grid-cols-12 gap-3 items-end"
          >
            <div className="sm:col-span-4">
              <label htmlFor="hero-religion" className="text-[11px] font-semibold uppercase tracking-wider block mb-1" style={{ color: 'var(--text-muted)' }}>
                {t('communityLabel')}
              </label>
              <select
                id="hero-religion"
                value={heroReligion}
                onChange={(e) => setHeroReligion(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl input-surface text-sm"
              >
                <option value="All">{t('allCommunities')}</option>
                <option value="Hindu">Hindu</option>
                <option value="Sikh">Sikh</option>
                <option value="Muslim">Muslim</option>
              </select>
            </div>
            <div className="sm:col-span-5">
              <label htmlFor="hero-city" className="text-[11px] font-semibold uppercase tracking-wider block mb-1" style={{ color: 'var(--text-muted)' }}>
                {t('cityOrProf')}
              </label>
              <input
                id="hero-city"
                type="text"
                value={heroCity}
                onChange={(e) => setHeroCity(e.target.value)}
                placeholder={t('cityPlaceholder')}
                className="w-full px-3.5 py-2.5 rounded-xl input-surface text-sm"
              />
            </div>
            <div className="sm:col-span-3">
              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-xl btn-primary text-sm font-bold flex items-center justify-center gap-2"
              >
                <Search className="w-4 h-4" /> {t('findMatches')}
              </button>
            </div>
          </form>
        </div>
      </section>
      */}

      {/* FEATURES */}
      <section id="features" className="py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="px-3 py-1 rounded-full text-xs font-bold badge-verified">
              {t('whyTrust')}
            </span>
            <h2 className="font-serif-brand text-3xl sm:text-4xl font-bold mt-3">
              {t('designedFor')}
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-5">
            <div className="surface-card rounded-3xl p-6 space-y-3">
              <div
                className="w-11 h-11 rounded-2xl flex items-center justify-center"
                style={{
                  background: 'var(--brand-soft)',
                  color: 'var(--brand-primary)',
                }}
              >
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="font-serif-brand text-xl font-bold">
                {t('feat1Title')}
              </h3>
              <p
                className="text-sm leading-relaxed"
                style={{ color: 'var(--text-muted)' }}
              >
                {t('feat1Desc')}
              </p>
            </div>

            <div className="surface-card rounded-3xl p-6 space-y-3">
              <div
                className="w-11 h-11 rounded-2xl flex items-center justify-center"
                style={{
                  background: 'var(--brand-soft)',
                  color: 'var(--brand-primary)',
                }}
              >
                <Users className="w-5 h-5" />
              </div>
              <h3 className="font-serif-brand text-xl font-bold">
                {t('feat2Title')}
              </h3>
              <p
                className="text-sm leading-relaxed"
                style={{ color: 'var(--text-muted)' }}
              >
                {t('feat2Desc')}
              </p>
            </div>

            <div className="surface-card rounded-3xl p-6 space-y-3">
              <div
                className="w-11 h-11 rounded-2xl flex items-center justify-center"
                style={{
                  background: 'var(--brand-soft)',
                  color: 'var(--brand-primary)',
                }}
              >
                <Lock className="w-5 h-5" />
              </div>
              <h3 className="font-serif-brand text-xl font-bold">
                {t('feat3Title')}
              </h3>
              <p
                className="text-sm leading-relaxed"
                style={{ color: 'var(--text-muted)' }}
              >
                {t('feat3Desc')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section
        id="how-it-works"
        className="py-16 border-y"
        style={{
          background: 'var(--bg-subtle)',
          borderColor: 'var(--border-soft)',
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="font-serif-brand text-3xl sm:text-4xl font-bold">
              {t('stepsTitle')}
            </h2>
          </div>
          <div className="grid md:grid-cols-3 gap-5">
            {[
              {
                step: '1',
                title: t('step1Title'),
                desc: t('step1Desc'),
              },
              {
                step: '2',
                title: t('step2Title'),
                desc: t('step2Desc'),
              },
              {
                step: '3',
                title: t('step3Title'),
                desc: t('step3Desc'),
              },
            ].map((item) => (
              <div
                key={item.step}
                className="surface-card rounded-3xl p-6 space-y-2"
              >
                <span className="w-9 h-9 rounded-xl brand-gradient text-white font-bold flex items-center justify-center text-sm">
                  {item.step}
                </span>
                <h3 className="font-serif-brand text-xl font-bold">
                  {item.title}
                </h3>
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ALTERNATING FEATURE SHOWCASE */}
      <section className="py-16 sm:py-24 space-y-24 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-24">
          {/* 1. Complete Privacy */}
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 space-y-4">
              <h2 className="font-serif-brand text-3xl sm:text-4xl font-bold">
                {t('privacyTitle')}
              </h2>
              <p className="text-sm sm:text-base leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                {t('privacyDesc')}
              </p>
            </div>
            <div className="lg:col-span-7 flex justify-center py-4">
              <div className="flex items-center justify-center w-full max-w-[560px]">
                {/* Left Rose-Gold iPhone */}
                <div className="w-[195px] sm:w-[245px] rounded-[38px] sm:rounded-[44px] bg-gradient-to-b from-[#E8C5B5] via-[#D8AE9E] to-[#C29484] p-[4px] shadow-[0_25px_60px_-15px_rgba(0,0,0,0.38)] -mr-5 sm:-mr-7 mt-4 animate-float-slow">
                  <div className="rounded-[34px] sm:rounded-[40px] bg-white text-slate-900 p-3 sm:p-3.5 min-h-[370px] sm:min-h-[450px] flex flex-col">
                    <div className="flex items-center justify-between text-[9px] font-bold px-2 mb-1.5">
                      <span>9:41</span>
                      <div className="w-16 h-3.5 rounded-full bg-black" />
                      <span>5G</span>
                    </div>
                    <div className="text-xs font-serif-brand font-bold text-center text-[#8B154A] mb-1.5">
                      thelaventra
                    </div>
                    <div className="flex justify-around text-[9px] font-semibold border-b border-slate-100 pb-1.5 mb-2 text-slate-600">
                      <span className="text-[#8B154A] border-b border-[#8B154A] pb-0.5">Liked you •</span>
                      <span>Visited you</span>
                      <span>Favourited</span>
                    </div>
                    <div className="flex items-center justify-center gap-1.5 mb-2">
                      <span className="text-xs font-bold">Liked you</span>
                      <span className="px-1.5 py-0.5 rounded-full bg-[#8B154A] text-white text-[9px] font-bold">24</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 flex-1">
                      <div className="relative rounded-xl overflow-hidden bg-slate-200">
                        <img src={IMG_GREEN} alt="" width="200" height="260" loading="lazy" decoding="async" className="w-full h-full object-cover blur-[4px] scale-105" />
                        <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-amber-400 text-slate-900 text-[8px] font-bold flex items-center justify-center">✓</span>
                        <span className="absolute bottom-1.5 left-1.5 text-[8px] px-1.5 py-0.5 rounded bg-black/65 text-white font-semibold">ID Verified</span>
                      </div>
                      <div className="relative rounded-xl overflow-hidden bg-slate-200">
                        <img src={IMG_PINK} alt="" width="200" height="260" loading="lazy" decoding="async" className="w-full h-full object-cover blur-[4px] scale-105" />
                        <span className="absolute bottom-1.5 left-1.5 text-[8px] px-1.5 py-0.5 rounded bg-black/65 text-white font-semibold">Verified</span>
                      </div>
                      <div className="relative rounded-xl overflow-hidden bg-slate-200">
                        <img src={IMG_HERO_COUPLE} alt="" width="200" height="260" loading="lazy" decoding="async" className="w-full h-full object-cover blur-[4px] scale-105" />
                      </div>
                      <div className="relative rounded-xl overflow-hidden bg-slate-200">
                        <img src={IMG_GREEN} alt="" width="200" height="260" loading="lazy" decoding="async" className="w-full h-full object-cover object-top blur-[4px] scale-105" />
                      </div>
                    </div>
                    <div className="mt-2 py-2 rounded-full bg-[#8B154A] text-white text-[10px] font-bold text-center shadow">
                      Unlock with Verification
                    </div>
                    <div className="w-16 h-1 rounded-full bg-slate-300 mx-auto mt-2" />
                  </div>
                </div>

                {/* Right Titanium-Blue iPhone */}
                <div className="w-[205px] sm:w-[255px] rounded-[40px] sm:rounded-[46px] bg-gradient-to-b from-[#6B8EC2] via-[#3A5A8C] to-[#1E3356] p-[4px] shadow-[0_30px_70px_-15px_rgba(0,0,0,0.5)] -mt-4 animate-float-reverse z-10">
                  <div className="relative rounded-[36px] sm:rounded-[42px] bg-gradient-to-b from-[#17284A] via-[#0F1D38] to-[#091224] text-white p-3.5 sm:p-4 min-h-[390px] sm:min-h-[470px] flex flex-col justify-between overflow-hidden">
                    <div className="flex items-center justify-between text-[9px] font-bold px-2">
                      <span>9:41</span>
                      <div className="w-16 h-3.5 rounded-full bg-black" />
                      <span>5G</span>
                    </div>

                    <div className="flex-1 flex flex-col items-center justify-center text-center space-y-4 py-3">
                      <div className="w-16 h-16 rounded-2xl bg-gradient-to-b from-amber-300 to-amber-500 flex items-center justify-center shadow-xl">
                        <Lock className="w-8 h-8 text-slate-900" />
                      </div>

                      <div className="flex items-center justify-center gap-2">
                        <span className="w-8 h-8 rounded-full bg-white/15 border border-white/25 flex items-center justify-center">
                          <Lock className="w-3.5 h-3.5 text-white" />
                        </span>
                        <span className="w-11 h-11 rounded-full bg-blue-500/40 border-2 border-white/60 flex items-center justify-center shadow-lg">
                          <ShieldCheck className="w-5 h-5 text-white" />
                        </span>
                        <span className="w-11 h-11 rounded-full bg-amber-500/30 border-2 border-amber-300/70 flex items-center justify-center shadow-lg">
                          <BadgeCheck className="w-5 h-5 text-amber-300" />
                        </span>
                      </div>

                      <div className="w-full pt-1 space-y-2">
                        <div className="grid grid-cols-3 gap-1 text-[9px] text-blue-100/90">
                          <div>
                            <div className="font-bold text-white">Step 1</div>
                            <div>ID check</div>
                          </div>
                          <div>
                            <div className="font-bold text-white">Step 2</div>
                            <div>Selfie</div>
                          </div>
                          <div>
                            <div className="font-bold text-white">Step 3</div>
                            <div>Unlock</div>
                          </div>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
                          <div className="w-2/3 h-full rounded-full bg-gradient-to-r from-amber-300 to-blue-300" />
                        </div>
                      </div>
                    </div>

                    <div className="w-16 h-1 rounded-full bg-white/30 mx-auto" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 2. We Block Screenshotting! */}
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 lg:order-2 space-y-4">
              <h2 className="font-serif-brand text-3xl sm:text-4xl font-bold">
                {t('screenshotTitle')}
              </h2>
              <p className="text-sm sm:text-base leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                {t('screenshotDesc')}
              </p>
            </div>
            <div className="lg:col-span-7 lg:order-1 flex justify-center py-4">
              <div className="flex items-center justify-center w-full max-w-[560px]">
                {/* Left Silver iPhone */}
                <div className="w-[195px] sm:w-[245px] rounded-[38px] sm:rounded-[44px] bg-gradient-to-b from-slate-300 via-slate-400 to-slate-500 p-[4px] shadow-[0_25px_60px_-15px_rgba(0,0,0,0.38)] -mr-5 sm:-mr-7 mt-4 animate-float-slow">
                  <div className="rounded-[34px] sm:rounded-[40px] bg-white text-slate-900 p-3 sm:p-3.5 min-h-[370px] sm:min-h-[450px] flex flex-col">
                    <div className="flex items-center justify-between text-[9px] font-bold px-2 mb-1.5">
                      <span>9:41</span>
                      <div className="w-16 h-3.5 rounded-full bg-black" />
                      <span>5G</span>
                    </div>
                    <div className="text-xs font-serif-brand font-bold text-center text-[#8B154A] mb-2">
                      thelaventra
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 flex-1">
                      <img src={IMG_PINK} alt="" width="200" height="260" loading="lazy" decoding="async" className="rounded-xl w-full h-full object-cover object-top" />
                      <img src={IMG_HERO_COUPLE} alt="" width="200" height="260" loading="lazy" decoding="async" className="rounded-xl w-full h-full object-cover" />
                      <img src={IMG_GREEN} alt="" width="200" height="260" loading="lazy" decoding="async" className="rounded-xl w-full h-full object-cover object-top" />
                      <img src={IMG_PINK} alt="" width="200" height="260" loading="lazy" decoding="async" className="rounded-xl w-full h-full object-cover" />
                    </div>
                    <div className="w-16 h-1 rounded-full bg-slate-300 mx-auto mt-2.5" />
                  </div>
                </div>

                {/* Right Graphite iPhone */}
                <div className="w-[205px] sm:w-[255px] rounded-[40px] sm:rounded-[46px] bg-gradient-to-b from-slate-600 via-slate-800 to-slate-950 p-[4px] shadow-[0_30px_70px_-15px_rgba(0,0,0,0.5)] -mt-4 animate-float-reverse z-10">
                  <div className="rounded-[36px] sm:rounded-[42px] bg-slate-950 text-white p-3.5 sm:p-4 min-h-[390px] sm:min-h-[470px] flex flex-col justify-between">
                    <div className="flex items-center justify-between text-[9px] font-bold px-2 mb-2">
                      <span>9:41</span>
                      <div className="w-16 h-3.5 rounded-full bg-black" />
                      <span>5G</span>
                    </div>
                    <div className="relative flex-1 rounded-3xl overflow-hidden">
                      <img src={IMG_GREEN} alt="" width="250" height="380" loading="lazy" decoding="async" className="w-full h-full object-cover blur-md opacity-55 scale-105" />
                      <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center gap-3 bg-black/45">
                        <div className="w-16 h-16 rounded-full bg-rose-600 flex items-center justify-center shadow-xl border-2 border-white/40">
                          <ShieldCheck className="w-8 h-8 text-white" />
                        </div>
                        <div className="text-base sm:text-lg font-bold">Screenshot Blocked</div>
                        <div className="text-xs text-white/85 leading-relaxed">
                          Your photos stay private &amp; protected from unauthorized sharing
                        </div>
                      </div>
                    </div>
                    <div className="w-16 h-1 rounded-full bg-white/30 mx-auto mt-2.5" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Chat Safely & Respectfully */}
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 space-y-4">
              <h2 className="font-serif-brand text-3xl sm:text-4xl font-bold">
                {t('chatFeatureTitle')}
              </h2>
              <p className="text-sm sm:text-base leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                {t('chatFeatureDesc')}
              </p>
            </div>
            <div className="lg:col-span-7 flex justify-center py-4">
              <div className="flex items-center justify-center w-full max-w-[560px]">
                {/* Left Rose-Gold iPhone */}
                <div className="w-[195px] sm:w-[245px] rounded-[38px] sm:rounded-[44px] bg-gradient-to-b from-[#E8C5B5] via-[#D8AE9E] to-[#C29484] p-[4px] shadow-[0_25px_60px_-15px_rgba(0,0,0,0.38)] -mr-5 sm:-mr-7 mt-4 animate-float-slow">
                  <div className="rounded-[34px] sm:rounded-[40px] bg-white text-slate-900 p-3 sm:p-3.5 min-h-[370px] sm:min-h-[450px] flex flex-col">
                    <div className="flex items-center justify-between text-[9px] font-bold px-2 mb-2">
                      <span>9:41</span>
                      <div className="w-16 h-3.5 rounded-full bg-black" />
                      <span>5G</span>
                    </div>
                    <div className="text-xs sm:text-sm font-bold mb-3 px-1">Your Chats</div>
                    <div className="space-y-2.5 text-xs flex-1">
                      <div className="flex items-center gap-2.5 p-2 rounded-2xl bg-pink-50 border border-pink-100">
                        <img src={IMG_GREEN} alt="" width="36" height="36" loading="lazy" decoding="async" className="w-9 h-9 rounded-full object-cover shrink-0" />
                        <div className="min-w-0">
                          <div className="font-bold truncate">Meera Iyer</div>
                          <div className="text-[10px] text-slate-700 truncate">Namaste! Nice to connect</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5 p-2 rounded-2xl bg-slate-50">
                        <img src={IMG_PINK} alt="" width="36" height="36" loading="lazy" decoding="async" className="w-9 h-9 rounded-full object-cover shrink-0" />
                        <div className="min-w-0">
                          <div className="font-bold truncate">Ananya Sharma</div>
                          <div className="text-[10px] text-slate-700 truncate">Looking forward to talking</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5 p-2 rounded-2xl bg-slate-50">
                        <img src={IMG_HERO_COUPLE} alt="" width="36" height="36" loading="lazy" decoding="async" className="w-9 h-9 rounded-full object-cover shrink-0" />
                        <div className="min-w-0">
                          <div className="font-bold truncate">Rohan &amp; Family</div>
                          <div className="text-[10px] text-slate-700 truncate">Family intro scheduled</div>
                        </div>
                      </div>
                    </div>
                    <div className="w-16 h-1 rounded-full bg-slate-300 mx-auto mt-2" />
                  </div>
                </div>

                {/* Right Silver iPhone */}
                <div className="w-[205px] sm:w-[255px] rounded-[40px] sm:rounded-[46px] bg-gradient-to-b from-slate-300 via-slate-500 to-slate-700 p-[4px] shadow-[0_30px_70px_-15px_rgba(0,0,0,0.45)] -mt-4 animate-float-reverse z-10">
                  <div className="rounded-[36px] sm:rounded-[42px] bg-white text-slate-900 p-3.5 sm:p-4 min-h-[390px] sm:min-h-[470px] flex flex-col">
                    <div className="flex items-center justify-between text-[9px] font-bold px-2 mb-2">
                      <span>9:41</span>
                      <div className="w-16 h-3.5 rounded-full bg-black" />
                      <span>5G</span>
                    </div>
                    <div className="flex items-center gap-2.5 pb-2.5 border-b border-slate-100">
                      <img src={IMG_GREEN} alt="" width="36" height="36" loading="lazy" decoding="async" className="w-9 h-9 rounded-full object-cover" />
                      <div>
                        <div className="text-xs font-bold">Meera Iyer</div>
                        <div className="text-[10px] text-emerald-700 font-semibold">● Mutual Match</div>
                      </div>
                    </div>
                    <div className="space-y-2.5 py-4 text-[11px] flex-1">
                      <div className="bg-slate-100 rounded-2xl rounded-bl-sm px-3 py-2 max-w-[85%] leading-relaxed">
                        Namaste! Both families liked your profile.
                      </div>
                      <div className="bg-[#8B154A] text-white rounded-2xl rounded-br-sm px-3 py-2 max-w-[85%] ml-auto leading-relaxed shadow-sm">
                        Namaste! Happy to connect respectfully.
                      </div>
                      <div className="bg-slate-100 rounded-2xl rounded-bl-sm px-3 py-2 max-w-[80%] leading-relaxed">
                        Shall we schedule a family call this weekend?
                      </div>
                    </div>
                    <div className="mt-auto px-3 py-2 rounded-full bg-slate-100 text-[10px] text-slate-600">
                      Write a respectful message...
                    </div>
                    <div className="w-16 h-1 rounded-full bg-slate-300 mx-auto mt-2.5" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4. Verified Profiles */}
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 lg:order-2 space-y-4">
              <h2 className="font-serif-brand text-3xl sm:text-4xl font-bold">
                {t('verifiedTitle')}
              </h2>
              <p className="text-sm sm:text-base leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                {t('verifiedDesc')}
              </p>
            </div>
            <div className="lg:col-span-7 lg:order-1 flex justify-center py-4">
              <div className="flex items-center justify-center w-full max-w-[560px]">
                {/* Left Rose-Gold iPhone */}
                <div className="w-[195px] sm:w-[245px] rounded-[38px] sm:rounded-[44px] bg-gradient-to-b from-[#E8C5B5] via-[#D8AE9E] to-[#C29484] p-[4px] shadow-[0_25px_60px_-15px_rgba(0,0,0,0.38)] -mr-5 sm:-mr-7 mt-4 animate-float-slow">
                  <div className="rounded-[34px] sm:rounded-[40px] bg-white text-slate-900 p-3 sm:p-3.5 min-h-[370px] sm:min-h-[450px] flex flex-col">
                    <div className="flex items-center justify-between text-[9px] font-bold px-2 mb-2">
                      <span>9:41</span>
                      <div className="w-16 h-3.5 rounded-full bg-black" />
                      <span>5G</span>
                    </div>
                    <div className="relative flex-1 rounded-3xl overflow-hidden">
                      <img src={IMG_PINK} alt="" width="240" height="380" loading="lazy" decoding="async" className="w-full h-full object-cover object-top" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                      <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-emerald-700 text-white text-[10px] font-bold flex items-center gap-1 shadow">
                        <BadgeCheck className="w-3.5 h-3.5" /> Verified
                      </span>
                      <div className="absolute bottom-3 left-3 right-3 text-white">
                        <div className="text-sm font-bold">Ananya, 25</div>
                        <div className="text-[11px] opacity-90">MBBS · Delhi NCR</div>
                      </div>
                    </div>
                    <div className="w-16 h-1 rounded-full bg-slate-300 mx-auto mt-2.5" />
                  </div>
                </div>

                {/* Right Titanium-Blue iPhone */}
                <div className="w-[205px] sm:w-[255px] rounded-[40px] sm:rounded-[46px] bg-gradient-to-b from-[#6B8EC2] via-[#3A5A8C] to-[#1E3356] p-[4px] shadow-[0_30px_70px_-15px_rgba(0,0,0,0.5)] -mt-4 animate-float-reverse z-10">
                  <div className="rounded-[36px] sm:rounded-[42px] bg-[#0F172A] text-white p-3.5 sm:p-4 min-h-[390px] sm:min-h-[470px] flex flex-col justify-between">
                    <div className="flex items-center justify-between text-[9px] font-bold px-2">
                      <span>9:41</span>
                      <div className="w-16 h-3.5 rounded-full bg-black" />
                      <span>5G</span>
                    </div>
                    <div className="flex-1 flex flex-col items-center justify-center text-center space-y-4">
                      <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center shadow-lg">
                        <BadgeCheck className="w-8 h-8 text-emerald-400" />
                      </div>
                      <div className="text-base sm:text-lg font-bold">3-Step Verification</div>
                      <div className="w-full space-y-2.5 text-left text-xs bg-white/5 rounded-3xl p-4 border border-white/10">
                        <div className="flex items-center justify-between">
                          <span>1. OTP Mobile Check</span>
                          <span className="text-emerald-400 font-bold">✓</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>2. Govt ID Check</span>
                          <span className="text-emerald-400 font-bold">✓</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>3. Live Selfie Match</span>
                          <span className="text-emerald-400 font-bold">✓</span>
                        </div>
                      </div>
                    </div>
                    <div className="w-16 h-1 rounded-full bg-white/30 mx-auto" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* APP PREVIEW / TOUR */}
      <section id="app-preview" className="py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-flex items-center px-3.5 py-1 rounded-full text-xs font-bold badge-verified">
              {t('appTourBadge')} · Coming Soon
            </span>
            <h2 className="font-serif-brand text-3xl sm:text-5xl font-bold leading-[1.15]">
              {t('appTourTitle')}
            </h2>
            <p className="text-sm sm:text-base max-w-lg" style={{ color: 'var(--text-muted)' }}>
              {t('appTourDesc')}
            </p>

            <div className="space-y-3 max-w-md pt-1">
              {[
                { key: 'discover', num: '1', label: t('tourTab1'), desc: t('tourTab1Desc') },
                { key: 'biodata', num: '2', label: t('tourTab2'), desc: t('tourTab2Desc') },
                { key: 'chat', num: '3', label: t('tourTab3'), desc: t('tourTab3Desc') },
                { key: 'privacy', num: '4', label: t('tourTab4'), desc: t('tourTab4Desc') },
              ].map((tab) => {
                const active = activeShowcase === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveShowcase(tab.key)}
                    className={`w-full text-left flex items-center gap-3.5 px-4 py-3 rounded-2xl border transition ${active
                      ? 'bg-[#8B154A] border-[#8B154A] text-white shadow-lg'
                      : 'surface-card hover:border-pink-500/40'
                      }`}
                  >
                    <span className="w-8 h-8 rounded-xl bg-amber-100 text-amber-900 font-bold text-xs flex items-center justify-center shrink-0">
                      {tab.num}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-bold leading-tight">{tab.label}</div>
                      <div
                        className={`text-xs mt-0.5 ${active ? 'text-pink-100/90' : ''}`}
                        style={!active ? { color: 'var(--text-muted)' } : undefined}
                      >
                        {tab.desc}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-6 flex justify-center">
            <div className="w-full max-w-[340px] rounded-[44px] p-3 bg-slate-950 border-[6px] border-slate-800 shadow-[0_30px_70px_-15px_rgba(0,0,0,0.5)]">
              <div className="w-20 h-4 rounded-full bg-black mx-auto mb-2.5" />
              <div
                className="rounded-[32px] overflow-hidden min-h-[470px] flex flex-col justify-between"
                style={{ background: 'var(--bg-page)' }}
              >
                {activeShowcase === 'discover' && (
                  <>
                    <div className="p-4 space-y-3 animate-fade-up">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <LaventraLogoMark className="w-6 h-6 shrink-0" />
                          <div className="font-serif-brand font-bold text-base">
                            thelaventra
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold badge-verified">
                          Verified
                        </span>
                      </div>
                      <div className="surface-card rounded-2xl overflow-hidden">
                        <div className="relative aspect-[4/3]">
                          <img
                            src={IMG_GREEN}
                            alt="Meera Iyer"
                            className="w-full h-full object-cover object-top"
                          />
                          <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-semibold badge-match">
                            88% Match
                          </span>
                        </div>
                        <div className="p-3.5 space-y-2">
                          <div>
                            <div className="font-serif-brand font-bold text-base">
                              Meera Iyer, 26
                            </div>
                            <div
                              className="text-[11px]"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              Bengaluru · Product Manager · MBA (IIM)
                            </div>
                          </div>
                          <div className="flex items-center justify-center gap-3 pt-1">
                            <span className="w-9 h-9 rounded-full surface-subtle border flex items-center justify-center">
                              <X className="w-4 h-4 text-slate-500" />
                            </span>
                            <span className="w-10 h-10 rounded-full bg-amber-500/15 border border-amber-400/40 flex items-center justify-center">
                              <Sparkles className="w-4 h-4 text-amber-500" />
                            </span>
                            <span className="w-9 h-9 rounded-full bg-pink-500/15 border border-pink-500/40 flex items-center justify-center">
                              <Heart className="w-4 h-4 text-pink-500 fill-pink-500" />
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              if (!isAuthenticated) onOpenOtpModal();
                              else if (profiles[0]?.id) onOpenDetail(profiles[0].id);
                              else onNavigate('matches');
                            }}
                            className="w-full py-2 rounded-xl btn-primary text-[11px] font-semibold"
                          >
                            Open Detail Page
                          </button>
                        </div>
                      </div>
                    </div>
                    <div
                      className="px-4 py-2.5 border-t flex justify-between items-center text-[10px]"
                      style={{ borderColor: 'var(--border-soft)' }}
                    >
                      <span className="flex flex-col items-center gap-0.5 text-[#9D174D] font-bold">
                        <Home className="w-4 h-4" />
                        <span>Home</span>
                      </span>
                      <span className="flex flex-col items-center gap-0.5 opacity-70">
                        <Sparkles className="w-4 h-4" />
                        <span>Matches</span>
                      </span>
                      <span className="flex flex-col items-center gap-0.5 opacity-70">
                        <Heart className="w-4 h-4" />
                        <span>Liked</span>
                      </span>
                      <span className="flex flex-col items-center gap-0.5 opacity-70">
                        <MessageCircle className="w-4 h-4" />
                        <span>Chat</span>
                      </span>
                      <span className="flex flex-col items-center gap-0.5 opacity-70">
                        <User className="w-4 h-4" />
                        <span>Profile</span>
                      </span>
                    </div>
                  </>
                )}

                {activeShowcase === 'biodata' && (
                  <>
                    <div className="p-4 space-y-3 animate-fade-up">
                      <div className="relative h-32 rounded-2xl overflow-hidden">
                        <img
                          src={IMG_PINK}
                          alt="Ananya"
                          className="w-full h-full object-cover object-top"
                        />
                        <div className="absolute bottom-2 left-3 text-white font-serif-brand font-bold text-base drop-shadow">
                          Ananya Sharma, 24
                        </div>
                      </div>
                      <div className="surface-card rounded-2xl p-3 text-[11px] space-y-1.5">
                        <div className="flex justify-between">
                          <span style={{ color: 'var(--text-muted)' }}>
                            Profession
                          </span>
                          <span className="font-semibold">
                            Doctor (Resident)
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span style={{ color: 'var(--text-muted)' }}>
                            Education
                          </span>
                          <span className="font-semibold">MBBS · AIIMS</span>
                        </div>
                        <div className="flex justify-between">
                          <span style={{ color: 'var(--text-muted)' }}>
                            Family
                          </span>
                          <span className="font-semibold">
                            Nuclear · Upper Middle
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (!isAuthenticated) onOpenOtpModal();
                          else if (profiles[0]?.id) onOpenDetail(profiles[0].id);
                          else onNavigate('matches');
                        }}
                        className="w-full py-2.5 rounded-xl btn-primary text-xs font-bold"
                      >
                        View Full Detail Page
                      </button>
                    </div>
                    <div
                      className="px-5 py-3 border-t text-center text-[10px] opacity-70"
                      style={{ borderColor: 'var(--border-soft)' }}
                    >
                      Full Dating Profile Card
                    </div>
                  </>
                )}

                {activeShowcase === 'chat' && (
                  <div className="p-4 flex-1 flex flex-col gap-2.5 animate-fade-up text-[11px]">
                    <div
                      className="font-bold text-xs pb-2 border-b"
                      style={{ borderColor: 'var(--border-soft)' }}
                    >
                      Ananya Sharma · Online
                    </div>
                    <div className="surface-subtle rounded-2xl p-3 max-w-[85%]">
                      Namaste! Would love to connect with you and your family.
                    </div>
                    <div className="btn-primary rounded-2xl p-3 max-w-[80%] ml-auto">
                      Namaste Ananya ji! Happy to connect.
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        isAuthenticated ? onNavigate('chat') : onOpenOtpModal()
                      }
                      className="mt-auto w-full py-2.5 rounded-xl btn-primary text-xs font-bold"
                    >
                      Open Live Chat Page
                    </button>
                  </div>
                )}

                {activeShowcase === 'privacy' && (
                  <>
                    <div className="p-4 space-y-3 animate-fade-up">
                      <div className="font-serif-brand font-bold text-base">
                        Theme &amp; Privacy
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => onSetTheme('light')}
                          className={`flex-1 py-1.5 rounded-full text-xs font-semibold ${theme === 'light' ? 'btn-primary' : 'btn-secondary'
                            }`}
                        >
                          Light
                        </button>
                        <button
                          type="button"
                          onClick={() => onSetTheme('dark')}
                          className={`flex-1 py-1.5 rounded-full text-xs font-semibold ${theme === 'dark' ? 'btn-primary' : 'btn-secondary'
                            }`}
                        >
                          Dark
                        </button>
                      </div>
                      <div className="surface-card rounded-2xl p-3 text-xs space-y-2">
                        <div className="flex justify-between">
                          <span>Hide Phone Number</span>
                          <span className="text-emerald-500 font-bold">ON</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Photo Privacy</span>
                          <span className="font-semibold">Matches Only</span>
                        </div>
                      </div>
                    </div>
                    <div
                      className="px-5 py-3 border-t text-center text-[10px] opacity-70"
                      style={{ borderColor: 'var(--border-soft)' }}
                    >
                      Live theme preview
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BROWSE PROFILES (Authenticated Only) */}
      {isAuthenticated && (
        <section
          id="matches"
          className="py-16 sm:py-20 border-t"
          style={{
            background: 'var(--bg-subtle)',
            borderColor: 'var(--border-soft)',
          }}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
              <div>
                <span className="px-3 py-1 rounded-full text-xs font-bold badge-verified">
                  Verified Profiles
                </span>
                <h2 className="font-serif-brand text-3xl sm:text-4xl font-bold mt-2">
                  Browse Handpicked Matches
                </h2>
                <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
                  Click any profile card to open its dedicated detail page.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search name, city..."
                    className="pl-9 pr-3.5 py-2 rounded-xl input-surface text-sm w-48 sm:w-56"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setAdvancedFiltersOpen(true)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${
                    activeFilterChips.length > 0 ? 'btn-primary border-transparent' : 'btn-secondary'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Filters{activeFilterChips.length ? ` (${activeFilterChips.length})` : ''}</span>
                </button>
                <div className="flex flex-wrap gap-1.5">
                  {filterChips.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        if (c === 'Near Me' && !userCityLower && !userStateLower) {
                          onShowToast?.('Add your city in Profile to filter Near Me matches', 'info');
                        }
                        setCommunity(c);
                      }}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${community === c ? 'btn-primary' : 'btn-secondary'
                        }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {!filteredProfiles.length ? (
                <div className="sm:col-span-2 xl:col-span-3 surface-card rounded-3xl p-10 text-center space-y-3">
                  <div className="font-serif-brand text-xl font-bold">
                    No matching profiles found
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCommunity('All');
                      setSearch('');
                    }}
                    className="px-5 py-2 rounded-xl btn-primary text-xs font-bold"
                  >
                    Show All Profiles
                  </button>
                </div>
              ) : (
                displayedProfiles.map((p) => (
                  <article
                    key={p.id}
                    onClick={() => onOpenDetail(p.id)}
                    className="surface-card rounded-3xl overflow-hidden flex flex-col group hover:-translate-y-1 transition cursor-pointer"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden">
                      <ProfileImage
                        src={p.photo}
                        alt={p.name}
                        className="w-full h-full object-cover object-top group-hover:scale-105 transition duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/15" />
                      {p.verified && (
                        <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-semibold badge-verified flex items-center gap-1">
                          <BadgeCheck className="w-3.5 h-3.5" /> Verified
                        </span>
                      )}
                      <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full text-xs font-semibold badge-match">
                        ✦ {p.match}% Match
                      </span>
                      {p.online && (
                        <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full text-[11px] bg-black/65 text-emerald-300 font-medium">
                          ● Online
                        </span>
                      )}
                    </div>
                    <div className="p-5 flex-1 flex flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-serif-brand text-xl font-bold group-hover:text-pink-600 transition">
                            {p.name}, {p.age}
                          </h3>
                          <div
                            className="text-xs font-medium mt-0.5"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {p.religion} · {p.community}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleLike(p.id);
                          }}
                          title="Like Profile"
                          className="w-9 h-9 rounded-xl surface-subtle flex items-center justify-center shrink-0"
                        >
                          <Heart
                            className={`w-4 h-4 ${p.liked ? 'fill-pink-600 text-pink-600' : ''
                              }`}
                          />
                        </button>
                      </div>
                      <div
                        className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <span>📍 {p.city}</span>
                        <span>📏 {p.height}</span>
                        <span>💼 {p.profession}</span>
                      </div>
                      <p
                        className="mt-3 text-xs sm:text-sm leading-relaxed line-clamp-2 flex-1"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {p.bio}
                      </p>
                      <div
                        className="mt-4 pt-3 border-t flex gap-2"
                        style={{ borderColor: 'var(--border-soft)' }}
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenDetail(p.id);
                          }}
                          className="px-3.5 py-2.5 rounded-xl btn-secondary text-xs font-semibold"
                        >
                          View Page
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (p.status === 'mutual') onOpenChat(p.id);
                            else onSendInterest(p.id);
                          }}
                          className={`flex-1 py-2.5 rounded-xl ${p.status !== 'none'
                            ? 'surface-subtle opacity-80'
                            : 'btn-primary'
                            } text-xs font-semibold flex items-center justify-center gap-1.5`}
                        >
                          {p.status === 'mutual' ? (
                            <>
                              <MessageCircle className="w-3.5 h-3.5" /> Mutual Match
                            </>
                          ) : p.status === 'sent' ? (
                            <>
                              <Check className="w-3.5 h-3.5" /> Interest Sent
                            </>
                          ) : (
                            <>
                              <Send className="w-3.5 h-3.5" /> Send Interest
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </article>
                ))
              )}
            </div>

            {(visibleCount < filteredProfiles.length || hasMoreProfiles || isFetchingMore) && (
              <div ref={loadMoreRef} className="mt-6 min-h-[24px] flex justify-center">
                {isFetchingMore && (
                  <span className="px-4 py-2 rounded-full surface-subtle text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                    Loading more matches...
                  </span>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* MEMBERSHIP PLANS */}
      <section id="membership" className="py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10 space-y-3">
            <span className="px-3 py-1 rounded-full text-xs font-bold badge-verified">
              {t('transparentPricing')}
            </span>
            <h2 className="font-serif-brand text-3xl sm:text-4xl font-bold">
              {t('choosePlan')}
            </h2>
            <div className="inline-flex items-center p-1 rounded-2xl surface-subtle mt-2">
              <button
                type="button"
                onClick={() => setBilling('weekly')}
                className={`px-4 py-2 rounded-xl text-xs font-bold ${billing === 'weekly' ? 'btn-primary' : ''
                  }`}
              >
                Weekly
              </button>
              <button
                type="button"
                onClick={() => setBilling('monthly')}
                className={`px-4 py-2 rounded-xl text-xs font-bold ${billing === 'monthly' ? 'btn-primary' : ''
                  }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBilling('annual')}
                className={`px-4 py-2 rounded-xl text-xs font-bold ${billing === 'annual' ? 'btn-primary' : ''
                  }`}
              >
                Annual (Save 20%)
              </button>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {plansLoading && plans.length === 0 ? (
              Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="surface-card rounded-3xl p-5 h-72 animate-pulse space-y-4"
                >
                  <div className="h-5 w-24 rounded-full bg-pink-500/15" />
                  <div className="h-7 w-32 rounded-xl bg-pink-500/15" />
                  <div className="space-y-2 pt-2">
                    <div className="h-3 w-full rounded bg-pink-500/10" />
                    <div className="h-3 w-5/6 rounded bg-pink-500/10" />
                    <div className="h-3 w-4/6 rounded bg-pink-500/10" />
                  </div>
                </div>
              ))
            ) : plansError && plans.length === 0 ? (
              <div className="sm:col-span-2 lg:col-span-4 surface-card rounded-3xl p-8 text-center space-y-3">
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                  Membership plans are waking up from the server.
                </p>
                {onRetryPlans && (
                  <button
                    type="button"
                    onClick={onRetryPlans}
                    className="px-5 py-2.5 rounded-xl btn-primary text-xs font-bold"
                  >
                    Reload Plans
                  </button>
                )}
              </div>
            ) : (
              plans.map((plan) => {
                const price =
                  billing === 'weekly'
                    ? (plan.weekly ?? (plan.monthly > 0 ? Math.max(1, Math.round(plan.monthly * 0.35)) : 0))
                    : billing === 'annual'
                      ? plan.annual
                      : plan.monthly;
                const isActive =
                  isAuthenticated && normalizedUserPlan ===
                  String(plan.id || '').toLowerCase();
                const blockedByActivePlan = hasPaidPlan && !isActive && plan.id !== 'free';
                const isPlanActionDisabled = isActive || blockedByActivePlan;
                return (
                  <div
                    key={plan.id}
                    className={`surface-card rounded-3xl p-5 flex flex-col relative ${plan.highlight ? 'ring-2 ring-amber-500' : ''
                      }`}
                  >
                    {plan.badge ? (
                      <span
                        className={`self-start mb-3 px-3 py-1 rounded-full text-[11px] font-bold ${plan.highlight ? 'btn-gold' : 'badge-verified'
                          }`}
                      >
                        {plan.badge}
                      </span>
                    ) : (
                      <div className="h-6 mb-3" />
                    )}
                    <div className="flex items-baseline justify-between gap-2">
                      <div>
                        <h3 className="font-serif-brand text-xl font-bold">
                          {plan.name}
                        </h3>
                        <p
                          className="text-[11px]"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {plan.subtitle}
                        </p>
                      </div>
                      <div className="text-right">
                        <div
                          className="text-2xl font-bold"
                          style={{ color: 'var(--brand-primary)' }}
                        >
                          ₹{price}
                        </div>
                        <div
                          className="text-[10px]"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {price === 0 ? 'Forever' : billing === 'weekly' ? '/wk' : billing === 'annual' ? `/mo · ₹${price * 12}/yr` : '/mo'}
                        </div>
                      </div>
                    </div>
                    <ul className="mt-4 space-y-2 text-xs flex-1">
                      {(plan.features || []).map((f) => (
                        <li key={f} className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      disabled={isPlanActionDisabled}
                      onClick={() => onOpenPlanModal(plan.id, billing)}
                      className={`mt-5 w-full py-2.5 rounded-xl ${isPlanActionDisabled
                        ? 'surface-subtle opacity-80'
                        : plan.highlight
                          ? 'btn-gold'
                          : 'btn-primary'
                        } text-xs font-bold`}
                    >
                      {isActive ? '✓ Active Plan' : blockedByActivePlan ? 'Cancel current plan first' : hasPaidPlan && plan.id === 'free' ? 'Cancel current plan' : `Choose ${plan.name}`}
                    </button>
                  </div>
                );
              })
            )}
          </div>

          <div className="mt-8 text-center">
            <button
              type="button"
              onClick={() => setShowCompare((s) => !s)}
              className="px-5 py-2.5 rounded-xl btn-secondary text-xs font-semibold inline-flex items-center gap-2"
            >
              <span>Compare All Plan Features</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform ${showCompare ? 'rotate-180' : ''
                  }`}
              />
            </button>
          </div>

          {showCompare && plans.length > 0 && (
            <div className="mt-6 surface-card rounded-3xl overflow-x-auto p-5 animate-fade-up">
              <table className="w-full text-xs sm:text-sm text-left">
                <thead>
                  <tr
                    className="border-b"
                    style={{ borderColor: 'var(--border-soft)' }}
                  >
                    <th className="py-2.5">Feature</th>
                    {plans.map((pl) => (
                      <th
                        key={pl.id}
                        className={`py-2.5 ${pl.highlight ? 'text-amber-500' : ''}`}
                      >
                        {pl.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody
                  className="divide-y"
                  style={{ borderColor: 'var(--border-soft)' }}
                >
                  <tr>
                    <td className="py-2.5 font-medium">Daily Interests</td>
                    {plans.map((pl) => (
                      <td key={pl.id}>{pl.limits?.dailyInterests ?? '—'}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 font-medium">Direct Chat</td>
                    {plans.map((pl) => (
                      <td key={pl.id}>{pl.limits?.directChat ? 'Included' : '—'}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 font-medium">Verified Contacts</td>
                    {plans.map((pl) => (
                      <td key={pl.id}>{pl.limits?.viewContacts ? 'Included' : '—'}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 font-medium">Profile Boost</td>
                    {plans.map((pl) => (
                      <td key={pl.id}>{pl.limits?.profileBoost || 'Standard'}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 font-medium">Relationship Manager</td>
                    {plans.map((pl) => (
                      <td key={pl.id}>{pl.limits?.dedicatedAdvisor ? 'Dedicated' : '—'}</td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* STORIES */}
      <section
        id="stories"
        className="py-16 border-t"
        style={{
          background: 'var(--bg-subtle)',
          borderColor: 'var(--border-soft)',
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="font-serif-brand text-3xl sm:text-4xl font-bold">
              {t('storiesTitle')}
            </h2>
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="surface-card rounded-3xl p-6 space-y-3">
              <div className="text-amber-500 text-sm font-bold">★★★★★</div>
              <p className="text-sm leading-relaxed">
                &ldquo;Both our parents loved how transparent the family bio-data
                was. We connected in October and got married in Udaipur!&rdquo;
              </p>
              <div className="font-serif-brand font-bold">
                Rohan &amp; Aditi · Bengaluru &amp; Pune
              </div>
            </div>
            <div className="surface-card rounded-3xl p-6 space-y-3">
              <div className="text-amber-500 text-sm font-bold">★★★★★</div>
              <p className="text-sm leading-relaxed">
                &ldquo;Zero spam calls, genuine verified profiles, and very
                respectful conversations from day one.&rdquo;
              </p>
              <div className="font-serif-brand font-bold">
                Kabir &amp; Niharika · Delhi NCR
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-16 sm:py-20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <h2 className="font-serif-brand text-3xl font-bold text-center mb-8">
            {t('faqTitle')}
          </h2>
          <div className="space-y-3">
            {FAQS.map((item, idx) => (
              <div
                key={item.q}
                className="surface-card rounded-2xl overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                  className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-semibold text-sm"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform ${openFaq === idx ? 'rotate-180 text-pink-600' : ''
                      }`}
                  />
                </button>
                {openFaq === idx && (
                  <div
                    className="px-5 pb-4 text-xs sm:text-sm leading-relaxed border-t pt-3"
                    style={{
                      color: 'var(--text-muted)',
                      borderColor: 'var(--border-soft)',
                    }}
                  >
                    {item.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* APP DOWNLOAD CTA */}
      <section className="py-10 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto relative overflow-hidden brand-gradient rounded-[32px] p-7 sm:p-12 text-white flex flex-col lg:flex-row items-center justify-between gap-10 shadow-2xl">
          {/* Concentric decorative rings on right */}
          <div aria-hidden="true" className="hidden lg:block absolute -right-12 -top-16 w-[420px] h-[420px] rounded-full border border-white/10 pointer-events-none" />
          <div aria-hidden="true" className="hidden lg:block absolute right-4 top-0 w-[300px] h-[300px] rounded-full border border-white/10 pointer-events-none" />

          <div className="relative z-10 space-y-4 max-w-xl w-full">
            <h2 className="font-serif-brand text-3xl sm:text-5xl font-bold leading-[1.12]">
              {t('ctaTitle')}
            </h2>
            <p className="text-sm sm:text-base text-pink-100/90 max-w-md">
              {t('ctaDesc')}
            </p>
            <form
              onSubmit={handleAppLinkSubmit}
              className="flex flex-col sm:flex-row gap-2.5 pt-1 max-w-md"
            >
              <input
                type="tel"
                maxLength={10}
                value={appLinkPhone}
                onChange={(e) => setAppLinkPhone(e.target.value)}
                placeholder="Enter 10-digit mobile"
                className="flex-1 px-4 py-3 rounded-2xl bg-white text-slate-900 placeholder:text-slate-400 text-sm font-medium focus:outline-none shadow-sm"
                required
              />
              <button
                type="submit"
                className="px-6 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-900 text-sm font-bold transition shadow-md shrink-0"
              >
                {t('sendLink')}
              </button>
            </form>
            <div className="pt-1">
              <button
                type="button"
                onClick={() =>
                  onOpenInfoModal(
                    'thelaventra on Google Play',
                    'The thelaventra Android app is currently under development and will be available on Google Play soon.'
                  )
                }
                className="px-4 py-2.5 rounded-2xl bg-black/75 hover:bg-black/90 border border-white/20 flex items-center gap-3 transition shadow-md"
              >
                <svg className="w-6 h-6 shrink-0" viewBox="0 0 24 24" fill="none">
                  <path d="M3.6 2.3C3.2 2.7 3 3.3 3 4.1v15.8c0 .8.2 1.4.6 1.8l.1.1 8.9-8.9v-.2L3.7 2.2l-.1.1z" fill="#32BBFF" />
                  <path d="M15.6 15.8l-3-3v-.2l3-3 .1.1 3.5 2c1 .6 1 1.5 0 2.1l-3.5 2-.1 0z" fill="#FFCE00" />
                  <path d="M15.7 15.7L12.6 12.6 3.6 21.6c.3.3.9.4 1.6 0l10.5-5.9z" fill="#F14336" />
                  <path d="M15.7 8.3L5.2 2.4c-.7-.4-1.3-.3-1.6 0l9 9 3.1-3.1z" fill="#00F076" />
                </svg>
                <div className="text-left leading-tight">
                  <div className="text-[10px] uppercase tracking-wider text-white/75 font-semibold">
                    GET IT ON
                  </div>
                  <div className="text-sm font-bold text-white">Google Play</div>
                </div>
              </button>
            </div>
          </div>

          {/* Tilted iPhone Preview Mockup */}
          <div className="relative z-10 lg:pr-6 flex justify-center">
            <div className="relative w-[225px] sm:w-[240px] h-[440px] sm:h-[470px] rounded-[42px] bg-[#140910] p-[8px] shadow-[0_24px_60px_rgba(0,0,0,0.45)] ring-1 ring-white/20 rotate-3 hover:rotate-0 transition-transform duration-300">
              {/* Side iPhone Hardware Buttons */}
              <div className="absolute -left-[3px] top-24 w-[3px] h-7 rounded-l bg-[#2d1826]" />
              <div className="absolute -left-[3px] top-34 w-[3px] h-11 rounded-l bg-[#2d1826]" />
              <div className="absolute -right-[3px] top-28 w-[3px] h-14 rounded-r bg-[#2d1826]" />

              {/* iPhone Screen */}
              <div className="w-full h-full rounded-[34px] bg-gradient-to-b from-[#fffbfd] to-[#fdf3f8] text-slate-900 px-3.5 pt-2.5 pb-2.5 flex flex-col justify-between overflow-hidden">
                <div>
                  {/* Status Bar + Dynamic Island */}
                  <div className="flex items-center justify-between px-2 mb-3">
                    <span className="text-[10px] font-bold text-slate-800">9:41</span>
                    <div className="w-20 h-4 rounded-full bg-[#12070e] flex items-center justify-end px-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#2e1b3b]" />
                    </div>
                    <span className="text-[10px] font-semibold text-slate-700">5G</span>
                  </div>

                  {/* App Header */}
                  <div className="flex items-center justify-between px-1 mb-3">
                    <div className="font-serif-brand text-lg font-bold text-[#6B1246]">
                      thelaventra
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[9px] font-bold border border-emerald-200">
                      Verified
                    </span>
                  </div>

                  {/* Match Card Notification */}
                  <div className="rounded-2xl bg-white border border-pink-100 p-2.5 flex items-center gap-2.5 shadow-xs mb-3">
                    <div className="w-8 h-8 rounded-full bg-pink-50 flex items-center justify-center shrink-0">
                      <Heart className="w-4 h-4 fill-[#A01D5E] text-[#A01D5E]" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-slate-900">New match · 94%</div>
                      <div className="text-[10px] text-slate-500 truncate">Someone liked your profile</div>
                    </div>
                  </div>

                  {/* Chat Preview */}
                  <div className="space-y-2 px-0.5">
                    <div className="inline-block px-3 py-2 rounded-2xl rounded-bl-sm bg-pink-50 text-slate-800 text-[11px] font-medium">
                      Namaste! 🙏
                    </div>
                    <div className="flex justify-end">
                      <div className="inline-block px-3 py-2 rounded-2xl rounded-br-sm bg-[#8B154A] text-white text-[11px] font-medium shadow-xs">
                        Hello, nice to meet you
                      </div>
                    </div>
                    <div className="inline-block px-3 py-2 rounded-2xl rounded-bl-sm bg-pink-50 text-slate-800 text-[11px] font-medium">
                      Our families would love to connect ✨
                    </div>
                  </div>
                </div>

                {/* Bottom Input Bar + Home Indicator */}
                <div className="space-y-2.5 pt-2">
                  <div className="h-8 rounded-full bg-white border border-slate-200 px-3 flex items-center justify-between text-[10px] text-slate-600">
                    <span>Type a message...</span>
                    <span className="w-5 h-5 rounded-full bg-[#8B154A] text-white flex items-center justify-center text-[9px] font-bold">
                      →
                    </span>
                  </div>
                  <div className="w-24 h-1 rounded-full bg-slate-900/80 mx-auto" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer
        className="border-t pt-12 pb-8 mt-auto"
        style={{
          borderColor: 'var(--border-soft)',
          background: 'var(--bg-card)',
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-10 border-b" style={{ borderColor: 'var(--border-soft)' }}>
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <LaventraLogoMark className="w-8 h-8 shrink-0" />
                <span className="font-serif-brand font-bold text-2xl text-[var(--text-main)]">
                  thelaventra
                </span>
              </div>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                {t('footerTagline')}
              </p>
              <div className="flex items-center gap-2.5 pt-1">
                <a
                  href="https://www.linkedin.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Laventra on LinkedIn"
                  className="w-9 h-9 rounded-xl btn-secondary flex items-center justify-center hover:text-pink-600 transition"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" /><rect width="4" height="12" x="2" y="9" /><circle cx="4" cy="4" r="2" /></svg>
                </a>
                <a
                  href="https://www.instagram.com/thelaventra.com_/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="TheLaventra on Instagram"
                  className="w-9 h-9 rounded-xl btn-secondary flex items-center justify-center hover:text-pink-600 transition"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5" /><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" /><line x1="17.5" x2="17.51" y1="6.5" y2="6.5" /></svg>
                </a>
                <a
                  href="https://www.facebook.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Laventra on Facebook"
                  className="w-9 h-9 rounded-xl btn-secondary flex items-center justify-center hover:text-pink-600 transition"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" /></svg>
                </a>
              </div>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider">{t('footerExplore')}</h3>
              <ul className="space-y-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                <li><Link to="/about-us" className="hover:text-pink-600">About Us</Link></li>
                <li><Link to="/faq" className="hover:text-pink-600">FAQ</Link></li>
                <li><Link to="/dating" className="hover:text-pink-600">Dating in India</Link></li>
                <li><Link to="/free-dating" className="hover:text-pink-600">Free Dating</Link></li>
                <li><Link to="/membership" className="hover:text-pink-600">Membership Plans</Link></li>
                <li><Link to="/success-stories" className="hover:text-pink-600">Success Stories</Link></li>
                <li><Link to="/blog" className="hover:text-pink-600">Dating Blog</Link></li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider">{t('footerDiscover')}</h3>
              <ul className="space-y-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                <li><Link to="/dating-in-bangalore" className="hover:text-pink-600">Bangalore Dating</Link></li>
                <li><Link to="/dating-in-mumbai" className="hover:text-pink-600">Mumbai Dating</Link></li>
                <li><Link to="/dating-in-delhi" className="hover:text-pink-600">Delhi Dating</Link></li>
                <li><Link to="/dating-in-noida" className="hover:text-pink-600">Noida Dating</Link></li>
                <li><Link to="/dating-in-kolkata" className="hover:text-pink-600">Kolkata Dating</Link></li>
                <li><Link to="/dating-in-chandigarh" className="hover:text-pink-600">Chandigarh Dating</Link></li>
                <li><Link to="/free-dating" className="hover:text-pink-600">Free Dating</Link></li>
                <li><Link to="/serious-relationships" className="hover:text-pink-600">Serious Dating</Link></li>
                <li><Link to="/find-life-partner" className="hover:text-pink-600">Find Your Match</Link></li>
                <li><Link to="/dating" className="hover:text-pink-600">Verified Singles</Link></li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider">{t('footerSupport')}</h3>
              <ul className="space-y-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                <li><Link to="/safety-guidelines" className="hover:text-pink-600">Safety Guidelines</Link></li>
                <li><Link to="/privacy-policy" className="hover:text-pink-600">Privacy &amp; Safety</Link></li>
                <li><Link to="/terms" className="hover:text-pink-600">Terms &amp; Conditions</Link></li>
                <li><Link to="/refund-policy" className="hover:text-pink-600">Refund Policy</Link></li>
                <li><Link to="/contact-us" className="hover:text-pink-600">Contact Us</Link></li>
                <li><a href="mailto:support@thelaventra.com" className="hover:text-pink-600">support@thelaventra.com</a></li>
              </ul>
            </div>
          </div>

          <div
            className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs"
            style={{ color: 'var(--text-muted)' }}
          >
            <div>© {new Date().getFullYear()} TheLaventra. All rights reserved.</div>
            <div>{t('footerMadeWith')}</div>
          </div>
        </div>
      </footer>
    </div>
  );
}
