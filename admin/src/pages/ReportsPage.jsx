import { useEffect, useState } from 'react';
import AdminLayout from '../components/AdminLayout';
import PageLoader from '../components/PageLoader';
import { adminApi } from '../api/adminApi';
import { useAdmin } from '../context/AdminContext';

const TABS = ['Open', 'In review', 'Resolved', 'Rejected'];

export default function ReportsPage() {
  const { searchQuery, showToast } = useAdmin();
  const [tab, setTab] = useState('Open');
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    adminApi
      .getReports({ status: tab, search: searchQuery.trim() })
      .then((res) => {
        if (active) setList(res?.reports || []);
      })
      .catch((err) => showToast(err.message))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tab, searchQuery, reloadTick, showToast]);

  const changeStatus = async (rawId, displayId, nextStatus) => {
    try {
      await adminApi.updateReport(rawId, nextStatus);
      showToast(`Report ${displayId} marked as ${nextStatus}`);
      setSelected(null);
      setReloadTick((t) => t + 1);
    } catch (err) {
      showToast(err.message);
    }
  };

  return (
    <AdminLayout title="Reports & moderation">
      <div className="space-y-5">
        <div className="flex flex-wrap gap-2.5">
          {TABS.map((t) => {
            const active = tab === t;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`h-10 px-5 rounded-[10px] text-[13px] font-medium transition cursor-pointer ${
                  active
                    ? 'bg-[#b51e5e] text-white'
                    : 'bg-white border border-[#eedde4] text-[#2a0f1e] hover:border-[#b51e5e]'
                }`}
              >
                {t}
              </button>
            );
          })}
        </div>

        <div className="bg-white border border-[#eedde4] rounded-[14px] overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[650px]">
            <thead>
              <tr className="border-b border-[#eedde4] text-[12px] font-bold text-[#6b5963]">
                <th className="py-4 px-5">Report ID</th>
                <th className="py-4 px-5">Reported user</th>
                <th className="py-4 px-5">Reason</th>
                <th className="py-4 px-5">Priority</th>
                <th className="py-4 px-5">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eedde4] text-[13px]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-0">
                    <PageLoader label="Loading reports..." />
                  </td>
                </tr>
              ) : list.length ? (
                list.map((r) => (
                  <tr key={r.rawId} className="hover:bg-[#fcf8fa] transition">
                    <td className="py-4 px-5 text-[#2a0f1e]">{r.id}</td>
                    <td className="py-4 px-5 text-[#2a0f1e]">{r.user}</td>
                    <td className="py-4 px-5 text-[#2a0f1e]">{r.reason}</td>
                    <td
                      className={`py-4 px-5 font-medium ${
                        r.priority === 'High' ? 'text-[#b51e5e]' : 'text-[#2a0f1e]'
                      }`}
                    >
                      {r.priority}
                    </td>
                    <td className="py-4 px-5">
                      <button
                        type="button"
                        onClick={() => setSelected(r)}
                        className="text-[#b51e5e] font-medium hover:underline cursor-pointer"
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[#6b5963]">
                    No {tab.toLowerCase()} reports found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#eedde4] rounded-[14px] p-6 w-full max-w-md space-y-4 animate-fade-in">
            <h2 className="text-[18px] font-bold text-[#2a0f1e]">
              Report {selected.id}
            </h2>
            <div className="text-[13px] text-[#6b5963] space-y-1">
              <div>
                <span className="font-semibold text-[#2a0f1e]">Reported user:</span>{' '}
                {selected.user}
              </div>
              <div>
                <span className="font-semibold text-[#2a0f1e]">Reason:</span>{' '}
                {selected.reason}
              </div>
              <div>
                <span className="font-semibold text-[#2a0f1e]">Priority:</span>{' '}
                {selected.priority}
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="h-10 px-4 rounded-[10px] border border-[#eedde4] text-[13px]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => changeStatus(selected.rawId, selected.id, 'In review')}
                className="h-10 px-4 rounded-[10px] border border-[#eedde4] text-[13px] font-medium"
              >
                Mark In review
              </button>
              <button
                type="button"
                onClick={() => changeStatus(selected.rawId, selected.id, 'Rejected')}
                className="h-10 px-4 rounded-[10px] border border-[#eedde4] text-[13px] font-medium text-[#6b5963] hover:border-slate-400"
              >
                Reject
              </button>
              <button
                type="button"
                onClick={() => changeStatus(selected.rawId, selected.id, 'Resolved')}
                className="h-10 px-5 rounded-[10px] bg-rose-600 hover:bg-rose-700 text-white text-[13px] font-medium"
              >
                Accept &amp; Block User
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
