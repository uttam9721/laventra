import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout';
import PageLoader from '../components/PageLoader';
import { adminApi } from '../api/adminApi';
import { useAdmin } from '../context/AdminContext';

export default function UserDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useAdmin();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({
    city: '',
    education: '',
    profession: '',
    plan: 'Free',
  });

  useEffect(() => {
    let active = true;
    adminApi
      .getUser(id)
      .then((res) => {
        if (active) setUser(res);
      })
      .catch((err) => showToast(err.message))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, showToast]);

  const applyUpdate = async (patch, message) => {
    try {
      const updated = await adminApi.updateUser(user.id, patch);
      setUser(updated);
      showToast(message);
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    await applyUpdate(draft, `Updated ${user.name}'s profile`);
    setEditing(false);
  };

  return (
    <AdminLayout
      title="Users – Profile detail"
      actionLabel={user ? 'Edit profile' : undefined}
      onAction={() => {
        if (!user) return;
        setDraft({
          city: user.city,
          education: user.education,
          profession: user.profession,
          plan: user.plan,
        });
        setEditing(true);
      }}
    >
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => navigate('/users')}
          className="text-[13px] font-medium text-[#6b5963] hover:text-[#b51e5e] cursor-pointer"
        >
          ← Back to Users
        </button>

        {loading ? (
          <PageLoader label="Loading member profile..." />
        ) : !user ? (
          <div className="bg-white border border-[#eedde4] rounded-[14px] p-10 text-center text-[#6b5963] text-[13px]">
            Profile not found.
          </div>
        ) : (
          <div className="grid lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-4 bg-white border border-[#eedde4] rounded-[14px] p-5 space-y-5">
              {user.photo ? (
                <img
                  src={user.photo}
                  alt={user.name}
                  className="w-40 h-40 mx-auto rounded-[16px] object-cover border border-[#eedde4]"
                />
              ) : (
                <div className="w-40 h-40 mx-auto rounded-[16px] bg-[#fcf8fa] border border-[#eedde4] flex items-center justify-center text-[36px] font-bold text-[#b51e5e]">
                  {user.name.slice(0, 2).toUpperCase()}
                </div>
              )}

              <div>
                <h2 className="text-[22px] font-bold text-[#2a0f1e]">
                  {user.name}, {user.age}
                </h2>
                <p className="text-[13px] text-[#6b5963] mt-1">
                  ID {user.shortId} · {user.city}
                </p>
              </div>

              <div className="space-y-3 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    applyUpdate(
                      { verificationStatus: 'verified', isSuspended: false },
                      `${user.name} approved & verified`,
                    )
                  }
                  className="w-full h-10 rounded-[10px] bg-[#b51e5e] hover:bg-[#9c1850] text-white text-[13px] font-medium transition cursor-pointer"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => showToast(`Warning sent to ${user.name}`)}
                  className="w-full h-10 rounded-[10px] bg-white border border-[#eedde4] hover:border-[#b51e5e] text-[#2a0f1e] text-[13px] font-medium transition cursor-pointer"
                >
                  Send warning
                </button>
                <button
                  type="button"
                  onClick={() =>
                    applyUpdate(
                      { isSuspended: !user.isSuspended },
                      user.isSuspended
                        ? `${user.name} unsuspended`
                        : `${user.name} account suspended`,
                    )
                  }
                  className="w-full h-10 rounded-[10px] bg-white border border-[#eedde4] hover:border-[#b51e5e] text-[#b51e5e] text-[13px] font-medium transition cursor-pointer"
                >
                  {user.isSuspended ? 'Unsuspend account' : 'Suspend account'}
                </button>
              </div>
            </div>

            <div className="lg:col-span-8 bg-white border border-[#eedde4] rounded-[14px] overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#eedde4] text-[12px] font-bold text-[#6b5963]">
                    <th className="py-4 px-5 w-1/2">Field</th>
                    <th className="py-4 px-5">Detail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eedde4] text-[13px]">
                  {[
                    ['Religion / Community', user.community],
                    ['Mother tongue', user.motherTongue],
                    ['Education', user.education],
                    ['Profession', user.profession],
                    ['Family', user.family],
                    ['Phone', user.maskedPhone],
                    ['Plan', user.plan],
                    ['Verification', user.status],
                  ].map(([field, val]) => (
                    <tr key={field}>
                      <td className="py-4 px-5 text-[#6b5963]">{field}</td>
                      <td
                        className={`py-4 px-5 ${
                          field === 'Verification'
                            ? 'font-medium text-[#b51e5e]'
                            : 'text-[#2a0f1e]'
                        }`}
                      >
                        {val}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {editing && user && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-white border border-[#eedde4] rounded-[14px] p-6 w-full max-w-md space-y-4 animate-fade-in"
          >
            <h2 className="text-[18px] font-bold text-[#2a0f1e]">
              Edit {user.name}
            </h2>
            <div className="space-y-3">
              <input
                type="text"
                value={draft.city}
                onChange={(e) => setDraft({ ...draft, city: e.target.value })}
                placeholder="City"
                className="w-full h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px]"
              />
              <input
                type="text"
                value={draft.education}
                onChange={(e) => setDraft({ ...draft, education: e.target.value })}
                placeholder="Education"
                className="w-full h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px]"
              />
              <input
                type="text"
                value={draft.profession}
                onChange={(e) => setDraft({ ...draft, profession: e.target.value })}
                placeholder="Profession"
                className="w-full h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px]"
              />
              <select
                value={draft.plan}
                onChange={(e) => setDraft({ ...draft, plan: e.target.value })}
                className="w-full h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px]"
              >
                <option value="Free">Free</option>
                <option value="Silver">Silver</option>
                <option value="Gold">Gold</option>
                <option value="Premium">Premium</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="h-10 px-4 rounded-[10px] border border-[#eedde4] text-[13px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 px-5 rounded-[10px] bg-[#b51e5e] text-white text-[13px] font-medium"
              >
                Save changes
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminLayout>
  );
}
