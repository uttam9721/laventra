import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout';
import Pagination from '../components/Pagination';
import PageLoader from '../components/PageLoader';
import { adminApi } from '../api/adminApi';
import { useAdmin } from '../context/AdminContext';

const FILTERS = ['All', 'Today', 'Verified', 'Premium', 'Suspended', 'Incomplete', 'Deleted'];

export default function UsersPage() {
  const { searchQuery, showToast } = useAdmin();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialFilter = FILTERS.includes(searchParams.get('filter'))
    ? searchParams.get('filter')
    : 'All';
  const [filter, setFilter] = useState(initialFilter);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(7);
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);
  const [showAdd, setShowAdd] = useState(false);
  const [deletedDetail, setDeletedDetail] = useState(null);
  const [loadingDeletedDetail, setLoadingDeletedDetail] = useState(false);
  const [form, setForm] = useState({
    name: '',
    age: '26',
    gender: 'F',
    city: 'Jaipur',
    community: 'Hindu',
    plan: 'Free',
    phone: '+91 98765 43210',
  });

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const request =
      filter === 'Deleted'
        ? adminApi.getDeletedUsers(
            { page, limit: pageSize, search: searchQuery.trim() },
            { signal: controller.signal },
          )
        : adminApi.getUsers(
            { page, limit: pageSize, filter, search: searchQuery.trim() },
            { signal: controller.signal },
          );
    request
      .then((res) => {
        if (!active) return;
        setRows(res?.users || []);
        setTotal(res?.pagination?.total || 0);
      })
      .catch((err) => {
        if (!active) return;
        showToast(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [page, pageSize, filter, searchQuery, reloadTick, showToast]);

  const handleOpenRow = async (u) => {
    if (filter !== 'Deleted') {
      navigate(`/users/${u.id}`);
      return;
    }
    setLoadingDeletedDetail(true);
    try {
      const detail = await adminApi.getDeletedUser(u.id);
      setDeletedDetail(detail);
    } catch (err) {
      showToast(err.message);
    } finally {
      setLoadingDeletedDetail(false);
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    try {
      await adminApi.createUser(form);
      showToast(`Added user ${form.name}`);
      setShowAdd(false);
      setForm({
        name: '',
        age: '26',
        gender: 'F',
        city: 'Jaipur',
        community: 'Hindu',
        plan: 'Free',
        phone: '+91 98765 43210',
      });
      setReloadTick((t) => t + 1);
    } catch (err) {
      showToast(err.message);
    }
  };

  return (
    <AdminLayout
      title="Users"
      actionLabel="+ Add user"
      onAction={() => setShowAdd(true)}
    >
      <div className="space-y-5">
        {/* Filter Tabs */}
        <div className="flex flex-wrap gap-2.5">
          {FILTERS.map((f) => {
            const active = filter === f;
            return (
              <button
                key={f}
                type="button"
                onClick={() => {
                  setFilter(f);
                  setPage(1);
                  setSearchParams(f === 'All' ? {} : { filter: f });
                }}
                className={`h-10 px-5 rounded-[10px] text-[13px] font-medium transition cursor-pointer ${
                  active
                    ? 'bg-[#b51e5e] text-white'
                    : 'bg-white border border-[#eedde4] text-[#2a0f1e] hover:border-[#b51e5e]'
                }`}
              >
                {f}
              </button>
            );
          })}
        </div>

        {/* Users Table */}
        <div className="bg-white border border-[#eedde4] rounded-[14px] overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b border-[#eedde4] text-[12px] font-bold text-[#6b5963]">
                <th className="py-4 px-5">Name</th>
                <th className="py-4 px-5">Age / Gender</th>
                <th className="py-4 px-5">City</th>
                <th className="py-4 px-5">Community</th>
                <th className="py-4 px-5">Plan</th>
                <th className="py-4 px-5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eedde4] text-[13px]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-0">
                    <PageLoader label="Loading users..." />
                  </td>
                </tr>
              ) : rows.length ? (
                rows.map((u) => (
                  <tr
                    key={u.id}
                    onClick={() => handleOpenRow(u)}
                    className="hover:bg-[#fcf8fa] cursor-pointer transition"
                  >
                    <td className="py-4 px-5 font-medium text-[#2a0f1e]">{u.name}</td>
                    <td className="py-4 px-5 text-[#2a0f1e]">
                      {u.age} · {u.gender}
                    </td>
                    <td className="py-4 px-5 text-[#2a0f1e]">{u.city}</td>
                    <td className="py-4 px-5 text-[#2a0f1e]">{u.community}</td>
                    <td className="py-4 px-5 text-[#2a0f1e]">{u.plan}</td>
                    <td className="py-4 px-5 font-medium text-[#b51e5e]">{u.status}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[#6b5963]">
                    No users match the selected filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Server-Side Pagination */}
        <Pagination
          page={page}
          pageSize={pageSize}
          totalItems={total}
          onPageChange={setPage}
          onPageSizeChange={(nextSize) => {
            setPageSize(nextSize);
            setPage(1);
          }}
        />
      </div>

      {/* Add User Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleAdd}
            className="bg-white border border-[#eedde4] rounded-[14px] p-6 w-full max-w-md space-y-4 animate-fade-in"
          >
            <h2 className="text-[18px] font-bold text-[#2a0f1e]">Add user</h2>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Full name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="col-span-2 h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px]"
                required
              />
              <input
                type="number"
                placeholder="Age"
                value={form.age}
                onChange={(e) => setForm({ ...form, age: e.target.value })}
                className="h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px]"
              />
              <select
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
                className="h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px]"
              >
                <option value="F">Female (F)</option>
                <option value="M">Male (M)</option>
              </select>
              <input
                type="text"
                placeholder="City"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px]"
              />
              <input
                type="text"
                placeholder="Community"
                value={form.community}
                onChange={(e) => setForm({ ...form, community: e.target.value })}
                className="h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="h-10 px-4 rounded-[10px] border border-[#eedde4] text-[13px] font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 px-5 rounded-[10px] bg-[#b51e5e] text-white text-[13px] font-medium"
              >
                Create user
              </button>
            </div>
          </form>
        </div>
      )}
      {/* Deleted User Full Archive Modal */}
      {(loadingDeletedDetail || deletedDetail) && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-[16px] w-full max-w-2xl max-h-[88vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-[#eedde4] pb-3">
              <div>
                <h2 className="text-[18px] font-bold text-[#2a0f1e]">
                  {loadingDeletedDetail ? 'Loading deleted profile...' : `${deletedDetail.name || 'Member'} (Deleted Archive)`}
                </h2>
                {deletedDetail?.deletedAt && (
                  <p className="text-[12px] text-[#6b5963] mt-0.5">
                    Deleted on {new Date(deletedDetail.deletedAt).toLocaleString()} · By {deletedDetail.deletedBy || 'self'}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setDeletedDetail(null)}
                className="h-8 px-3 rounded-[8px] border border-[#eedde4] text-[12px] font-medium"
              >
                Close
              </button>
            </div>

            {deletedDetail && (
              <div className="space-y-4 text-[13px] text-[#2a0f1e]">
                {Array.isArray(deletedDetail.profileSnapshot?.photos) &&
                  deletedDetail.profileSnapshot.photos.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {deletedDetail.profileSnapshot.photos.map((src, idx) => (
                        <img
                          key={idx}
                          src={src}
                          alt={`Archived ${idx + 1}`}
                          className="w-20 h-20 rounded-[10px] object-cover border border-[#eedde4]"
                        />
                      ))}
                    </div>
                  )}

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-[#fcf8fa] border border-[#eedde4] rounded-[12px] p-3.5">
                  <div><span className="text-[#6b5963] block text-[11px]">Email</span>{deletedDetail.email || '—'}</div>
                  <div><span className="text-[#6b5963] block text-[11px]">Phone</span>{deletedDetail.phone || '—'}</div>
                  <div><span className="text-[#6b5963] block text-[11px]">Gender / Age</span>{deletedDetail.gender || '—'} · {deletedDetail.age || '—'}</div>
                  <div><span className="text-[#6b5963] block text-[11px]">City / State</span>{deletedDetail.city || '—'}, {deletedDetail.state || '—'}</div>
                  <div><span className="text-[#6b5963] block text-[11px]">Community</span>{deletedDetail.community || '—'}</div>
                  <div><span className="text-[#6b5963] block text-[11px]">Plan</span>{deletedDetail.subscriptionTier || 'free'}</div>
                  <div><span className="text-[#6b5963] block text-[11px]">Education</span>{deletedDetail.profileSnapshot?.education || '—'}</div>
                  <div><span className="text-[#6b5963] block text-[11px]">Profession</span>{deletedDetail.profileSnapshot?.profession || '—'}</div>
                  <div><span className="text-[#6b5963] block text-[11px]">Income</span>{deletedDetail.profileSnapshot?.annualIncome || '—'}</div>
                  <div><span className="text-[#6b5963] block text-[11px]">Marital Status</span>{deletedDetail.profileSnapshot?.maritalStatus || '—'}</div>
                  <div><span className="text-[#6b5963] block text-[11px]">Goal</span>{deletedDetail.profileSnapshot?.relationshipGoal || '—'}</div>
                  <div><span className="text-[#6b5963] block text-[11px]">Verification</span>{deletedDetail.verificationStatus || 'unverified'}</div>
                </div>

                {deletedDetail.profileSnapshot?.aboutMe && (
                  <div className="bg-[#fcf8fa] border border-[#eedde4] rounded-[12px] p-3.5">
                    <span className="text-[#6b5963] block text-[11px] mb-1">Bio</span>
                    <p>{deletedDetail.profileSnapshot.aboutMe}</p>
                  </div>
                )}

                {deletedDetail.reason && (
                  <div className="bg-rose-50 border border-rose-200 rounded-[12px] p-3.5 text-rose-800">
                    <span className="block text-[11px] font-semibold mb-0.5">Deletion Reason</span>
                    <p>{deletedDetail.reason}</p>
                  </div>
                )}

                <details className="border border-[#eedde4] rounded-[12px] p-3">
                  <summary className="cursor-pointer font-semibold text-[12px] text-[#6b5963]">
                    Full Archived Snapshot (JSON)
                  </summary>
                  <pre className="mt-2 text-[11px] overflow-x-auto bg-[#fcf8fa] p-2.5 rounded-[8px]">
                    {JSON.stringify(
                      {
                        originalUserId: deletedDetail.originalUserId,
                        originalProfileId: deletedDetail.originalProfileId,
                        userSnapshot: deletedDetail.userSnapshot,
                        profileSnapshot: deletedDetail.profileSnapshot,
                      },
                      null,
                      2,
                    )}
                  </pre>
                </details>
              </div>
            )}
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
