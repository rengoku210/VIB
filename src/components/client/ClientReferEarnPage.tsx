import React, { useState } from 'react';
import {
  Coins,
  TrendingUp,
  Share2,
  Users,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  ExternalLink,
  Copy,
  Check
} from 'lucide-react';
import { Currency } from '../../types';
import { ClientPage } from './Header';

interface ClientReferEarnPageProps {
  currency: Currency;
  onNavigate: (page: ClientPage, sectionId?: string) => void;
}

export const ClientReferEarnPage: React.FC<ClientReferEarnPageProps> = ({ onNavigate }) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [upi, setUpi] = useState('');
  const [role, setRole] = useState<'affiliate' | 'reseller'>('affiliate');
  const [generatedCode, setGeneratedCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);

  // Earnings calculator
  const [calcSales, setCalcSales] = useState<number>(30000);
  const earnedCommission = Math.round(calcSales * 0.05);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;

    try {
      setLoading(true);
      const res = await fetch('/api/referrals/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          referrer_name: name.trim(),
          referrer_phone: phone.trim(),
          referrer_upi: upi.trim(),
          role_type: role
        })
      });

      if (res.ok) {
        const data = await res.json();
        setGeneratedCode(data.referral_code);
      }
    } catch (err) {
      console.error('Referral register error:', err);
    } finally {
      setLoading(false);
    }
  };

  const copyCode = () => {
    if (!generatedCode) return;
    navigator.clipboard.writeText(generatedCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#070510] text-white pt-24 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        {/* Hero Banner */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold tracking-wider uppercase mb-4">
            <Coins className="w-4 h-4 text-emerald-400" />
            VIB PARTNER PROGRAM • 5% LIFETIME REVENUE SHARE
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight mb-4">
            REFER & EARN WITH VIB
          </h1>
          <p className="text-zinc-400 text-sm sm:text-base leading-relaxed">
            Monetize your gaming circle, discord community, or esports network. Earn 5% flat commission on every profile purchase or VP top-up. Paid directly to your UPI within 24 hours.
          </p>
        </div>

        {/* 3 Step Process Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <div className="p-6 rounded-2xl bg-zinc-900/60 border border-zinc-800 flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center font-black mb-4">
                01
              </div>
              <h3 className="text-base font-bold text-white mb-2">Get Your Unique Code</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Register below in 10 seconds. We generate your personalized VIB tracking code and referral link.
              </p>
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-zinc-900/60 border border-zinc-800 flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-pink-500/10 text-pink-400 flex items-center justify-center font-black mb-4">
                02
              </div>
              <h3 className="text-base font-bold text-white mb-2">Share With Friends</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Share your code in Discord servers, WhatsApp groups, or YouTube streams. Buyers get dedicated support.
              </p>
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-zinc-900/60 border border-zinc-800 flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-black mb-4">
                03
              </div>
              <h3 className="text-base font-bold text-white mb-2">Instant UPI Payouts</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Receive 5% cash directly to your GPay / PhonePe / Paytm account once the buyer verifies order delivery.
              </p>
            </div>
          </div>
        </div>

        {/* Calculator & Registration Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          {/* Registration Box */}
          <div className="p-6 sm:p-8 rounded-3xl bg-zinc-900/90 border border-zinc-800 shadow-2xl">
            <h2 className="text-xl font-black text-white mb-1">Generate Partner Code</h2>
            <p className="text-xs text-zinc-400 mb-6">Free activation. No minimum followers required.</p>

            {generatedCode ? (
              <div className="p-6 rounded-2xl bg-purple-950/40 border border-purple-500/40 text-center space-y-4">
                <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
                <h3 className="text-lg font-bold text-white">Your Partner Code is Ready!</h3>
                <div className="flex items-center justify-between p-3 rounded-xl bg-zinc-900 border border-purple-500/30">
                  <span className="font-mono text-base font-bold text-purple-300">{generatedCode}</span>
                  <button
                    onClick={copyCode}
                    className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold flex items-center gap-1.5 transition-all"
                  >
                    {copied ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
                    <span>{copied ? 'Copied' : 'Copy Code'}</span>
                  </button>
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Have your referrals enter this code during checkout or message it directly to WhatsApp support.
                </p>
              </div>
            ) : (
              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-400 mb-1">Your Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rahul Sharma"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-white text-sm focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-400 mb-1">WhatsApp Mobile (+91) *</label>
                  <input
                    type="tel"
                    required
                    placeholder="e.g. 9876543210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-white text-sm focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-400 mb-1">UPI ID (For Payouts) *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. rahul@okaxis / 9876543210@paytm"
                    value={upi}
                    onChange={(e) => setUpi(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-white text-sm focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-400 mb-1">Program Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as any)}
                    className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-white text-sm focus:outline-none focus:border-purple-500"
                  >
                    <option value="affiliate">Individual Affiliate / Streamer</option>
                    <option value="reseller">B2B Reseller / Dropshipper</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-bold text-sm shadow-lg shadow-purple-900/40 transition-all flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-4 h-4" />
                  {loading ? 'Activating...' : 'Activate Partner Account'}
                </button>
              </form>
            )}
          </div>

          {/* Interactive Calculator Box */}
          <div className="space-y-6">
            <div className="p-6 sm:p-8 rounded-3xl bg-zinc-900/60 border border-zinc-800">
              <h3 className="text-base font-bold text-white mb-2 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-emerald-400" />
                Live Earnings Calculator
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed mb-6">
                Slide to estimate how much you earn every month from referral sales.
              </p>

              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <span className="text-zinc-400">Total Monthly Referral Sales:</span>
                    <span className="text-white">₹{calcSales.toLocaleString('en-IN')}</span>
                  </div>
                  <input
                    type="range"
                    min="5000"
                    max="200000"
                    step="5000"
                    value={calcSales}
                    onChange={(e) => setCalcSales(Number(e.target.value))}
                    className="w-full accent-purple-500 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-zinc-500 mt-1">
                    <span>₹5,000</span>
                    <span>₹1,00,000</span>
                    <span>₹2,00,000+</span>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-zinc-950 border border-emerald-500/20 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-zinc-400">Your 5% Direct Profit:</span>
                    <div className="text-2xl font-black text-emerald-400">
                      ₹{earnedCommission.toLocaleString('en-IN')}
                    </div>
                  </div>
                  <span className="text-xs text-zinc-500">Credited to UPI</span>
                </div>
              </div>
            </div>

            {/* Reseller VIP Contact Card */}
            <div className="p-6 rounded-2xl bg-purple-950/30 border border-purple-500/20 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h4 className="text-sm font-bold text-white mb-1">Looking for Bulk Wholesale?</h4>
                <p className="text-xs text-zinc-400">
                  Resellers & Dropshippers get exclusive discount pricing and API access.
                </p>
              </div>
              <a
                href="https://wa.me/919181801766?text=Hi%20VIB%2C%20I%20am%20interested%20in%20becoming%20a%20wholesale%20reseller%20%2F%20dropshipper."
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs whitespace-nowrap flex items-center gap-1.5 transition-all shrink-0"
              >
                <span>WhatsApp Reseller Desk</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
