import { useState, useEffect, useRef } from 'react';
import {
  MessageCircle,
  Send,
  LogOut,
  Heart,
  Sparkles,
  BadgeCheck,
  Check,
  Search,
  Upload,
  ShieldCheck,
  X,
  User,
  Briefcase,
  Users,
  Lock,
  CheckCheck,
  RotateCcw,
  Info,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Pencil,
  Trash2,
  MoreVertical,
  Ban,
} from 'lucide-react';
import {
  normalizeProfile,
  usePhotoRequestsQuery,
  useRespondPhotoAccessMutation,
} from '../hooks/useLaventraData';
import { getSocket } from '../api/socket';
import { detectCurrentLocation, INDIAN_STATES } from '../utils/location';
import { RELATIONSHIP_GOAL_OPTIONS } from '../data/registrationSteps';
import { useLanguage } from '../context/LanguageContext';
import ProfileImage from './ProfileImage';

export function MatchesPage({
  interests = { mutual: [], received: [], sent: [] },
  searchQuery = '',
  isLoading,
  onOpenDetail,
  onOpenChat,
  onToggleLike,
  onSendInterest,
  onRespondInterest,
  onSkipProfile,
  onResetSkips,
  onNavigate,
}) {
  const [viewMode, setViewMode] = useState('grid');
  const [deckIndex, setDeckIndex] = useState(0);
  const [photoIdx, setPhotoIdx] = useState(0);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef(null);
  const { data: photoRequests = [] } = usePhotoRequestsQuery();
  const respondPhotoMutation = useRespondPhotoAccessMutation();

  const seenMutualIds = new Set();
  const mutualList = (interests.mutual || [])
    .map((item) => {
      const base = item.profile || item.targetProfile || item.fromProfile || item;
      const pid = String(base?.id || base?._id || item.profileId || '');
      return normalizeProfile({ ...base, id: pid || base?.id });
    })
    .filter((p) => {
      const pid = String(p?.id || '');
      if (!pid || seenMutualIds.has(pid)) return false;
      seenMutualIds.add(pid);
      return true;
    });

  const seenReceivedIds = new Set();
  const receivedList = (interests.received || [])
    .map((item) => ({
      interestId: item.id || item._id,
      isSuperLike: Boolean(item.isSuperLike),
      profile: normalizeProfile(item.fromProfile || item.sender || item.profile || item),
    }))
    .filter(({ profile }) => {
      const pid = String(profile?.id || '');
      if (!pid || seenReceivedIds.has(pid)) return false;
      seenReceivedIds.add(pid);
      return true;
    });
  const q = searchQuery.trim().toLowerCase();
  const displayList = mutualList
    .map((profile) => ({
      ...profile,
      status: 'mutual',
    }))
    .filter((p) =>
      !q
        ? true
        : `${p.name || ''} ${p.city || ''} ${p.profession || ''} ${p.religion || ''} ${p.community || ''}`
            .toLowerCase()
            .includes(q)
    );
  const activeSwipeProfile = displayList[deckIndex] || null;

  useEffect(() => {
    queueMicrotask(() => {
      setPhotoIdx(0);
      setDragX(0);
    });
  }, [deckIndex, activeSwipeProfile?.id]);

  const advanceDeck = () => {
    setDeckIndex((prev) => prev + 1);
  };

  const handlePass = (id) => {
    if (!id) return;
    onSkipProfile?.(id);
    advanceDeck();
  };

  const handleLikeInterest = (p) => {
    if (!p) return;
    if (p.status === 'accepted' || p.status === 'mutual') {
      onOpenChat(p.id);
    } else if (p.status !== 'sent') {
      onSendInterest?.(p.id);
    }
    advanceDeck();
  };

  useEffect(() => {
    if (viewMode !== 'swipe' || !activeSwipeProfile) return;
    const onKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft') {
        handlePass(activeSwipeProfile.id);
      } else if (e.key === 'ArrowRight') {
        handleLikeInterest(activeSwipeProfile);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const activeGallery = activeSwipeProfile
    ? Array.isArray(activeSwipeProfile.photos) && activeSwipeProfile.photos.length > 0
      ? activeSwipeProfile.photos
          .map((item) => (typeof item === 'string' ? item : item?.url))
          .filter(Boolean)
      : [activeSwipeProfile.photo]
    : [];
  const activeCardPhoto =
    activeGallery[photoIdx] || activeSwipeProfile?.photo || '';

  return (
    <div className="space-y-6 animate-fade-up">
      {photoRequests.length > 0 && (
        <div className="space-y-3">
          <div>
            <h2 className="font-serif-brand text-2xl font-bold">
              Photo Access Requests ({photoRequests.length})
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Members requesting permission to view your private photos
            </p>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            {photoRequests.map((reqItem) => {
              const rp = normalizeProfile(reqItem.profile || {});
              return (
                <div
                  key={reqItem.requesterUserId}
                  className="surface-card rounded-3xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div
                    className="flex items-center gap-3.5 min-w-0 cursor-pointer"
                    onClick={() => rp.id && onOpenDetail(rp.id)}
                  >
                    <ProfileImage
                      src={rp.photo}
                      alt={rp.name}
                      className="w-14 h-14 rounded-2xl object-cover object-top shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="font-serif-brand font-bold text-base truncate">
                        {rp.name}{rp.age ? `, ${rp.age}` : ''}
                      </div>
                      <div className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                        {[rp.profession, rp.city].filter(Boolean).join(' · ') || 'Member'}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                    <button
                      type="button"
                      disabled={respondPhotoMutation.isPending}
                      onClick={() =>
                        respondPhotoMutation.mutate({
                          requesterUserId: reqItem.requesterUserId,
                          action: 'approve',
                        })
                      }
                      className="flex-1 sm:flex-initial justify-center px-3.5 py-2 rounded-xl btn-primary text-xs font-semibold flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={respondPhotoMutation.isPending}
                      onClick={() =>
                        respondPhotoMutation.mutate({
                          requesterUserId: reqItem.requesterUserId,
                          action: 'decline',
                        })
                      }
                      className="flex-1 sm:flex-initial justify-center px-3 py-2 rounded-xl btn-secondary text-xs font-semibold flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" />
                      Decline
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {receivedList.length > 0 && (
        <div className="space-y-3">
          <div>
            <h2 className="font-serif-brand text-2xl font-bold">
              Received Interests ({receivedList.length})
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Families waiting for your response — accept to start chatting
            </p>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            {receivedList.map(({ interestId, isSuperLike, profile: p }) => (
              <div
                key={interestId || p.id}
                className={`surface-card rounded-3xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isSuperLike ? 'ring-2 ring-amber-400/70' : ''
                }`}
              >
                <div
                  className="flex items-center gap-3.5 min-w-0 cursor-pointer"
                  onClick={() => onOpenDetail(p.id)}
                >
                  <ProfileImage
                    src={p.photo}
                    alt={p.name}
                    className="w-16 h-16 rounded-2xl object-cover object-top shrink-0"
                  />
                  <div className="min-w-0">
                    {isSuperLike && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full btn-gold text-[10px] font-bold mb-1">
                        ★ Super Liked You
                      </span>
                    )}
                    <div className="font-serif-brand font-bold text-base truncate">
                      {p.name}, {p.age}
                    </div>
                    <div className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                      {p.profession} · {p.city}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => onRespondInterest?.(interestId, 'accept')}
                    className="flex-1 sm:flex-initial justify-center px-3.5 py-2 rounded-xl btn-primary text-xs font-semibold flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => onRespondInterest?.(interestId, 'decline')}
                    className="flex-1 sm:flex-initial justify-center px-3 py-2 rounded-xl btn-secondary text-xs font-semibold flex items-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" />
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* <div className="surface-card rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4"> */}
        {/* <div>
          <h1 className="font-serif-brand text-3xl font-bold">
            Discover your next connection
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
            {isLoading
              ? 'Finding thoughtful introductions for you...'
              : viewMode === 'swipe'
              ? `${displayList.length} profiles · Swipe to pass or send interest`
              : `${displayList.length} profiles selected around your preferences`}
          </p>
        </div> */}

        {/* {displayList.length > 0 && (
          <div className="inline-flex p-1 rounded-2xl surface-subtle self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setViewMode('swipe')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
                viewMode === 'swipe' ? 'btn-primary' : ''
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Swipe Deck
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
                viewMode === 'grid' ? 'btn-primary' : ''
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Grid View
            </button> */}
          {/* </div> */}
        {/* )} */}
      {/* </div> */}

      {isLoading && displayList.length === 0 ? (
        <div className="grid md:grid-cols-2 gap-5">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="surface-card rounded-3xl p-5 h-44 animate-pulse flex items-center gap-4"
            >
              <div className="w-20 h-20 rounded-2xl bg-pink-500/15 shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-28 rounded bg-pink-500/15" />
                <div className="h-5 w-44 rounded bg-pink-500/15" />
                <div className="h-3 w-36 rounded bg-pink-500/10" />
              </div>
            </div>
          ))}
        </div>
      ) : !isLoading && displayList.length === 0 ? (
        <div className="surface-card rounded-3xl p-10 text-center space-y-3">
          <Sparkles className="w-8 h-8 mx-auto text-pink-600" />
          <h2 className="font-serif-brand text-xl font-bold">
            No profiles available yet
          </h2>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Complete your profile in Meri Profile to see curated matches.
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            {onResetSkips && (
              <button
                type="button"
                onClick={onResetSkips}
                className="px-4 py-2.5 rounded-xl btn-secondary text-xs font-bold inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Skips
              </button>
            )}
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="px-5 py-2.5 rounded-xl btn-primary text-xs font-bold"
              >
                Complete My Profile
              </button>
            )}
          </div>
        </div>
      ) : viewMode === 'swipe' ? (
        <div className="max-w-md mx-auto space-y-5">
          {!activeSwipeProfile ? (
            <div className="surface-card rounded-[32px] p-10 text-center space-y-4">
              <Sparkles className="w-10 h-10 mx-auto text-pink-600" />
              <h2 className="font-serif-brand text-2xl font-bold">
                You’re all caught up!
              </h2>
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                You’ve reviewed all {displayList.length} profiles in this deck.
              </p>
              <div className="flex flex-wrap justify-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setDeckIndex(0);
                    onResetSkips?.();
                  }}
                  className="px-5 py-2.5 rounded-xl btn-primary text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Review Again
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className="px-5 py-2.5 rounded-xl btn-secondary text-xs font-semibold"
                >
                  Switch to Grid
                </button>
              </div>
            </div>
          ) : (
            <>
              <div
                onPointerDown={(e) => {
                  dragStartRef.current = e.clientX;
                  setDragging(true);
                  e.currentTarget.setPointerCapture(e.pointerId);
                }}
                onPointerMove={(e) => {
                  if (!dragging || dragStartRef.current === null) return;
                  setDragX(e.clientX - dragStartRef.current);
                }}
                onPointerUp={() => {
                  if (!dragging) return;
                  setDragging(false);
                  if (dragX > 100) {
                    handleLikeInterest(activeSwipeProfile);
                  } else if (dragX < -100) {
                    handlePass(activeSwipeProfile.id);
                  } else {
                    setDragX(0);
                  }
                  dragStartRef.current = null;
                }}
                onPointerCancel={() => {
                  if (dragging) {
                    setDragging(false);
                    setDragX(0);
                    dragStartRef.current = null;
                  }
                }}
                style={{
                  transform: `translateX(${dragX}px) rotate(${dragX * 0.04}deg)`,
                  transition: dragging ? 'none' : 'transform 0.25s ease',
                }}
                className="surface-card rounded-[32px] overflow-hidden relative aspect-[3/4] select-none touch-pan-y shadow-xl"
              >
                <ProfileImage
                  src={activeCardPhoto}
                  alt={activeSwipeProfile.name}
                  className="w-full h-full object-cover object-top pointer-events-none"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/30 pointer-events-none" />

                {/* Swipe Stamps */}
                {dragX > 40 && (
                  <div className="absolute top-12 left-6 z-30 px-4 py-1.5 rounded-xl border-4 border-emerald-400 text-emerald-400 font-black text-xl tracking-widest -rotate-12 pointer-events-none">
                    INTEREST
                  </div>
                )}
                {dragX < -40 && (
                  <div className="absolute top-12 right-6 z-30 px-4 py-1.5 rounded-xl border-4 border-rose-400 text-rose-400 font-black text-xl tracking-widest rotate-12 pointer-events-none">
                    PASS
                  </div>
                )}

                {/* Tinder Top Story Bars */}
                {activeGallery.length > 0 && (
                  <div className="absolute top-3.5 left-4 right-4 z-20 flex gap-1.5">
                    {activeGallery.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPhotoIdx(idx);
                        }}
                        aria-label={`Photo ${idx + 1}`}
                        className="flex-1 h-1.5 rounded-full bg-white/30 overflow-hidden"
                      >
                        <div
                          className={`h-full rounded-full transition-all ${
                            idx === photoIdx ? 'bg-white w-full' : 'bg-transparent w-0'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                )}

                {/* Left/Right Photo Tap Zones */}
                {activeGallery.length > 1 && (
                  <>
                    <button
                      type="button"
                      aria-label="Previous photo"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPhotoIdx(
                          (prev) => (prev - 1 + activeGallery.length) % activeGallery.length
                        );
                      }}
                      className="absolute inset-y-0 left-0 w-2/5 z-10 flex items-center justify-start pl-3 opacity-0 hover:opacity-100 transition-opacity"
                    >
                      <span className="w-8 h-8 rounded-full bg-black/45 text-white flex items-center justify-center">
                        <ChevronLeft className="w-4 h-4" />
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-label="Next photo"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPhotoIdx((prev) => (prev + 1) % activeGallery.length);
                      }}
                      className="absolute inset-y-0 right-0 w-2/5 z-10 flex items-center justify-end pr-3 opacity-0 hover:opacity-100 transition-opacity"
                    >
                      <span className="w-8 h-8 rounded-full bg-black/45 text-white flex items-center justify-center">
                        <ChevronRight className="w-4 h-4" />
                      </span>
                    </button>
                  </>
                )}

                {/* Bottom Profile Info */}
                <div className="absolute bottom-0 inset-x-0 z-20 p-5 text-white space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold badge-match">
                        ✦ {activeSwipeProfile.match}% Match
                      </span>
                      {activeSwipeProfile.verified && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold badge-verified flex items-center gap-1">
                          <BadgeCheck className="w-3 h-3" /> Verified
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenDetail(activeSwipeProfile.id);
                      }}
                      aria-label="View full profile"
                      className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-md flex items-center justify-center transition"
                    >
                      <Info className="w-4 h-4 text-white" />
                    </button>
                  </div>

                  <div>
                    <h2 className="font-serif-brand text-2xl sm:text-3xl font-bold leading-tight">
                      {activeSwipeProfile.name}, {activeSwipeProfile.age}
                    </h2>
                    <div className="text-xs text-pink-100/90 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="flex items-center gap-1">
                        <Briefcase className="w-3.5 h-3.5 text-amber-300" />
                        {activeSwipeProfile.profession}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-amber-300" />
                        {activeSwipeProfile.city}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    <span className="px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-xs">
                      {activeSwipeProfile.religion}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-xs">
                      {activeSwipeProfile.height}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-xs">
                      {activeSwipeProfile.education}
                    </span>
                  </div>
                </div>
              </div>

              {/* Tinder Action Bar */}
              <div className="flex items-center justify-center gap-4">
                <button
                  type="button"
                  title="Reset Skips"
                  onClick={() => {
                    setDeckIndex(0);
                    onResetSkips?.();
                  }}
                  className="w-12 h-12 rounded-full surface-card flex items-center justify-center text-amber-500 hover:scale-105 transition"
                >
                  <RotateCcw className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  title="Pass"
                  onClick={() => handlePass(activeSwipeProfile.id)}
                  className="w-14 h-14 rounded-full surface-card flex items-center justify-center text-rose-500 hover:scale-105 transition"
                >
                  <X className="w-7 h-7" />
                </button>
                {onToggleLike && (
                  <button
                    type="button"
                    title="Shortlist"
                    onClick={() => onToggleLike(activeSwipeProfile.id)}
                    className="w-12 h-12 rounded-full surface-card flex items-center justify-center text-pink-600 hover:scale-105 transition"
                  >
                    <Heart
                      className={`w-5 h-5 ${
                        activeSwipeProfile.liked ? 'fill-pink-600' : ''
                      }`}
                    />
                  </button>
                )}
                <button
                  type="button"
                  title={
                    activeSwipeProfile.status === 'accepted'
                      ? 'Open Chat'
                      : 'Send Interest'
                  }
                  onClick={() => handleLikeInterest(activeSwipeProfile)}
                  className="w-14 h-14 rounded-full btn-primary flex items-center justify-center shadow-lg hover:scale-105 transition"
                >
                {activeSwipeProfile.status === 'accepted' || activeSwipeProfile.status === 'mutual' ? (
                    <MessageCircle className="w-6 h-6" />
                ) : activeSwipeProfile.status === 'sent' ? (
                  <Check className="w-6 h-6" />
                  ) : (
                    <Send className="w-6 h-6" />
                  )}
                </button>
              </div>
              <div
                className="text-center text-[11px]"
                style={{ color: 'var(--text-muted)' }}
              >
                Profile {deckIndex + 1} of {displayList.length} · Tip: Use ← / → arrow keys
              </div>
            </>
          )}
        </div>
      ) : (
        <>
          {/* Mobile App-Style Matches Row List (< md) */}
          <div className="md:hidden space-y-2.5">
            <p className="text-xs px-1" style={{ color: 'var(--text-muted)' }}>
              Tap a profile to see details
            </p>
            {displayList.map((p) => (
              <div
                key={`mob_${p.id}`}
                onClick={() => onOpenDetail(p.id)}
                className="surface-card rounded-2xl p-3.5 flex items-center gap-3 cursor-pointer"
              >
                <ProfileImage
                  src={p.photo}
                  alt={p.name}
                  className="w-14 h-14 rounded-full object-cover object-top shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="font-serif-brand font-bold text-base truncate">
                      {p.name}, {p.age}
                    </span>
                    {p.photosLocked && (
                  <span className="absolute bottom-11 left-3 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-black/70 text-white inline-flex items-center gap-1">
                    <Lock className="w-3 h-3" /> Private Photos
                  </span>
                )}
                {p.verified && (
                      <span className="w-4 h-4 rounded-full bg-amber-400 text-[#1E1018] inline-flex items-center justify-center shrink-0">
                        <BadgeCheck className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                  <div className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                    {p.profession || 'Professional'} · {p.city || 'India'}
                  </div>
                  <div className="text-[11px] truncate mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {[p.religion, p.height, p.education].filter(Boolean).join(' · ')}
                  </div>
                  <div className="text-xs font-bold text-pink-500 mt-1">
                    {p.match}% match
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenChat(p.id);
                  }}
                  aria-label={`Chat with ${p.name}`}
                  className="w-11 h-11 rounded-full bg-[#E11D64] text-white flex items-center justify-center shrink-0 shadow-sm"
                >
                  <MessageCircle className="w-5 h-5" />
                </button>
              </div>
            ))}
          </div>

          {/* Desktop Grid (md+) */}
          <div className="hidden md:grid md:grid-cols-2 gap-5">
            {displayList.map((p) => (
            <div
              key={p.id}
              className="surface-card rounded-3xl p-5 flex flex-col gap-4"
            >
              <div
                className="flex items-center gap-4 cursor-pointer"
                onClick={() => onOpenDetail(p.id)}
              >
                <ProfileImage
                  src={p.photo}
                  alt={p.name}
                  className="w-20 h-20 rounded-2xl object-cover object-top shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap gap-1.5 mb-1">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold badge-match">
                      {p.match}% Match
                    </span>
                    {p.photosLocked && (
                  <span className="absolute bottom-11 left-3 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-black/70 text-white inline-flex items-center gap-1">
                    <Lock className="w-3 h-3" /> Private Photos
                  </span>
                )}
                {p.verified && (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold badge-verified">
                        Verified
                      </span>
                    )}
                  </div>
                  <h2 className="font-serif-brand text-xl font-bold truncate">
                    {p.name}, {p.age}
                  </h2>
                  <div
                    className="text-xs truncate"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {p.profession} · {p.city}
                  </div>
                  <div
                    className="text-xs truncate"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {p.religion} · {p.height} · {p.education}
                  </div>
                </div>
                {onToggleLike && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleLike(p.id);
                    }}
                    className="w-9 h-9 rounded-xl surface-subtle flex items-center justify-center shrink-0"
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        p.liked ? 'fill-pink-600 text-pink-600' : ''
                      }`}
                    />
                  </button>
                )}
              </div>
              <div
                className="grid grid-cols-2 gap-3 pt-3 border-t"
                style={{ borderColor: 'var(--border-soft)' }}
              >
                <button
                  type="button"
                  onClick={() => onOpenDetail(p.id)}
                  className="py-2.5 rounded-xl btn-secondary text-xs sm:text-sm font-semibold"
                >
                  View Detail Page
                </button>
                {p.status === 'mutual' ? (
                  <button
                    type="button"
                    onClick={() => onOpenChat(p.id)}
                    className="py-2.5 rounded-xl btn-primary text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5"
                  >
                    <MessageCircle className="w-4 h-4" /> Chat Now
                  </button>
                ) : p.status === 'sent' ? (
                  <button type="button" disabled className="py-2.5 rounded-xl surface-subtle text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 opacity-75">
                    <Check className="w-4 h-4" /> Interest Sent
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSendInterest && onSendInterest(p.id)}
                    className="py-2.5 rounded-xl btn-primary text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5"
                  >
                    <Send className="w-4 h-4" /> Send Interest
                  </button>
                )}
              </div>
            </div>
          ))}
          </div>
        </>
      )}
    </div>
  );
}

export function LikedPage({
  initialTab = 'liked',
  profiles = [],
  shortlist = [],
  whoLikedMe = [],
  searchQuery = '',
  onOpenDetail,
  onToggleLike,
  onSendInterest,
  onSkipProfile,
  onOpenChat,
  onNavigate,
}) {
  const activeTab = initialTab;
  const rawLiked = Array.isArray(shortlist) ? shortlist : profiles.filter((p) => p.liked);
  const activeSource = activeTab === 'who-liked-me' ? whoLikedMe : rawLiked;
  const q = searchQuery.trim().toLowerCase();
  const likedList = q
    ? activeSource.filter((p) =>
        `${p.name} ${p.city} ${p.profession} ${p.religion} ${p.community}`
          .toLowerCase()
          .includes(q)
      )
    : activeSource;

  return (
    <div className="space-y-6 animate-fade-up">

      {likedList.length ? (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-6">
          {likedList.map((p) => (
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
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/15" />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleLike(p.id);
                  }}
                  title="Remove from Liked"
                  className="absolute top-3 left-3 w-9 h-9 rounded-xl bg-white/90 hover:bg-white flex items-center justify-center shadow-md transition"
                >
                  <Heart className="w-4 h-4 fill-pink-600 text-pink-600" />
                </button>
                {p.photosLocked && (
                  <span className="absolute bottom-11 left-3 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-black/70 text-white inline-flex items-center gap-1">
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
                <div>
                  <h2 className="font-serif-brand text-xl font-bold group-hover:text-pink-600 transition truncate">
                    {p.name}, {p.age}
                  </h2>
                  <div
                    className="text-xs font-medium mt-0.5"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {p.religion} · {p.community}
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
                  className="mt-4 pt-3 border-t flex gap-2"
                  style={{ borderColor: 'var(--border-soft)' }}
                >
                  {activeTab === 'who-liked-me' ? (
                    <>
                      {onSkipProfile && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSkipProfile(p.id);
                          }}
                          className="px-3.5 py-2.5 rounded-xl btn-secondary text-xs font-semibold"
                        >
                          Pass
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if ((p.status === 'mutual' || p.isMutualLike) && onOpenChat) {
                            onOpenChat(p.id);
                          } else {
                            onToggleLike(p.id);
                          }
                        }}
                        className={`flex-1 py-2.5 rounded-xl ${
                          p.status === 'mutual' || p.isMutualLike
                            ? 'btn-primary'
                            : p.liked
                              ? 'surface-subtle opacity-90'
                              : 'btn-primary'
                        } text-xs font-semibold flex items-center justify-center gap-1.5`}
                      >
                        {p.status === 'mutual' ? (
                          <>
                            <MessageCircle className="w-3.5 h-3.5" /> Chat Now
                          </>
                        ) : p.liked ? (
                          <>
                            <Check className="w-3.5 h-3.5" /> Liked Back
                          </>
                        ) : (
                          <>
                            <Heart className="w-3.5 h-3.5 fill-white" /> Like Back
                          </>
                        )}
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleLike(p.id);
                        }}
                        className="px-3.5 py-2.5 rounded-xl btn-secondary text-xs font-semibold"
                      >
                        Remove
                      </button>
                      <button
                        type="button"
                        disabled={p.status === 'sent'}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (p.status === 'mutual' && onOpenChat) onOpenChat(p.id);
                          else if (p.status !== 'sent' && onSendInterest) onSendInterest(p.id);
                          else if (p.status !== 'sent') onOpenDetail(p.id);
                        }}
                        className={`flex-1 py-2.5 rounded-xl ${
                          p.status !== 'none'
                            ? 'surface-subtle opacity-85 cursor-not-allowed'
                            : 'btn-primary'
                        } text-xs font-semibold flex items-center justify-center gap-1.5`}
                      >
                        {p.status === 'mutual' ? (
                          <>
                            <MessageCircle className="w-3.5 h-3.5" /> Chat Now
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
                    </>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="surface-card rounded-3xl p-12 text-center space-y-3">
          <div
            className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center"
            style={{
              background: 'var(--brand-soft)',
              color: 'var(--brand-primary)',
            }}
          >
            <Heart className="w-7 h-7" />
          </div>
          <h2 className="font-serif-brand text-xl font-bold">
            {activeTab === 'who-liked-me'
              ? 'No one has liked your profile yet'
              : rawLiked.length
                ? 'No matching liked profiles'
                : 'No liked profiles yet'}
          </h2>
          <p className="text-sm max-w-md mx-auto" style={{ color: 'var(--text-muted)' }}>
            {activeTab === 'who-liked-me'
              ? 'Complete your profile and add verified photos to get more likes from compatible families.'
              : rawLiked.length
                ? 'Try clearing your search filter to see all saved profiles.'
                : 'Tap the heart icon on any profile to shortlist it for family review.'}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('matches')}
            className="px-5 py-2.5 rounded-xl btn-primary text-xs font-bold"
          >
            Browse Matches
          </button>
        </div>
      )}
    </div>
  );
}

export function ChatPage({
  profiles = [],
  conversations = [],
  activeChatId,
  onSelectChat,
  onSendMessage,
  onEditMessage,
  onDeleteMessage,
  onClearChat,
  onOpenDetail,
  canChat = true,
  onRequestUpgrade,
}) {
  const { t } = useLanguage();
  const [text, setText] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [typingMap, setTypingMap] = useState({});
  const [mobileShowThread, setMobileShowThread] = useState(Boolean(activeChatId));
  const [editingMsg, setEditingMsg] = useState(null);
  const [menuMsgId, setMenuMsgId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [confirmClearChat, setConfirmClearChat] = useState(false);
  const scrollRef = useRef(null);
  const inputRef = useRef(null);
  const typingTimerRef = useRef(null);

  // Support both array of threads (from /chats API) and object map
  const threads = Array.isArray(conversations)
    ? conversations.map((c) => {
        const pid = String(c.profile?.id || c.profile?._id || c.profileId || c.id || c._id || '');
        const matchedFromList = profiles.find((x) => String(x.id) === pid) || {};
        const rawP = c.profile || c.partner || c.participant || matchedFromList;
        const p = normalizeProfile({
          ...matchedFromList,
          ...rawP,
          id: pid,
        });
        const msgs = Array.isArray(c.messages) ? c.messages : [];
        return {
          id: p.id,
          profile: p,
          messages: msgs,
          lastMessage: c.lastMessage,
          unreadCount: c.unreadCount || 0,
        };
      })
    : Object.entries(conversations).map(([cid, msgs]) => {
        const found = profiles.find((p) => p.id === cid) || normalizeProfile({ id: cid });
        return { id: cid, profile: found, messages: msgs || [], unreadCount: 0 };
      });

  const filteredThreads = threads.filter((t) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      t.profile.name.toLowerCase().includes(q) ||
      (t.profile.city || '').toLowerCase().includes(q) ||
      (t.profile.profession || '').toLowerCase().includes(q)
    );
  });

  const activeThread =
    threads.find((t) => t.id === activeChatId) || threads[0] || null;
  const activeProfile = activeThread?.profile || null;
  const msgs = activeThread?.messages || [];
  const isPartnerTyping = Boolean(activeProfile && typingMap[activeProfile.id]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    const timers = {};
    const onTyping = ({ profileId, isTyping } = {}) => {
      if (!profileId) return;
      const pid = String(profileId);
      setTypingMap((prev) => ({ ...prev, [pid]: Boolean(isTyping) }));
      if (timers[pid]) clearTimeout(timers[pid]);
      if (isTyping) {
        timers[pid] = setTimeout(() => {
          setTypingMap((prev) => ({ ...prev, [pid]: false }));
        }, 3500);
      }
    };
    socket.on('chat:typing', onTyping);
    return () => {
      socket.off('chat:typing', onTyping);
      Object.values(timers).forEach(clearTimeout);
    };
  }, []);

  const onSelectChatRef = useRef(onSelectChat);
  useEffect(() => {
    onSelectChatRef.current = onSelectChat;
  }, [onSelectChat]);
  const lastMarkedReadKeyRef = useRef('');

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return undefined;
    socket.emit('chat:active', { profileId: activeProfile?.id || null });
    return () => {
      socket.emit('chat:active', { profileId: null });
    };
  }, [activeProfile?.id]);

  const latestUnreadIncoming = [...msgs]
    .reverse()
    .find((m) => m.sender === 'them' && !m.read);
  const unreadReadKey =
    activeProfile?.id && (Number(activeThread?.unreadCount || 0) > 0 || latestUnreadIncoming)
      ? `${activeProfile.id}:${latestUnreadIncoming?.id || msgs.length}:${activeThread?.unreadCount || 0}`
      : '';

  useEffect(() => {
    if (!unreadReadKey || !activeProfile?.id) return;
    if (lastMarkedReadKeyRef.current === unreadReadKey) return;
    lastMarkedReadKeyRef.current = unreadReadKey;
    onSelectChatRef.current?.(activeProfile.id);
  }, [unreadReadKey, activeProfile?.id]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [msgs.length, activeChatId, isPartnerTyping, mobileShowThread]);

  const emitTyping = (isTyping) => {
    const socket = getSocket();
    if (!socket || !activeProfile?.id) return;
    socket.emit('chat:typing', { profileId: activeProfile.id, isTyping });
  };

  const handleTextChange = (e) => {
    const val = e.target.value;
    setText(val);
    emitTyping(Boolean(val.trim()));
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    if (val.trim()) {
      typingTimerRef.current = setTimeout(() => emitTyping(false), 1500);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || !activeProfile) return;
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    emitTyping(false);
    if (editingMsg && onEditMessage) {
      if (trimmed !== editingMsg.text) {
        onEditMessage(activeProfile.id, editingMsg.id, trimmed);
      }
      setEditingMsg(null);
      setText('');
      return;
    }
    onSendMessage(activeProfile.id, trimmed);
    setText('');
  };

  const startEdit = (m) => {
    const id = m.id || m._id;
    if (!id || m.deleted) return;
    setEditingMsg({ id, text: m.text });
    setText(m.text || '');
    setMenuMsgId(null);
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  const cancelEdit = () => {
    setEditingMsg(null);
    setText('');
  };

  const icebreakers = [
    'Namaste! Thank you for connecting. Would love to introduce our families.',
    'Hello! Your profile resonated with us. When is a good time to talk?',
    'Namaste! Happy to connect and learn more about your interests and family.',
  ];

  return (
    <div className="space-y-3 sm:space-y-5 animate-fade-up">
      {/* Chat header commented out per mobile/web layout request
      <div className={`${mobileShowThread ? 'hidden lg:flex' : 'flex'} flex-col sm:flex-row sm:items-end justify-between gap-2 px-1 sm:px-0`}>
        <div>
          <h1 className="font-serif-brand text-2xl sm:text-3xl font-bold">thelaventra Chat</h1>
          <p className="text-xs sm:text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
            {t('chatSubtitle')}
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full surface-subtle text-xs font-medium self-start sm:self-auto">
          <Lock className="w-3.5 h-3.5 text-emerald-500" />
          <span>{t('protectedChat')}</span>
        </div>
      </div>
      */}

      {!canChat ? (
        <div className="surface-card rounded-3xl p-7 sm:p-10 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center" style={{ background: 'var(--brand-soft)', color: 'var(--brand-primary)' }}>
            <Lock className="w-7 h-7" />
          </div>
          <h2 className="font-serif-brand text-xl sm:text-2xl font-bold">Unlock Chat &amp; Super Chat</h2>
          <p className="text-sm max-w-lg mx-auto" style={{ color: 'var(--text-muted)' }}>
            Upgrade to Silver or above to chat after a mutual acceptance. Your private conversations stay protected.
          </p>
          <button type="button" onClick={onRequestUpgrade} className="px-5 py-3 rounded-xl btn-primary text-sm font-bold inline-flex items-center gap-2">
            <Sparkles className="w-4 h-4" /> View membership plans
          </button>
        </div>
      ) : !threads.length ? (
        <div className="surface-card rounded-3xl p-12 text-center space-y-3">
          <div
            className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center"
            style={{ background: 'var(--brand-soft)', color: 'var(--brand-primary)' }}
          >
            <MessageCircle className="w-7 h-7" />
          </div>
          <h2 className="font-serif-brand text-xl font-bold">
            {t('noChats')}
          </h2>
          <p className="text-sm max-w-md mx-auto" style={{ color: 'var(--text-muted)' }}>
            {t('chatEmpty')}
          </p>
        </div>
      ) : (
        <div className="surface-card rounded-2xl sm:rounded-3xl overflow-hidden flex flex-col lg:grid lg:grid-cols-12 h-[calc(100dvh-150px)] sm:h-[calc(100dvh-180px)] lg:h-[calc(100vh-150px)]">
          {/* Left Threads Pane (full screen on mobile when no thread is open) */}
          <div
            className={`${mobileShowThread ? 'hidden lg:flex' : 'flex'} flex-1 lg:flex-initial lg:col-span-4 lg:border-r flex-col min-h-0 overflow-hidden`}
            style={{ borderColor: 'var(--border-soft)' }}
          >
            <div className="p-4 border-b space-y-3" style={{ borderColor: 'var(--border-soft)' }}>
              <div className="flex items-center justify-between">
                <span
                  className="text-xs font-bold uppercase tracking-wider"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {t('matchesLabel')} ({threads.length})
                </span>
              </div>
              <div className="relative">
                <Search
                  className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--text-muted)' }}
                />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={t('searchChats')}
                  className="w-full pl-9 pr-3 py-2 rounded-xl input-surface text-xs"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
              {filteredThreads.map((t) => {
                const cp = t.profile;
                const last =
                  t.messages[t.messages.length - 1] || t.lastMessage || null;
                const selected = activeProfile && activeProfile.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      onSelectChat(t.id);
                      setMobileShowThread(true);
                    }}
                    className={`w-full text-left p-3 rounded-2xl flex items-center gap-3 transition border ${
                      selected
                        ? 'border-pink-500/50 shadow-xs'
                        : 'border-transparent hover:border-pink-500/20'
                    }`}
                    style={{
                      background: selected ? 'var(--brand-soft)' : 'transparent',
                    }}
                  >
                    <div className="relative shrink-0">
                      <ProfileImage
                        src={cp.photo}
                        alt={cp.name}
                        className="w-12 h-12 rounded-full object-cover object-top"
                      />
                      <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm truncate flex items-center gap-1">
                          {cp.name}
                          {cp.verified && (
                            <BadgeCheck className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          )}
                        </span>
                        <span
                          className="text-[10px] shrink-0"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {last?.time || ''}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <span
                          className="text-xs truncate"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {last?.text || `${cp.profession || 'Match'} · ${cp.city || 'India'}`}
                        </span>
                        {t.unreadCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-pink-600 text-white text-[10px] font-bold shrink-0">
                            {t.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Active Chat Pane (full-screen WhatsApp overlay on mobile so no double navbar or hidden input) */}
          <div
            className={`${
              mobileShowThread
                ? 'flex fixed inset-0 z-40 lg:static lg:inset-auto lg:z-auto'
                : 'hidden lg:flex'
            } flex-1 lg:col-span-8 flex-col min-h-0 h-[100dvh] lg:h-full overflow-hidden surface-card lg:bg-transparent`}
          >
            {activeProfile && (
              <>
                <div
                  className="px-3 sm:px-5 py-3 border-b flex items-center justify-between gap-2 sm:gap-3 shrink-0"
                  style={{ borderColor: 'var(--border-soft)' }}
                >
                  <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => setMobileShowThread(false)}
                      className="lg:hidden w-9 h-9 rounded-xl btn-secondary flex items-center justify-center shrink-0"
                      aria-label="Back to chats"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenDetail(activeProfile.id)}
                      className="flex items-center gap-2.5 sm:gap-3 text-left min-w-0 flex-1"
                    >
                      <div className="relative shrink-0">
                        <ProfileImage
                          src={activeProfile.photo}
                          alt={activeProfile.name}
                          className="w-10 h-10 sm:w-11 sm:h-11 rounded-full object-cover object-top"
                        />
                        {activeProfile.online ? (
                          <span
                            className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white"
                            title="Online now"
                          />
                        ) : null}
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-sm sm:text-base truncate flex items-center gap-1.5">
                          <span className="truncate">
                            {activeProfile.name}
                            {activeProfile.age ? `, ${activeProfile.age}` : ''}
                          </span>
                          {activeProfile.verified && (
                            <BadgeCheck className="w-4 h-4 text-amber-500 shrink-0" />
                          )}
                        </div>
                        <div
                          className="text-[11px] sm:text-xs truncate"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {isPartnerTyping ? (
                            <span className="text-emerald-500 font-semibold">{t('typing')}</span>
                          ) : activeProfile.online ? (
                            <>
                              <span className="text-emerald-600 font-semibold">Online now</span>
                              {activeProfile.city ? ` · ${activeProfile.city}` : ''}
                            </>
                          ) : (
                            <>
                              {activeProfile.lastActive || t('verifiedMember')} ·{' '}
                              {activeProfile.city || 'India'}
                            </>
                          )}
                        </div>
                      </div>
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {onClearChat && msgs.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setConfirmClearChat(true)}
                        title="Clear chat"
                        aria-label="Clear chat"
                        className="w-9 h-9 rounded-xl btn-secondary flex items-center justify-center text-rose-500 hover:bg-rose-500/10"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenDetail(activeProfile.id)}
                      className="px-3 sm:px-3.5 py-2 rounded-xl btn-secondary text-xs font-semibold shrink-0"
                    >
                      <span className="hidden sm:inline">{t('viewProfile')}</span>
                      <Info className="w-4 h-4 sm:hidden" />
                    </button>
                  </div>
                </div>

                <div
                  ref={scrollRef}
                  onClick={() => setMenuMsgId(null)}
                  className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-2.5 sm:space-y-3"
                  style={{ background: 'var(--bg-page)' }}
                >
                  <div className="flex justify-center pb-2">
                    <span
                      className="px-3 py-1 rounded-full surface-subtle text-[11px] font-medium"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {t('mutualChat')}
                    </span>
                  </div>

                  {msgs.length === 0 ? (
                    <div className="py-10 text-center space-y-4 max-w-md mx-auto">
                      <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                        {t('chatWelcome')}
                      </p>
                      <div className="flex flex-col gap-2">
                        {icebreakers.map((line, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => onSendMessage(activeProfile.id, line)}
                            className="p-3 rounded-2xl surface-card text-xs text-left hover:border-pink-500/50 transition"
                          >
                            “{line}”
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    msgs.map((m, idx) => {
                      const msgId = String(m.id || m._id || idx);
                      const isMe = m.sender === 'me' || m.from === 'me' || m.isMine;
                      const isDeleted = Boolean(m.deleted);
                      const canEdit = isMe && !isDeleted && Boolean(m.id || m._id) && Boolean(onEditMessage);
                      const canDelete = Boolean(m.id || m._id) && Boolean(onDeleteMessage);
                      const isMenuOpen = menuMsgId === msgId;
                      const formattedTime =
                        m.time ||
                        (m.createdAt
                          ? new Date(m.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : '');
                      return (
                        <div
                          key={msgId}
                          className={`flex ${
                            isMe ? 'justify-end' : 'justify-start'
                          }`}
                        >
                          <div
                            className={`group relative max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow-xs ${
                              isMe
                                ? 'btn-primary rounded-br-sm'
                                : 'surface-card rounded-bl-sm'
                            }`}
                          >
                            {canDelete && (
                              <div className="absolute top-1.5 right-1.5">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setMenuMsgId((prev) => (prev === msgId ? null : msgId));
                                  }}
                                  aria-label="Message options"
                                  className={`w-6 h-6 rounded-full flex items-center justify-center transition ${
                                    isMenuOpen
                                      ? 'opacity-100 bg-black/15'
                                      : 'opacity-65 sm:opacity-0 sm:group-hover:opacity-100 hover:bg-black/15'
                                  }`}
                                >
                                  <MoreVertical className="w-3.5 h-3.5" />
                                </button>
                                {isMenuOpen && (
                                  <div
                                    onClick={(e) => e.stopPropagation()}
                                    className={`absolute ${
                                      isMe ? 'right-0' : 'left-0'
                                    } top-7 z-30 min-w-[140px] rounded-xl surface-card border shadow-lg py-1 text-xs font-medium`}
                                    style={{
                                      borderColor: 'var(--border-soft)',
                                      color: 'var(--text-primary)',
                                    }}
                                  >
                                    {canEdit && (
                                      <button
                                        type="button"
                                        onClick={() => startEdit(m)}
                                        className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-pink-500/10 transition"
                                      >
                                        <Pencil className="w-3.5 h-3.5" />
                                        <span>Edit</span>
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setMenuMsgId(null);
                                        setDeleteTarget({
                                          id: String(m.id || m._id),
                                          isMe,
                                          isDeleted,
                                        });
                                      }}
                                      className="w-full px-3 py-2 text-left flex items-center gap-2 text-rose-500 hover:bg-rose-500/10 transition"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      <span>Delete</span>
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}

                            <div className={`leading-relaxed ${canDelete ? 'pr-5' : ''}`}>
                              {isDeleted ? (
                                <span className="inline-flex items-center gap-1.5 italic opacity-80 text-xs">
                                  <Ban className="w-3.5 h-3.5 shrink-0" />
                                  <span>{isMe ? 'You deleted this message' : 'This message was deleted'}</span>
                                </span>
                              ) : (
                                m.text
                              )}
                            </div>
                            <div className="text-[10px] mt-1 flex items-center justify-end gap-1.5 opacity-85">
                              {m.edited && !isDeleted && (
                                <span className="italic opacity-80">Edited</span>
                              )}
                              <span>{formattedTime}</span>
                              {isMe &&
                                !isDeleted &&
                                (m.read ? (
                                  <CheckCheck className="w-3.5 h-3.5 text-sky-300" />
                                ) : (
                                  <Check className="w-3 h-3 opacity-80" />
                                ))}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  {isPartnerTyping && (
                    <div className="flex justify-start">
                      <div className="surface-card rounded-2xl rounded-bl-sm px-4 py-2.5 text-xs font-medium text-emerald-500 flex items-center gap-1.5">
                        <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        <span className="ml-1">{activeProfile.name} {t('typing')}</span>
                      </div>
                    </div>
                  )}
                </div>

                {editingMsg && (
                  <div
                    className="px-3 sm:px-4 py-2 border-t flex items-center justify-between gap-2 text-xs surface-subtle shrink-0"
                    style={{ borderColor: 'var(--border-soft)' }}
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <Pencil className="w-3.5 h-3.5 text-pink-600 shrink-0" />
                      <div className="min-w-0">
                        <div className="font-bold text-pink-600">Editing message</div>
                        <div className="truncate opacity-75">{editingMsg.text}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={cancelEdit}
                      aria-label="Cancel edit"
                      className="w-7 h-7 rounded-lg btn-secondary flex items-center justify-center shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <form
                  onSubmit={handleSubmit}
                  className="p-2.5 sm:p-3.5 border-t flex items-center gap-2 shrink-0"
                  style={{ borderColor: 'var(--border-soft)' }}
                >
                  <input
                    ref={inputRef}
                    type="text"
                    value={text}
                    onChange={handleTextChange}
                    placeholder={
                      editingMsg
                        ? 'Edit your message...'
                        : `${t('writeMessage')} ${activeProfile.name}...`
                    }
                    autoComplete="off"
                    className="flex-1 min-w-0 px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-2xl input-surface text-sm"
                  />
                  <button
                    type="submit"
                    disabled={!text.trim()}
                    className="px-5 h-11 rounded-2xl btn-primary flex items-center justify-center gap-2 text-xs font-bold shrink-0 disabled:opacity-50"
                  >
                    <span>{editingMsg ? 'Save' : t('send')}</span>
                    {editingMsg ? <Check className="w-3.5 h-3.5" /> : <Send className="w-3.5 h-3.5" />}
                  </button>
                </form>

                {deleteTarget && (
                  <div
                    onClick={() => setDeleteTarget(null)}
                    className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
                  >
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="w-full max-w-xs surface-card rounded-2xl p-5 space-y-4 shadow-xl"
                    >
                      <div className="space-y-1">
                        <h3 className="font-bold text-base">Delete message?</h3>
                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          Choose how you want to delete this message.
                        </p>
                      </div>
                      <div className="flex flex-col gap-2">
                        {deleteTarget.isMe && !deleteTarget.isDeleted && (
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteMessage?.(activeProfile.id, deleteTarget.id, 'everyone');
                              setDeleteTarget(null);
                            }}
                            className="w-full py-2.5 px-4 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 transition"
                          >
                            Delete for everyone
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteMessage?.(activeProfile.id, deleteTarget.id, 'me');
                            setDeleteTarget(null);
                          }}
                          className="w-full py-2.5 px-4 rounded-xl btn-secondary text-xs font-bold text-rose-500"
                        >
                          Delete for me
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(null)}
                          className="w-full py-2 px-4 rounded-xl text-xs font-semibold opacity-75 hover:opacity-100"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {confirmClearChat && (
                  <div
                    onClick={() => setConfirmClearChat(false)}
                    className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
                  >
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="w-full max-w-xs surface-card rounded-2xl p-5 space-y-4 shadow-xl"
                    >
                      <div className="space-y-1">
                        <h3 className="font-bold text-base">Clear this chat?</h3>
                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          All messages in this conversation will be deleted for you.
                        </p>
                      </div>
                      <div className="flex flex-col gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onClearChat?.(activeProfile.id);
                            setConfirmClearChat(false);
                          }}
                          className="w-full py-2.5 px-4 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 transition"
                        >
                          Clear chat for me
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmClearChat(false)}
                          className="w-full py-2 px-4 rounded-xl text-xs font-semibold opacity-75 hover:opacity-100"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const EMPTY_FORM = {
  name: '',
  age: '',
  dob: '',
  gender: 'Male',
  profileFor: 'Self',
  maritalStatus: 'Never married',
  relationshipGoal: '',
  showRelationshipGoal: true,
  city: '',
  state: '',
  height: '',
  religion: '',
  community: '',
  motherTongue: '',
  manglik: 'No',
  email: '',
  phone: '',
  profession: '',
  education: '',
  income: '',
  familyType: 'Nuclear',
  familyStatus: 'Upper Middle',
  siblings: '',
  diet: 'Vegetarian',
  smoking: 'No',
  drinking: 'No',
  hobbies: '',
  partnerAgeMin: '',
  partnerAgeMax: '',
  partnerReligion: '',
  partnerCity: '',
  partnerEducation: '',
  about: '',
};

export function ProfilePage({
  user,
  isAuthenticated,
  onSaveUser,
  onUploadPhoto,
  onVerifyProfile,
  isUploadingPhoto,
  isVerifying,
}) {
  /* Font style fixed to Modern by default
  const { fontFamily, setFontFamily } = useFontFamily();
  */
  const [form, setForm] = useState({ ...EMPTY_FORM, ...(user || {}) });
  const [locating, setLocating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editStep, setEditStep] = useState(0);
  const [stepError, setStepError] = useState('');
  const profileEditSteps = ['Basic details', 'Culture', 'Career', 'Family', 'Preferences', 'About you'];

  useEffect(() => {
    if (user && !isEditing) {
      queueMicrotask(() => setForm((prev) => ({ ...prev, ...user })));
    }
  }, [user, isEditing]);

  const handleUseCurrentLocation = async () => {
    setLocating(true);
    try {
      const loc = await detectCurrentLocation();
      if (loc?.city || loc?.state) {
        setForm((prev) => ({
          ...prev,
          city: loc.city || prev.city,
          state: loc.state || prev.state,
        }));
      }
    } finally {
      setLocating(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="max-w-lg mx-auto my-12 surface-card rounded-3xl p-8 text-center space-y-4 animate-fade-up">
        <h1 className="font-serif-brand text-2xl font-bold">
          Login Required
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Please sign in via OTP to view and edit your dating profile.
        </p>
      </div>
    );
  }

  const displayName = user?.name || form.name || 'New Member';
  const displayAge = user?.age || form.age || '';
  const photoUrl =
    user?.photo ||
    (Array.isArray(user?.photos) && user.photos[0]
      ? typeof user.photos[0] === 'string'
        ? user.photos[0]
        : user.photos[0]?.url
      : null) ||
    user?.avatar ||
    null;

  const initials =
    displayName
      .split(' ')
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'UM';

  const completionFields = [
    'name',
    'dob',
    'gender',
    'maritalStatus',
    'relationshipGoal',
    'city',
    'state',
    'height',
    'religion',
    'community',
    'motherTongue',
    'phone',
    'profession',
    'education',
    'income',
    'familyType',
    'familyStatus',
    'diet',
    'smoking',
    'drinking',
    'hobbies',
    'about',
  ];
  const filledCount = completionFields.filter((k) =>
    String(form[k] ?? '').trim()
  ).length;
  const completionPct = Math.round((filledCount / completionFields.length) * 100);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setStepError('');
    setForm((prev) => ({
      ...prev,
      [name]: name === 'age' ? (value === '' ? '' : Number(value)) : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (editStep < profileEditSteps.length - 1) {
      if (editStep === 0 && (!String(form.name || form.fullName || '').trim() || !String(form.city || '').trim())) {
        setStepError('Add your name and city to continue.');
        return;
      }
      setStepError('');
      setEditStep((step) => step + 1);
      return;
    }
    const hobbiesList = Array.isArray(form.hobbies)
      ? form.hobbies
      : String(form.hobbies || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
    const normalizeFamily = (val) => {
      if (val === 'Joint Family' || val === 'Joint') return 'Joint';
      if (val === 'Nuclear Family' || val === 'Nuclear') return 'Nuclear';
      return undefined;
    };
    const dobValid = /^(\d{4}-\d{2}-\d{2}|\d{2}-\d{2}-\d{4})$/.test(
      String(form.dob || '').trim()
    );

    setIsSaving(true);
    try {
      await onSaveUser({
        fullName: (form.name || form.fullName || '').trim() || undefined,
        gender: form.gender || undefined,
        dob: dobValid ? String(form.dob).trim() : undefined,
        profileFor: form.profileFor || undefined,
        maritalStatus: form.maritalStatus || undefined,
        relationshipGoal: form.relationshipGoal ?? '',
        showRelationshipGoal: form.showRelationshipGoal !== false,
        city: form.city || undefined,
        state: form.state || undefined,
        height: form.height || undefined,
        religion: form.religion || undefined,
        community: form.community || undefined,
        motherTongue: form.motherTongue || undefined,
        manglik: form.manglik || undefined,
        education: form.education || undefined,
        profession: form.profession || undefined,
        annualIncome: form.income || form.annualIncome || undefined,
        familyType: normalizeFamily(form.familyType),
        familyStatus: form.familyStatus || undefined,
        siblings: form.siblings || undefined,
        diet: form.diet || undefined,
        smoking: form.smoking || undefined,
        drinking: form.drinking || undefined,
        hobbies: hobbiesList,
        aboutMe: form.about || form.aboutMe || undefined,
        partnerAgeMin:
          form.partnerAgeMin !== '' && form.partnerAgeMin !== undefined
            ? Number(form.partnerAgeMin)
            : undefined,
        partnerAgeMax:
          form.partnerAgeMax !== '' && form.partnerAgeMax !== undefined
            ? Number(form.partnerAgeMax)
            : undefined,
        partnerReligion: form.partnerReligion || undefined,
        partnerCity: form.partnerCity || undefined,
        partnerEducation: form.partnerEducation || undefined,
      });
      setIsEditing(false);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6 animate-fade-up w-full min-w-0 px-2 sm:px-6">
      {/* Full Profile Header Card */}
      <div className="surface-card rounded-3xl overflow-hidden shadow-sm">
        <div className="h-2.5 w-full brand-gradient" />
        <div className="p-6 sm:p-7 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-center gap-4 sm:gap-5 min-w-0 flex-1">
            {photoUrl ? (
              <ProfileImage
                src={photoUrl}
                alt={displayName}
                className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover object-top shrink-0 border-2 shadow-md ring-4 ring-pink-500/10"
                style={{ borderColor: 'var(--border-soft)' }}
              />
            ) : (
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl brand-gradient text-white font-serif-brand text-2xl sm:text-3xl font-bold flex items-center justify-center shrink-0 shadow-md">
                {initials}
              </div>
            )}
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-serif-brand text-2xl sm:text-3xl font-bold break-words">
                  {displayName}
                  {displayAge ? `, ${displayAge}` : ''}
                </h1>
                {user?.verified ? (
                  <span className="px-2.5 py-0.5 rounded-full badge-verified text-[11px] font-semibold inline-flex items-center gap-1">
                    <BadgeCheck className="w-3.5 h-3.5" />
                    ID Verified
                  </span>
                ) : user?.verificationStatus === 'pending' ? (
                  <span className="px-2.5 py-0.5 rounded-full surface-subtle text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                    Verification Pending
                  </span>
                ) : user?.verificationStatus === 'rejected' ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-600 text-[11px] font-semibold">
                    Verification Rejected
                  </span>
                ) : null}
              </div>
              <div className="text-sm" style={{ color: 'var(--text-muted)' }}>
                {form.profession || 'Add your profession'} ·{' '}
                {form.city ? `${form.city}${form.state ? `, ${form.state}` : ''}` : 'India'}
                {form.height ? ` · ${form.height}` : ''}
                {form.maritalStatus ? ` · ${form.maritalStatus}` : ''}
              </div>
              <div className="flex flex-wrap gap-2 pt-0.5 text-xs">
                {form.religion && (
                  <span className="px-3 py-1 rounded-full surface-subtle font-medium">
                    {form.religion}
                    {form.community ? ` · ${form.community}` : ''}
                  </span>
                )}
                {form.education && (
                  <span className="px-3 py-1 rounded-full surface-subtle font-medium">
                    {form.education}
                  </span>
                )}
                {form.income && (
                  <span className="px-3 py-1 rounded-full surface-subtle font-medium">
                    {form.income}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col items-start lg:items-end gap-3 w-full lg:w-auto min-w-0">
            <div
              className="px-4 py-2 rounded-2xl surface-subtle border flex items-center gap-3"
              style={{ borderColor: 'var(--border-soft)' }}
            >
              <div className="text-left lg:text-right">
                <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Active Membership
                </div>
                <div
                  className="font-serif-brand text-lg font-bold leading-tight"
                  style={{ color: 'var(--brand-primary)' }}
                >
                  {user?.plan || 'Free'} Plan
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 w-full lg:w-auto">
              {onUploadPhoto && (
                <label className="px-3.5 py-2 rounded-xl btn-secondary text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{isUploadingPhoto ? 'Uploading...' : 'Upload Photo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={isUploadingPhoto}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) onUploadPhoto(file);
                      e.target.value = '';
                    }}
                  />
                </label>
              )}
              {onVerifyProfile && !user?.verified && (
                <button
                  type="button"
                  disabled={isVerifying || user?.verificationStatus === 'pending'}
                  onClick={onVerifyProfile}
                  className="px-3.5 py-2 rounded-xl btn-secondary text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>
                    {isVerifying
                      ? 'Submitting...'
                      : user?.verificationStatus === 'pending'
                        ? 'Verification Pending'
                        : 'Verify Profile'}
                  </span>
                </button>
              )}
              {/* Font style selector commented out — Modern font is active by default
              <label className="flex items-center gap-2 rounded-xl surface-subtle px-3 py-2 text-xs font-semibold">
                <span className="sr-only">Website font family</span>
                <select aria-label="Website font family" value={fontFamily} onChange={(event) => setFontFamily(event.target.value)} className="bg-transparent outline-none">
                  <option value="classic">Classic</option>
                  <option value="modern">Modern</option>
                  <option value="editorial">Editorial</option>
                </select>
              </label>
              */}
              <button
                type="button"
                onClick={() => {
                  if (isEditing && user) {
                    setForm({ ...EMPTY_FORM, ...user });
                    setEditStep(0);
                    setStepError('');
                  } else {
                    setEditStep(0);
                    setStepError('');
                  }
                  setIsEditing((prev) => !prev);
                }}
                className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs ${
                  isEditing ? 'btn-secondary' : 'btn-primary'
                }`}
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {isEditing ? (
                  <>
                    <X className="w-3.5 h-3.5" />
                    <span>Cancel Edit</span>
                  </>
                ) : (
                  <>
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit Profile</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Profile Completion Bar */}
        <div className="pt-3 border-t space-y-1.5" style={{ borderColor: 'var(--border-soft)' }}>
          <div className="flex items-center justify-between text-xs font-semibold">
            <span style={{ color: 'var(--text-muted)' }}>
              Profile Completeness
            </span>
            <span style={{ color: 'var(--brand-primary)' }}>
              {completionPct}% Complete
            </span>
          </div>
          <div
            className="h-2.5 rounded-full overflow-hidden"
            style={{ background: 'var(--bg-subtle)' }}
          >
            <div
              className="h-full rounded-full brand-gradient transition-all duration-300"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>
        </div>
      </div>

      {/* Profile Photos Gallery */}
      <div className="surface-card rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold tracking-tight">
              Profile Photos ({Array.isArray(user?.photos) ? user.photos.length : photoUrl ? 1 : 0})
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Your photos appear on your match card and profile page
            </p>
          </div>
          {onUploadPhoto && (
            <label className="px-3.5 py-2 rounded-xl btn-secondary text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0">
              <Upload className="w-3.5 h-3.5" />
              <span>{isUploadingPhoto ? 'Uploading...' : 'Add Photo'}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={isUploadingPhoto}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onUploadPhoto(file);
                  e.target.value = '';
                }}
              />
            </label>
          )}
        </div>

        {(() => {
          const gallery = Array.from(
            new Set(
              [
                ...(Array.isArray(user?.photos)
                  ? user.photos.map((p) => (typeof p === 'string' ? p : p?.url))
                  : []),
                photoUrl,
              ].filter(Boolean)
            )
          );
          if (gallery.length === 0) {
            return (
              <div
                className="rounded-2xl border border-dashed p-8 text-center text-xs"
                style={{ borderColor: 'var(--border-soft)', color: 'var(--text-muted)' }}
              >
                No photos uploaded yet. Click <strong>Add Photo</strong> to upload your first profile picture.
              </div>
            );
          }
          return (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-3.5">
              {gallery.map((src, index) => (
                <div
                  key={`${src}-${index}`}
                  className="relative aspect-[3/4] rounded-2xl overflow-hidden border surface-subtle group"
                  style={{ borderColor: 'var(--border-soft)' }}
                >
                  <ProfileImage
                    src={src}
                    alt={`${displayName} photo ${index + 1}`}
                    className="w-full h-full object-cover object-top group-hover:scale-105 transition duration-300"
                  />
                  {onSaveUser && (
                    <button
                      type="button"
                      aria-label={`Remove photo ${index + 1}`}
                      onClick={() => {
                        const nextPhotos = gallery.filter((_, idx) => idx !== index);
                        onSaveUser({ photos: nextPhotos });
                      }}
                      className="absolute top-2 right-2 w-6 h-6 rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center text-xs opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {index === 0 && (
                    <span
                      className="absolute left-2 bottom-2 px-2 py-0.5 rounded-full text-[10px] font-bold text-white"
                      style={{ background: 'var(--brand-primary)' }}
                    >
                      Main Photo
                    </span>
                  )}
                </div>
              ))}
            </div>
          );
        })()}
      </div>

      {!isEditing ? (
        <div className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="surface-card rounded-3xl p-6 space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'var(--brand-soft)', color: 'var(--brand-primary)' }}>
                  <User className="w-4 h-4" />
                </div>
                <h2 className="text-lg font-bold tracking-tight">Basic &amp; Location Details</h2>
              </div>
              <dl className="space-y-2 text-sm">
                {[
                  ['Full Name', form.name],
                  ['Gender', form.gender],
                  ['Date of Birth', form.dob],
                  ['Age', form.age ? `${form.age} yrs` : ''],
                  ['Height', form.height],
                  ['Marital Status', form.maritalStatus],
                  [
                    'Looking For',
                    form.relationshipGoal
                      ? form.showRelationshipGoal === false
                        ? `${form.relationshipGoal} (Hidden)`
                        : form.relationshipGoal
                      : '—',
                  ],
                  ['Profile Managed For', form.profileFor],
                  ['Location', [form.city, form.state].filter(Boolean).join(', ')],
                ].map(([label, val]) => (
                  <div key={label} className="flex justify-between gap-4 py-1.5 border-b last:border-0" style={{ borderColor: 'var(--border-soft)' }}>
                    <dt style={{ color: 'var(--text-muted)' }}>{label}</dt>
                    <dd className="font-semibold text-right">{val || '—'}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="surface-card rounded-3xl p-6 space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'var(--brand-soft)', color: 'var(--brand-primary)' }}>
                  <Sparkles className="w-4 h-4" />
                </div>
                <h2 className="text-lg font-bold tracking-tight">Cultural &amp; Contact</h2>
              </div>
              <dl className="space-y-2 text-sm">
                {[
                  ['Religion', form.religion],
                  ['Community / Caste', form.community],
                  ['Mother Tongue', form.motherTongue],
                  ['Manglik', form.manglik],
                  ['Registered Email', form.email],
                  ['Mobile Number', form.phone],
                ].map(([label, val]) => (
                  <div key={label} className="flex justify-between gap-4 py-1.5 border-b last:border-0" style={{ borderColor: 'var(--border-soft)' }}>
                    <dt style={{ color: 'var(--text-muted)' }}>{label}</dt>
                    <dd className="font-semibold text-right">{val || '—'}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="surface-card rounded-3xl p-6 space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'var(--brand-soft)', color: 'var(--brand-primary)' }}>
                  <Briefcase className="w-4 h-4" />
                </div>
                <h2 className="text-lg font-bold tracking-tight">Education &amp; Career</h2>
              </div>
              <dl className="space-y-2 text-sm">
                {[
                  ['Profession', form.profession],
                  ['Annual Income', form.income],
                  ['Highest Education', form.education],
                ].map(([label, val]) => (
                  <div key={label} className="flex justify-between gap-4 py-1.5 border-b last:border-0" style={{ borderColor: 'var(--border-soft)' }}>
                    <dt style={{ color: 'var(--text-muted)' }}>{label}</dt>
                    <dd className="font-semibold text-right">{val || '—'}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="surface-card rounded-3xl p-6 space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'var(--brand-soft)', color: 'var(--brand-primary)' }}>
                  <Users className="w-4 h-4" />
                </div>
                <h2 className="text-lg font-bold tracking-tight">Family &amp; Lifestyle</h2>
              </div>
              <dl className="space-y-2 text-sm">
                {[
                  ['Family Type', form.familyType],
                  ['Family Status', form.familyStatus],
                  ['Siblings', form.siblings],
                  ['Diet', form.diet],
                  ['Smoking / Drinking', `${form.smoking || 'No'} / ${form.drinking || 'No'}`],
                  ['Hobbies', form.hobbies],
                ].map(([label, val]) => (
                  <div key={label} className="flex justify-between gap-4 py-1.5 border-b last:border-0" style={{ borderColor: 'var(--border-soft)' }}>
                    <dt style={{ color: 'var(--text-muted)' }}>{label}</dt>
                    <dd className="font-semibold text-right">{val || '—'}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          <div className="surface-card rounded-3xl p-6 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'var(--brand-soft)', color: 'var(--brand-primary)' }}>
                <Heart className="w-4 h-4" />
              </div>
              <h2 className="text-lg font-bold tracking-tight">Partner Preferences</h2>
            </div>
            <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-3 text-sm">
              {[
                ['Preferred Age', form.partnerAgeMin || form.partnerAgeMax ? `${form.partnerAgeMin || 18} – ${form.partnerAgeMax || 40} yrs` : '—'],
                ['Preferred Religion', form.partnerReligion || 'Any'],
                ['Preferred City', form.partnerCity || 'Any'],
                ['Preferred Education', form.partnerEducation || 'Any'],
              ].map(([label, val]) => (
                <div key={label} className="surface-subtle rounded-2xl p-3">
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{label}</div>
                  <div className="font-semibold mt-0.5">{val}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="surface-card rounded-3xl p-6 space-y-2">
            <h2 className="text-lg font-bold tracking-tight">About Me &amp; Partner Expectations</h2>
            <p className="text-sm leading-relaxed whitespace-pre-line" style={{ color: 'var(--text-muted)' }}>
              {form.about || 'No bio added yet. Click Edit Profile to write about yourself.'}
            </p>
          </div>
        </div>
      ) : (
        /* Full Editable Dating Profile Form (Shown only when Edit Profile is clicked) */
        <form onSubmit={handleSubmit} className="space-y-5">
        <section className="surface-card rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>EDIT PROFILE</p>
              <h2 className="font-serif-brand text-xl font-bold mt-1">{profileEditSteps[editStep]}</h2>
            </div>
            <span className="text-xs font-semibold" style={{ color: 'var(--brand-primary)' }}>{editStep + 1} / {profileEditSteps.length}</span>
          </div>
          <div className="h-2 rounded-full surface-subtle overflow-hidden">
            <div className="h-full rounded-full brand-gradient transition-all" style={{ width: `${((editStep + 1) / profileEditSteps.length) * 100}%` }} />
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
            {profileEditSteps.map((label, index) => (
              <button key={label} type="button" disabled={index > editStep} onClick={() => setEditStep(index)} className={`rounded-xl px-2 py-2 text-[10px] sm:text-xs font-semibold transition ${index === editStep ? 'btn-primary' : index < editStep ? 'surface-subtle' : 'opacity-40 cursor-not-allowed'}`}>
                <span className="block text-[10px] opacity-70">{index + 1}</span>{label}
              </button>
            ))}
          </div>
        </section>
        <div className="grid grid-cols-1 gap-5 max-w-3xl mx-auto w-full">
          {/* Section 1: Basic Details */}
          <div className={`surface-card rounded-3xl p-6 space-y-4 ${editStep === 0 ? '' : 'hidden'}`}>
            <div className="flex items-center gap-2.5">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center"
                style={{ background: 'var(--brand-soft)', color: 'var(--brand-primary)' }}
              >
                <User className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-serif-brand text-lg font-bold">
                  Basic Details
                </h2>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Personal &amp; location information
                </p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold block mb-1">
                  Full Name
                </label>
                <input
                  name="name"
                  value={form.name || ''}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 rounded-xl input-surface text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">Gender</label>
                <select
                  name="gender"
                  value={form.gender || 'Male'}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 rounded-xl input-surface text-sm"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Date of Birth
                </label>
                <input
                  name="dob"
                  type="date"
                  value={(() => {
                    const raw = String(form.dob || '').trim();
                    if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
                    const dmy = raw.match(/^(\d{2})-(\d{2})-(\d{4})$/);
                    if (dmy) return `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
                    return raw;
                  })()}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 rounded-xl input-surface text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">Age</label>
                <input
                  name="age"
                  type="number"
                  value={form.age || ''}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 rounded-xl input-surface text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">Height</label>
                <input
                  name="height"
                  value={form.height || ''}
                  onChange={handleChange}
                  placeholder="e.g. 5'8&quot;"
                  className="w-full px-3.5 py-2.5 rounded-xl input-surface text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Marital Status
                </label>
                <select
                  name="maritalStatus"
                  value={form.maritalStatus || 'Never married'}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 rounded-xl input-surface text-sm"
                >
                  <option value="Never married">Never married</option>
                  <option value="Divorced">Divorced</option>
                  <option value="Widowed">Widowed</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Profile Managed For
                </label>
                <select
                  name="profileFor"
                  value={form.profileFor || 'Self'}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 rounded-xl input-surface text-sm"
                >
                  <option value="Self">Self</option>
                  <option value="Son">Son</option>
                  <option value="Daughter">Daughter</option>
                  <option value="Brother">Brother</option>
                  <option value="Sister">Sister</option>
                </select>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold">City</label>
                  <button
                    type="button"
                    disabled={locating}
                    onClick={handleUseCurrentLocation}
                    className="text-[11px] font-semibold inline-flex items-center gap-1 hover:underline disabled:opacity-60"
                    style={{ color: 'var(--brand-primary)' }}
                  >
                    <MapPin className="w-3 h-3" />
                    <span>{locating ? 'Detecting...' : 'Detect Current'}</span>
                  </button>
                </div>
                <input
                  name="city"
                  value={form.city || ''}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 rounded-xl input-surface text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">State</label>
                <select
                  name="state"
                  value={form.state || ''}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 rounded-xl input-surface text-sm"
                >
                  <option value="">Select state</option>
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Section 2: Cultural & Contact */}
          <div className={`surface-card rounded-3xl p-6 space-y-4 ${editStep === 1 ? '' : 'hidden'}`}>
            <div className="flex items-center gap-2.5">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center"
                style={{ background: 'var(--brand-soft)', color: 'var(--brand-primary)' }}
              >
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-serif-brand text-lg font-bold">
                  Cultural &amp; Contact
                </h2>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Religion, community, language &amp; contact details
                </p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Religion
                </label>
                <select
                  name="religion"
                  value={form.religion || 'Hindu'}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 rounded-xl input-surface text-sm"
                >
                  <option value="Hindu">Hindu</option>
                  <option value="Sikh">Sikh</option>
                  <option value="Muslim">Muslim</option>
                  <option value="Christian">Christian</option>
                  <option value="Jain">Jain</option>
                  <option value="Buddhist">Buddhist</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Community / Caste
                </label>
                <input
                  name="community"
                  value={form.community || ''}
                  onChange={handleChange}
                  placeholder="e.g. Kayastha, Rajput, Khatri..."
                  className="w-full px-3.5 py-2.5 rounded-xl input-surface text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Mother Tongue
                </label>
                <input
                  name="motherTongue"
                  value={form.motherTongue || ''}
                  onChange={handleChange}
                  placeholder="e.g. Hindi, Punjabi, Tamil..."
                  className="w-full px-3.5 py-2.5 rounded-xl input-surface text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Manglik
                </label>
                <select
                  name="manglik"
                  value={form.manglik || 'No'}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 rounded-xl input-surface text-sm"
                >
                  <option value="No">No</option>
                  <option value="Yes">Yes</option>
                  <option value="Don't know">Don't know</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Registered Email
                </label>
                <input
                  name="email"
                  value={form.email || ''}
                  readOnly
                  className="w-full px-3.5 py-2.5 rounded-xl input-surface text-sm opacity-75 cursor-not-allowed"
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Mobile Number
                </label>
                <input
                  name="phone"
                  value={form.phone || ''}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 rounded-xl input-surface text-sm"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Education & Career */}
          <div className={`surface-card rounded-3xl p-6 space-y-4 ${editStep === 2 ? '' : 'hidden'}`}>
            <div className="flex items-center gap-2.5">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center"
                style={{ background: 'var(--brand-soft)', color: 'var(--brand-primary)' }}
              >
                <Briefcase className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-serif-brand text-lg font-bold">
                  Education &amp; Career
                </h2>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Qualifications &amp; work details
                </p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Profession
                </label>
                <input
                  name="profession"
                  value={form.profession || ''}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 rounded-xl input-surface text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Annual Income
                </label>
                <input
                  name="income"
                  value={form.income || ''}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 rounded-xl input-surface text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold block mb-1">
                  Education
                </label>
                <input
                  name="education"
                  value={form.education || ''}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 rounded-xl input-surface text-sm"
                />
              </div>
            </div>
          </div>

          {/* Section 4: Family & Lifestyle */}
          <div className={`surface-card rounded-3xl p-6 space-y-4 ${editStep === 3 ? '' : 'hidden'}`}>
            <div className="flex items-center gap-2.5">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center"
                style={{ background: 'var(--brand-soft)', color: 'var(--brand-primary)' }}
              >
                <Users className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-serif-brand text-lg font-bold">
                  Family &amp; Lifestyle
                </h2>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Family values, diet &amp; interests
                </p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Family Type
                </label>
                <select
                  name="familyType"
                  value={form.familyType === 'Joint Family' ? 'Joint' : form.familyType === 'Nuclear Family' ? 'Nuclear' : form.familyType || 'Nuclear'}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 rounded-xl input-surface text-sm"
                >
                  <option value="Nuclear">Nuclear</option>
                  <option value="Joint">Joint</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Family Status
                </label>
                <select
                  name="familyStatus"
                  value={form.familyStatus || 'Upper Middle'}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 rounded-xl input-surface text-sm"
                >
                  <option value="Middle Class">Middle Class</option>
                  <option value="Upper Middle">Upper Middle</option>
                  <option value="Affluent">Affluent</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Siblings
                </label>
                <input
                  name="siblings"
                  value={form.siblings || ''}
                  onChange={handleChange}
                  placeholder="e.g. 1 Brother, 1 Sister"
                  className="w-full px-3.5 py-2.5 rounded-xl input-surface text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">Diet</label>
                <select
                  name="diet"
                  value={form.diet || 'Vegetarian'}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 rounded-xl input-surface text-sm"
                >
                  <option value="Vegetarian">Vegetarian</option>
                  <option value="Non-Vegetarian">Non-Vegetarian</option>
                  <option value="Eggetarian">Eggetarian</option>
                  <option value="Jain">Jain</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Smoking
                </label>
                <select
                  name="smoking"
                  value={form.smoking || 'No'}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 rounded-xl input-surface text-sm"
                >
                  <option value="No">No</option>
                  <option value="Occasionally">Occasionally</option>
                  <option value="Yes">Yes</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Drinking
                </label>
                <select
                  name="drinking"
                  value={form.drinking || 'No'}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 rounded-xl input-surface text-sm"
                >
                  <option value="No">No</option>
                  <option value="Occasionally">Occasionally</option>
                  <option value="Yes">Yes</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold block mb-1">
                  Hobbies (comma separated)
                </label>
                <input
                  name="hobbies"
                  value={form.hobbies || ''}
                  onChange={handleChange}
                  placeholder="Music, Travel, Reading..."
                  className="w-full px-3.5 py-2.5 rounded-xl input-surface text-sm"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Section 5: Partner Preferences */}
        <div className={`surface-card rounded-3xl p-6 space-y-4 ${editStep === 4 ? '' : 'hidden'}`}>
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: 'var(--brand-soft)', color: 'var(--brand-primary)' }}
            >
              <Heart className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-serif-brand text-lg font-bold">
                What are you looking for? &amp; Partner Preferences
              </h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Pick one goal and tune your match preferences
              </p>
            </div>
          </div>

          <div className="space-y-3 pb-3 border-b" style={{ borderColor: 'var(--border-soft)' }}>
            <label className="text-xs font-semibold block">
              What are you looking for?
            </label>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {RELATIONSHIP_GOAL_OPTIONS.map((opt) => {
                const selected = form.relationshipGoal === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setStepError('');
                      setForm((prev) => ({
                        ...prev,
                        relationshipGoal: prev.relationshipGoal === opt.value ? '' : opt.value,
                      }));
                    }}
                    className={`rounded-2xl px-4 py-3 border text-left flex items-center justify-between gap-3 transition ${
                      selected
                        ? 'border-pink-600 bg-pink-500/10'
                        : 'surface-subtle hover:border-pink-400/50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold">{opt.label}</div>
                      <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {opt.sub}
                      </div>
                    </div>
                    <span
                      className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        selected ? 'border-pink-600 bg-pink-600' : 'border-slate-400'
                      }`}
                    >
                      {selected ? <span className="w-1.5 h-1.5 rounded-full bg-white" /> : null}
                    </span>
                  </button>
                );
              })}
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={form.showRelationshipGoal !== false}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    showRelationshipGoal: e.target.checked,
                  }))
                }
                className="accent-pink-600 w-4 h-4 rounded"
              />
              <span>Show this on my profile</span>
            </label>
          </div>
          <div className="grid sm:grid-cols-2 md:grid-cols-5 gap-4">
            <div>
              <label className="text-xs font-semibold block mb-1">
                Min Age
              </label>
              <input
                name="partnerAgeMin"
                type="number"
                min={18}
                max={75}
                value={form.partnerAgeMin || ''}
                onChange={handleChange}
                placeholder="22"
                className="w-full px-3.5 py-2.5 rounded-xl input-surface text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">
                Max Age
              </label>
              <input
                name="partnerAgeMax"
                type="number"
                min={18}
                max={80}
                value={form.partnerAgeMax || ''}
                onChange={handleChange}
                placeholder="32"
                className="w-full px-3.5 py-2.5 rounded-xl input-surface text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">
                Preferred Religion
              </label>
              <input
                name="partnerReligion"
                value={form.partnerReligion || ''}
                onChange={handleChange}
                placeholder="Any or Hindu"
                className="w-full px-3.5 py-2.5 rounded-xl input-surface text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">
                Preferred City
              </label>
              <input
                name="partnerCity"
                value={form.partnerCity || ''}
                onChange={handleChange}
                placeholder="Delhi, Jaipur..."
                className="w-full px-3.5 py-2.5 rounded-xl input-surface text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">
                Preferred Education
              </label>
              <input
                name="partnerEducation"
                value={form.partnerEducation || ''}
                onChange={handleChange}
                placeholder="Graduate / MBA"
                className="w-full px-3.5 py-2.5 rounded-xl input-surface text-sm"
              />
            </div>
          </div>
        </div>

        {/* About Me Full-Width Section + Save Button */}
        <div className={`surface-card rounded-3xl p-6 space-y-4 ${editStep === 5 ? '' : 'hidden'}`}>
          <div>
            <label className="text-xs font-semibold block mb-1.5">
              About Me &amp; Partner Expectations
            </label>
            <textarea
              name="about"
              rows={4}
              value={form.about || ''}
              onChange={handleChange}
              placeholder="Share about yourself, your family values, and what you look for in a life partner..."
              className="w-full px-4 py-3 rounded-xl input-surface text-sm"
            />
          </div>

        </div>
        {stepError && <p role="alert" className="text-sm text-rose-600">{stepError}</p>}
        <div className="surface-card rounded-3xl p-4 flex items-center justify-between gap-3">
          <button type="button" onClick={() => {
            if (editStep > 0) return setEditStep((step) => step - 1);
            if (user) setForm({ ...EMPTY_FORM, ...user });
            setIsEditing(false);
            setStepError('');
          }} className="px-4 py-2.5 rounded-xl btn-secondary text-sm font-semibold">
            {editStep === 0 ? 'Cancel' : 'Back'}
          </button>
          <button type="submit" disabled={isSaving} style={{ fontFamily: 'var(--font-display)' }} className="px-5 py-2.5 rounded-xl btn-primary text-sm font-bold disabled:opacity-60">
            {isSaving ? 'Saving...' : editStep === profileEditSteps.length - 1 ? 'Save profile' : 'Continue'}
          </button>
        </div>
      </form>
      )}
    </div>
  );
}

export function NotificationsPage({
  notifications = [],
  receivedInterests = [],
  onMarkAllRead,
  onBack,
  onOpenMatches,
  onOpenDetail,
}) {
  const rawCombined =
    notifications.length > 0
      ? notifications
      : receivedInterests.map((item) => ({
          id: item.id || item._id,
          title: item.isSuperLike ? '★ Super Like Received!' : 'New interest',
          body: `${item.name || 'A member'} sent you an interest.`,
          profileId: item.profileId || item.id,
          read: false,
          createdAt: item.createdAt || new Date().toISOString(),
        }));

  const seenNotifKeys = new Set();
  const combined = rawCombined.filter((n) => {
    const idKey = n?._id || n?.id ? `id:${String(n._id || n.id)}` : '';
    const contentKey = `msg:${String(n?.title || '')}|${String(n?.body || n?.message || '')}|${String(n?.profileId || '')}`;
    if ((idKey && seenNotifKeys.has(idKey)) || seenNotifKeys.has(contentKey)) {
      return false;
    }
    if (idKey) seenNotifKeys.add(idKey);
    seenNotifKeys.add(contentKey);
    return true;
  });

  const unread = combined.filter((n) => !n.read);
  const earlier = combined.filter((n) => n.read);

  const [nowMs] = useState(() => Date.now());
  const formatTime = (iso) => {
    if (!iso) return '';
    const diffMin = Math.floor((nowMs - new Date(iso).getTime()) / 60000);
    if (Number.isNaN(diffMin) || diffMin < 1) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    return `${Math.floor(diffHr / 24)}d ago`;
  };

  const renderNotifRow = (n, isNew) => (
    <button
      key={n._id || n.id || `${n.title}-${n.createdAt}`}
      type="button"
      onClick={() => {
        if (n.profileId && onOpenDetail) onOpenDetail(n.profileId);
        else onOpenMatches?.();
      }}
      className={`w-full text-left flex items-center gap-3.5 p-4 rounded-2xl transition ${
        isNew
          ? 'surface-card border hover:border-pink-500/35'
          : 'surface-subtle hover:border-pink-500/25 border border-transparent'
      }`}
    >
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
        style={{ background: 'var(--brand-soft)', color: 'var(--brand-primary)' }}
      >
        {isNew ? <Sparkles className="w-4 h-4" /> : <Check className="w-4 h-4" />}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold">{n.title || 'Notification'}</span>
          {n.createdAt && (
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              · {formatTime(n.createdAt)}
            </span>
          )}
        </div>
        <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
          {n.body || n.message || ''}
        </div>
      </div>
      {isNew && <span className="w-2.5 h-2.5 rounded-full bg-pink-500 shrink-0" />}
    </button>
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-up">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="w-9 h-9 rounded-xl surface-card border flex items-center justify-center hover:border-pink-500/40 transition"
            aria-label="Back"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="md:hidden font-serif-brand text-2xl font-bold">Notifications</h1>
            <p className="text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
              Updates on profile views, matches, interests, and messages.
            </p>
          </div>
        </div>
        {unread.length > 0 && onMarkAllRead && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="px-4 py-2 rounded-xl btn-secondary text-xs font-bold flex items-center gap-1.5 shrink-0"
          >
            <CheckCheck className="w-3.5 h-3.5 text-pink-500" /> Mark all read
          </button>
        )}
      </div>

      {combined.length === 0 ? (
        <div className="surface-card rounded-3xl p-10 text-center space-y-2">
          <Sparkles className="w-7 h-7 mx-auto text-pink-500" />
          <div className="font-serif-brand text-lg font-bold">No notifications yet</div>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Updates on interests, super likes, and messages will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {unread.length > 0 && (
            <div className="surface-card rounded-3xl p-5 sm:p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--brand-primary)' }}>
                  New ({unread.length})
                </span>
              </div>
              <div className="space-y-2.5">{unread.map((n) => renderNotifRow(n, true))}</div>
            </div>
          )}
          {earlier.length > 0 && (
            <div className="surface-card rounded-3xl p-5 sm:p-6 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Earlier
              </div>
              <div className="space-y-2">{earlier.map((n) => renderNotifRow(n, false))}</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function LoggedOutPage({ onOpenOtpModal, onBackHome }) {
  return (
    <div className="max-w-lg mx-auto my-12 surface-card rounded-3xl p-8 text-center space-y-5 animate-fade-up">
      <div className="w-16 h-16 rounded-2xl brand-gradient text-amber-300 flex items-center justify-center mx-auto">
        <LogOut className="w-7 h-7" />
      </div>
      <h1 className="font-serif-brand text-3xl font-bold">
        You have been logged out
      </h1>
      <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
        Thank you for using Laventra. Sign back in anytime with your mobile OTP
        to continue your matchmaking journey.
      </p>
      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={onOpenOtpModal}
          className="px-6 py-3 rounded-2xl btn-primary text-sm font-bold"
        >
          Login Again via OTP
        </button>
        <button
          type="button"
          onClick={onBackHome}
          className="px-6 py-3 rounded-2xl btn-secondary text-sm font-semibold"
        >
          Back to Website
        </button>
      </div>
    </div>
  );
}
