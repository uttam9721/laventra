import { useEffect, useState } from 'react';
import { Pencil, Eye, EyeOff, Trash2, Power } from 'lucide-react';
import AdminLayout from '../components/AdminLayout';
import PageLoader from '../components/PageLoader';
import { adminApi } from '../api/adminApi';
import { useAdmin } from '../context/AdminContext';

const DURATION_OPTIONS = [
  { label: '7 days (per week)', value: 'per week', days: 7 },
  { label: '1 month (per month)', value: 'per month', days: 30 },
  { label: '3 months (per 3 months)', value: 'per 3 months', days: 90 },
  { label: '6 months (per 6 months)', value: 'per 6 months', days: 180 },
  { label: '1 year (per year)', value: 'per year', days: 365 },
  { label: 'Forever', value: 'Forever', days: 0 },
];

export default function PlansPage() {
  const { showToast } = useAdmin();
  const [plans, setPlans] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [couponForm, setCouponForm] = useState(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    let active = true;
    adminApi
      .getConfig()
      .then((cfg) => {
        if (!active) return;
        setPlans(cfg?.plans || []);
        setCoupons(cfg?.coupons || []);
      })
      .catch((err) => showToast(err.message))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  const openNew = () => {
    setEditing({
      id: '',
      name: '',
      tagline: '',
      price: '₹299',
      weeklyPrice: '₹99',
      durationLabel: 'per month',
      badge: '',
      hidden: false,
      featuresText: 'Unlimited interests\nDirect chat access\nProfile spotlight',
      limits: {
        dailyLikes: '',
        monthlySuperLikes: 0,
        monthlyBoosts: 0,
        nearbyMaxKm: 25,
      },
    });
  };

  const openEdit = (plan) => {
    setEditing({
      ...plan,
      hidden: Boolean(plan.hidden),
      featuresText: Array.isArray(plan.features) ? plan.features.join('\n') : '',
      limits: {
        dailyLikes: plan.limits?.dailyLikes ?? '',
        monthlySuperLikes: plan.limits?.monthlySuperLikes ?? 0,
        monthlyBoosts: plan.limits?.monthlyBoosts ?? 0,
        nearbyMaxKm: plan.limits?.nearbyMaxKm ?? 50,
      },
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editing?.name.trim()) return;
    try {
      const features = String(editing.featuresText || '')
        .split('\n')
        .map((f) => f.trim())
        .filter(Boolean);
      const rawLimits = editing.limits || {};
      const cleanLimits = {
        dailyLikes:
          rawLimits.dailyLikes === '' || rawLimits.dailyLikes === null
            ? null
            : Number(rawLimits.dailyLikes),
        monthlySuperLikes: Number(rawLimits.monthlySuperLikes || 0),
        monthlyBoosts: Number(rawLimits.monthlyBoosts || 0),
        nearbyMaxKm: Number(rawLimits.nearbyMaxKm || 50),
      };
      const updatedPlans = await adminApi.savePlan({
        ...editing,
        features,
        limits: cleanLimits,
      });
      setPlans(updatedPlans || []);
      showToast(`Saved ${editing.name} plan`);
      setEditing(null);
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleToggleHidePlan = async (plan) => {
    try {
      const nextHidden = !plan.hidden;
      const updatedPlans = await adminApi.savePlan({ ...plan, hidden: nextHidden });
      setPlans(updatedPlans || []);
      showToast(`${plan.name} plan ${nextHidden ? 'hidden from' : 'visible on'} website & app`);
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleDeletePlan = async (plan) => {
    try {
      const updatedPlans = await adminApi.deletePlan(plan.id);
      setPlans(updatedPlans || []);
      showToast(`Deleted ${plan.name} plan`);
    } catch (err) {
      showToast(err.message);
    }
  };

  const openNewCoupon = () => {
    setCouponForm({
      code: '',
      discount: '20% off',
      expiresAt: '',
      usageLimit: '',
      status: 'Active',
    });
  };

  const openEditCoupon = (c) => {
    const dateVal = c.expiresAt ? new Date(c.expiresAt).toISOString().slice(0, 10) : '';
    setCouponForm({
      code: c.code || '',
      discount: c.discount || '20% off',
      expiresAt: dateVal,
      usageLimit: c.usageLimit ?? '',
      status: c.status || 'Active',
    });
  };

  const handleSaveCoupon = async (e) => {
    e.preventDefault();
    if (!couponForm?.code.trim()) return;
    try {
      const payload = {
        ...couponForm,
        usageLimit: couponForm.usageLimit === '' ? null : Number(couponForm.usageLimit),
        expiresAt: couponForm.expiresAt || null,
      };
      const updatedCoupons = await adminApi.saveCoupon(payload);
      setCoupons(updatedCoupons || []);
      setNowMs(Date.now());
      showToast(`Saved coupon ${couponForm.code.toUpperCase()}`);
      setCouponForm(null);
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleToggleCoupon = async (coupon) => {
    try {
      const nextStatus = coupon.status === 'Active' ? 'Inactive' : 'Active';
      const updatedCoupons = await adminApi.saveCoupon({ ...coupon, status: nextStatus });
      setCoupons(updatedCoupons || []);
      showToast(`Coupon ${coupon.code} marked ${nextStatus}`);
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleDeleteCoupon = async (code) => {
    try {
      const updatedCoupons = await adminApi.deleteCoupon(code);
      setCoupons(updatedCoupons || []);
      showToast(`Deleted coupon ${code}`);
    } catch (err) {
      showToast(err.message);
    }
  };

  return (
    <AdminLayout
      title="Plans & offers"
      actionLabel="+ New plan"
      onAction={openNew}
    >
      <div className="space-y-7">
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {loading ? (
            <div className="sm:col-span-2 xl:col-span-4">
              <PageLoader label="Loading website membership plans..." />
            </div>
          ) : (
            plans.map((plan) => (
              <div
                key={plan.id}
                className={`bg-white border rounded-[14px] p-5 flex flex-col justify-between min-h-[340px] ${
                  plan.hidden ? 'border-amber-300 opacity-75' : 'border-[#eedde4]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-[18px] font-bold text-[#2a0f1e]">
                      {plan.name}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {plan.hidden && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                          Hidden
                        </span>
                      )}
                      {plan.badge && (
                        <span className="px-2 py-0.5 rounded-full bg-[#fcf8fa] border border-[#eedde4] text-[10px] font-bold text-[#b51e5e]">
                          {plan.badge}
                        </span>
                      )}
                    </div>
                  </div>
                  {plan.tagline && (
                    <div className="text-[12px] text-[#6b5963] mt-1">
                      {plan.tagline}
                    </div>
                  )}
                  <div className="mt-3 flex items-baseline gap-1.5">
                    <span className="text-[32px] font-bold text-[#b51e5e]">
                      {plan.price}
                    </span>
                    <span className="text-[12px] text-[#6b5963]">
                      {plan.durationLabel || 'per month'}
                    </span>
                  </div>
                  {plan.weeklyPrice && plan.weeklyPrice !== '₹0' && (
                    <div className="text-[11px] text-[#6b5963] mt-0.5">
                      Weekly: {plan.weeklyPrice} / week
                    </div>
                  )}
                  <ul className="mt-4 space-y-1.5 text-[12.5px] text-[#6b5963]">
                    {(plan.features || []).map((f) => (
                      <li key={f} className="flex items-start gap-1.5">
                        <span className="text-[#b51e5e] font-bold">✓</span>
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="mt-5 grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(plan)}
                    className="h-9 rounded-[10px] bg-white border border-[#eedde4] hover:border-[#b51e5e] text-[12px] font-semibold text-[#2a0f1e] inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleHidePlan(plan)}
                    className="h-9 rounded-[10px] bg-[#fcf8fa] border border-[#eedde4] hover:border-[#b51e5e] text-[12px] font-semibold text-[#6b5963] inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    {plan.hidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span>{plan.hidden ? 'Show' : 'Hide'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeletePlan(plan)}
                    className="h-9 rounded-[10px] bg-rose-50 border border-rose-200 hover:bg-rose-100 text-[12px] font-semibold text-rose-700 inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="bg-white border border-[#eedde4] rounded-[14px] overflow-x-auto">
          <div className="flex items-center justify-between px-5 py-4 border-b border-[#eedde4]">
            <div>
              <h2 className="text-[16px] font-bold text-[#2a0f1e]">Promo Coupons</h2>
              <p className="text-[12.5px] text-[#6b5963]">
                Create and manage discount codes for membership plans.
              </p>
            </div>
            <button
              type="button"
              onClick={openNewCoupon}
              className="h-9 px-4 rounded-[10px] bg-[#b51e5e] hover:bg-[#9c1650] text-white text-[13px] font-semibold transition cursor-pointer"
            >
              + Create coupon
            </button>
          </div>
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="border-b border-[#eedde4] text-[12px] font-bold text-[#6b5963]">
                <th className="py-4 px-5">Coupon</th>
                <th className="py-4 px-5">Discount</th>
                <th className="py-4 px-5">End Date</th>
                <th className="py-4 px-5">Usage Limit</th>
                <th className="py-4 px-5">Status</th>
                <th className="py-4 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eedde4] text-[13px]">
              {coupons.map((c) => {
                const isExpired = c.expiresAt && new Date(c.expiresAt).getTime() <= nowMs;
                const isLimitReached =
                  typeof c.usageLimit === 'number' &&
                  c.usageLimit > 0 &&
                  (c.usedCount || 0) >= c.usageLimit;
                return (
                <tr key={c.code} className="hover:bg-[#fcf8fa] transition">
                  <td className="py-4 px-5 font-semibold text-[#2a0f1e]">{c.code}</td>
                  <td className="py-4 px-5 text-[#2a0f1e]">{c.discount}</td>
                  <td className="py-4 px-5 text-[#2a0f1e]">
                    {c.expiresAt
                      ? new Date(c.expiresAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })
                      : c.expires || 'No expiry'}
                  </td>
                  <td className="py-4 px-5 text-[#2a0f1e] font-mono text-[12px]">
                    {c.usedCount || 0} / {c.usageLimit ? c.usageLimit : '∞'}
                  </td>
                  <td className="py-4 px-5">
                    <span
                      className={`font-medium ${
                        isExpired || isLimitReached
                          ? 'text-rose-600'
                          : c.status === 'Active'
                            ? 'text-[#b51e5e]'
                            : 'text-[#6b5963]'
                      }`}
                    >
                      {isExpired ? 'Expired' : isLimitReached ? 'Limit Reached' : c.status}
                    </span>
                  </td>
                  <td className="py-4 px-5 text-right">
                    <div className="inline-flex items-center justify-end gap-3">
                      <button
                        type="button"
                        onClick={() => openEditCoupon(c)}
                        className="text-[12.5px] font-medium text-[#2a0f1e] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleCoupon(c)}
                        className="text-[12.5px] font-medium text-[#b51e5e] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Power className="w-3.5 h-3.5" />
                        <span>{c.status === 'Active' ? 'Deactivate' : 'Activate'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCoupon(c.code)}
                        className="text-[12.5px] font-medium text-[#6b5963] hover:text-red-600 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
                );
              })}
              {coupons.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 px-5 text-center text-[#6b5963]">
                    No coupons created yet. Click &quot;+ Create coupon&quot; to add one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-white border border-[#eedde4] rounded-[14px] p-6 w-full max-w-md space-y-4 animate-fade-in"
          >
            <h2 className="text-[18px] font-bold text-[#2a0f1e]">
              {editing.id ? `Edit ${editing.name || 'plan'}` : 'Create new plan'}
            </h2>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-[#6b5963] block">Plan Name</label>
              <input
                type="text"
                placeholder="Plan name (e.g. Platinum)"
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="w-full h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px]"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[#6b5963] block">Price</label>
                <input
                  type="text"
                  placeholder="Price (e.g. ₹299)"
                  value={editing.price}
                  onChange={(e) => setEditing({ ...editing, price: e.target.value })}
                  className="w-full h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px]"
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[#6b5963] block">Weekly Price</label>
                <input
                  type="text"
                  placeholder="Weekly Price (e.g. ₹99)"
                  value={editing.weeklyPrice || ''}
                  onChange={(e) => setEditing({ ...editing, weeklyPrice: e.target.value })}
                  className="w-full h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px]"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[#6b5963] block">Duration</label>
                <select
                  value={
                    DURATION_OPTIONS.some((d) => d.value === editing.durationLabel)
                      ? editing.durationLabel
                      : 'custom'
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === 'custom') return;
                    const opt = DURATION_OPTIONS.find((d) => d.value === val);
                    setEditing({
                      ...editing,
                      durationLabel: val,
                      durationDays: opt?.days ?? 30,
                    });
                  }}
                  className="w-full h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px] bg-white"
                >
                  {DURATION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                  {!DURATION_OPTIONS.some((d) => d.value === editing.durationLabel) && (
                    <option value="custom">{editing.durationLabel || 'Custom'}</option>
                  )}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[#6b5963] block">Badge</label>
                <input
                  type="text"
                  placeholder="Badge (e.g. Most Popular)"
                  value={editing.badge || ''}
                  onChange={(e) => setEditing({ ...editing, badge: e.target.value })}
                  className="w-full h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px]"
                />
              </div>
            </div>
            <input
              type="text"
              placeholder="Tagline"
              value={editing.tagline || ''}
              onChange={(e) => setEditing({ ...editing, tagline: e.target.value })}
              className="w-full h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px]"
            />
            <textarea
              rows={3}
              placeholder="Features (one per line)"
              value={editing.featuresText || ''}
              onChange={(e) => setEditing({ ...editing, featuresText: e.target.value })}
              className="w-full p-3 rounded-[10px] border border-[#eedde4] text-[13px]"
            />
            <div className="grid grid-cols-2 gap-2.5 p-3 rounded-[12px] bg-[#fcf6f8] border border-[#eedde4]">
              <div>
                <label className="text-[11px] font-semibold text-[#6b5963] block">Daily Likes (blank = Unlimited)</label>
                <input
                  type="number"
                  min="0"
                  placeholder="Unlimited"
                  value={editing.limits?.dailyLikes ?? ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      limits: { ...(editing.limits || {}), dailyLikes: e.target.value },
                    })
                  }
                  className="w-full h-9 px-2.5 rounded-[8px] border border-[#eedde4] text-[12px] bg-white"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#6b5963] block">Monthly Super Likes</label>
                <input
                  type="number"
                  min="0"
                  value={editing.limits?.monthlySuperLikes ?? 0}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      limits: { ...(editing.limits || {}), monthlySuperLikes: Number(e.target.value) },
                    })
                  }
                  className="w-full h-9 px-2.5 rounded-[8px] border border-[#eedde4] text-[12px] bg-white"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#6b5963] block">Monthly Boosts</label>
                <input
                  type="number"
                  min="0"
                  value={editing.limits?.monthlyBoosts ?? 0}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      limits: { ...(editing.limits || {}), monthlyBoosts: Number(e.target.value) },
                    })
                  }
                  className="w-full h-9 px-2.5 rounded-[8px] border border-[#eedde4] text-[12px] bg-white"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#6b5963] block">Nearby Radius (KM)</label>
                <input
                  type="number"
                  min="5"
                  max="500"
                  value={editing.limits?.nearbyMaxKm ?? 50}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      limits: { ...(editing.limits || {}), nearbyMaxKm: Number(e.target.value) },
                    })
                  }
                  className="w-full h-9 px-2.5 rounded-[8px] border border-[#eedde4] text-[12px] bg-white"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-[13px] text-[#2a0f1e] cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(editing.hidden)}
                onChange={(e) => setEditing({ ...editing, hidden: e.target.checked })}
              />
              <span>Hide this plan from website &amp; app</span>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="h-10 px-4 rounded-[10px] border border-[#eedde4] text-[13px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 px-5 rounded-[10px] bg-[#b51e5e] text-white text-[13px] font-medium"
              >
                Save plan
              </button>
            </div>
          </form>
        </div>
      )}
      {couponForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveCoupon}
            className="bg-white border border-[#eedde4] rounded-[14px] p-6 w-full max-w-md space-y-4 animate-fade-in"
          >
            <h2 className="text-[18px] font-bold text-[#2a0f1e]">Create coupon</h2>
            <input
              type="text"
              placeholder="Coupon code (e.g. LAVENTRA20)"
              value={couponForm.code}
              onChange={(e) =>
                setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })
              }
              className="w-full h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px] uppercase"
              required
            />
            <input
              type="text"
              placeholder="Discount (e.g. 20% off or ₹50 off)"
              value={couponForm.discount}
              onChange={(e) => setCouponForm({ ...couponForm, discount: e.target.value })}
              className="w-full h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px]"
              required
            />
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[#6b5963] block">End Date</label>
                <input
                  type="date"
                  value={couponForm.expiresAt || ''}
                  onChange={(e) => setCouponForm({ ...couponForm, expiresAt: e.target.value })}
                  className="w-full h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px] bg-white"
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[#6b5963] block">Usage Limit</label>
                <input
                  type="number"
                  min="1"
                  placeholder="Unlimited"
                  value={couponForm.usageLimit ?? ''}
                  onChange={(e) => setCouponForm({ ...couponForm, usageLimit: e.target.value })}
                  className="w-full h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px] bg-white"
                />
              </div>
            </div>
            <select
              value={couponForm.status}
              onChange={(e) => setCouponForm({ ...couponForm, status: e.target.value })}
              className="w-full h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px] bg-white"
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCouponForm(null)}
                className="h-9 px-4 rounded-[10px] border border-[#eedde4] text-[13px] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-9 px-4 rounded-[10px] bg-[#b51e5e] text-white text-[13px] font-medium cursor-pointer"
              >
                Save coupon
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminLayout>
  );
}
