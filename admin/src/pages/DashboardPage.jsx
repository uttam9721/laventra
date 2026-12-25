import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout';
import PageLoader from '../components/PageLoader';
import { adminApi } from '../api/adminApi';
import { useAdmin } from '../context/AdminContext';

export default function DashboardPage() {
  const { searchQuery, exportCsv, showToast } = useAdmin();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    adminApi
      .getDashboard()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => showToast(err.message))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  const kpis = data?.kpis || {
    totalUsers: 0,
    newToday: 0,
    premiumMembers: 0,
    revenueInr: 0,
  };
  const signups = data?.signups7d || [];
  const maxSignup = Math.max(1, ...signups.map((s) => s.count));
  const attention = data?.attention || { pendingVerifications: 0, openReports: 0 };

  const q = searchQuery.trim().toLowerCase();
  const recentUsers = (data?.recentUsers || []).filter(
    (u) => !q || `${u.name} ${u.shortId} ${u.city} ${u.phone}`.toLowerCase().includes(q),
  );

  return (
    <AdminLayout
      title="Dashboard"
      actionLabel="Export report"
      onAction={() => exportCsv('thelaventra-dashboard-users.csv', recentUsers)}
    >
      {loading ? (
        <PageLoader label="Loading dashboard metrics..." />
      ) : (
      <div className="space-y-6">
        {/* KPI Row */}
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[
            {
              label: 'Total users',
              value: loading ? '—' : kpis.totalUsers.toLocaleString('en-IN'),
              sub: 'View all members →',
              to: '/users',
            },
            {
              label: 'New today',
              value: loading ? '—' : kpis.newToday.toLocaleString('en-IN'),
              sub: "View today's signups →",
              to: '/users?filter=Today',
            },
            {
              label: 'Premium members',
              value: loading ? '—' : kpis.premiumMembers.toLocaleString('en-IN'),
              sub: 'View paid members →',
              to: '/users?filter=Premium',
            },
            {
              label: 'Revenue (month)',
              value: loading ? '—' : `₹${kpis.revenueInr.toLocaleString('en-IN')}`,
              sub: 'View payment details →',
              to: '/payments',
            },
          ].map((kpi) => (
            <button
              key={kpi.label}
              type="button"
              onClick={() => navigate(kpi.to)}
              className="text-left bg-white border border-[#eedde4] hover:border-[#b51e5e] hover:shadow-sm rounded-[14px] p-5 transition cursor-pointer group"
            >
              <div className="text-[13px] text-[#6b5963]">{kpi.label}</div>
              <div className="text-[28px] font-bold text-[#b51e5e] mt-2">
                {kpi.value}
              </div>
              <div className="text-[12px] text-[#6b5963] group-hover:text-[#b51e5e] mt-2 transition">
                {kpi.sub}
              </div>
            </button>
          ))}
        </div>

        {/* Chart + Needs Attention */}
        <div className="grid lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 bg-white border border-[#eedde4] rounded-[14px] p-5 flex flex-col justify-between min-h-[300px]">
            <h2 className="text-[16px] font-bold text-[#2a0f1e]">
              Signups – last 7 days
            </h2>
            <div className="flex items-end justify-around gap-3 pt-6 pb-2 px-2">
              {signups.map((item) => {
                const barPx = Math.max(16, Math.round((item.count / maxSignup) * 190));
                const isPeak = item.count === maxSignup && item.count > 0;
                return (
                  <div key={item.day} className="flex flex-col items-center gap-2 group">
                    <span className="text-[11px] text-[#6b5963] font-medium">
                      {item.count}
                    </span>
                    <div
                      title={`${item.day}: ${item.count} signups`}
                      style={{ height: `${barPx}px` }}
                      className={`w-9 sm:w-12 rounded-[6px] transition-all duration-300 ${
                        isPeak ? 'bg-[#b51e5e]' : 'bg-[#f3c6d8]'
                      }`}
                    />
                    <span className="text-[12px] text-[#6b5963]">{item.day}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-4 bg-white border border-[#eedde4] rounded-[14px] p-5 space-y-5">
            <h2 className="text-[16px] font-bold text-[#2a0f1e]">
              Needs attention
            </h2>
            <ul className="space-y-4 text-[14px] text-[#2a0f1e]">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/verification')}
                  className="hover:text-[#b51e5e] transition text-left cursor-pointer"
                >
                  {attention.pendingVerifications} ID verifications pending
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/reports')}
                  className="hover:text-[#b51e5e] transition text-left cursor-pointer"
                >
                  {attention.openReports} open abuse reports
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/payments')}
                  className="hover:text-[#b51e5e] transition text-left cursor-pointer"
                >
                  View recent payments
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/users')}
                  className="hover:text-[#b51e5e] transition text-left cursor-pointer"
                >
                  Manage member profiles
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Recent Users Table */}
        <div className="bg-white border border-[#eedde4] rounded-[14px] overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="border-b border-[#eedde4] text-[12px] font-bold text-[#6b5963]">
                <th className="py-4 px-5">User</th>
                <th className="py-4 px-5">City</th>
                <th className="py-4 px-5">Joined</th>
                <th className="py-4 px-5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eedde4] text-[13px]">
              {recentUsers.map((u) => (
                <tr
                  key={u.id}
                  onClick={() => navigate(`/users/${u.id}`)}
                  className="hover:bg-[#fcf8fa] cursor-pointer transition"
                >
                  <td className="py-4 px-5 text-[#2a0f1e]">{u.name}</td>
                  <td className="py-4 px-5 text-[#2a0f1e]">{u.city}</td>
                  <td className="py-4 px-5 text-[#2a0f1e]">{u.joined}</td>
                  <td className="py-4 px-5 font-medium text-[#b51e5e]">
                    {u.status}
                  </td>
                </tr>
              ))}
              {!loading && !recentUsers.length && (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-[#6b5963]">
                    No profiles found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      )}
    </AdminLayout>
  );
}
