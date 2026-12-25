import { useEffect, useState } from 'react';
import AdminLayout from '../components/AdminLayout';
import Pagination from '../components/Pagination';
import PageLoader from '../components/PageLoader';
import { adminApi } from '../api/adminApi';
import { useAdmin } from '../context/AdminContext';

export default function MatchesPage() {
  const { searchQuery, showToast } = useAdmin();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(7);
  const [data, setData] = useState({
    kpis: { sent: 0, accepted: 0, mutual: 0, acceptanceRate: '0%' },
    matches: [],
    pagination: { total: 0 },
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    adminApi
      .getMatches({ page, limit: pageSize })
      .then((res) => {
        if (active && res) setData(res);
      })
      .catch((err) => showToast(err.message))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, pageSize, showToast]);

  const q = searchQuery.trim().toLowerCase();
  const list = (data.matches || []).filter(
    (m) => !q || `${m.memberA} ${m.memberB} ${m.status}`.toLowerCase().includes(q),
  );

  return (
    <AdminLayout title="Matches & interests">
      {loading ? (
        <PageLoader label="Loading matches & interests..." />
      ) : (
      <div className="space-y-6">
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[
            { label: 'Interests sent', value: data.kpis.sent.toLocaleString('en-IN') },
            { label: 'Accepted', value: data.kpis.accepted.toLocaleString('en-IN') },
            { label: 'Mutual matches', value: data.kpis.mutual.toLocaleString('en-IN') },
            { label: 'Acceptance rate', value: data.kpis.acceptanceRate },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="bg-white border border-[#eedde4] rounded-[14px] p-5"
            >
              <div className="text-[13px] text-[#6b5963]">{kpi.label}</div>
              <div className="text-[28px] font-bold text-[#b51e5e] mt-2">
                {kpi.value}
              </div>
            </div>
          ))}
        </div>

        <div className="bg-white border border-[#eedde4] rounded-[14px] overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[650px]">
            <thead>
              <tr className="border-b border-[#eedde4] text-[12px] font-bold text-[#6b5963]">
                <th className="py-4 px-5">Member A</th>
                <th className="py-4 px-5">Member B</th>
                <th className="py-4 px-5">Compatibility</th>
                <th className="py-4 px-5">Date</th>
                <th className="py-4 px-5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eedde4] text-[13px]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-0">
                    <PageLoader label="Loading matches & interests..." />
                  </td>
                </tr>
              ) : list.length ? (
                list.map((m) => (
                  <tr key={m.id} className="hover:bg-[#fcf8fa] transition">
                    <td className="py-4 px-5 text-[#2a0f1e]">{m.memberA}</td>
                    <td className="py-4 px-5 text-[#2a0f1e]">{m.memberB}</td>
                    <td className="py-4 px-5 text-[#2a0f1e]">{m.compatibility}</td>
                    <td className="py-4 px-5 text-[#2a0f1e]">{m.date}</td>
                    <td
                      className={`py-4 px-5 font-medium ${
                        m.status === 'Mutual' ? 'text-[#b51e5e]' : 'text-[#2a0f1e]'
                      }`}
                    >
                      {m.status}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[#6b5963]">
                    No interests or matches recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={page}
          pageSize={pageSize}
          totalItems={data.pagination?.total || 0}
          onPageChange={setPage}
          onPageSizeChange={(nextSize) => {
            setPageSize(nextSize);
            setPage(1);
          }}
        />
      </div>
      )}
    </AdminLayout>
  );
}
