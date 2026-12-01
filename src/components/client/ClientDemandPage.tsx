import React, { useState } from 'react';
import {
  Search,
  Zap,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Sparkles,
  ArrowRight,
  UploadCloud,
  ExternalLink,
  MessageSquare,
  QrCode
} from 'lucide-react';
import { Currency } from '../../types';
import { ClientPage } from './Header';

interface ClientDemandPageProps {
  currency: Currency;
  onNavigate: (page: ClientPage, sectionId?: string) => void;
}

const ADVANCE_TIERS = [
  { amount: 200, label: '₹200 Token', desc: 'Standard Priority Search' },
  { amount: 500, label: '₹500 Advance', desc: 'High Priority (24-48 hrs)' },
  { amount: 1000, label: '₹1,000 Advance', desc: 'VIP Dedicated Scout' },
  { amount: 2000, label: '₹2,000 Advance', desc: 'Ultra Rare Collector Search' },
];

const RANKS = [
  'Any Rank',
  'Iron / Bronze',
  'Silver / Gold',
  'Platinum',
  'Diamond',
  'Ascendant',
  'Immortal 1-2',
  'Immortal 3',
  'Radiant'
];

export const ClientDemandPage: React.FC<ClientDemandPageProps> = ({ onNavigate }) => {
  const [name, setName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [targetRank, setTargetRank] = useState('Any Rank');
  const [desiredSkins, setDesiredSkins] = useState('');
  const [budget, setBudget] = useState('');
  const [tier, setTier] = useState<'standard' | 'priority'>('standard');
  const [advanceAmount, setAdvanceAmount] = useState<number>(500);
  const [paymentRef, setPaymentRef] = useState('');
  const [screenshotUrl, setScreenshotUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !whatsapp.trim()) return;

    try {
      setSubmitting(true);
      const res = await fetch('/api/demands', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contact_name: name.trim(),
          contact_whatsapp: whatsapp.trim(),
          contact_email: email.trim(),
          target_rank: targetRank,
          desired_skins: desiredSkins.trim(),
          budget_inr: Number(budget) || 0,
          tier,
          advance_amount_paid: tier === 'priority' ? advanceAmount : 0,
          payment_reference: paymentRef.trim(),
          screenshot_url: screenshotUrl || null
        })
      });

      if (res.ok) {
        setSubmitted(true);
      }
    } catch (err) {
      console.error('Submit demand error:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const getWhatsAppMessageUrl = () => {
    const text = encodeURIComponent(
      `Hi VIB! I just submitted a Custom Digital Profile Request on your website.\n\n` +
      `*Name:* ${name}\n` +
      `*Target Rank:* ${targetRank}\n` +
      `*Desired Skins:* ${desiredSkins}\n` +
      `*Budget:* ₹${budget}\n` +
      `*Tier:* ${tier.toUpperCase()}` +
      (tier === 'priority' ? `\n*Advance:* ₹${advanceAmount} (Ref: ${paymentRef})` : '')
    );
    return `https://wa.me/918099641606?text=${text}`;
  };

  return (
    <div className="min-h-screen bg-[#070510] text-white pt-24 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Hero Section */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-300 text-xs font-semibold tracking-wider uppercase mb-4">
            <Sparkles className="w-4 h-4 text-purple-400" />
            BESPOKE PROFILE SOURCING
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight mb-4">
            CAN'T FIND THE PROFILE YOU WANT?
          </h1>
          <p className="text-zinc-400 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
            Specify your exact dream inventory, skins, knives, and competitive rank. Our private scouts source guaranteed accounts directly from our verified partner network across India and AP.
          </p>
        </div>

        {submitted ? (
          <div className="p-8 sm:p-12 rounded-3xl bg-zinc-900/80 border border-purple-500/30 text-center shadow-2xl">
            <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mx-auto mb-4 text-emerald-400">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-black text-white mb-2">Request Successfully Received!</h2>
            <p className="text-sm text-zinc-400 max-w-md mx-auto leading-relaxed mb-6">
              Our scouting team has logged your inventory criteria. Click below to verify your WhatsApp connection with our executive (+91 8099641606) for instant live match notifications.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <a
                href={getWhatsAppMessageUrl()}
                target="_blank"
                rel="noreferrer"
                className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm flex items-center gap-2 shadow-lg shadow-emerald-900/40 transition-all"
              >
                <span>Confirm on WhatsApp</span>
                <ExternalLink className="w-4 h-4" />
              </a>
              <button
                onClick={() => setSubmitted(false)}
                className="px-6 py-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-sm font-semibold transition-all"
              >
                Submit Another Request
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 sm:p-10 rounded-3xl bg-zinc-900/90 border border-zinc-800 shadow-2xl space-y-8">
            {/* Tier Selector */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-3">
                Select Service Priority Tier
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setTier('standard')}
                  className={`p-5 rounded-2xl border text-left transition-all ${
                    tier === 'standard'
                      ? 'bg-purple-600/10 border-purple-500 ring-2 ring-purple-500/40'
                      : 'bg-zinc-950/60 border-zinc-800 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-bold text-white">Standard Scout</span>
                    <span className="text-xs font-bold text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded">FREE</span>
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Added to general sourcing queue. Turnaround time: 3 to 7 business days as profiles enter inventory.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setTier('priority')}
                  className={`p-5 rounded-2xl border text-left transition-all ${
                    tier === 'priority'
                      ? 'bg-pink-600/10 border-pink-500 ring-2 ring-pink-500/40'
                      : 'bg-zinc-950/60 border-zinc-800 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-bold text-white flex items-center gap-1.5">
                      <Zap className="w-4 h-4 text-pink-400" />
                      Priority VIP Scout
                    </span>
                    <span className="text-xs font-bold text-pink-400 bg-pink-500/10 px-2 py-0.5 rounded">FAST-TRACK</span>
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Dedicated agent scouting 24/7. Turnaround: 24 to 48 hours. Advance is 100% adjustable to final price.
                  </p>
                </button>
              </div>
            </div>

            {/* Profile Requirements */}
            <div className="space-y-4 pt-4 border-t border-zinc-800">
              <h3 className="text-sm font-bold uppercase tracking-wider text-purple-400">
                1. Inventory & Account Specifications
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-400 mb-1">
                    Target Competitive Rank
                  </label>
                  <select
                    value={targetRank}
                    onChange={(e) => setTargetRank(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-white text-sm focus:outline-none focus:border-purple-500"
                  >
                    {RANKS.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-400 mb-1">
                    Budget Cap (INR ₹)
                  </label>
                  <input
                    type="number"
                    required
                    placeholder="e.g. 15000"
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-white text-sm focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-400 mb-1">
                  Desired Skins, Knives, or Bundles *
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="e.g. Kuronami Vandal + Reaver Karambit + Champions 2024 Vandal + Prime 2.0 Phantom. Must have full email access."
                  value={desiredSkins}
                  onChange={(e) => setDesiredSkins(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-white text-sm focus:outline-none focus:border-purple-500"
                />
              </div>
            </div>

            {/* Contact Details */}
            <div className="space-y-4 pt-4 border-t border-zinc-800">
              <h3 className="text-sm font-bold uppercase tracking-wider text-purple-400">
                2. Contact Details for Match Notification
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-400 mb-1">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Aman Sharma"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-white text-sm focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-400 mb-1">
                    WhatsApp Number (+91) *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="e.g. 9876543210"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-white text-sm focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-400 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    placeholder="e.g. aman@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-white text-sm focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>
            </div>

            {/* Priority Advance Section */}
            {tier === 'priority' && (
              <div className="p-6 rounded-2xl bg-zinc-950 border border-pink-500/30 space-y-4">
                <div className="flex items-center gap-2 text-pink-400 text-xs font-bold uppercase tracking-wider">
                  <Zap className="w-4 h-4" />
                  Select Priority Advance Tier (100% Adjustable)
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {ADVANCE_TIERS.map((adv) => (
                    <button
                      key={adv.amount}
                      type="button"
                      onClick={() => setAdvanceAmount(adv.amount)}
                      className={`p-3 rounded-xl border text-center transition-all ${
                        advanceAmount === adv.amount
                          ? 'bg-pink-600/20 border-pink-500 text-white'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                      }`}
                    >
                      <div className="font-bold text-sm text-white">{adv.label}</div>
                      <div className="text-[10px] text-zinc-400 mt-0.5">{adv.desc}</div>
                    </button>
                  ))}
                </div>

                <div className="p-4 rounded-xl bg-zinc-900 border border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div>
                    <span className="text-xs text-zinc-400">Pay via Official VIB UPI:</span>
                    <div className="text-sm font-mono font-bold text-purple-400 mt-0.5">8099641606@ybl</div>
                    <span className="text-[11px] text-zinc-500">Scan QR or transfer via GooglePay / PhonePe / Paytm</span>
                  </div>
                  <div className="w-full sm:w-auto">
                    <input
                      type="text"
                      placeholder="Enter 12-Digit UPI UTR / Ref"
                      value={paymentRef}
                      onChange={(e) => setPaymentRef(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-purple-500"
                    />
                  </div>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-purple-600 via-pink-600 to-amber-500 hover:from-purple-500 hover:to-amber-400 text-white font-black text-sm uppercase tracking-wider shadow-xl shadow-purple-900/40 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <Search className="w-4 h-4" />
              {submitting ? 'Submitting Request...' : 'Submit Profile Scouting Request'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
