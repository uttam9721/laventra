import { useState, useEffect, useCallback } from 'react';
import {
  MapPin,
  Zap,
  Clock,
  Navigation,
  Eye,
  EyeOff,
  Loader2,
  X,
  Sparkles,
} from 'lucide-react';
import { boostApi, matchesApi, profilesApi } from '../api';
import { useBoostStatusQuery, useLocationSettingsQuery } from '../hooks/useLaventraData';

const DISTANCE_OPTIONS = [5, 10, 25, 50, 100];
const BOOST_TOTAL_SECONDS = 30 * 60;

function formatCountdown(seconds) {
  const s = Math.max(0, Number(seconds) || 0);
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export default function BoostAndNearbyBar({
  onShowToast,
  onOpenUpgradeModal,
  onNearbyResults,
  onClearNearby,
}) {
  const {
    data: boostStatus = null,
    dataUpdatedAt,
    refetch: refetchBoostStatus,
  } = useBoostStatusQuery(true);
  const { data: locationSettings } = useLocationSettingsQuery();
  const locationRestrictionEnabled = locationSettings?.locationRestrictionEnabled !== false;
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [confirmBoostOpen, setConfirmBoostOpen] = useState(false);
  const [activatingBoost, setActivatingBoost] = useState(false);

  const [nearbyActive, setNearbyActive] = useState(false);
  const [distanceKm, setDistanceKm] = useState(25);
  const [nearbyLoading, setNearbyLoading] = useState(false);
  const [locationVisible, setLocationVisible] = useState(true);
  const [gpsStatus, setGpsStatus] = useState('idle'); // idle | granted | denied
  const [manualCity, setManualCity] = useState('');
  const [nearbyCount, setNearbyCount] = useState(null);

  const loadBoostStatus = useCallback(async () => {
    try {
      await refetchBoostStatus();
      setNowMs(Date.now());
    } catch {
      // Ignore silent status fetch error
    }
  }, [refetchBoostStatus]);

  const elapsedSeconds = dataUpdatedAt ? Math.max(0, Math.floor((nowMs - dataUpdatedAt) / 1000)) : 0;
  const remainingSeconds = boostStatus?.isActive
    ? Math.max(0, (boostStatus?.remainingSeconds || 0) - elapsedSeconds)
    : 0;

  useEffect(() => {
    if (!boostStatus?.isActive || remainingSeconds <= 0) return undefined;
    const timer = setInterval(() => {
      const nextNow = Date.now();
      setNowMs(nextNow);
      const nextElapsed = dataUpdatedAt ? Math.max(0, Math.floor((nextNow - dataUpdatedAt) / 1000)) : 0;
      if ((boostStatus?.remainingSeconds || 0) - nextElapsed <= 0) {
        loadBoostStatus();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [boostStatus?.isActive, boostStatus?.remainingSeconds, remainingSeconds, dataUpdatedAt, loadBoostStatus]);

  const handleConfirmBoost = async () => {
    setActivatingBoost(true);
    try {
      const res = await boostApi.activate();
      setConfirmBoostOpen(false);
      await loadBoostStatus();
      onShowToast?.(res?.message || 'Profile Boost active for 30 minutes!', 'sparkles');
    } catch (err) {
      setConfirmBoostOpen(false);
      if (err?.status === 403 || err?.code === 'PLAN_UPGRADE_REQUIRED') {
        onOpenUpgradeModal?.('profileBoost', err?.details || { requiredPlan: 'gold' });
      } else {
        onShowToast?.(err?.message || 'Could not activate Profile Boost', 'alert-circle');
      }
    } finally {
      setActivatingBoost(false);
    }
  };

  const fetchNearby = useCallback(
    async (radius, coords = null, cityOverride = '') => {
      setNearbyLoading(true);
      try {
        const params = { distanceKm: radius, page: 1, limit: 20 };
        if (coords) {
          params.lat = coords.lat;
          params.lng = coords.lng;
        } else if (cityOverride) {
          params.city = cityOverride;
        }
        const res = await matchesApi.nearby(params);
        const data = res?.data || res;
        if (data?.requiresLocation) {
          setGpsStatus('denied');
          onShowToast?.('Allow GPS or enter your city to discover nearby matches.', 'map-pin');
        }
        setNearbyCount(data?.total ?? (data?.items || []).length);
        onNearbyResults?.(data?.items || [], {
          total: data?.total || 0,
          radiusKm: data?.radiusKm || radius,
          requiresLocation: Boolean(data?.requiresLocation),
        });
      } catch (err) {
        onShowToast?.(err?.message || 'Failed to load nearby profiles', 'alert-circle');
      } finally {
        setNearbyLoading(false);
      }
    },
    [onNearbyResults, onShowToast],
  );

  const handleEnableNearby = () => {
    if (nearbyActive) {
      setNearbyActive(false);
      setNearbyCount(null);
      onClearNearby?.();
      return;
    }
    setNearbyActive(true);
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      setNearbyLoading(true);
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          setGpsStatus('granted');
          await profilesApi.updateLocation({ lat, lng, locationVisible }).catch(() => {});
          await fetchNearby(distanceKm, { lat, lng });
        },
        async () => {
          setGpsStatus('denied');
          await fetchNearby(distanceKm, null, manualCity);
        },
        { enableHighAccuracy: false, timeout: 7000, maximumAge: 120000 },
      );
    } else {
      setGpsStatus('denied');
      fetchNearby(distanceKm, null, manualCity);
    }
  };

  const handleToggleVisibility = async () => {
    const next = !locationVisible;
    setLocationVisible(next);
    try {
      await profilesApi.updateLocation({ locationVisible: next });
      onShowToast?.(
        next ? 'Location visibility enabled' : 'Location hidden from nearby search',
        'map-pin',
      );
    } catch {
      // Ignore
    }
  };

  const boostsRemaining = boostStatus?.usage?.remaining ?? 0;
  const boostsAllowed = boostStatus?.usage?.allowed ?? 0;
  const boostProgressPct = Math.min(
    100,
    Math.max(0, Math.round((remainingSeconds / BOOST_TOTAL_SECONDS) * 100)),
  );

  return (
    <div className="surface-card rounded-2xl px-4 py-3.5 sm:px-5 sm:py-4 space-y-3 border border-black/5 dark:border-white/10 shadow-sm">
      <div className={`flex flex-col lg:flex-row lg:items-center ${locationRestrictionEnabled ? 'lg:justify-between' : 'lg:justify-end'} gap-3`}>
        {/* Left: Nearby GPS Discovery */}
        {locationRestrictionEnabled ? (
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleEnableNearby}
            disabled={nearbyLoading}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition shadow-xs ${
              nearbyActive
                ? 'btn-primary ring-2 ring-pink-500/30'
                : 'surface-subtle hover:bg-pink-500/10 border border-black/5 dark:border-white/10'
            }`}
          >
            {nearbyLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Navigation className={`w-3.5 h-3.5 ${nearbyActive ? '' : 'text-pink-500'}`} />
            )}
            <span>{nearbyActive ? 'Nearby Active' : 'Nearby Users (GPS)'}</span>
            {nearbyActive && nearbyCount !== null && (
              <span className="px-1.5 py-0.5 rounded-full bg-white/20 text-[10px]">
                {nearbyCount}
              </span>
            )}
          </button>

          {nearbyActive ? (
            <div className="inline-flex items-center gap-1 p-1 rounded-xl surface-subtle border border-black/5 dark:border-white/10">
              {DISTANCE_OPTIONS.map((km) => (
                <button
                  key={km}
                  type="button"
                  onClick={() => {
                    setDistanceKm(km);
                    fetchNearby(km, null, manualCity);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                    distanceKm === km
                      ? 'btn-primary shadow-xs'
                      : 'opacity-75 hover:opacity-100'
                  }`}
                >
                  {km} km
                </button>
              ))}
            </div>
          ) : (
            <span className="hidden sm:inline text-xs" style={{ color: 'var(--text-muted)' }}>
              Find verified matches within 5–100 km
            </span>
          )}

          <button
            type="button"
            onClick={handleToggleVisibility}
            title="Toggle location visibility in Nearby discovery"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold border transition ${
              locationVisible
                ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20 hover:bg-emerald-500/15'
                : 'bg-rose-500/10 text-rose-400 border-rose-500/20 hover:bg-rose-500/15'
            }`}
          >
            {locationVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>{locationVisible ? 'Location Visible' : 'Location Hidden'}</span>
          </button>
        </div>
        ) : null}

        {/* Right: Profile Boost */}
        <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3 pt-2 lg:pt-0 border-t lg:border-t-0 border-black/5 dark:border-white/10">
          {boostStatus?.isActive && remainingSeconds > 0 ? (
            <div className="flex items-center gap-3 px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500/15 to-pink-500/15 border border-amber-500/30">
              <div className="flex items-center gap-1.5 text-amber-400 text-xs font-bold">
                <Zap className="w-3.5 h-3.5 fill-current animate-pulse" />
                <span>Spotlight Active</span>
              </div>
              <div className="w-20 h-1.5 rounded-full bg-black/20 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 to-pink-500 transition-all duration-1000"
                  style={{ width: `${boostProgressPct}%` }}
                />
              </div>
              <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-amber-300">
                <Clock className="w-3 h-3" />
                {formatCountdown(remainingSeconds)}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
              <div className="hidden xl:flex items-center gap-1.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>30m top visibility in Discover</span>
              </div>
              <button
                type="button"
                onClick={() => setConfirmBoostOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-amber-500 via-orange-500 to-pink-600 text-white shadow-md shadow-pink-600/20 hover:brightness-105 active:scale-[0.99] transition"
              >
                <Zap className="w-3.5 h-3.5 fill-current" />
                <span>Boost Profile</span>
                {boostsAllowed > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-black/25 text-[10px] font-extrabold">
                    {boostsRemaining}/{boostsAllowed} left
                  </span>
                )}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Manual City Fallback if GPS Denied */}
      {nearbyActive && gpsStatus === 'denied' && (
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-black/5 dark:border-white/10">
          <MapPin className="w-3.5 h-3.5 text-pink-500 shrink-0" />
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
            GPS unavailable. Search nearby by city:
          </span>
          <input
            type="text"
            value={manualCity}
            onChange={(e) => setManualCity(e.target.value)}
            placeholder="e.g. Chandigarh, Delhi, Mumbai"
            className="px-3 py-1.5 rounded-xl input-surface text-xs w-52"
          />
          <button
            type="button"
            onClick={() => fetchNearby(distanceKm, null, manualCity)}
            className="px-3.5 py-1.5 rounded-xl btn-primary text-xs font-bold"
          >
            Search City
          </button>
        </div>
      )}

      {/* Boost Confirmation Modal */}
      {confirmBoostOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="surface-card rounded-3xl max-w-sm w-full p-6 space-y-4 shadow-2xl border border-white/10">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 font-bold text-base">
                <span className="w-9 h-9 rounded-2xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
                  <Zap className="w-5 h-5 fill-current" />
                </span>
                <span>Boost Your Profile</span>
              </div>
              <button
                type="button"
                onClick={() => setConfirmBoostOpen(false)}
                className="p-1.5 rounded-xl surface-subtle hover:opacity-80"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              Get priority Spotlight placement at the top of <strong>Discover</strong> and{' '}
              <strong>Nearby Users</strong> for <strong>30 minutes</strong>.
              {boostsAllowed > 0
                ? ` You have ${boostsRemaining} of ${boostsAllowed} boosts remaining in this cycle.`
                : ' Requires Gold or Premium plan.'}
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmBoostOpen(false)}
                className="px-4 py-2 rounded-xl btn-secondary text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={activatingBoost}
                onClick={handleConfirmBoost}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-pink-600 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-md"
              >
                {activatingBoost && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Activate 30m Boost</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
