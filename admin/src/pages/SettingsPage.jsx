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
  const [twoFAStatus, setTwoFAStatus] = useState({
    twoFactorEnabled: false,
    twoFactorVerifiedAt: null,
    recoveryCodesRemaining: 0,
  });
  const [setupData, setSetupData] = useState(null);
  const [setupOtp, setSetupOtp] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState(null);
  const [showDisableModal, setShowDisableModal] = useState(false);
  const [disableForm, setDisableForm] = useState({ password: '', code: '' });
  const [twoFALoading, setTwoFALoading] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([adminApi.getConfig(), adminApi.get2FAStatus().catch(() => null)])
      .then(([cfg, tfa]) => {
        if (!active) return;
        setRoles(cfg?.roles || []);
        if (cfg?.settings) setToggles(cfg.settings);
        if (tfa) setTwoFAStatus(tfa);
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

  const handleStart2FASetup = async () => {
    setTwoFALoading(true);
    try {
      const res = await adminApi.setup2FA();
      setSetupData(res);
      setSetupOtp('');
    } catch (err) {
      showToast(err.message);
    } finally {
      setTwoFALoading(false);
    }
  };

  const handleVerify2FASetup = async (e) => {
    e.preventDefault();
    setTwoFALoading(true);
    try {
      const res = await adminApi.verify2FASetup(setupOtp.trim());
      setTwoFAStatus({
        twoFactorEnabled: true,
        twoFactorVerifiedAt: res.twoFactorVerifiedAt,
        recoveryCodesRemaining: res.recoveryCodes?.length || 8,
      });
      setSetupData(null);
      setSetupOtp('');
      setRecoveryCodes(res.recoveryCodes || []);
      showToast('Two-Factor Authentication enabled');
    } catch (err) {
      showToast(err.message);
    } finally {
      setTwoFALoading(false);
    }
  };

  const handleDisable2FA = async (e) => {
    e.preventDefault();
    setTwoFALoading(true);
    try {
      await adminApi.disable2FA(disableForm.password, disableForm.code.trim());
      setTwoFAStatus({
        twoFactorEnabled: false,
        twoFactorVerifiedAt: null,
        recoveryCodesRemaining: 0,
      });
      setShowDisableModal(false);
      setDisableForm({ password: '', code: '' });
      showToast('Two-Factor Authentication disabled');
    } catch (err) {
      showToast(err.message);
    } finally {
      setTwoFALoading(false);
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

        <div className="bg-white border border-[#eedde4] rounded-[14px] p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-[16px] font-bold text-[#2a0f1e]">
                  Two-Factor Authentication (TOTP)
                </h2>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                    twoFAStatus.twoFactorEnabled
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}
                >
                  {twoFAStatus.twoFactorEnabled ? 'Enabled' : 'Disabled'}
                </span>
              </div>
              <p className="text-[12px] text-[#6b5963] mt-1">
                {twoFAStatus.twoFactorEnabled
                  ? `Protected with Google/Microsoft Authenticator · ${twoFAStatus.recoveryCodesRemaining} recovery codes remaining`
                  : 'Secure your admin account with a 6-digit code from Google Authenticator or Microsoft Authenticator.'}
              </p>
            </div>
            {twoFAStatus.twoFactorEnabled ? (
              <button
                type="button"
                onClick={() => setShowDisableModal(true)}
                className="h-9 px-4 rounded-[10px] border border-rose-300 text-rose-600 text-[12px] font-semibold hover:bg-rose-50 transition cursor-pointer shrink-0"
              >
                Disable 2FA
              </button>
            ) : !setupData ? (
              <button
                type="button"
                disabled={twoFALoading}
                onClick={handleStart2FASetup}
                className="h-9 px-4 rounded-[10px] bg-[#b51e5e] text-white text-[12px] font-semibold hover:bg-[#9c1850] disabled:opacity-60 transition cursor-pointer shrink-0"
              >
                {twoFALoading ? 'Generating...' : 'Enable 2FA'}
              </button>
            ) : null}
          </div>

          {setupData && (
            <form onSubmit={handleVerify2FASetup} className="border-t border-[#eedde4] pt-4 grid sm:grid-cols-12 gap-5 items-center">
              <div className="sm:col-span-4 flex justify-center">
                <img
                  src={setupData.qrCodeDataUrl}
                  alt="Scan 2FA QR code"
                  className="w-44 h-44 rounded-xl border border-[#eedde4] p-2 bg-white"
                />
              </div>
              <div className="sm:col-span-8 space-y-3">
                <div className="text-[13px] font-semibold text-[#2a0f1e]">
                  1. Scan this QR code with Google Authenticator or Microsoft Authenticator
                </div>
                <div className="p-3 rounded-[10px] bg-[#fcf8fa] border border-[#eedde4] text-[12px] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[#6b5963] block text-[11px]">Manual setup key:</span>
                    <code className="font-mono font-bold text-[#2a0f1e] tracking-wider">
                      {setupData.manualKey}
                    </code>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(setupData.manualKey);
                      showToast('Setup key copied');
                    }}
                    className="px-3 py-1 rounded-lg border border-[#eedde4] bg-white text-[11px] font-semibold cursor-pointer"
                  >
                    Copy key
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <input
                    type="text"
                    maxLength={6}
                    value={setupOtp}
                    onChange={(e) => setSetupOtp(e.target.value)}
                    placeholder="Enter 6-digit OTP to activate"
                    className="h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px] w-56"
                    required
                  />
                  <button
                    type="submit"
                    disabled={twoFALoading}
                    className="h-10 px-4 rounded-[10px] bg-[#b51e5e] text-white text-[13px] font-medium cursor-pointer disabled:opacity-60"
                  >
                    {twoFALoading ? 'Verifying...' : 'Verify & Enable'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSetupData(null)}
                    className="h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </form>
          )}

          {recoveryCodes && (
            <div className="border border-amber-300 bg-amber-50 rounded-[12px] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[13px] font-bold text-amber-900">
                    Save Your One-Time Recovery Codes
                  </div>
                  <p className="text-[12px] text-amber-800">
                    These codes are shown only once. Each code can be used one time if you lose access to your authenticator app.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(recoveryCodes.join('\n'));
                    showToast('Recovery codes copied');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-[11px] font-semibold text-amber-900 cursor-pointer shrink-0"
                >
                  Copy all
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {recoveryCodes.map((rc) => (
                  <code
                    key={rc}
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-amber-200 text-center font-mono text-[12px] font-bold text-[#2a0f1e]"
                  >
                    {rc}
                  </code>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setRecoveryCodes(null)}
                className="px-4 py-1.5 rounded-lg bg-amber-900 text-white text-[12px] font-semibold cursor-pointer"
              >
                I have saved these codes
              </button>
            </div>
          )}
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

      {showDisableModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleDisable2FA}
            className="bg-white border border-[#eedde4] rounded-[14px] p-6 w-full max-w-md space-y-4 animate-fade-in"
          >
            <h2 className="text-[18px] font-bold text-[#2a0f1e]">
              Disable Two-Factor Authentication
            </h2>
            <p className="text-[12px] text-[#6b5963]">
              Enter your current admin password and a valid 6-digit authenticator code (or recovery code) to disable 2FA.
            </p>
            <input
              type="password"
              placeholder="Current password"
              value={disableForm.password}
              onChange={(e) => setDisableForm({ ...disableForm, password: e.target.value })}
              className="w-full h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px]"
              required
            />
            <input
              type="text"
              maxLength={16}
              placeholder="6-digit OTP or recovery code"
              value={disableForm.code}
              onChange={(e) => setDisableForm({ ...disableForm, code: e.target.value })}
              className="w-full h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px]"
              required
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowDisableModal(false)}
                className="h-10 px-4 rounded-[10px] border border-[#eedde4] text-[13px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={twoFALoading}
                className="h-10 px-5 rounded-[10px] bg-rose-600 text-white text-[13px] font-medium disabled:opacity-60"
              >
                {twoFALoading ? 'Disabling...' : 'Disable 2FA'}
              </button>
            </div>
          </form>
        </div>
      )}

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
