import { useEffect, useState } from 'react';
import AdminLayout from '../components/AdminLayout';
import PageLoader from '../components/PageLoader';
import { adminApi } from '../api/adminApi';
import { useAdmin } from '../context/AdminContext';

export default function SettingsPage() {
  const { showToast } = useAdmin();
  const [roles, setRoles] = useState([]);
  const [toggles, setToggles] = useState({
    requireIdForChat: true,
    hidePhonesUntilMutual: true,
    auditAdminActions: true,
  });
  const [loading, setLoading] = useState(true);
  const [showInvite, setShowInvite] = useState(false);
  const [form, setForm] = useState({
    admin: '',
    role: 'Moderator',
    access: 'Reports, Verification',
  });

  useEffect(() => {
    let active = true;
    adminApi
      .getConfig()
      .then((cfg) => {
        if (!active) return;
        setRoles(cfg?.roles || []);
        if (cfg?.settings) setToggles(cfg.settings);
      })
      .catch((err) => showToast(err.message))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  const handleInvite = async (e) => {
    e.preventDefault();
    if (!form.admin.trim()) return;
    try {
      const updatedRoles = await adminApi.inviteRole(form);
      setRoles(updatedRoles || []);
      showToast(`Invited ${form.admin} (${form.role})`);
      setShowInvite(false);
      setForm({ admin: '', role: 'Moderator', access: 'Reports, Verification' });
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleToggle = async (key) => {
    const next = { ...toggles, [key]: !toggles[key] };
    setToggles(next);
    try {
      const saved = await adminApi.updateSettings(next);
      if (saved) setToggles(saved);
      showToast('Setting updated');
    } catch (err) {
      showToast(err.message);
    }
  };

  const toggleRows = [
    { key: 'requireIdForChat', label: 'Require ID verification before chat' },
    { key: 'hidePhonesUntilMutual', label: 'Hide phone numbers until mutual match' },
    { key: 'auditAdminActions', label: 'Keep audit log of admin actions' },
  ];

  return (
    <AdminLayout
      title="Settings & roles"
      actionLabel="+ Invite admin"
      onAction={() => setShowInvite(true)}
    >
      <div className="space-y-6">
        <div className="bg-white border border-[#eedde4] rounded-[14px] overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="border-b border-[#eedde4] text-[12px] font-bold text-[#6b5963]">
                <th className="py-4 px-5">Admin</th>
                <th className="py-4 px-5">Role</th>
                <th className="py-4 px-5">2FA</th>
                <th className="py-4 px-5">Access</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eedde4] text-[13px]">
              {loading ? (
                <tr>
                  <td colSpan={4} className="p-0">
                    <PageLoader label="Loading settings & roles..." />
                  </td>
                </tr>
              ) : (
                roles.map((r) => (
                  <tr key={r.id} className="hover:bg-[#fcf8fa] transition">
                    <td className="py-4 px-5 text-[#2a0f1e]">{r.admin}</td>
                    <td className="py-4 px-5 text-[#2a0f1e]">{r.role}</td>
                    <td className="py-4 px-5 font-medium text-[#b51e5e]">{r.twoFa}</td>
                    <td className="py-4 px-5 text-[#2a0f1e]">{r.access}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="space-y-3">
          {toggleRows.map((row) => {
            const on = Boolean(toggles[row.key]);
            return (
              <div
                key={row.key}
                className="bg-white border border-[#eedde4] rounded-[14px] px-5 h-[52px] flex items-center justify-between gap-4"
              >
                <span className="text-[14px] text-[#2a0f1e]">{row.label}</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={on}
                  onClick={() => handleToggle(row.key)}
                  className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                    on ? 'bg-[#b51e5e]' : 'bg-[#eedde4]'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                      on ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {showInvite && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleInvite}
            className="bg-white border border-[#eedde4] rounded-[14px] p-6 w-full max-w-md space-y-4 animate-fade-in"
          >
            <h2 className="text-[18px] font-bold text-[#2a0f1e]">
              Invite admin
            </h2>
            <input
              type="text"
              placeholder="Admin name or email"
              value={form.admin}
              onChange={(e) => setForm({ ...form, admin: e.target.value })}
              className="w-full h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px]"
              required
            />
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="w-full h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px]"
            >
              <option value="Moderator">Moderator</option>
              <option value="Support">Support</option>
              <option value="Finance">Finance</option>
              <option value="Super admin">Super admin</option>
            </select>
            <input
              type="text"
              placeholder="Access scope"
              value={form.access}
              onChange={(e) => setForm({ ...form, access: e.target.value })}
              className="w-full h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px]"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowInvite(false)}
                className="h-10 px-4 rounded-[10px] border border-[#eedde4] text-[13px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 px-5 rounded-[10px] bg-[#b51e5e] text-white text-[13px] font-medium"
              >
                Send invite
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminLayout>
  );
}
