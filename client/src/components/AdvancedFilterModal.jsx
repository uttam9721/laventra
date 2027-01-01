/* eslint react-refresh/only-export-components: off */
import { useState } from 'react';
import { Crown, Lock, RotateCcw, SlidersHorizontal, Sparkles, X } from 'lucide-react';

const TIER_RANK = { free: 0, basic: 1, gold: 2, premium: 3 };

const CITIES_BY_STATE = {
  'Andhra Pradesh': ['Visakhapatnam', 'Vijayawada', 'Guntur', 'Tirupati', 'Kakinada'],
  Assam: ['Guwahati', 'Silchar', 'Dibrugarh', 'Jorhat'],
  Bihar: ['Patna', 'Gaya', 'Muzaffarpur', 'Bhagalpur', 'Darbhanga'],
  Chandigarh: ['Chandigarh'],
  Chhattisgarh: ['Raipur', 'Bhilai', 'Bilaspur', 'Korba'],
  Delhi: ['Delhi', 'New Delhi', 'Dwarka', 'Rohini', 'Saket'],
  Goa: ['Panaji', 'Margao', 'Vasco da Gama', 'Mapusa'],
  Gujarat: ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Gandhinagar', 'Bhavnagar'],
  Haryana: ['Gurugram', 'Faridabad', 'Panchkula', 'Panipat', 'Ambala', 'Karnal', 'Hisar', 'Rohtak'],
  'Himachal Pradesh': ['Shimla', 'Dharamshala', 'Solan', 'Mandi', 'Kullu'],
  Jharkhand: ['Ranchi', 'Jamshedpur', 'Dhanbad', 'Bokaro'],
  Karnataka: ['Bengaluru', 'Mysuru', 'Mangaluru', 'Hubballi', 'Belagavi'],
  Kerala: ['Kochi', 'Thiruvananthapuram', 'Kozhikode', 'Thrissur', 'Kollam'],
  'Madhya Pradesh': ['Bhopal', 'Indore', 'Gwalior', 'Jabalpur', 'Ujjain'],
  Maharashtra: ['Mumbai', 'Pune', 'Nagpur', 'Nashik', 'Thane', 'Aurangabad', 'Navi Mumbai'],
  Odisha: ['Bhubaneswar', 'Cuttack', 'Rourkela', 'Puri', 'Sambalpur'],
  Punjab: ['Ludhiana', 'Amritsar', 'Jalandhar', 'Mohali', 'Patiala', 'Bathinda', 'Pathankot'],
  Rajasthan: ['Jaipur', 'Udaipur', 'Jodhpur', 'Kota', 'Ajmer', 'Bikaner'],
  'Tamil Nadu': ['Chennai', 'Coimbatore', 'Madurai', 'Tiruchirappalli', 'Salem'],
  Telangana: ['Hyderabad', 'Warangal', 'Nizamabad', 'Karimnagar'],
  'Uttar Pradesh': ['Lucknow', 'Noida', 'Ghaziabad', 'Kanpur', 'Varanasi', 'Agra', 'Prayagraj', 'Meerut', 'Gorakhpur', 'Bareilly', 'Aligarh', 'Mathura'],
  Uttarakhand: ['Dehradun', 'Haridwar', 'Rishikesh', 'Haldwani', 'Nainital'],
  'West Bengal': ['Kolkata', 'Howrah', 'Siliguri', 'Durgapur', 'Asansol'],
};

const STATE_OPTIONS = Object.keys(CITIES_BY_STATE);

const ALL_CITIES = Array.from(new Set(Object.values(CITIES_BY_STATE).flat())).sort();

const COUNTRY_OPTIONS = [
  'India',
  'United States',
  'United Kingdom',
  'Canada',
  'Australia',
  'United Arab Emirates',
  'Singapore',
  'Germany',
  'Other',
];

function normalizeTier(raw) {
  const t = String(raw || 'free').trim().toLowerCase();
  if (t === 'silver') return 'basic';
  if (t === 'platinum') return 'premium';
  return Object.prototype.hasOwnProperty.call(TIER_RANK, t) ? t : 'free';
}

export const DEFAULT_ADVANCED_FILTERS = {
  gender: '',
  ageMin: 18,
  ageMax: 45,
  city: '',
  state: '',
  country: 'India',
  // Basic (₹49)
  heightMinInches: 58,
  heightMaxInches: 76,
  education: '',
  profession: '',
  relationshipGoal: '',
  maritalStatus: '',
  languages: [],
  hasPhoto: false,
  recentlyActive: false,
  // Gold (₹99)
  incomeMinLpa: '',
  incomeMaxLpa: '',
  religion: '',
  diet: '',
  smoking: '',
  drinking: '',
  verifiedOnly: false,
  distanceKm: '',
  interests: [],
  // Premium (₹149)
  recentlyJoined: false,
  mostActive: false,
  likedMeOnly: false,
  mutualInterestsOnly: false,
  minCompatibility: 0,
  sortBy: 'recommended',
};

const INTEREST_OPTIONS = [
  'Travel', 'Coffee', 'Music', 'Fitness', 'Reading', 'Cooking',
  'Photography', 'Movies', 'Art', 'Cricket', 'Hiking', 'Yoga',
  'Foodie', 'Gaming', 'Dancing', 'Tech',
];

const LANGUAGE_OPTIONS = [
  'English', 'Hindi', 'Punjabi', 'Marathi', 'Gujarati',
  'Bengali', 'Tamil', 'Telugu', 'Kannada', 'Malayalam', 'Odia',
];

const EDUCATION_OPTIONS = [
  'B.Tech / B.E.', 'MBA / PGDM', 'MBBS / MD', 'MCA / M.Tech',
  'BBA / B.Com', 'B.A. / M.A.', 'B.Sc / M.Sc', 'CA / CS', 'PhD',
];

const PROFESSION_OPTIONS = [
  'Software Engineer', 'Product Manager', 'Designer', 'Doctor',
  'Chartered Accountant', 'Entrepreneur', 'Consultant', 'Marketing',
  'Finance / Banking', 'Architect', 'Teacher / Professor', 'Civil Services',
];

function inchesToFeetLabel(inches) {
  const f = Math.floor(inches / 12);
  const i = inches % 12;
  return `${f}′${i}″`;
}

function LockBadge({ requiredPlan, userRank, onUpgrade }) {
  if (userRank >= TIER_RANK[requiredPlan]) return null;
  const labels = { basic: 'Basic ₹49', gold: 'Gold ₹99', premium: 'Premium ₹149' };
  return (
    <button
      type="button"
      onClick={() => onUpgrade?.(requiredPlan)}
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-600 hover:bg-amber-500/25 transition"
    >
      <Lock className="w-2.5 h-2.5" />
      <span>{labels[requiredPlan]}</span>
    </button>
  );
}

export default function AdvancedFilterModal({
  isOpen,
  onClose,
  initialFilters,
  onApply,
  userTier = 'free',
  onRequireUpgrade,
  totalResults,
}) {
  const [draft, setDraft] = useState(() => ({
    ...DEFAULT_ADVANCED_FILTERS,
    ...(initialFilters || {}),
  }));

  if (!isOpen) return null;

  const rank = TIER_RANK[normalizeTier(userTier)] ?? 0;

  const setField = (key, val, requiredPlan = 'free') => {
    if (rank < TIER_RANK[requiredPlan]) {
      onRequireUpgrade?.(requiredPlan, key);
      return;
    }
    setDraft((prev) => ({ ...prev, [key]: val }));
  };

  const toggleArrayItem = (key, item, requiredPlan) => {
    if (rank < TIER_RANK[requiredPlan]) {
      onRequireUpgrade?.(requiredPlan, key);
      return;
    }
    setDraft((prev) => {
      const list = Array.isArray(prev[key]) ? prev[key] : [];
      const next = list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
      return { ...prev, [key]: next };
    });
  };

  const handleReset = () => {
    setDraft({ ...DEFAULT_ADVANCED_FILTERS });
  };

  const handleApply = (e) => {
    e.preventDefault();
    onApply?.(draft);
    onClose?.();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
    >
      <form
        onSubmit={handleApply}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-3xl max-h-[90dvh] surface-card rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden shadow-2xl animate-fade-up"
      >
        {/* Header */}
        <div
          className="px-5 py-4 border-b flex items-center justify-between gap-3 shrink-0 bg-gradient-to-r from-pink-500/5 via-transparent to-amber-500/5"
          style={{ borderColor: 'var(--border-soft)' }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center shadow-xs"
              style={{ background: 'var(--brand-soft)', color: 'var(--brand-primary)' }}
            >
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-serif-brand text-lg font-bold">Advanced Search Filters</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-pink-500/15 text-pink-500 border border-pink-500/20">
                  {normalizeTier(userTier)}
                </span>
              </div>
              <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                {typeof totalResults === 'number'
                  ? `${totalResults} matching ${totalResults === 1 ? 'profile' : 'profiles'} based on your criteria`
                  : 'Refine your discovery preferences'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            className="w-9 h-9 rounded-xl btn-secondary flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Filter Sections */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 text-xs sm:text-sm">
          {/* 1. Basic Information */}
          <section className="rounded-2xl p-4 sm:p-5 surface-subtle border border-black/5 dark:border-white/10 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                1. Basic Information
              </h3>
              <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Core match preferences</span>
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold block">Gender</label>
                <select
                  value={draft.gender}
                  onChange={(e) => setField('gender', e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl input-surface text-xs"
                >
                  <option value="">Default preference</option>
                  <option value="Female">Women (Female)</option>
                  <option value="Male">Men (Male)</option>
                  <option value="all">Everyone</option>
                </select>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between gap-1">
                  <label className="text-xs font-semibold">Relationship goal</label>
                  <LockBadge requiredPlan="basic" userRank={rank} onUpgrade={onRequireUpgrade} />
                </div>
                <select
                  value={draft.relationshipGoal}
                  onChange={(e) => setField('relationshipGoal', e.target.value, 'basic')}
                  className={`w-full px-3 py-2.5 rounded-xl input-surface text-xs ${rank < 1 ? 'opacity-60' : ''}`}
                >
                  <option value="">Any goal</option>
                  <option value="A long-term relationship">A long-term relationship</option>
                  <option value="Long-term, open to short">Long-term, open to short</option>
                  <option value="Short-term, open to long">Short-term, open to long</option>
                  <option value="Something casual">Something casual</option>
                  <option value="New friends">New friends</option>
                  <option value="Still figuring it out">Still figuring it out</option>
                  <option value="Marriage">Marriage-minded</option>
                </select>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between gap-1">
                  <label className="text-xs font-semibold">Marital status</label>
                  <LockBadge requiredPlan="basic" userRank={rank} onUpgrade={onRequireUpgrade} />
                </div>
                <select
                  value={draft.maritalStatus}
                  onChange={(e) => setField('maritalStatus', e.target.value, 'basic')}
                  className={`w-full px-3 py-2.5 rounded-xl input-surface text-xs ${rank < 1 ? 'opacity-60' : ''}`}
                >
                  <option value="">Any</option>
                  <option value="Never married">Single / Never married</option>
                  <option value="Divorced">Divorced</option>
                  <option value="Widowed">Widowed</option>
                </select>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 pt-1">

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold">
                    Age range: {draft.ageMin} – {draft.ageMax} yrs
                  </label>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="range"
                    min={18}
                    max={65}
                    value={draft.ageMin}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setField('ageMin', Math.min(v, draft.ageMax));
                    }}
                    className="w-full accent-pink-600"
                  />
                  <input
                    type="range"
                    min={18}
                    max={75}
                    value={draft.ageMax}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setField('ageMax', Math.max(v, draft.ageMin));
                    }}
                    className="w-full accent-pink-600"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold">
                    Height: {inchesToFeetLabel(draft.heightMinInches)} – {inchesToFeetLabel(draft.heightMaxInches)}
                  </label>
                  <LockBadge requiredPlan="basic" userRank={rank} onUpgrade={onRequireUpgrade} />
                </div>
                <div className={`flex items-center gap-2 pt-1 ${rank < 1 ? 'opacity-50' : ''}`}>
                  <input
                    type="range"
                    min={54}
                    max={80}
                    value={draft.heightMinInches}
                    onChange={(e) => setField('heightMinInches', Math.min(Number(e.target.value), draft.heightMaxInches), 'basic')}
                    className="w-full accent-pink-600"
                  />
                  <input
                    type="range"
                    min={54}
                    max={84}
                    value={draft.heightMaxInches}
                    onChange={(e) => setField('heightMaxInches', Math.max(Number(e.target.value), draft.heightMinInches), 'basic')}
                    className="w-full accent-pink-600"
                  />
                </div>
              </div>

              <div className="space-y-1.5 sm:col-span-2 pt-1">
                <label className="text-xs font-semibold block">Community / Religion</label>
                <div className="flex flex-wrap gap-1.5">
                  {['', 'Hindu', 'Sikh', 'Muslim', 'Christian', 'Jain', 'Buddhist', 'Other'].map((r) => {
                    const active = draft.religion === r;
                    return (
                      <button
                        key={r || 'all'}
                        type="button"
                        onClick={() => setField('religion', r)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
                          active ? 'btn-primary border-transparent shadow-xs' : 'surface-card border-black/5 dark:border-white/10 hover:border-pink-400/40'
                        }`}
                      >
                        {r || 'All'}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* 2. Location */}
          <section className="rounded-2xl p-4 sm:p-5 surface-subtle border border-black/5 dark:border-white/10 space-y-3.5">
            <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              2. Location
            </h3>
            <div className="grid sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold block">Country</label>
                <select
                  value={draft.country}
                  onChange={(e) => setField('country', e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl input-surface text-xs"
                >
                  {COUNTRY_OPTIONS.map((countryName) => (
                    <option key={countryName} value={countryName}>
                      {countryName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold block">State</label>
                <select
                  value={draft.state}
                  onChange={(e) => {
                    const nextState = e.target.value;
                    const allowedCities = nextState ? CITIES_BY_STATE[nextState] || [] : ALL_CITIES;
                    setDraft((prev) => ({
                      ...prev,
                      state: nextState,
                      city: allowedCities.includes(prev.city) ? prev.city : '',
                    }));
                  }}
                  className="w-full px-3 py-2.5 rounded-xl input-surface text-xs"
                >
                  <option value="">Any state</option>
                  {STATE_OPTIONS.map((stateName) => (
                    <option key={stateName} value={stateName}>
                      {stateName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold block">City</label>
                <select
                  value={draft.city}
                  onChange={(e) => setField('city', e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl input-surface text-xs"
                >
                  <option value="">
                    {draft.state ? `Any city in ${draft.state}` : 'Any city'}
                  </option>
                  {(draft.state ? CITIES_BY_STATE[draft.state] || [] : ALL_CITIES).map((cityName) => (
                    <option key={cityName} value={cityName}>
                      {cityName}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold">
                  Custom distance range: {draft.distanceKm ? `${draft.distanceKm} km` : 'Any distance'}
                </label>
                <LockBadge requiredPlan="gold" userRank={rank} onUpgrade={onRequireUpgrade} />
              </div>
              <input
                type="range"
                min={0}
                max={500}
                step={25}
                value={Number(draft.distanceKm || 0)}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setField('distanceKm', v > 0 ? String(v) : '', 'gold');
                }}
                className={`w-full accent-pink-600 ${rank < 2 ? 'opacity-50' : ''}`}
              />
            </div>
          </section>

          {/* 3. Education & Profession */}
          <section className="space-y-3 pt-4 border-t" style={{ borderColor: 'var(--border-soft)' }}>
            <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              3. Education &amp; Profession
            </h3>
            <div className="grid sm:grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold">Education</label>
                  <LockBadge requiredPlan="basic" userRank={rank} onUpgrade={onRequireUpgrade} />
                </div>
                <select
                  value={draft.education}
                  onChange={(e) => setField('education', e.target.value, 'basic')}
                  className={`w-full px-3 py-2.5 rounded-xl input-surface text-xs ${rank < 1 ? 'opacity-60' : ''}`}
                >
                  <option value="">Any education</option>
                  {EDUCATION_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold">Profession</label>
                  <LockBadge requiredPlan="basic" userRank={rank} onUpgrade={onRequireUpgrade} />
                </div>
                <select
                  value={draft.profession}
                  onChange={(e) => setField('profession', e.target.value, 'basic')}
                  className={`w-full px-3 py-2.5 rounded-xl input-surface text-xs ${rank < 1 ? 'opacity-60' : ''}`}
                >
                  <option value="">Any profession</option>
                  {PROFESSION_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold">Min annual income (LPA)</label>
                  <LockBadge requiredPlan="gold" userRank={rank} onUpgrade={onRequireUpgrade} />
                </div>
                <input
                  type="number"
                  min={0}
                  max={500}
                  value={draft.incomeMinLpa}
                  onChange={(e) => setField('incomeMinLpa', e.target.value, 'gold')}
                  placeholder="e.g. 10"
                  className={`w-full px-3 py-2.5 rounded-xl input-surface text-xs ${rank < 2 ? 'opacity-60' : ''}`}
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold">Max annual income (LPA)</label>
                  <LockBadge requiredPlan="gold" userRank={rank} onUpgrade={onRequireUpgrade} />
                </div>
                <input
                  type="number"
                  min={0}
                  max={500}
                  value={draft.incomeMaxLpa}
                  onChange={(e) => setField('incomeMaxLpa', e.target.value, 'gold')}
                  placeholder="e.g. 50"
                  className={`w-full px-3 py-2.5 rounded-xl input-surface text-xs ${rank < 2 ? 'opacity-60' : ''}`}
                />
              </div>
            </div>
          </section>

          {/* 4. Lifestyle */}
          <section className="space-y-3 pt-4 border-t" style={{ borderColor: 'var(--border-soft)' }}>
            <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              4. Lifestyle &amp; Languages
            </h3>
            <div className="grid sm:grid-cols-4 gap-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold">Diet</label>
                  <LockBadge requiredPlan="gold" userRank={rank} onUpgrade={onRequireUpgrade} />
                </div>
                <select
                  value={draft.diet}
                  onChange={(e) => setField('diet', e.target.value, 'gold')}
                  className={`w-full px-3 py-2 rounded-xl input-surface text-xs ${rank < 2 ? 'opacity-60' : ''}`}
                >
                  <option value="">Any</option>
                  <option value="Vegetarian">Vegetarian</option>
                  <option value="Non-Vegetarian">Non-Vegetarian</option>
                  <option value="Eggetarian">Eggetarian</option>
                  <option value="Jain">Jain</option>
                </select>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold">Smoking</label>
                  <LockBadge requiredPlan="gold" userRank={rank} onUpgrade={onRequireUpgrade} />
                </div>
                <select
                  value={draft.smoking}
                  onChange={(e) => setField('smoking', e.target.value, 'gold')}
                  className={`w-full px-3 py-2 rounded-xl input-surface text-xs ${rank < 2 ? 'opacity-60' : ''}`}
                >
                  <option value="">Any</option>
                  <option value="No">No</option>
                  <option value="Occasionally">Occasionally</option>
                  <option value="Yes">Yes</option>
                </select>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold">Drinking</label>
                  <LockBadge requiredPlan="gold" userRank={rank} onUpgrade={onRequireUpgrade} />
                </div>
                <select
                  value={draft.drinking}
                  onChange={(e) => setField('drinking', e.target.value, 'gold')}
                  className={`w-full px-3 py-2 rounded-xl input-surface text-xs ${rank < 2 ? 'opacity-60' : ''}`}
                >
                  <option value="">Any</option>
                  <option value="No">No</option>
                  <option value="Occasionally">Socially / Occasionally</option>
                  <option value="Yes">Yes</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold">Languages (Multi-select)</label>
                <LockBadge requiredPlan="basic" userRank={rank} onUpgrade={onRequireUpgrade} />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {LANGUAGE_OPTIONS.map((lang) => {
                  const selected = draft.languages.includes(lang);
                  return (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => toggleArrayItem('languages', lang, 'basic')}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${
                        selected ? 'btn-primary border-transparent' : 'surface-subtle'
                      } ${rank < 1 ? 'opacity-65' : ''}`}
                    >
                      {lang}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 5. Interests */}
          <section className="space-y-2.5 pt-4 border-t" style={{ borderColor: 'var(--border-soft)' }}>
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                5. Interests &amp; Hobbies
              </h3>
              <LockBadge requiredPlan="gold" userRank={rank} onUpgrade={onRequireUpgrade} />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {INTEREST_OPTIONS.map((item) => {
                const selected = draft.interests.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleArrayItem('interests', item, 'gold')}
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition ${
                      selected ? 'btn-primary border-transparent' : 'surface-subtle'
                    } ${rank < 2 ? 'opacity-65' : ''}`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 6. Verification & Activity */}
          <section className="space-y-3 pt-4 border-t" style={{ borderColor: 'var(--border-soft)' }}>
            <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              6. Verification &amp; Activity
            </h3>
            <div className="grid sm:grid-cols-3 gap-3">
              <label className={`flex items-center justify-between p-3 rounded-2xl surface-subtle cursor-pointer ${rank < 1 ? 'opacity-70' : ''}`}>
                <span className="text-xs font-semibold">Has profile photo</span>
                <div className="flex items-center gap-2">
                  <LockBadge requiredPlan="basic" userRank={rank} onUpgrade={onRequireUpgrade} />
                  <input
                    type="checkbox"
                    checked={Boolean(draft.hasPhoto)}
                    onChange={(e) => setField('hasPhoto', e.target.checked, 'basic')}
                    className="accent-pink-600 w-4 h-4"
                  />
                </div>
              </label>

              <label className={`flex items-center justify-between p-3 rounded-2xl surface-subtle cursor-pointer ${rank < 1 ? 'opacity-70' : ''}`}>
                <span className="text-xs font-semibold">Recently active</span>
                <div className="flex items-center gap-2">
                  <LockBadge requiredPlan="basic" userRank={rank} onUpgrade={onRequireUpgrade} />
                  <input
                    type="checkbox"
                    checked={Boolean(draft.recentlyActive)}
                    onChange={(e) => setField('recentlyActive', e.target.checked, 'basic')}
                    className="accent-pink-600 w-4 h-4"
                  />
                </div>
              </label>

              <label className={`flex items-center justify-between p-3 rounded-2xl surface-subtle cursor-pointer ${rank < 2 ? 'opacity-70' : ''}`}>
                <span className="text-xs font-semibold">Verified profiles only</span>
                <div className="flex items-center gap-2">
                  <LockBadge requiredPlan="gold" userRank={rank} onUpgrade={onRequireUpgrade} />
                  <input
                    type="checkbox"
                    checked={Boolean(draft.verifiedOnly)}
                    onChange={(e) => setField('verifiedOnly', e.target.checked, 'gold')}
                    className="accent-pink-600 w-4 h-4"
                  />
                </div>
              </label>
            </div>
          </section>

          {/* 7. Advanced Preferences (Premium) */}
          <section className="space-y-3 pt-4 border-t" style={{ borderColor: 'var(--border-soft)' }}>
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
                <Crown className="w-3.5 h-3.5 text-amber-500" />
                7. Advanced Discovery (Premium)
              </h3>
              <LockBadge requiredPlan="premium" userRank={rank} onUpgrade={onRequireUpgrade} />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <label className={`flex items-center justify-between p-3 rounded-2xl surface-subtle cursor-pointer ${rank < 3 ? 'opacity-70' : ''}`}>
                <span className="text-xs font-semibold">Recently joined (14 days)</span>
                <input
                  type="checkbox"
                  checked={Boolean(draft.recentlyJoined)}
                  onChange={(e) => setField('recentlyJoined', e.target.checked, 'premium')}
                  className="accent-pink-600 w-4 h-4"
                />
              </label>

              <label className={`flex items-center justify-between p-3 rounded-2xl surface-subtle cursor-pointer ${rank < 3 ? 'opacity-70' : ''}`}>
                <span className="text-xs font-semibold">Profiles who liked me</span>
                <input
                  type="checkbox"
                  checked={Boolean(draft.likedMeOnly)}
                  onChange={(e) => setField('likedMeOnly', e.target.checked, 'premium')}
                  className="accent-pink-600 w-4 h-4"
                />
              </label>

              <label className={`flex items-center justify-between p-3 rounded-2xl surface-subtle cursor-pointer ${rank < 3 ? 'opacity-70' : ''}`}>
                <span className="text-xs font-semibold">Mutual interests match</span>
                <input
                  type="checkbox"
                  checked={Boolean(draft.mutualInterestsOnly)}
                  onChange={(e) => setField('mutualInterestsOnly', e.target.checked, 'premium')}
                  className="accent-pink-600 w-4 h-4"
                />
              </label>

              <div className={`p-3 rounded-2xl surface-subtle space-y-1 ${rank < 3 ? 'opacity-70' : ''}`}>
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>Min compatibility: {draft.minCompatibility || 0}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={95}
                  step={5}
                  value={Number(draft.minCompatibility || 0)}
                  onChange={(e) => setField('minCompatibility', Number(e.target.value), 'premium')}
                  className="w-full accent-pink-600"
                />
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="text-xs font-semibold block">Sort results by</label>
                <select
                  value={draft.sortBy}
                  onChange={(e) => setField('sortBy', e.target.value, e.target.value === 'recommended' ? 'free' : 'premium')}
                  className="w-full px-3 py-2.5 rounded-xl input-surface text-xs"
                >
                  <option value="recommended">Recommended &amp; Priority</option>
                  <option value="active">Most Active</option>
                  <option value="newest">Recently Joined</option>
                  <option value="compatibility">Highest Compatibility</option>
                </select>
              </div>
            </div>
          </section>
        </div>

        {/* Footer Actions */}
        <div
          className="px-5 py-4 border-t flex flex-wrap items-center justify-between gap-3 shrink-0"
          style={{ borderColor: 'var(--border-soft)' }}
        >
          <button
            type="button"
            onClick={handleReset}
            className="px-4 py-2.5 rounded-xl btn-secondary text-xs font-bold inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset / Clear All</span>
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl btn-secondary text-xs font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl btn-primary text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Apply Filters</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
