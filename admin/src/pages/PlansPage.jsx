import { useEffect, useState } from 'react';
import AdminLayout from '../components/AdminLayout';
import PageLoader from '../components/PageLoader';
import { adminApi } from '../api/adminApi';
import { useAdmin } from '../context/AdminContext';

export default function PlansPage() {
  const { showToast } = useAdmin();
  const [plans, setPlans] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [couponForm, setCouponForm] = useState(null);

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
      id: `plan-${Date.now()}`,
      name: '',
      tagline: '',
      price: '₹299',
      weeklyPrice: '₹99',
      durationLabel: 'per month',
      badge: '',
      features: ['Unlimited interests', 'Direct chat access', 'Profile spotlight'],
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editing?.name.trim()) return;
    try {
      const updatedPlans = await adminApi.savePlan(editing);
      setPlans(updatedPlans || []);
      showToast(`Saved ${editing.name} plan`);
      setEditing(null);
    } catch (err) {
      showToast(err.message);
    }
  };

  const openNewCoupon = () => {
    setCouponForm({
      code: '',
      discount: '20% off',
      expires: '31 Dec 2026',
      status: 'Active',
    });
  };

  const handleSaveCoupon = async (e) => {
    e.preventDefault();
    if (!couponForm?.code.trim()) return;
    try {
      const updatedCoupons = await adminApi.saveCoupon(couponForm);
      setCoupons(updatedCoupons || []);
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
                className="bg-white border border-[#eedde4] rounded-[14px] p-5 flex flex-col justify-between min-h-[340px]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-[18px] font-bold text-[#2a0f1e]">
                      {plan.name}
                    </div>
                    {plan.badge && (
                      <span className="px-2 py-0.5 rounded-full bg-[#fcf8fa] border border-[#eedde4] text-[10px] font-bold text-[#b51e5e]">
                        {plan.badge}
                      </span>
                    )}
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
                <button
                  type="button"
                  onClick={() => setEditing({ ...plan })}
                  className="w-full h-10 mt-5 rounded-[10px] bg-white border border-[#eedde4] hover:border-[#b51e5e] text-[13px] font-medium text-[#2a0f1e] transition cursor-pointer"
                >
                  Edit plan
                </button>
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
                <th className="py-4 px-5">Expires</th>
                <th className="py-4 px-5">Status</th>
                <th className="py-4 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eedde4] text-[13px]">
              {coupons.map((c) => (
                <tr key={c.code} className="hover:bg-[#fcf8fa] transition">
                  <td className="py-4 px-5 font-semibold text-[#2a0f1e]">{c.code}</td>
                  <td className="py-4 px-5 text-[#2a0f1e]">{c.discount}</td>
                  <td className="py-4 px-5 text-[#2a0f1e]">{c.expires}</td>
                  <td className="py-4 px-5">
                    <span
                      className={`font-medium ${
                        c.status === 'Active' ? 'text-[#b51e5e]' : 'text-[#6b5963]'
                      }`}
                    >
                      {c.status}
                    </span>
                  </td>
                  <td className="py-4 px-5 text-right space-x-3">
                    <button
                      type="button"
                      onClick={() => handleToggleCoupon(c)}
                      className="text-[12.5px] font-medium text-[#b51e5e] hover:underline cursor-pointer"
                    >
                      {c.status === 'Active' ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCoupon(c.code)}
                      className="text-[12.5px] font-medium text-[#6b5963] hover:text-red-600 cursor-pointer"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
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
              {editing.name ? `Edit ${editing.name}` : 'Create new plan'}
            </h2>
            <input
              type="text"
              placeholder="Plan name"
              value={editing.name}
              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              className="w-full h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px]"
              required
            />
            <input
              type="text"
              placeholder="Price (e.g. ₹49)"
              value={editing.price}
              onChange={(e) => setEditing({ ...editing, price: e.target.value })}
              className="w-full h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px]"
              required
            />
            <input
              type="text"
              placeholder="Tagline"
              value={editing.tagline || ''}
              onChange={(e) => setEditing({ ...editing, tagline: e.target.value })}
              className="w-full h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px]"
            />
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
            <input
              type="text"
              placeholder="Expires (e.g. 31 Dec 2026)"
              value={couponForm.expires}
              onChange={(e) => setCouponForm({ ...couponForm, expires: e.target.value })}
              className="w-full h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px]"
              required
            />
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
