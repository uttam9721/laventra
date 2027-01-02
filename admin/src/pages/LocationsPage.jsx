import { useCallback, useEffect, useState } from 'react';
import { Check, History, MapPin, Plus, Power, Trash2, Users, X } from 'lucide-react';
import AdminLayout from '../components/AdminLayout';
import PageLoader from '../components/PageLoader';
import { adminApi } from '../api/adminApi';
import { useAdmin } from '../context/AdminContext';

export default function LocationsPage() {
  const { showToast } = useAdmin();
  const [tab, setTab] = useState('locations');
  const [locations, setLocations] = useState([]);
  const [waitlist, setWaitlist] = useState([]);
  const [locationRestrictionEnabled, setLocationRestrictionEnabled] = useState(true);
  const [togglingRestriction, setTogglingRestriction] = useState(false);
  const [loading, setLoading] = useState(true);
  const [stateFilter, setStateFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [historyLoc, setHistoryLoc] = useState(null);
  const [newForm, setNewForm] = useState({
    stateName: '',
    stateCode: '',
    cityName: '',
    latitude: '',
    longitude: '',
    category: 'PRIMARY_LAUNCH',
    isActive: true,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [locs, wl, cfg] = await Promise.all([
        adminApi.getLocations({
          ...(stateFilter ? { state: stateFilter } : {}),
          ...(cityFilter ? { city: cityFilter } : {}),
          ...(statusFilter ? { status: statusFilter } : {}),
        }),
        adminApi.getWaitlist({
          ...(stateFilter ? { state: stateFilter } : {}),
          ...(cityFilter ? { city: cityFilter } : {}),
        }),
        adminApi.getConfig().catch(() => null),
      ]);
      setLocations(locs || []);
      setWaitlist(wl || []);
      if (cfg?.settings) {
        setLocationRestrictionEnabled(cfg.settings.locationRestrictionEnabled !== false);
      }
    } catch (err) {
      showToast(err.message);
    } finally {
      setLoading(false);
    }
  }, [stateFilter, cityFilter, statusFilter, showToast]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      adminApi.getLocations({
        ...(stateFilter ? { state: stateFilter } : {}),
        ...(cityFilter ? { city: cityFilter } : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
      }),
      adminApi.getWaitlist({
        ...(stateFilter ? { state: stateFilter } : {}),
        ...(cityFilter ? { city: cityFilter } : {}),
      }),
      adminApi.getConfig().catch(() => null),
    ])
      .then(([locs, wl, cfg]) => {
        if (cancelled) return;
        setLocations(locs || []);
        setWaitlist(wl || []);
        if (cfg?.settings) {
          setLocationRestrictionEnabled(cfg.settings.locationRestrictionEnabled !== false);
        }
      })
      .catch((err) => {
        if (!cancelled) showToast(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [stateFilter, cityFilter, statusFilter, showToast]);

  const uniqueStates = Array.from(
    new Map(locations.map((l) => [l.stateCode, { code: l.stateCode, name: l.stateName }])).values(),
  );

  const handleToggleCity = async (loc) => {
    try {
      await adminApi.updateLocation(loc.id, {
        isActive: !loc.isActive,
        reason: !loc.isActive ? 'Activated by admin' : 'Deactivated by admin',
      });
      showToast(`${loc.cityName} ${!loc.isActive ? 'activated' : 'deactivated'}`);
      loadData();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleGeoDecision = async (loc, status) => {
    try {
      await adminApi.updateLocation(loc.id, {
        geoVerificationStatus: status,
        reason: `Manual ${status} by admin`,
      });
      showToast(`${loc.cityName} marked ${status}`);
      loadData();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleStateToggle = async (stateCode, nextActive) => {
    if (!stateCode) return;
    try {
      await adminApi.toggleStateLocations(stateCode, { isActive: nextActive });
      showToast(`${stateCode} ${nextActive ? 'activated' : 'deactivated'}`);
      loadData();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleDelete = async (loc) => {
    try {
      await adminApi.deleteLocation(loc.id);
      showToast(`Deleted ${loc.cityName}`);
      loadData();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await adminApi.createLocation(newForm);
      showToast(`Added ${newForm.cityName}`);
      setAddModalOpen(false);
      setNewForm({
        stateName: '',
        stateCode: '',
        cityName: '',
        latitude: '',
        longitude: '',
        category: 'PRIMARY_LAUNCH',
        isActive: true,
      });
      loadData();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleToggleRestriction = async () => {
    if (togglingRestriction) return;
    const nextValue = !locationRestrictionEnabled;
    setTogglingRestriction(true);
    try {
      await adminApi.updateSettings({ locationRestrictionEnabled: nextValue });
      setLocationRestrictionEnabled(nextValue);
      showToast(
        nextValue
          ? 'Location boundary enabled: only active launch cities & location UI shown.'
          : 'Location boundary disabled: all profiles visible & location UI hidden.',
      );
    } catch (err) {
      showToast(err.message);
    } finally {
      setTogglingRestriction(false);
    }
  };

  return (
    <AdminLayout
      title="Launch Locations & Waitlist"
      actionLabel="+ Add Location"
      onAction={() => setAddModalOpen(true)}
    >
      <div className="space-y-5">
        {/* Global Location Boundary Toggle */}
        <div className="bg-white border border-[#eedde4] rounded-[14px] p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-0.5">
            <div className="text-[14px] font-bold text-[#2a0f1e]">
              Location Boundary &amp; Nearby UI
            </div>
            <div className="text-[12.5px] text-[#6b5963]">
              {locationRestrictionEnabled
                ? 'ON — Users only see matches in active launch cities and Nearby/Location UI is visible.'
                : 'OFF — No location boundary; all profiles are visible and Nearby/Location UI is hidden.'}
            </div>
          </div>
          <button
            type="button"
            disabled={togglingRestriction}
            onClick={handleToggleRestriction}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-[10px] text-[13px] font-semibold transition cursor-pointer disabled:opacity-60 ${
              locationRestrictionEnabled
                ? 'bg-[#b51e5e] text-white'
                : 'bg-[#fcf8fa] border border-[#eedde4] text-[#2a0f1e]'
            }`}
          >
            <Power className="w-4 h-4" />
            <span>{locationRestrictionEnabled ? 'Location Boundary: ON' : 'Location Boundary: OFF'}</span>
          </button>
        </div>

        {/* Tabs & Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#eedde4] rounded-[14px] p-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('locations')}
              className={`px-4 py-2 rounded-[10px] text-[13px] font-semibold inline-flex items-center gap-1.5 ${
                tab === 'locations' ? 'bg-[#b51e5e] text-white' : 'bg-[#fcf8fa] text-[#2a0f1e]'
              }`}
            >
              <MapPin className="w-4 h-4" />
              <span>Cities ({locations.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('waitlist')}
              className={`px-4 py-2 rounded-[10px] text-[13px] font-semibold inline-flex items-center gap-1.5 ${
                tab === 'waitlist' ? 'bg-[#b51e5e] text-white' : 'bg-[#fcf8fa] text-[#2a0f1e]'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Waitlist ({waitlist.length})</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="h-9 px-3 rounded-[10px] border border-[#eedde4] text-[12.5px] bg-white"
            >
              <option value="">All States</option>
              {uniqueStates.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>
            <input
              type="text"
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              placeholder="Search city..."
              className="h-9 px-3 rounded-[10px] border border-[#eedde4] text-[12.5px]"
            />
            {tab === 'locations' && (
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-9 px-3 rounded-[10px] border border-[#eedde4] text-[12.5px] bg-white"
              >
                <option value="">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            )}
            {stateFilter && tab === 'locations' && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleStateToggle(stateFilter, true)}
                  className="h-9 px-3 rounded-[10px] bg-emerald-50 border border-emerald-200 text-emerald-700 text-[12px] font-semibold"
                >
                  Enable {stateFilter}
                </button>
                <button
                  type="button"
                  onClick={() => handleStateToggle(stateFilter, false)}
                  className="h-9 px-3 rounded-[10px] bg-rose-50 border border-rose-200 text-rose-700 text-[12px] font-semibold"
                >
                  Disable {stateFilter}
                </button>
              </div>
            )}
          </div>
        </div>

        {loading ? (
          <PageLoader />
        ) : tab === 'locations' ? (
          <div className="bg-white border border-[#eedde4] rounded-[14px] overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="border-b border-[#eedde4] text-[12px] font-bold text-[#6b5963]">
                  <th className="py-3.5 px-4">City / Aliases</th>
                  <th className="py-3.5 px-4">State</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">HP Border Dist.</th>
                  <th className="py-3.5 px-4">Geo Status</th>
                  <th className="py-3.5 px-4">Users (Active)</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eedde4] text-[13px]">
                {locations.map((loc) => (
                  <tr key={loc.id} className="hover:bg-[#fcf8fa]">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-[#2a0f1e]">{loc.cityName}</div>
                      {loc.cityAliases?.length > 0 && (
                        <div className="text-[11px] text-[#6b5963]">
                          Aliases: {loc.cityAliases.join(', ')}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      {loc.stateName} <span className="text-[11px] text-[#6b5963]">({loc.stateCode})</span>
                    </td>
                    <td className="py-3.5 px-4 text-[11.5px] font-mono">{loc.category}</td>
                    <td className="py-3.5 px-4 font-mono text-[12px]">
                      {loc.distanceFromHpKm !== null && loc.distanceFromHpKm !== undefined
                        ? `${loc.distanceFromHpKm} km`
                        : '—'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          loc.geoVerificationStatus === 'verified' || loc.geoVerificationStatus === 'explicit_override'
                            ? 'bg-emerald-50 text-emerald-700'
                            : loc.geoVerificationStatus === 'rejected'
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {loc.geoVerificationStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[12px]">
                      {loc.totalUsers || 0} ({loc.activeUsers || 0})
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`font-semibold ${loc.isActive ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {loc.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleCity(loc)}
                          title={loc.isActive ? 'Deactivate' : 'Activate'}
                          className="p-1.5 rounded-lg border border-[#eedde4] hover:bg-[#fcf8fa] text-[#b51e5e]"
                        >
                          <Power className="w-3.5 h-3.5" />
                        </button>
                        {loc.geoVerificationStatus !== 'verified' && (
                          <button
                            type="button"
                            onClick={() => handleGeoDecision(loc, 'verified')}
                            title="Approve candidate"
                            className="p-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {loc.geoVerificationStatus !== 'rejected' && (
                          <button
                            type="button"
                            onClick={() => handleGeoDecision(loc, 'rejected')}
                            title="Reject candidate"
                            className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setHistoryLoc(loc)}
                          title="Activation History"
                          className="p-1.5 rounded-lg border border-[#eedde4] hover:bg-[#fcf8fa]"
                        >
                          <History className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(loc)}
                          title="Delete location"
                          className="p-1.5 rounded-lg border border-[#eedde4] text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="bg-white border border-[#eedde4] rounded-[14px] overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="border-b border-[#eedde4] text-[12px] font-bold text-[#6b5963]">
                  <th className="py-3.5 px-5">Full Name</th>
                  <th className="py-3.5 px-5">Email</th>
                  <th className="py-3.5 px-5">State</th>
                  <th className="py-3.5 px-5">City</th>
                  <th className="py-3.5 px-5">Requested On</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eedde4] text-[13px]">
                {waitlist.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-[#6b5963]">
                      No waitlist entries yet.
                    </td>
                  </tr>
                ) : (
                  waitlist.map((w) => (
                    <tr key={w.id}>
                      <td className="py-3.5 px-5 font-semibold">{w.fullName}</td>
                      <td className="py-3.5 px-5">{w.email}</td>
                      <td className="py-3.5 px-5">{w.state}</td>
                      <td className="py-3.5 px-5">{w.city}</td>
                      <td className="py-3.5 px-5 text-[12px] text-[#6b5963]">
                        {new Date(w.createdAt).toLocaleDateString('en-IN')}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Location Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreate}
            className="bg-white border border-[#eedde4] rounded-[14px] p-6 w-full max-w-md space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-bold flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#b51e5e]" />
                <span>Add Launch Location</span>
              </h2>
              <button type="button" onClick={() => setAddModalOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                placeholder="State Name (e.g. Punjab)"
                value={newForm.stateName}
                onChange={(e) => setNewForm({ ...newForm, stateName: e.target.value })}
                className="h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px]"
                required
              />
              <input
                type="text"
                placeholder="State Code (e.g. PB)"
                value={newForm.stateCode}
                onChange={(e) => setNewForm({ ...newForm, stateCode: e.target.value.toUpperCase() })}
                className="h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px] uppercase"
                required
              />
            </div>
            <input
              type="text"
              placeholder="City Name (e.g. Nangal)"
              value={newForm.cityName}
              onChange={(e) => setNewForm({ ...newForm, cityName: e.target.value })}
              className="w-full h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px]"
              required
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="number"
                step="any"
                placeholder="Latitude (e.g. 31.3833)"
                value={newForm.latitude}
                onChange={(e) => setNewForm({ ...newForm, latitude: e.target.value })}
                className="h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px]"
                required
              />
              <input
                type="number"
                step="any"
                placeholder="Longitude (e.g. 76.3833)"
                value={newForm.longitude}
                onChange={(e) => setNewForm({ ...newForm, longitude: e.target.value })}
                className="h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px]"
                required
              />
            </div>
            <select
              value={newForm.category}
              onChange={(e) => setNewForm({ ...newForm, category: e.target.value })}
              className="w-full h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px] bg-white"
            >
              <option value="PRIMARY_LAUNCH">PRIMARY_LAUNCH</option>
              <option value="HIMACHAL_LAUNCH">HIMACHAL_LAUNCH</option>
              <option value="PUNJAB_NEAR_HIMACHAL">PUNJAB_NEAR_HIMACHAL</option>
              <option value="CHANDIGARH_LAUNCH">CHANDIGARH_LAUNCH</option>
            </select>
            <label className="flex items-center gap-2 text-[13px]">
              <input
                type="checkbox"
                checked={newForm.isActive}
                onChange={(e) => setNewForm({ ...newForm, isActive: e.target.checked })}
              />
              <span>Activate immediately</span>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="h-9 px-4 rounded-[10px] border border-[#eedde4] text-[13px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-9 px-4 rounded-[10px] bg-[#b51e5e] text-white text-[13px] font-semibold"
              >
                Save Location
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Activation History Modal */}
      {historyLoc && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#eedde4] rounded-[14px] p-6 w-full max-w-md space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-[16px]">{historyLoc.cityName} — Activation History</h3>
              <button type="button" onClick={() => setHistoryLoc(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 max-h-72 overflow-y-auto text-[12.5px]">
              {(historyLoc.activationHistory || []).map((h, i) => (
                <div key={i} className="p-2.5 rounded-lg bg-[#fcf8fa] border border-[#eedde4]">
                  <div className="font-semibold capitalize">{h.action} · {h.byAdminEmail}</div>
                  {h.reason && <div className="text-[#6b5963]">{h.reason}</div>}
                  <div className="text-[11px] text-[#6b5963] mt-0.5">
                    {new Date(h.at).toLocaleString('en-IN')}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
