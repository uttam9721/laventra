import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  LogOut,
  LayoutDashboard,
  Users,
  ShieldCheck,
  Flag,
  HeartHandshake,
  CreditCard,
  Crown,
  FileText,
  Settings,
  MapPin,
  MessageSquareQuote,
} from 'lucide-react';
import { useAdmin } from '../context/AdminContext';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { to: '/users', label: 'Users', Icon: Users },
  { to: '/verification', label: 'Verification', Icon: ShieldCheck },
  { to: '/reports', label: 'Reports', Icon: Flag },
  { to: '/matches', label: 'Matches', Icon: HeartHandshake },
  { to: '/payments', label: 'Payments', Icon: CreditCard },
  { to: '/plans', label: 'Plans', Icon: Crown },
  { to: '/locations', label: 'Locations', Icon: MapPin },
  { to: '/testimonials', label: 'Testimonials', Icon: MessageSquareQuote },
  { to: '/content', label: 'Content', Icon: FileText },
  { to: '/settings', label: 'Settings', Icon: Settings },
];

export default function AdminLayout({ title, actionLabel, onAction, children }) {
  const { searchQuery, setSearchQuery, signOut, toast } = useAdmin();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    signOut();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex bg-[#fcf8fa] text-[#2a0f1e]">
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/45 lg:hidden"
        />
      )}

      {/* Sidebar (#3d0c26) */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-[240px] shrink-0 bg-[#3d0c26] flex flex-col justify-between transition-transform duration-200 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          <div className="px-7 pt-8 pb-6 flex items-start justify-between">
            <div>
              <div className="text-[22px] font-bold leading-none text-white tracking-tight">
                thelaventra
              </div>
              <div className="text-[11px] font-bold text-[#f9c92c] tracking-wider mt-1.5">
                ADMIN
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="lg:hidden text-[#e6cfd9] hover:text-white"
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="px-4 space-y-1.5" aria-label="Admin navigation">
            {NAV_ITEMS.map((item) => {
              const NavIcon = item.Icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 h-10 rounded-[10px] text-[14px] transition ${
                      isActive
                        ? 'bg-[#b51e5e] text-white font-bold'
                        : 'text-[#e6cfd9] hover:bg-white/10 hover:text-white font-normal'
                    }`
                  }
                >
                  <NavIcon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-4 h-10 rounded-[10px] text-[13px] text-[#e6cfd9] hover:bg-white/10 hover:text-white transition"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Main Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="px-4 sm:px-8 pt-6 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden w-10 h-10 rounded-[10px] bg-white border border-[#eedde4] flex items-center justify-center shrink-0"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5 text-[#2a0f1e]" />
            </button>
            <h1 className="text-[24px] sm:text-[28px] font-bold text-[#2a0f1e] truncate">
              {title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search users, ID, phone"
              className="h-10 w-full sm:w-[320px] px-4 rounded-[10px] bg-white border border-[#eedde4] text-[13px] text-[#2a0f1e] placeholder:text-[#6b5963] focus:outline-none focus:border-[#b51e5e]"
            />
            {actionLabel && (
              <button
                type="button"
                onClick={onAction}
                className="h-10 px-5 sm:min-w-[160px] rounded-[10px] bg-[#b51e5e] hover:bg-[#9c1850] text-white text-[13px] font-medium transition cursor-pointer shrink-0"
              >
                {actionLabel}
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-8 pb-10 animate-fade-in">
          {children}
        </main>
      </div>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-[10px] bg-[#3d0c26] text-white text-[13px] font-medium shadow-lg border border-white/10">
          {toast}
        </div>
      )}
    </div>
  );
}
