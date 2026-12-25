import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CreditCard,
  FileText,
  Flag,
  LayoutDashboard,
  ShieldCheck,
  Tag,
  Users,
} from 'lucide-react';
import heroBanner from '../assets/hero-couple-banner.jpg';
import laventraLogo from '../assets/laventra-logo.png';

const FEATURES = [
  {
    Icon: Users,
    title: 'Member Directory',
    desc: 'Search, filter, inspect, suspend, or add verified matrimonial profiles with pagination.',
  },
  {
    Icon: ShieldCheck,
    title: 'ID & Selfie Verification',
    desc: 'Review pending live selfies and approve or reject member verification badges.',
  },
  {
    Icon: Flag,
    title: 'Safety & Abuse Reports',
    desc: 'Monitor reported profiles and resolve trust & safety flags quickly.',
  },
  {
    Icon: Tag,
    title: 'Plans & Promo Coupons',
    desc: 'Manage Free, Silver, Gold, and Premium plans alongside active discount coupons.',
  },
  {
    Icon: FileText,
    title: 'Content & Hero Banners',
    desc: 'Update the public homepage hero image, copy, legal pages, and templates.',
  },
  {
    Icon: CreditCard,
    title: 'Payments & Analytics',
    desc: 'Track monthly revenue, 7-day signup trends, match acceptance rates, and CSV exports.',
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#fcf8fa] text-[#2a0f1e]">
      {/* Top Navbar */}
      <header className="border-b border-[#eedde4] bg-white/90 backdrop-blur sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src={laventraLogo}
              alt="thelaventra"
              className="w-9 h-9 rounded-xl object-cover border border-[#eedde4]"
            />
            <div>
              <span className="text-[18px] font-bold tracking-tight text-[#2a0f1e]">
                thelaventra
              </span>
              <span className="ml-2 px-2 py-0.5 rounded-full bg-[#fce7f0] text-[#b51e5e] text-[10px] font-bold uppercase tracking-wider">
                Admin
              </span>
            </div>
          </div>

          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-[10px] bg-[#b51e5e] hover:bg-[#9c1850] text-white text-[13px] font-semibold transition"
          >
            <span>Sign in</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#3d0c26] text-white">
        <img
          src={heroBanner}
          alt="thelaventra community"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#240615]/95 via-[#3d0c26]/85 to-[#3d0c26]/65" />

        <div className="relative z-10 max-w-6xl mx-auto px-5 py-16 sm:py-22 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-[12px] font-medium text-[#f9c92c]">
              <LayoutDashboard className="w-3.5 h-3.5" />
              Operations &amp; Trust Control Center
            </div>
            <h1 className="text-3xl sm:text-5xl font-bold leading-tight">
              Manage thelaventra with clarity and speed.
            </h1>
            <p className="text-[15px] text-pink-100/85 max-w-xl leading-relaxed">
              Centralized moderation, member verification, membership pricing, promo coupons, and live analytics for the web and mobile matrimonial apps.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 h-11 px-6 rounded-[12px] bg-[#b51e5e] hover:bg-[#9c1850] text-white text-[14px] font-semibold shadow-lg transition"
              >
                <span>Open Admin Sign In</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="https://thelaventra.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center h-11 px-5 rounded-[12px] bg-white/10 hover:bg-white/20 border border-white/25 text-white text-[14px] font-medium transition"
              >
                Visit Public Website
              </a>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-5 space-y-3">
            <div className="text-[13px] font-semibold text-[#f9c92c]">
              Portal Modules
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-[12.5px]">
              {[
                'Dashboard KPIs',
                'Users & Filters',
                'ID Verification',
                'Abuse Reports',
                'Matches & Interests',
                'Payments & CSV',
                'Plans & Coupons',
                'Hero & Content CMS',
              ].map((item) => (
                <div
                  key={item}
                  className="px-3 py-2 rounded-xl bg-black/25 border border-white/10 text-pink-50"
                >
                  {item}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Grid */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-5 py-12">
        <div className="mb-8">
          <h2 className="text-[22px] font-bold text-[#2a0f1e]">
            Everything your team needs
          </h2>
          <p className="text-[13.5px] text-[#6b5963] mt-1">
            Sign in with your administrator credentials to access live data.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURES.map((feat) => {
            const Icon = feat.Icon;
            return (
              <div
                key={feat.title}
                className="bg-white border border-[#eedde4] rounded-[14px] p-5 space-y-2.5"
              >
                <div className="w-10 h-10 rounded-xl bg-[#fce7f0] text-[#b51e5e] flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-[15px] font-bold text-[#2a0f1e]">
                  {feat.title}
                </h3>
                <p className="text-[13px] text-[#6b5963] leading-relaxed">
                  {feat.desc}
                </p>
              </div>
            );
          })}
        </div>
      </main>

      <footer className="border-t border-[#eedde4] bg-white py-5 px-5 text-center text-[12px] text-[#6b5963]">
        thelaventra Admin Portal · Authorized personnel only
      </footer>
    </div>
  );
}
