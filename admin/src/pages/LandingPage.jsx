import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  FileText,
  Flag,
  Lock,
  ShieldCheck,
  Sparkles,
  Tag,
  Users,
} from 'lucide-react';
import heroBanner from '../assets/hero-couple-banner.jpg';
import laventraLogo from '../assets/laventra-logo.png';

const FEATURES = [
  {
    Icon: Users,
    badge: 'Directory',
    title: 'Member Directory & Controls',
    desc: 'Search, filter, inspect full bio-data, suspend accounts, or onboard verified profiles with server-backed pagination.',
  },
  {
    Icon: ShieldCheck,
    badge: 'Trust',
    title: 'ID & Live Selfie Verification',
    desc: 'Review submitted selfies and identity documents side-by-side to approve or reject verification badges.',
  },
  {
    Icon: Flag,
    badge: 'Safety',
    title: 'Safety & Abuse Moderation',
    desc: 'Triage user reports, review chat/profile flags, and take immediate moderation action to keep families safe.',
  },
  {
    Icon: Tag,
    badge: 'Monetization',
    title: 'Membership Plans & Coupons',
    desc: 'Configure Free, Silver, Gold, and Premium tiers alongside percentage or flat promo codes in real time.',
  },
  {
    Icon: FileText,
    badge: 'CMS',
    title: 'Hero Banners & Legal Content',
    desc: 'Update public website hero imagery, copy, privacy policy, and terms without redeploying frontend code.',
  },
  {
    Icon: CreditCard,
    badge: 'Analytics',
    title: 'Revenue, Trends & CSV Exports',
    desc: 'Monitor monthly revenue, 7-day registration velocity, match acceptance rates, and export audit-ready CSVs.',
  },
];

const PREVIEW_METRICS = [
  { label: 'Verification Queue', value: 'Live Sync', tone: 'text-emerald-300', dot: 'bg-emerald-400' },
  { label: 'Safety Reports', value: 'Monitored', tone: 'text-amber-300', dot: 'bg-amber-400' },
  { label: 'Plans & Coupons', value: '4 Tiers', tone: 'text-pink-200', dot: 'bg-pink-400' },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#fcf8fa] text-[#2a0f1e] animate-fade-in">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#1c0512]/90 backdrop-blur-md text-white">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3 group">
            <img
              src={laventraLogo}
              alt="thelaventra"
              className="w-9 h-9 rounded-xl object-cover ring-1 ring-white/20 bg-white/10 group-hover:scale-105 transition"
            />
            <div className="flex items-center gap-2">
              <span className="text-[18px] font-bold tracking-tight text-white">
                thelaventra
              </span>
              <span className="px-2 py-0.5 rounded-full bg-white/10 border border-white/15 text-[#f9c92c] text-[10px] font-bold uppercase tracking-wider">
                Admin
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-[13px] font-medium text-pink-100/80">
            <a href="#modules" className="hover:text-white transition">
              Modules
            </a>
            <a href="#security" className="hover:text-white transition">
              Security
            </a>
            <a
              href="https://thelaventra.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-white transition"
            >
              <span>Public Site</span>
              <ExternalLink className="w-3 h-3 opacity-70" />
            </a>
          </nav>

          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-gradient-to-r from-[#c81d66] to-[#9c1850] hover:brightness-110 text-white text-[13px] font-semibold shadow-md shadow-pink-950/40 transition"
          >
            <span>Sign in</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#1c0512] text-white">
        <img
          src={heroBanner}
          alt="thelaventra community"
          className="absolute inset-0 w-full h-full object-cover object-[50%_22%] opacity-30"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#190310]/95 via-[#3a0b24]/88 to-[#1c0512]/90" />
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-[#c81d66]/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-[#f9c92c]/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 py-16 sm:py-24 grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Copy */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-[12px] font-semibold text-[#f9c92c] backdrop-blur-xs">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Operations, Trust &amp; Revenue Control Center</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-extrabold leading-[1.1] tracking-tight">
              Run <span className="text-[#f9c92c]">thelaventra</span> with total clarity &amp; speed.
            </h1>

            <p className="text-[15px] sm:text-base text-pink-100/85 max-w-xl leading-relaxed">
              One unified portal to verify member identities, moderate safety reports, configure membership plans and coupons, and monitor live platform analytics across web and mobile.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 h-12 px-6 rounded-xl bg-gradient-to-r from-[#d81b60] to-[#a8134b] hover:brightness-110 text-white text-[14px] font-bold shadow-xl shadow-pink-950/50 transition"
              >
                <span>Open Admin Sign In</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="https://thelaventra.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 h-12 px-5 rounded-xl bg-white/10 hover:bg-white/18 border border-white/20 text-white text-[14px] font-semibold backdrop-blur-xs transition"
              >
                <span>Visit Public Website</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-80" />
              </a>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-5 border-t border-white/15 max-w-lg text-xs">
              <div className="flex items-center gap-2 text-pink-100/90">
                <Lock className="w-4 h-4 text-[#f9c92c] shrink-0" />
                <span>2FA Protected</span>
              </div>
              <div className="flex items-center gap-2 text-pink-100/90">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Live Moderation</span>
              </div>
              <div className="flex items-center gap-2 text-pink-100/90">
                <BarChart3 className="w-4 h-4 text-pink-300 shrink-0" />
                <span>Web + App Sync</span>
              </div>
            </div>
          </div>

          {/* Right Executive Preview Card */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl bg-white/8 backdrop-blur-xl border border-white/15 p-5 sm:p-6 shadow-2xl space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-pink-200/70">
                    Control Workspace
                  </div>
                  <div className="text-base font-bold text-white mt-0.5">
                    Live Operations Overview
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[11px] font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Online
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                {PREVIEW_METRICS.map((m) => (
                  <div
                    key={m.label}
                    className="rounded-2xl bg-black/30 border border-white/10 p-3 space-y-1.5"
                  >
                    <div className="flex items-center gap-1.5 text-[10.5px] text-pink-100/70">
                      <span className={`w-1.5 h-1.5 rounded-full ${m.dot}`} />
                      <span className="truncate">{m.label}</span>
                    </div>
                    <div className={`text-xs font-bold ${m.tone}`}>{m.value}</div>
                  </div>
                ))}
              </div>

              {/* Stylized Activity Bars */}
              <div className="rounded-2xl bg-black/25 border border-white/10 p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-pink-100/90">
                    Platform Modules Ready
                  </span>
                  <span className="text-[#f9c92c] font-bold">8 / 8 Active</span>
                </div>
                <div className="grid grid-cols-8 gap-1.5 items-end h-12 pt-1">
                  {[45, 70, 58, 86, 64, 92, 78, 100].map((h, i) => (
                    <div
                      key={i}
                      className="rounded-t-md bg-gradient-to-t from-[#b51e5e] to-[#f9c92c]/90 opacity-90"
                      style={{ height: `${h}%` }}
                    />
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[12px]">
                {[
                  'Users & Bio-Data',
                  'ID Verifications',
                  'Abuse & Safety',
                  'Plans & Coupons',
                ].map((item) => (
                  <div
                    key={item}
                    className="px-3 py-2 rounded-xl bg-white/8 border border-white/10 text-pink-50 flex items-center gap-2"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#f9c92c] shrink-0" />
                    <span className="truncate">{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Grid */}
      <main id="modules" className="flex-1 max-w-7xl w-full mx-auto px-5 sm:px-8 py-14 sm:py-16 space-y-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#b51e5e]">
              Core Modules
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#2a0f1e] mt-1">
              Everything your moderation &amp; growth team needs
            </h2>
            <p className="text-[14px] text-[#6b5963] mt-1 max-w-2xl">
              Designed for fast daily workflows with role-based authentication and real-time database updates.
            </p>
          </div>
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#b51e5e] hover:underline shrink-0"
          >
            <span>Go to Admin Login</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((feat) => {
            const Icon = feat.Icon;
            return (
              <div
                key={feat.title}
                className="group bg-white border border-[#eedde4] hover:border-[#b51e5e]/40 rounded-2xl p-6 space-y-3.5 shadow-xs hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200"
              >
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#fce7f0] to-[#f8d0e1] text-[#b51e5e] flex items-center justify-center group-hover:scale-105 transition">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#fcf4f8] border border-[#eedde4] text-[10.5px] font-bold uppercase tracking-wider text-[#8e4163]">
                    {feat.badge}
                  </span>
                </div>
                <h3 className="text-[16px] font-bold text-[#2a0f1e]">
                  {feat.title}
                </h3>
                <p className="text-[13.5px] text-[#6b5963] leading-relaxed">
                  {feat.desc}
                </p>
              </div>
            );
          })}
        </div>

        {/* Security & Phone Showcase Section */}
        <section
          id="security"
          className="rounded-3xl bg-gradient-to-br from-[#240615] via-[#3f0b27] to-[#68123d] text-white p-7 sm:p-12 shadow-2xl overflow-hidden relative"
        >
          <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-[#f9c92c]/10 blur-3xl pointer-events-none" />
          <div className="grid lg:grid-cols-12 gap-10 items-center relative z-10">
            {/* Twin Floating iPhones matching Main Website */}
            <div className="lg:col-span-7 flex justify-center py-2">
              <div className="flex items-center justify-center w-full max-w-[540px]">
                {/* Left Silver iPhone — Verification & Audit */}
                <div className="w-[185px] sm:w-[230px] rounded-[36px] sm:rounded-[42px] bg-gradient-to-b from-slate-200 via-slate-400 to-slate-500 p-[4px] shadow-[0_25px_60px_-15px_rgba(0,0,0,0.45)] -mr-5 sm:-mr-7 mt-4 animate-float-slow">
                  <div className="rounded-[32px] sm:rounded-[38px] bg-white text-slate-900 p-3 sm:p-3.5 min-h-[340px] sm:min-h-[410px] flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between text-[9px] font-bold px-2 mb-2 text-slate-700">
                        <span>9:41</span>
                        <div className="w-14 h-3 rounded-full bg-black" />
                        <span>5G</span>
                      </div>
                      <div className="text-xs font-bold text-center text-[#8B154A] mb-2.5">
                        thelaventra Trust
                      </div>
                      <div className="rounded-2xl overflow-hidden border border-pink-100 bg-pink-50/60 p-2 space-y-2">
                        <img
                          src={heroBanner}
                          alt="Verified profile"
                          className="w-full h-28 sm:h-36 rounded-xl object-cover object-[50%_20%]"
                        />
                        <div className="flex items-center justify-between px-1">
                          <div>
                            <div className="text-[11px] font-bold text-slate-900">ID &amp; Selfie Check</div>
                            <div className="text-[9.5px] text-slate-500">Approved by Admin</div>
                          </div>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[9px] font-bold">
                            Verified
                          </span>
                        </div>
                      </div>
                      <div className="mt-2.5 space-y-1.5">
                        {['2FA Admin Session', 'Photo Watermark Guard'].map((item) => (
                          <div
                            key={item}
                            className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-100 text-[10px] font-semibold text-slate-700"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            <span>{item}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="w-14 h-1 rounded-full bg-slate-300 mx-auto mt-2" />
                  </div>
                </div>

                {/* Right Dark Graphite iPhone — Screenshot & Access Shield */}
                <div className="w-[195px] sm:w-[240px] rounded-[38px] sm:rounded-[44px] bg-gradient-to-b from-slate-600 via-slate-800 to-slate-950 p-[4px] shadow-[0_30px_70px_-15px_rgba(0,0,0,0.6)] -mt-4 animate-float-reverse z-10">
                  <div className="rounded-[34px] sm:rounded-[40px] bg-slate-950 text-white p-3.5 sm:p-4 min-h-[360px] sm:min-h-[430px] flex flex-col justify-between">
                    <div className="flex items-center justify-between text-[9px] font-bold px-2 mb-2 text-slate-300">
                      <span>9:41</span>
                      <div className="w-14 h-3 rounded-full bg-black" />
                      <span>5G</span>
                    </div>
                    <div className="relative flex-1 rounded-3xl overflow-hidden">
                      <img
                        src={heroBanner}
                        alt="Protected preview"
                        className="w-full h-full object-cover blur-md opacity-45 scale-105"
                      />
                      <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center gap-3 bg-black/50">
                        <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br from-[#d81b60] to-[#9c1850] flex items-center justify-center shadow-xl border-2 border-white/40">
                          <ShieldCheck className="w-7 h-7 sm:w-8 sm:h-8 text-white" />
                        </div>
                        <div className="text-sm sm:text-base font-bold">
                          Security &amp; Privacy Guard
                        </div>
                        <div className="text-[11px] text-white/80 leading-relaxed">
                          Screenshots blocked on app, 2FA enforced for admins &amp; member data encrypted.
                        </div>
                      </div>
                    </div>
                    <div className="w-14 h-1 rounded-full bg-white/30 mx-auto mt-2.5" />
                  </div>
                </div>
              </div>
            </div>

            {/* Security Copy + CTA */}
            <div className="lg:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-bold uppercase tracking-wider text-[#f9c92c]">
                <Lock className="w-3.5 h-3.5" />
                <span>Enterprise Security &amp; Privacy</span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-extrabold leading-tight">
                Built to protect every family&apos;s privacy.
              </h3>
              <p className="text-sm text-pink-100/85 leading-relaxed">
                From live selfie verification and screenshot protection on mobile to 2-factor authenticated admin sessions, every layer is audited for safety.
              </p>
              <div className="pt-2">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-white text-[#8e1548] hover:bg-pink-50 text-sm font-bold shadow-lg transition"
                >
                  <span>Sign in to Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#eedde4] bg-white py-6 px-5 text-center text-[12.5px] text-[#6b5963]">
        thelaventra Admin Portal · Authorized personnel only
      </footer>
    </div>
  );
}
