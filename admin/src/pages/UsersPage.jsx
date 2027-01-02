import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout';
import Pagination from '../components/Pagination';
import PageLoader from '../components/PageLoader';
import { adminApi } from '../api/adminApi';
import { useAdmin } from '../context/AdminContext';

const FILTERS = ['All', 'Today', 'Verified', 'Premium', 'Suspended', 'Incomplete'];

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
    adminApi
      .getUsers(
        { page, limit: pageSize, filter, search: searchQuery.trim() },
        { signal: controller.signal },
      )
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
                    onClick={() => navigate(`/users/${u.id}`)}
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
    </AdminLayout>
  );
}
