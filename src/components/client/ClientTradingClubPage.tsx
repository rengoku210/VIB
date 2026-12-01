import React, { useState, useEffect } from 'react';
import {
  Users,
  ShieldCheck,
  Zap,
  MessageSquare,
  ArrowLeftRight,
  Sparkles,
  Lock,
  Send,
  AlertCircle,
  CheckCircle2,
  ExternalLink
} from 'lucide-react';
import { Currency } from '../../types';
import { ClientPage } from './Header';

interface ClientTradingClubPageProps {
  currency: Currency;
  onNavigate: (page: ClientPage, sectionId?: string) => void;
}

interface ClubMessage {
  id: string;
  tag_name: string;
  display_name: string;
  content: string;
  image_url?: string;
  message_type: 'chat' | 'trade_offer' | 'escrow_request';
  trade_details_json?: string;
  created_at: string;
}

export const ClientTradingClubPage: React.FC<ClientTradingClubPageProps> = ({ onNavigate }) => {
  const [messages, setMessages] = useState<ClubMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<'all' | 'trade_offer' | 'escrow_request'>('all');

  // Input state
  const [myTag, setMyTag] = useState('');
  const [content, setContent] = useState('');
  const [msgType, setMsgType] = useState<'chat' | 'trade_offer' | 'escrow_request'>('chat');
  const [posting, setPosting] = useState(false);

  // Membership modal
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [joinPhone, setJoinPhone] = useState('');
  const [joinTag, setJoinTag] = useState('');
  const [joinRef, setJoinRef] = useState('');
  const [joinSuccess, setJoinSuccess] = useState(false);

  useEffect(() => {
    fetchMessages();
    const timer = setInterval(fetchMessages, 10000);
    return () => clearInterval(timer);
  }, []);

  const fetchMessages = async () => {
    try {
      const res = await fetch('/api/trading-club/messages');
      if (res.ok) {
        const data = await res.json();
        setMessages(data);
      }
    } catch (e) {
      console.warn('Trading club message error:', e);
    } finally {
      setLoading(false);
    }
  };

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    const tag = myTag.trim() || 'Player#' + Math.floor(100 + Math.random() * 900);
    try {
      setPosting(true);
      const res = await fetch('/api/trading-club/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tag_name: tag,
          display_name: tag.split('#')[0],
          content: content.trim(),
          message_type: msgType
        })
      });
      if (res.ok) {
        setContent('');
        fetchMessages();
      }
    } catch (err) {
      console.error('Post message error:', err);
    } finally {
      setPosting(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinTag.trim() || !joinPhone.trim()) return;
    try {
      const res = await fetch('/api/trading-club/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tag_name: joinTag.includes('#') ? joinTag.trim() : `${joinTag.trim()}#${Math.floor(100 + Math.random() * 900)}`,
          phone_number: joinPhone.trim(),
          payment_ref: joinRef.trim()
        })
      });
      if (res.ok) {
        setJoinSuccess(true);
        setTimeout(() => {
          setShowJoinModal(false);
          setJoinSuccess(false);
          setMyTag(joinTag);
        }, 1500);
      }
    } catch (err) {
      console.error('Join error:', err);
    }
  };

  const filteredMessages = messages.filter((m) => {
    if (filterType === 'all') return true;
    return m.message_type === filterType;
  });

  return (
    <div className="min-h-screen bg-[#070510] text-white pt-24 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header Hero */}
        <div className="p-8 sm:p-10 rounded-3xl bg-gradient-to-r from-purple-950/60 via-zinc-900/90 to-[#0c0919] border border-purple-500/20 shadow-2xl mb-10 relative overflow-hidden">
          <div className="max-w-3xl relative z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-300 text-xs font-semibold uppercase tracking-wider mb-4">
              <Sparkles className="w-4 h-4 text-purple-400" />
              PEER-TO-PEER VERIFIED DIGITAL HUB
            </div>
            <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight mb-4">
              VIB TRADING CLUB
            </h1>
            <p className="text-zinc-300 text-sm sm:text-base leading-relaxed mb-6">
              Connect directly with verified gamers to trade skins, exchange profiles, and post requests. All trades can be officially backed by <span className="text-purple-300 font-bold">VIB Escrow</span> to ensure zero-risk transactions.
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <button
                onClick={() => setShowJoinModal(true)}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-bold text-sm shadow-lg shadow-purple-900/40 transition-all flex items-center gap-2"
              >
                <Users className="w-4 h-4" />
                Join Club (₹199 / Year)
              </button>
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Escrow Middleman Available • 0% Scam Risk</span>
              </div>
            </div>
          </div>
        </div>

        {/* Main Grid: Feed & Escrow Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Feed Column */}
          <div className="lg:col-span-2 space-y-6">
            {/* Filter Tabs */}
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setFilterType('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    filterType === 'all'
                      ? 'bg-purple-600 text-white'
                      : 'bg-zinc-900 text-zinc-400 hover:text-white'
                  }`}
                >
                  All Posts
                </button>
                <button
                  onClick={() => setFilterType('trade_offer')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    filterType === 'trade_offer'
                      ? 'bg-purple-600 text-white'
                      : 'bg-zinc-900 text-zinc-400 hover:text-white'
                  }`}
                >
                  Trade Offers
                </button>
                <button
                  onClick={() => setFilterType('escrow_request')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    filterType === 'escrow_request'
                      ? 'bg-purple-600 text-white'
                      : 'bg-zinc-900 text-zinc-400 hover:text-white'
                  }`}
                >
                  Escrow Requests
                </button>
              </div>
              <span className="text-xs text-zinc-500">{filteredMessages.length} messages</span>
            </div>

            {/* Post Creation Box */}
            <form onSubmit={handlePost} className="p-4 rounded-2xl bg-zinc-900/80 border border-zinc-800">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                <input
                  type="text"
                  placeholder="Your Tag (e.g. Phantom#786)"
                  value={myTag}
                  onChange={(e) => setMyTag(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white focus:outline-none focus:border-purple-500"
                />
                <select
                  value={msgType}
                  onChange={(e) => setMsgType(e.target.value as any)}
                  className="px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white focus:outline-none focus:border-purple-500"
                >
                  <option value="chat">Community Discussion</option>
                  <option value="trade_offer">Skin / Profile Trade Offer</option>
                  <option value="escrow_request">Official Escrow Request</option>
                </select>
              </div>
              <textarea
                rows={2}
                required
                placeholder="Post your trade or discussion message to verified members..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white focus:outline-none focus:border-purple-500 mb-3"
              />
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-zinc-500">
                  Strictly no off-platform scam links. Violators banned permanently.
                </span>
                <button
                  type="submit"
                  disabled={posting}
                  className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 shadow-md"
                >
                  <Send className="w-3.5 h-3.5" />
                  {posting ? 'Posting...' : 'Post Message'}
                </button>
              </div>
            </form>

            {/* Messages Feed */}
            {loading ? (
              <div className="space-y-4 animate-pulse">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-24 rounded-2xl bg-zinc-900/50 border border-zinc-800" />
                ))}
              </div>
            ) : filteredMessages.length === 0 ? (
              <div className="text-center py-12 bg-zinc-900/30 rounded-2xl border border-zinc-800">
                <MessageSquare className="w-10 h-10 text-zinc-600 mx-auto mb-2" />
                <p className="text-sm text-zinc-400">No active messages in this channel.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredMessages.map((m) => (
                  <div
                    key={m.id}
                    className="p-5 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 hover:border-zinc-700 transition-all"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded border border-purple-500/20">
                          {m.tag_name}
                        </span>
                        {m.message_type === 'trade_offer' && (
                          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                            Trade Offer
                          </span>
                        )}
                        {m.message_type === 'escrow_request' && (
                          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                            Escrow Request
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-zinc-500">
                        {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    <p className="text-zinc-200 text-sm whitespace-pre-wrap leading-relaxed">
                      {m.content}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Sidebar Info & Escrow Card */}
          <div className="space-y-6">
            <div className="p-6 rounded-2xl bg-zinc-900/90 border border-zinc-800">
              <h3 className="text-base font-bold text-white mb-2 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-purple-400" />
                VIB Escrow Guarantee
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed mb-4">
                Never trade directly with unknown users. VIB acts as a certified neutral middleman: we hold the credentials and payment safely until both parties verify and accept the swap.
              </p>
              <ul className="space-y-2 text-xs text-zinc-300 mb-6">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  Full credential email re-binding assistance
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  Riot ID & Region verification
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  Official WhatsApp group mediation
                </li>
              </ul>
              <a
                href="https://wa.me/918099641606?text=Hi%20VIB%2C%20I%20want%20to%20request%20an%20Escrow%20middleman%20for%20a%20trade."
                target="_blank"
                rel="noreferrer"
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-lg"
              >
                <span>Request VIB Escrow</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="p-6 rounded-2xl bg-zinc-900/60 border border-zinc-800">
              <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-3">
                Club Code of Conduct
              </h4>
              <p className="text-xs text-zinc-400 leading-relaxed">
                1. No spamming or off-platform malicious links.<br />
                2. Respect member tags and trade proposals.<br />
                3. Always use Escrow for high-value skins and accounts.<br />
                4. Report suspicious users to admin immediately.
              </p>
            </div>
          </div>
        </div>

        {/* Join Club Modal */}
        {showJoinModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <div className="bg-[#0f0c1f] border border-zinc-800 rounded-2xl max-w-md w-full p-6 text-left relative shadow-2xl">
              <button
                onClick={() => setShowJoinModal(false)}
                className="absolute top-4 right-4 text-zinc-400 hover:text-white"
              >
                ✕
              </button>
              <h3 className="text-xl font-black text-white mb-1">Join VIB Trading Club</h3>
              <p className="text-xs text-zinc-400 mb-4">
                Access verified peer-to-peer trade channels and official escrow services.
              </p>

              {joinSuccess ? (
                <div className="p-6 text-center text-emerald-400 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
                  <CheckCircle2 className="w-10 h-10 mx-auto mb-2 text-emerald-400" />
                  <p className="font-bold">Welcome to the Club!</p>
                  <p className="text-xs text-zinc-400 mt-1">Your tag is active.</p>
                </div>
              ) : (
                <form onSubmit={handleJoin} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1">
                      Choose Tag Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Phantom#786"
                      value={joinTag}
                      onChange={(e) => setJoinTag(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-white text-sm focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1">
                      WhatsApp Phone Number *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 9876543210"
                      value={joinPhone}
                      onChange={(e) => setJoinPhone(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-white text-sm focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 text-center">
                    <span className="text-xs text-zinc-400">Annual Membership Fee:</span>
                    <div className="text-2xl font-black text-white mt-0.5">₹199 / Year</div>
                    <span className="text-[11px] text-zinc-500">Pay via UPI to join instantly</span>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1">
                      UPI Ref / Transaction UTR
                    </label>
                    <input
                      type="text"
                      placeholder="12-digit UTR from your UPI payment"
                      value={joinRef}
                      onChange={(e) => setJoinRef(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-white text-sm focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-sm transition-all shadow-lg"
                  >
                    Activate Membership
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
