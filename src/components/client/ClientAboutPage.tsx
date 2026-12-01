import React from 'react';
import {
  ShieldCheck,
  Award,
  Users,
  CheckCircle2,
  HeartHandshake,
  Scale,
  FileText,
  ExternalLink,
  MessageSquare,
  Send,
  HelpCircle,
  Sparkles,
  Clock,
  ArrowRight,
  ChevronRight,
  Globe,
  Building2,
  Mail,
  PhoneCall,
  Headphones
} from 'lucide-react';
import { ClientPage } from './Header';

interface ClientAboutPageProps {
  onNavigate: (page: ClientPage, sectionId?: string) => void;
}

export const ClientAboutPage: React.FC<ClientAboutPageProps> = ({ onNavigate }) => {
  return (
    <div className="min-h-screen bg-[#070510] text-gray-200 pb-20">
      {/* Breadcrumb Navigation */}
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-gray-400">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-purple-500 rounded px-1"
          >
            Home
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-gray-600" />
          <span className="text-purple-300 font-semibold">About VIB</span>
        </nav>
      </div>

      {/* Hero Header */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-[#1b1035] via-[#120a24] to-[#090514] border border-purple-500/30 p-8 sm:p-12 shadow-2xl">
          <div className="relative z-10 max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-purple-950/80 border border-purple-500/40 text-[11px] font-mono tracking-widest uppercase text-purple-300">
              <Sparkles className="w-3.5 h-3.5 text-purple-400" />
              <span>India&apos;s Trusted Esports &amp; Digital Services Platform</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white font-rajdhani uppercase tracking-tight leading-none">
              Empowering Gamers Through <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-fuchsia-300 to-amber-300">Trust &amp; Transparency</span>
            </h1>

            <p className="text-sm sm:text-base text-gray-300 leading-relaxed font-sans max-w-2xl">
              Serving the Indian and global competitive gaming community since 2020. VIB unites verified digital profiles,
              authorized VP top-ups, Radiant-tier coaching, secure rentals, and full-custody escrow under one compliant,
              structured platform.
            </p>

            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('profiles')}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 text-white font-bold font-rajdhani uppercase text-sm tracking-wider flex items-center gap-2 shadow-[0_0_20px_rgba(168,85,247,0.35)] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
              >
                <span>Browse Profiles</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('support')}
                className="px-6 py-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white font-bold font-rajdhani uppercase text-sm tracking-wider flex items-center gap-2 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
              >
                <Headphones className="w-4 h-4 text-emerald-400" />
                <span>24/7 Support Desk</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Verified Statistics Grid */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-[#0c0a1a] border border-white/10 flex flex-col justify-between shadow-lg">
            <div className="flex items-center justify-between text-purple-400 mb-3">
              <ShieldCheck className="w-6 h-6" />
              <span className="text-[10px] font-mono tracking-widest px-2 py-0.5 rounded bg-purple-950/70 border border-purple-500/30 text-purple-300">VERIFIED</span>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-black text-white font-rajdhani">50,000+</div>
              <div className="text-xs text-gray-400 font-medium mt-0.5">Profiles Handed Over</div>
              <p className="text-[11px] text-gray-500 mt-1">Zero unfulfilled transfers across all verified inventory.</p>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[#0c0a1a] border border-white/10 flex flex-col justify-between shadow-lg">
            <div className="flex items-center justify-between text-amber-400 mb-3">
              <Award className="w-6 h-6" />
              <span className="text-[10px] font-mono tracking-widest px-2 py-0.5 rounded bg-amber-950/70 border border-amber-500/30 text-amber-300">VOUCHES</span>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-black text-white font-rajdhani">10,000+</div>
              <div className="text-xs text-gray-400 font-medium mt-0.5">Public Reviews</div>
              <p className="text-[11px] text-gray-500 mt-1">Documented community vouches on WhatsApp and Discord.</p>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[#0c0a1a] border border-white/10 flex flex-col justify-between shadow-lg">
            <div className="flex items-center justify-between text-emerald-400 mb-3">
              <Users className="w-6 h-6" />
              <span className="text-[10px] font-mono tracking-widest px-2 py-0.5 rounded bg-emerald-950/70 border border-emerald-500/30 text-emerald-300">COMMUNITY</span>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-black text-white font-rajdhani">Lakhs</div>
              <div className="text-xs text-gray-400 font-medium mt-0.5">Active Customers</div>
              <p className="text-[11px] text-gray-500 mt-1">Players and competitive teams across all Indian regions.</p>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[#0c0a1a] border border-white/10 flex flex-col justify-between shadow-lg">
            <div className="flex items-center justify-between text-cyan-400 mb-3">
              <Clock className="w-6 h-6" />
              <span className="text-[10px] font-mono tracking-widest px-2 py-0.5 rounded bg-cyan-950/70 border border-cyan-500/30 text-cyan-300">ESTABLISHED</span>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-black text-white font-rajdhani">Since 2020</div>
              <div className="text-xs text-gray-400 font-medium mt-0.5">Continuous Service</div>
              <p className="text-[11px] text-gray-500 mt-1">Over 5 years of trusted digital gaming infrastructure.</p>
            </div>
          </div>
        </div>
      </section>

      {/* The VIB Story & Mission */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-12">
        <div className="p-8 sm:p-10 rounded-2xl bg-[#0a0816] border border-white/10 space-y-6 shadow-xl">
          <div className="space-y-2">
            <div className="text-[11px] font-mono tracking-widest uppercase text-fuchsia-400 font-semibold">
              Our Journey &amp; Core Purpose
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white font-rajdhani uppercase">
              Why VIB Was Founded
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 text-sm text-gray-300 leading-relaxed font-sans">
            <div className="space-y-4">
              <p>
                In 2020, the Indian esports ecosystem experienced massive growth, yet players faced severe issues:
                unregulated social media trades, rampant account recovery scams, fraudulent gift-card vendors, and zero
                legal recourse when transactions went wrong.
              </p>
              <p>
                VIB was established to eliminate this uncertainty. We introduced structured verification workflows,
                verified full-access credential handovers, and clear escrow rules to protect both buyers and sellers
                from financial loss.
              </p>
            </div>

            <div className="space-y-4">
              <p>
                Today, VIB operates as an independent, tax-paying Indian digital enterprise. We believe every gamer
                deserves safe access to competitive assets, fair market pricing on Valorant Points, professional coaching
                from verified Radiant analysts, and reliable liquid cash offers for their accounts.
              </p>
              <p>
                Every transaction on VIB is backed by real human verification, automated audit logging, and our
                dedicated dispute resolution team based out of Guwahati, Assam.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Four Core Trust Pillars (VIB 2.0 Blueprint) */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-12 space-y-6">
        <div className="space-y-1">
          <div className="text-[11px] font-mono tracking-widest uppercase text-purple-400 font-semibold">
            Institutional Standards
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-white font-rajdhani uppercase">
            The Four Pillars of VIB Platform Integrity
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="p-6 rounded-2xl bg-[#0c091a] border border-purple-500/20 hover:border-purple-500/40 transition-colors shadow-lg space-y-3">
            <div className="w-12 h-12 rounded-xl bg-purple-950/70 border border-purple-500/30 flex items-center justify-center text-purple-300">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white font-rajdhani uppercase">
              1. Secure &amp; Structured Process
            </h3>
            <p className="text-xs sm:text-sm text-gray-400 leading-relaxed">
              Every verified profile includes Full Email Access (FA) with clean credentials. Guaranteed inventory
              undergoes thorough ownership verification, and all P2P marketplace exchanges are safeguarded through our
              institutional escrow protocol with zero tolerance for recoveries.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-[#0c091a] border border-emerald-500/20 hover:border-emerald-500/40 transition-colors shadow-lg space-y-3">
            <div className="w-12 h-12 rounded-xl bg-emerald-950/70 border border-emerald-500/30 flex items-center justify-center text-emerald-300">
              <Headphones className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white font-rajdhani uppercase">
              2. Dedicated Customer Support
            </h3>
            <p className="text-xs sm:text-sm text-gray-400 leading-relaxed">
              Real human specialists, not automated dead-ends. Our team provides active order assistance 7 days a week
              across WhatsApp, Telegram, and our central support ticketing system with quick resolution turnarounds.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-[#0c091a] border border-cyan-500/20 hover:border-cyan-500/40 transition-colors shadow-lg space-y-3">
            <div className="w-12 h-12 rounded-xl bg-cyan-950/70 border border-cyan-500/30 flex items-center justify-center text-cyan-300">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white font-rajdhani uppercase">
              3. Reliable Service Workflows
            </h3>
            <p className="text-xs sm:text-sm text-gray-400 leading-relaxed">
              Transparent digital receipts, manual and UPI verification pipelines, live milestone order tracking,
              and strict adherence to our documented terms. We keep you informed at every phase from payment to delivery.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-[#0c091a] border border-amber-500/20 hover:border-amber-500/40 transition-colors shadow-lg space-y-3">
            <div className="w-12 h-12 rounded-xl bg-amber-950/70 border border-amber-500/30 flex items-center justify-center text-amber-300">
              <Sparkles className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white font-rajdhani uppercase">
              4. Multiple Services Under One Platform
            </h3>
            <p className="text-xs sm:text-sm text-gray-400 leading-relaxed">
              No need to navigate dozens of unverified Discord servers. Profiles, VP top-ups, rank boosts, coaching,
              skin rentals, trade exchanges, auctions, and emergency cashout options are managed seamlessly under one roof.
            </p>
          </div>
        </div>
      </section>

      {/* Corporate Compliance & Legal Details */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-12">
        <div className="p-6 sm:p-8 rounded-2xl bg-[#0c091a] border border-white/10 space-y-6 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
            <div>
              <div className="text-[11px] font-mono tracking-widest uppercase text-cyan-400 font-semibold">
                Corporate Governance
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-white font-rajdhani uppercase">
                Legal Standing &amp; Regulatory Compliance
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-emerald-950/80 border border-emerald-500/30 text-[11px] font-mono text-emerald-300 font-semibold">
                Tax-Compliant Business
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs text-gray-300">
            <div className="p-4 rounded-xl bg-[#080612] border border-white/5 space-y-2">
              <div className="flex items-center gap-2 text-white font-bold text-sm">
                <Building2 className="w-4 h-4 text-purple-400" />
                <span>Jurisdiction &amp; Place of Seat</span>
              </div>
              <p className="text-gray-400 leading-relaxed">
                All agreements, terms of service, dispute resolutions, and legal notices are subject to the exclusive
                jurisdiction of the competent courts located in <strong className="text-gray-200">Guwahati, Assam, India</strong>.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#080612] border border-white/5 space-y-2">
              <div className="flex items-center gap-2 text-white font-bold text-sm">
                <FileText className="w-4 h-4 text-cyan-400" />
                <span>Data Protection (DPDPA 2023)</span>
              </div>
              <p className="text-gray-400 leading-relaxed">
                We strictly adhere to India&apos;s Digital Personal Data Protection Act. Customer KYC records and contact
                data are encrypted, strictly confidential, and never sold to third-party marketing brokers.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#080612] border border-white/5 space-y-2">
              <div className="flex items-center gap-2 text-white font-bold text-sm">
                <Scale className="w-4 h-4 text-amber-400" />
                <span>Independent Digital Provider</span>
              </div>
              <p className="text-gray-400 leading-relaxed">
                VIB is an independent platform. We are not affiliated with, endorsed by, or partnered with Riot Games
                or Valve. All game trademarks and intellectual assets belong to their respective copyright holders.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2 text-xs">
            <button
              type="button"
              onClick={() => onNavigate('legal', 'terms-of-service')}
              className="text-purple-400 hover:text-purple-300 underline underline-offset-4 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-purple-500 rounded px-1"
            >
              Terms of Service
            </button>
            <span className="text-gray-600">•</span>
            <button
              type="button"
              onClick={() => onNavigate('legal', 'privacy-policy')}
              className="text-purple-400 hover:text-purple-300 underline underline-offset-4 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-purple-500 rounded px-1"
            >
              Privacy Policy (DPDPA)
            </button>
            <span className="text-gray-600">•</span>
            <button
              type="button"
              onClick={() => onNavigate('legal', 'refund-policy')}
              className="text-purple-400 hover:text-purple-300 underline underline-offset-4 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-purple-500 rounded px-1"
            >
              Refund Policy
            </button>
            <span className="text-gray-600">•</span>
            <button
              type="button"
              onClick={() => onNavigate('legal', 'grievance-redressal')}
              className="text-purple-400 hover:text-purple-300 underline underline-offset-4 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-purple-500 rounded px-1"
            >
              Grievance Officer Contact
            </button>
          </div>
        </div>
      </section>

      {/* CSR & Community Responsibility */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-12">
        <div className="p-8 sm:p-10 rounded-2xl bg-gradient-to-r from-[#170a2c] via-[#110822] to-[#0a0618] border border-fuchsia-500/25 space-y-4 shadow-xl">
          <div className="flex items-center gap-2 text-[11px] font-mono tracking-widest uppercase text-fuchsia-400 font-semibold">
            <HeartHandshake className="w-4 h-4" />
            <span>CSR &amp; Social Initiatives</span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-black text-white font-rajdhani uppercase">
            Giving Back to the Community
          </h2>

          <p className="text-sm text-gray-300 leading-relaxed font-sans max-w-3xl">
            At VIB, our responsibility extends beyond digital commercial transactions. We actively allocate resources toward
            grassroots esports talent development, prize support for local tournaments, and community welfare charity
            initiatives.
          </p>

          <p className="text-xs text-gray-400 leading-relaxed font-sans max-w-3xl">
            You can verify our public community initiatives, giveaway announcements, and social impact updates on our
            verified Instagram handle <strong className="text-fuchsia-300">@vibdigitalservices</strong>.
          </p>

          <div className="pt-2">
            <a
              href="https://www.instagram.com/vibdigitalservices/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-fuchsia-950/60 hover:bg-fuchsia-900/80 border border-fuchsia-500/40 text-fuchsia-200 text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-400"
            >
              <span>View CSR Updates on Instagram</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </section>

      {/* Official Communication & Network Channels */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-12 space-y-6">
        <div className="space-y-1">
          <div className="text-[11px] font-mono tracking-widest uppercase text-emerald-400 font-semibold">
            Verified Links
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-white font-rajdhani uppercase">
            Official VIB Network Channels
          </h2>
          <p className="text-xs text-gray-400">
            Beware of impersonators. Always verify that you are communicating exclusively through our verified channels below.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <a
            href="https://whatsapp.com/channel/0029Vb8HSmoAYlUS1Wf3rL1U"
            target="_blank"
            rel="noreferrer"
            className="p-5 rounded-2xl bg-[#0c091a] border border-emerald-500/25 hover:border-emerald-400/50 transition-all flex items-start gap-4 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-950/70 border border-emerald-500/30 flex items-center justify-center text-emerald-400 flex-shrink-0 group-hover:scale-105 transition-transform">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div className="space-y-1 min-w-0">
              <div className="text-sm font-bold text-white group-hover:text-emerald-300 transition-colors flex items-center gap-1.5">
                <span>VIB Official WhatsApp Channel</span>
                <ExternalLink className="w-3.5 h-3.5 text-gray-500" />
              </div>
              <p className="text-xs text-gray-400 leading-tight">
                Announcements, platform updates, discount drops, and restock alerts.
              </p>
            </div>
          </a>

          <a
            href="https://whatsapp.com/channel/0029VbDwTFOD8SDuBcjinU46"
            target="_blank"
            rel="noreferrer"
            className="p-5 rounded-2xl bg-[#0c091a] border border-amber-500/25 hover:border-amber-400/50 transition-all flex items-start gap-4 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-950/70 border border-amber-500/30 flex items-center justify-center text-amber-400 flex-shrink-0 group-hover:scale-105 transition-transform">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="space-y-1 min-w-0">
              <div className="text-sm font-bold text-white group-hover:text-amber-300 transition-colors flex items-center gap-1.5">
                <span>VIB Offer Zone Channel</span>
                <ExternalLink className="w-3.5 h-3.5 text-gray-500" />
              </div>
              <p className="text-xs text-gray-400 leading-tight">
                Exclusive flash deals, discounted bundles, and limited promo codes.
              </p>
            </div>
          </a>

          <a
            href="https://t.me/vibofficialnetwork"
            target="_blank"
            rel="noreferrer"
            className="p-5 rounded-2xl bg-[#0c091a] border border-blue-500/25 hover:border-blue-400/50 transition-all flex items-start gap-4 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-950/70 border border-blue-500/30 flex items-center justify-center text-blue-400 flex-shrink-0 group-hover:scale-105 transition-transform">
              <Send className="w-5 h-5" />
            </div>
            <div className="space-y-1 min-w-0">
              <div className="text-sm font-bold text-white group-hover:text-blue-300 transition-colors flex items-center gap-1.5">
                <span>Official Telegram Network</span>
                <ExternalLink className="w-3.5 h-3.5 text-gray-500" />
              </div>
              <p className="text-xs text-gray-400 leading-tight">
                Direct broadcasts, secret codes, and high-tier account inventory alerts.
              </p>
            </div>
          </a>

          <a
            href="https://www.instagram.com/vibdigitalservices/"
            target="_blank"
            rel="noreferrer"
            className="p-5 rounded-2xl bg-[#0c091a] border border-fuchsia-500/25 hover:border-fuchsia-400/50 transition-all flex items-start gap-4 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-400"
          >
            <div className="w-10 h-10 rounded-xl bg-fuchsia-950/70 border border-fuchsia-500/30 flex items-center justify-center text-fuchsia-400 flex-shrink-0 group-hover:scale-105 transition-transform">
              <Globe className="w-5 h-5" />
            </div>
            <div className="space-y-1 min-w-0">
              <div className="text-sm font-bold text-white group-hover:text-fuchsia-300 transition-colors flex items-center gap-1.5">
                <span>Instagram @vibdigitalservices</span>
                <ExternalLink className="w-3.5 h-3.5 text-gray-500" />
              </div>
              <p className="text-xs text-gray-400 leading-tight">
                Community vouches, live gameplay clips, giveaways, and CSR highlights.
              </p>
            </div>
          </a>

          <a
            href="https://wa.me/918099641606"
            target="_blank"
            rel="noreferrer"
            className="p-5 rounded-2xl bg-[#0c091a] border border-emerald-500/25 hover:border-emerald-400/50 transition-all flex items-start gap-4 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-950/70 border border-emerald-500/30 flex items-center justify-center text-emerald-400 flex-shrink-0 group-hover:scale-105 transition-transform">
              <PhoneCall className="w-5 h-5" />
            </div>
            <div className="space-y-1 min-w-0">
              <div className="text-sm font-bold text-white group-hover:text-emerald-300 transition-colors flex items-center gap-1.5">
                <span>WhatsApp Live Desk</span>
                <ExternalLink className="w-3.5 h-3.5 text-gray-500" />
              </div>
              <p className="text-xs text-gray-400 leading-tight">
                +91 8099641606 &amp; +91 9181801766 (Primary verified business numbers).
              </p>
            </div>
          </a>

          <a
            href="mailto:teamvibofficial@gmail.com"
            className="p-5 rounded-2xl bg-[#0c091a] border border-purple-500/25 hover:border-purple-400/50 transition-all flex items-start gap-4 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
          >
            <div className="w-10 h-10 rounded-xl bg-purple-950/70 border border-purple-500/30 flex items-center justify-center text-purple-400 flex-shrink-0 group-hover:scale-105 transition-transform">
              <Mail className="w-5 h-5" />
            </div>
            <div className="space-y-1 min-w-0">
              <div className="text-sm font-bold text-white group-hover:text-purple-300 transition-colors flex items-center gap-1.5">
                <span>Official Email Inquiries</span>
                <ExternalLink className="w-3.5 h-3.5 text-gray-500" />
              </div>
              <p className="text-xs text-gray-400 leading-tight">
                teamvibofficial@gmail.com (Corporate, legal &amp; grievance communication).
              </p>
            </div>
          </a>
        </div>
      </section>

      {/* Direct Call to Action Footer Section */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-14">
        <div className="p-8 sm:p-12 rounded-2xl bg-gradient-to-r from-purple-950/50 via-zinc-900 to-[#0c0a18] border border-purple-500/30 text-center space-y-5 shadow-2xl">
          <h2 className="text-2xl sm:text-3xl font-black text-white font-rajdhani uppercase">
            Ready to Experience the VIB Standard?
          </h2>
          <p className="text-sm text-gray-300 max-w-xl mx-auto leading-relaxed">
            Whether you are looking to acquire a verified Valorant account, recharge VP safely, or cash out an
            existing profile, VIB ensures 100% security at every step.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('profiles')}
              className="px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold font-rajdhani uppercase text-sm tracking-wider shadow-[0_0_15px_rgba(168,85,247,0.4)] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
            >
              Explore Profiles
            </button>

            <button
              type="button"
              onClick={() => onNavigate('vp')}
              className="px-6 py-3 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] text-white font-bold font-rajdhani uppercase text-sm tracking-wider border border-white/20 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
            >
              Get Valorant Points
            </button>

            <button
              type="button"
              onClick={() => onNavigate('support')}
              className="px-6 py-3 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 font-bold font-rajdhani uppercase text-sm tracking-wider border border-emerald-500/40 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              Raise a Support Ticket
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
