import { useEffect, useState } from 'react';
import { Check, Star, Trash2, X } from 'lucide-react';
import AdminLayout from '../components/AdminLayout';
import PageLoader from '../components/PageLoader';
import { adminApi } from '../api/adminApi';
import { useAdmin } from '../context/AdminContext';

const STATUS_TABS = [
  { key: '', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
];

const STATUS_BADGES = {
  pending: 'bg-amber-100 text-amber-800 border-amber-200',
  approved: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  rejected: 'bg-rose-100 text-rose-800 border-rose-200',
};

function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function initialsOf(name) {
  return String(name || 'U')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'U';
}

export default function TestimonialsPage() {
  const { searchQuery, showToast } = useAdmin();
  const [statusFilter, setStatusFilter] = useState('');
  const [items, setItems] = useState([]);
  const [counts, setCounts] = useState({ all: 0, pending: 0, approved: 0, rejected: 0 });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');

  useEffect(() => {
    let active = true;
    adminApi
      .getTestimonials(statusFilter ? { status: statusFilter } : undefined)
      .then((res) => {
        if (!active) return;
        setItems(res?.items || []);
        setCounts(res?.counts || { all: 0, pending: 0, approved: 0, rejected: 0 });
      })
      .catch((err) => {
        if (active) showToast(err.message || 'Failed to load testimonials');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter, showToast]);

  const handleDecision = async (item, nextStatus) => {
    setBusyId(item.id);
    try {
      const res = await adminApi.updateTestimonialStatus(item.id, { status: nextStatus });
      const updated = res?.testimonial;
      setItems((prev) => {
        const mapped = prev.map((row) => (row.id === item.id ? { ...row, ...updated } : row));
        return statusFilter ? mapped.filter((row) => row.status === statusFilter) : mapped;
      });
      setCounts((prev) => {
        if (item.status === nextStatus) return prev;
        return {
          ...prev,
          [item.status]: Math.max(0, (prev[item.status] || 0) - 1),
          [nextStatus]: (prev[nextStatus] || 0) + 1,
        };
      });
      showToast(`Testimonial ${nextStatus === 'approved' ? 'approved' : 'rejected'}`);
    } catch (err) {
      showToast(err.message || 'Unable to update testimonial');
    } finally {
      setBusyId('');
    }
  };

  const handleDelete = async (item) => {
    setBusyId(item.id);
    try {
      await adminApi.deleteTestimonial(item.id);
      setItems((prev) => prev.filter((row) => row.id !== item.id));
      setCounts((prev) => ({
        ...prev,
        all: Math.max(0, (prev.all || 0) - 1),
        [item.status]: Math.max(0, (prev[item.status] || 0) - 1),
      }));
      showToast('Testimonial deleted');
    } catch (err) {
      showToast(err.message || 'Unable to delete testimonial');
    } finally {
      setBusyId('');
    }
  };

  const q = searchQuery.trim().toLowerCase();
  const filtered = items.filter(
    (item) =>
      !q ||
      `${item.name} ${item.message} ${item.status}`.toLowerCase().includes(q),
  );

  return (
    <AdminLayout title="Testimonials">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {STATUS_TABS.map((tab) => {
              const count = tab.key ? counts[tab.key] || 0 : counts.all || 0;
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.label}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`px-4 h-9 rounded-full text-xs font-bold border transition inline-flex items-center gap-2 ${
                    active
                      ? 'bg-[#b51e5e] text-white border-[#b51e5e]'
                      : 'bg-white text-[#5d3549] border-[#e7d6df] hover:bg-[#fcf2f6]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[11px] ${
                      active ? 'bg-white/20 text-white' : 'bg-[#f6eaf0] text-[#7c1244]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="text-xs text-[#7c5c6b]">
            Only approved testimonials appear on the public website.
          </p>
        </div>

        {loading ? (
          <PageLoader />
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-[#e7d6df] rounded-2xl p-10 text-center space-y-2">
            <div className="text-sm font-bold text-[#2a0f1e]">No testimonials found</div>
            <p className="text-xs text-[#7c5c6b]">
              {statusFilter
                ? `There are currently no ${statusFilter} testimonials.`
                : 'User-submitted reviews will appear here for moderation.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filtered.map((item) => {
              const isBusy = busyId === item.id;
              return (
                <div
                  key={item.id}
                  className="bg-white border border-[#e7d6df] rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-xs"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {item.profileImage ? (
                          <img
                            src={item.profileImage}
                            alt={item.name}
                            className="w-11 h-11 rounded-full object-cover border border-[#e7d6df] shrink-0"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-full bg-[#b51e5e]/10 text-[#b51e5e] font-bold text-sm flex items-center justify-center shrink-0">
                            {initialsOf(item.name)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-[#2a0f1e] truncate">
                            {item.name}
                          </div>
                          <div className="text-[11px] text-[#7c5c6b]">
                            Submitted {formatDate(item.createdAt)}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold border capitalize shrink-0 ${
                          STATUS_BADGES[item.status] || STATUS_BADGES.pending
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>

                    <div className="flex items-center gap-1" aria-label={`${item.rating} out of 5 stars`}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`w-4 h-4 ${
                            star <= item.rating
                              ? 'text-amber-500 fill-amber-400'
                              : 'text-slate-200'
                          }`}
                        />
                      ))}
                      <span className="text-xs font-semibold text-[#5d3549] ml-1.5">
                        {item.rating}/5
                      </span>
                    </div>

                    <p className="text-sm text-[#3f1c2d] leading-relaxed whitespace-pre-line">
                      &ldquo;{item.message}&rdquo;
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[#f3e7ed]">
                    {item.status !== 'approved' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDecision(item, 'approved')}
                        className="inline-flex items-center gap-1.5 px-3.5 h-8 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition disabled:opacity-50"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Approve
                      </button>
                    )}
                    {item.status !== 'rejected' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDecision(item, 'rejected')}
                        className="inline-flex items-center gap-1.5 px-3.5 h-8 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold transition disabled:opacity-50"
                      >
                        <X className="w-3.5 h-3.5" />
                        Reject
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDelete(item)}
                      className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
