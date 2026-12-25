import { useEffect, useState } from 'react';
import AdminLayout from '../components/AdminLayout';
import Pagination from '../components/Pagination';
import PageLoader from '../components/PageLoader';
import { adminApi } from '../api/adminApi';
import { useAdmin } from '../context/AdminContext';

export default function PaymentsPage() {
  const { searchQuery, exportCsv, showToast } = useAdmin();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(7);
  const [data, setData] = useState({
    kpis: { revenueInr: 0, transactions: 0, failed: 0, refundRequests: 0 },
    payments: [],
    pagination: { total: 0 },
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    adminApi
      .getPayments({ page, limit: pageSize })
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
  const list = (data.payments || []).filter(
    (p) => !q || `${p.id} ${p.user} ${p.plan} ${p.status}`.toLowerCase().includes(q),
  );

  return (
    <AdminLayout
      title="Payments"
      actionLabel="Export CSV"
      onAction={() => exportCsv('thelaventra-payments.csv', list)}
    >
      {loading ? (
        <PageLoader label="Loading payments..." />
      ) : (
      <div className="space-y-6">
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[
            { label: 'Revenue (total)', value: `₹${data.kpis.revenueInr.toLocaleString('en-IN')}` },
            { label: 'Transactions', value: data.kpis.transactions.toLocaleString('en-IN') },
            { label: 'Failed', value: String(data.kpis.failed) },
            { label: 'Refund requests', value: String(data.kpis.refundRequests) },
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
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b border-[#eedde4] text-[12px] font-bold text-[#6b5963]">
                <th className="py-4 px-5">Txn ID</th>
                <th className="py-4 px-5">User</th>
                <th className="py-4 px-5">Plan</th>
                <th className="py-4 px-5">Amount</th>
                <th className="py-4 px-5">Method</th>
                <th className="py-4 px-5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eedde4] text-[13px]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-0">
                    <PageLoader label="Loading payments..." />
                  </td>
                </tr>
              ) : list.length ? (
                list.map((p) => (
                  <tr key={p.id} className="hover:bg-[#fcf8fa] transition">
                    <td className="py-4 px-5 text-[#2a0f1e]">{p.id}</td>
                    <td className="py-4 px-5 text-[#2a0f1e]">{p.user}</td>
                    <td className="py-4 px-5 text-[#2a0f1e]">{p.plan}</td>
                    <td className="py-4 px-5 text-[#2a0f1e]">{p.amount}</td>
                    <td className="py-4 px-5 text-[#2a0f1e]">{p.method}</td>
                    <td
                      className={`py-4 px-5 font-medium ${
                        p.status === 'Failed' || p.status === 'Refund requested'
                          ? 'text-[#b51e5e]'
                          : 'text-[#2a0f1e]'
                      }`}
                    >
                      {p.status}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[#6b5963]">
                    No payments recorded yet.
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
