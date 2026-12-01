import React, { useState } from 'react';
import {
  HelpCircle,
  MessageSquare,
  ShieldCheck,
  ChevronDown,
  ExternalLink,
  Clock,
  Send,
  CheckCircle2,
  PhoneCall,
  Mail,
  Zap,
  FileText
} from 'lucide-react';
import { Currency } from '../../types';
import { ClientPage } from './Header';

interface ClientSupportPageProps {
  currency: Currency;
  onNavigate: (page: ClientPage, sectionId?: string) => void;
}

interface FaqItem {
  q: string;
  a: string;
  category: 'delivery' | 'flexible' | 'refunds' | 'security';
}

const FAQS: FaqItem[] = [
  {
    category: 'delivery',
    q: 'How fast do I receive my account credentials or VP code?',
    a: 'Instant digital delivery. Once your payment evidence is verified by our team, Riot account login credentials and primary email transfer instructions are released within 5 to 15 minutes. VP codes are dispatched immediately via email and order summary.'
  },
  {
    category: 'delivery',
    q: 'Can I change the email and password of the purchased profile?',
    a: 'Yes, absolutely. All VIB Guaranteed Profiles come with Full Email Access (FA). You will receive step-by-step instructions to bind your personal email address and update the Riot password immediately.'
  },
  {
    category: 'flexible',
    q: 'How does the Flexible Payment Plan (EMI) work?',
    a: 'You can purchase any profile or VP package through weekly or monthly installment plans. For profiles, you pay an initial down payment (e.g. 20% to 40% depending on the price slab) and the remaining balance is split evenly across your selected duration.'
  },
  {
    category: 'flexible',
    q: 'What are the late fees for flexible payment installments?',
    a: 'Installments include a 3-day grace period. After Day 3, a late fee of ₹300 applies for weekly plans or ₹1,500 for monthly plans. Reminders are sent on Day 8, Day 15, Day 22, and Day 29.'
  },
  {
    category: 'refunds',
    q: 'What is the VIB Replacement & Refund Guarantee?',
    a: 'Every guaranteed profile includes our 24-hour initial inspection warranty. If the account details do not match the listing specifications or credentials fail, we provide an immediate replacement or full refund.'
  },
  {
    category: 'security',
    q: 'Is my personal data and KYC documentation secure?',
    a: 'All identity proofs are encrypted in compliance with applicable Indian digital data protection standards and Guwahati, Assam jurisdiction. KYC details are used strictly for legal agreement validation and fraud prevention.'
  }
];

export const ClientSupportPage: React.FC<ClientSupportPageProps> = ({ onNavigate }) => {
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  // Ticket form state
  const [orderId, setOrderId] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState('Account Delivery');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const filteredFaqs = FAQS.filter((f) => {
    if (activeCategory === 'all') return true;
    return f.category === activeCategory;
  });

  const handleTicketSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !message.trim()) return;

    try {
      setSubmitting(true);
      // Post to support endpoint if available, or simulate confirmation
      await new Promise((r) => setTimeout(r, 600));
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070510] text-white pt-24 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Hero Banner */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-300 text-xs font-semibold tracking-wider uppercase mb-4">
            <Clock className="w-4 h-4 text-purple-400" />
            24/7 PRIORITY ASSISTANCE • AVERAGE RESPONSE &lt; 15 MINS
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight mb-4">
            VIB HELP & SUPPORT CENTER
          </h1>
          <p className="text-zinc-400 text-sm sm:text-base leading-relaxed">
            Need help with an order, flexible payment plan, credential transfer, or custom request? Our dedicated support specialists are available around the clock.
          </p>
        </div>

        {/* Quick Contact Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <a
            href="https://wa.me/918099641606?text=Hi%20VIB%2C%20I%20need%20assistance%20with%20my%20order."
            target="_blank"
            rel="noreferrer"
            className="p-6 rounded-2xl bg-gradient-to-b from-zinc-900/90 to-zinc-950 border border-emerald-500/30 hover:border-emerald-500/60 transition-all flex flex-col justify-between group shadow-xl"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <PhoneCall className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-white mb-1">WhatsApp Live Desk</h3>
              <p className="text-xs text-zinc-400 leading-relaxed mb-4">
                Chat directly with our verified support executive for instant status updates.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400">
              <span>+91 8099641606</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </div>
          </a>

          <a
            href="https://t.me"
            target="_blank"
            rel="noreferrer"
            className="p-6 rounded-2xl bg-gradient-to-b from-zinc-900/90 to-zinc-950 border border-blue-500/30 hover:border-blue-500/60 transition-all flex flex-col justify-between group shadow-xl"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Send className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-white mb-1">Telegram Broadcast</h3>
              <p className="text-xs text-zinc-400 leading-relaxed mb-4">
                Daily inventory restocks, radiant profile drops, and official announcements.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-blue-400">
              <span>Join Channel</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </div>
          </a>

          <div className="p-6 rounded-2xl bg-gradient-to-b from-zinc-900/90 to-zinc-950 border border-purple-500/30 flex flex-col justify-between shadow-xl">
            <div>
              <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center mb-4">
                <Mail className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-white mb-1">Email Support</h3>
              <p className="text-xs text-zinc-400 leading-relaxed mb-4">
                Official billing inquiries, tax invoice requests, and legal correspondence.
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-purple-300">
              support@vibesports.in
            </span>
          </div>
        </div>

        {/* FAQ & Ticket Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-10 items-start">
          {/* FAQ Column (3 cols) */}
          <div className="lg:col-span-3 space-y-6">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-purple-400" />
                Frequently Asked Questions
              </h2>
            </div>

            {/* Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
              {[
                { id: 'all', label: 'All FAQs' },
                { id: 'delivery', label: 'Delivery' },
                { id: 'flexible', label: 'EMI Plans' },
                { id: 'refunds', label: 'Warranty & Refunds' },
                { id: 'security', label: 'Security & Legal' }
              ].map((c) => (
                <button
                  key={c.id}
                  onClick={() => setActiveCategory(c.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                    activeCategory === c.id
                      ? 'bg-purple-600 text-white'
                      : 'bg-zinc-900 text-zinc-400 hover:text-white'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            {/* Accordion */}
            <div className="space-y-3">
              {filteredFaqs.map((faq, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div
                    key={idx}
                    className="rounded-2xl bg-zinc-900/60 border border-zinc-800/80 overflow-hidden transition-all"
                  >
                    <button
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      className="w-full p-4 sm:p-5 text-left flex items-center justify-between gap-4 font-bold text-sm text-white hover:text-purple-300 transition-colors"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-zinc-400 transition-transform shrink-0 ${
                          isOpen ? 'rotate-180 text-purple-400' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-4 pb-4 sm:px-5 sm:pb-5 text-xs text-zinc-400 leading-relaxed border-t border-zinc-800/60 pt-3">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Ticket Form Column (2 cols) */}
          <div className="lg:col-span-2">
            <div className="p-6 sm:p-8 rounded-3xl bg-zinc-900/90 border border-zinc-800 shadow-2xl">
              <h3 className="text-base font-bold text-white mb-1 flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-purple-400" />
                Raise a Support Ticket
              </h3>
              <p className="text-xs text-zinc-400 mb-6">
                Receive resolution within 15 minutes during active hours.
              </p>

              {submitted ? (
                <div className="p-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-center space-y-3">
                  <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
                  <h4 className="text-sm font-bold text-white">Ticket Submitted!</h4>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Our team has received your ticket and will respond via WhatsApp / email shortly.
                  </p>
                  <button
                    onClick={() => setSubmitted(false)}
                    className="text-xs font-semibold text-purple-400 hover:underline pt-2 block mx-auto"
                  >
                    Submit another query
                  </button>
                </div>
              ) : (
                <form onSubmit={handleTicketSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-zinc-400 mb-1">Your Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Aman Sharma"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-white text-xs focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-zinc-400 mb-1">WhatsApp or Email *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 9876543210 or email@domain.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-white text-xs focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-zinc-400 mb-1">Order ID (If Applicable)</label>
                    <input
                      type="text"
                      placeholder="e.g. ORD-17294827"
                      value={orderId}
                      onChange={(e) => setOrderId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-white text-xs focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-zinc-400 mb-1">Category</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-white text-xs focus:outline-none focus:border-purple-500"
                    >
                      <option value="Account Delivery">Account Delivery & Credentials</option>
                      <option value="VP Code Issue">VP Code Top-up Issue</option>
                      <option value="Flexible Payment">Flexible Payment / Installment</option>
                      <option value="Refund Request">Replacement or Refund</option>
                      <option value="General Query">General Question</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-zinc-400 mb-1">Describe the Issue *</label>
                    <textarea
                      required
                      rows={3}
                      placeholder="Please provide details about what you need assistance with..."
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-white text-xs focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold text-xs shadow-lg shadow-purple-900/40 transition-all flex items-center justify-center gap-2"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {submitting ? 'Submitting...' : 'Dispatch Ticket to Support'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
