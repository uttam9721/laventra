import { useEffect, useState } from 'react';
import AdminLayout from '../components/AdminLayout';
import PageLoader from '../components/PageLoader';
import { adminApi } from '../api/adminApi';
import { useAdmin } from '../context/AdminContext';

export default function VerificationPage() {
  const { searchQuery, showToast } = useAdmin();
  const [kpis, setKpis] = useState({
    pending: 0,
    approvedToday: 0,
    rejectedToday: 0,
    avgReviewTime: '2h 10m',
  });
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    adminApi
      .getVerifications({ search: searchQuery.trim() })
      .then((res) => {
        if (!active) return;
        setKpis(res?.kpis || { pending: 0, approvedToday: 0, rejectedToday: 0, avgReviewTime: '2h 10m' });
        setQueue(res?.queue || []);
      })
      .catch((err) => showToast(err.message))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [searchQuery, reloadTick, showToast]);

  const decide = async (id, name, decision) => {
    try {
      await adminApi.decideVerification(id, decision);
      showToast(
        decision === 'approve'
          ? `Approved verification for ${name}`
          : `Rejected verification for ${name}`,
      );
      setReloadTick((t) => t + 1);
    } catch (err) {
      showToast(err.message);
    }
  };

  return (
    <AdminLayout title="Verification queue">
      <div className="space-y-6">
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[
            { label: 'Pending', value: loading ? '—' : String(kpis.pending) },
            { label: 'Approved today', value: loading ? '—' : String(kpis.approvedToday) },
            { label: 'Rejected today', value: loading ? '—' : String(kpis.rejectedToday) },
            { label: 'Avg. review time', value: kpis.avgReviewTime },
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

        {loading ? (
          <PageLoader label="Loading verification queue..." />
        ) : queue.length ? (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            {queue.map((v) => (
              <div
                key={v.id}
                className="bg-white border border-[#eedde4] rounded-[14px] p-5 flex flex-col justify-between space-y-5"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[16px] font-bold text-[#2a0f1e]">
                      {v.name}
                    </h2>
                    <span className="text-[12px] text-[#6b5963]">{v.userId}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {v.photo ? (
                      <img
                        src={v.photo}
                        alt={v.name}
                        className="h-[200px] w-full rounded-[12px] object-cover"
                      />
                    ) : (
                      <div className="h-[200px] rounded-[12px] bg-[#f8eff3] flex items-center justify-center text-[13px] text-[#6b5963]">
                        Selfie
                      </div>
                    )}
                    <div className="h-[200px] rounded-[12px] bg-[#f8eff3] flex items-center justify-center text-[13px] text-[#6b5963]">
                      Govt. ID
                    </div>
                  </div>

                  <div className="text-[13px] text-[#2a0f1e] space-y-1">
                    <div>Name match: {v.nameMatch}</div>
                    <div>Date of birth: {v.dobMatch}</div>
                    <div>Face match: {v.faceMatch}</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => decide(v.id, v.name, 'approve')}
                    className="h-10 rounded-[10px] bg-[#b51e5e] hover:bg-[#9c1850] text-white text-[13px] font-medium transition cursor-pointer"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => decide(v.id, v.name, 'reject')}
                    className="h-10 rounded-[10px] bg-white border border-[#eedde4] hover:border-[#b51e5e] text-[#2a0f1e] text-[13px] font-medium transition cursor-pointer"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white border border-[#eedde4] rounded-[14px] p-12 text-center text-[14px] text-[#6b5963]">
            All pending verifications have been reviewed.
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
