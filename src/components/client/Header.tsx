import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  ShoppingCart,
  ChevronDown,
  Volume2,
  VolumeX,
  Menu,
  X,
  User,
  Sparkles,
  Flame,
  Radio,
  HelpCircle,
  MessageSquare,
  Shield,
  Zap,
  LogOut,
  Award,
  LayoutDashboard,
  Clock,
  Globe,
  Repeat,
  CreditCard,
  Megaphone,
  ArrowLeftRight,
  UserRoundPlus,
  CalendarCheck,
  PackageSearch,
  MessagesSquare,
  Headset,
  LayoutGrid,
  Users,
  Coins,
  Info,
} from 'lucide-react';
import { Currency } from '../../types';
import { soundFx } from '../../utils/audio';
import { useAuth } from '../../context/AuthContext';

export type ClientPage =
  | 'home'
  | 'profiles'
  | 'listing'
  | 'vp'
  | 'vp-catalog'
  | 'services'
  | 'region-change'
  | 'fresh-php'
  | 'skins-exchange'
  | 'urgent-sale'
  | 'advertise'
  | 'rankup'
  | 'rentals'
  | 'coaching'
  | 'auctions'
  | 'about'
  | 'legal'
  | 'community'
  | 'support'
  | 'reviews'
  | 'trading-club'
  | 'demand'
  | 'refer-earn'
  | 'dashboard'
  | 'admin'
  | 'flexible-payment-plans'
  | 'flexible-checkout'
  | 'flexible-confirmation'
  | 'service-product'
  | 'service-checkout';

interface HeaderProps {
  currentPage: ClientPage;
  onNavigate: (page: ClientPage, sectionId?: string) => void;
  currency: Currency;
  onCurrencyChange: (c: Currency) => void;
  cartCount: number;
  onOpenCart: () => void;
  onOpenAuth: (mode: 'login' | 'signup') => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onSearch: (q: string) => void;
  onOpenTracking?: (orderId?: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentPage,
  onNavigate,
  currency,
  onCurrencyChange,
  cartCount,
  onOpenCart,
  onOpenAuth,
  soundEnabled,
  onToggleSound,
  onSearch,
  onOpenTracking,
}) => {
  const { user, logout, openAuthModal, isAdmin, isStaff } = useAuth();
  const [moreOpen, setMoreOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [isHeaderVisible, setIsHeaderVisible] = useState(true);
  const [closedHeaderHeight, setClosedHeaderHeight] = useState(64);
  const headerRef = useRef<HTMLElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const lastScrollY = useRef(0);
  const ticking = useRef(false);
  const suppressAutoHideUntil = useRef(0);

  // Measure closed header height dynamically on mount & resize
  useEffect(() => {
    const updateHeight = () => {
      if (headerRef.current && !mobileMenuOpen) {
        setClosedHeaderHeight(headerRef.current.offsetHeight);
      }
    };
    updateHeight();
    window.addEventListener('resize', updateHeight);
    return () => window.removeEventListener('resize', updateHeight);
  }, [mobileMenuOpen]);

  // Direction-aware auto-hiding scroll detection
  useEffect(() => {
    const handleScroll = () => {
      if (!ticking.current) {
        window.requestAnimationFrame(() => {
          const currentScrollY = window.scrollY || document.documentElement.scrollTop;
          const delta = currentScrollY - lastScrollY.current;

          if (mobileMenuOpen || Date.now() < suppressAutoHideUntil.current) {
            setIsHeaderVisible(true);
            lastScrollY.current = Math.max(0, currentScrollY);
            ticking.current = false;
            return;
          }

          // Top of page: always visible
          if (currentScrollY <= 40) {
            setIsHeaderVisible(true);
          }
          // Scrolled down beyond threshold (> 12px downward movement past 60px): smoothly hide
          else if (delta > 12 && currentScrollY > 60) {
            setIsHeaderVisible(false);
          }
          // Scrolled up beyond threshold (> 10px upward movement anywhere on page): smoothly show
          else if (delta < -10) {
            setIsHeaderVisible(true);
          }

          lastScrollY.current = Math.max(0, currentScrollY);
          ticking.current = false;
        });
        ticking.current = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [mobileMenuOpen]);

  // Restore sticky header visibility on navigation or auth state transitions
  useEffect(() => {
    suppressAutoHideUntil.current = Date.now() + 600;
    lastScrollY.current = Math.max(0, window.scrollY || 0);
    setIsHeaderVisible(true);
  }, [currentPage, user?.id]);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Close mobile menu on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        setMoreOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleNav = (p: ClientPage, sectionId?: string) => {
    soundFx.playClickSound();
    onNavigate(p, sectionId);
    setMobileMenuOpen(false);
    setMoreOpen(false);

    if (sectionId) {
      setTimeout(() => {
        const cleanId = sectionId.startsWith('#') ? sectionId.slice(1) : sectionId;
        const el = document.getElementById(cleanId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 120);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) {
      onSearch(searchInput.trim());
      onNavigate('profiles');
      setMobileMenuOpen(false);
    }
  };

  const cycleCurrency = () => {
    soundFx.playClickSound();
    const cycleMap: Record<Currency, Currency> = { INR: 'USD', USD: 'EUR', EUR: 'INR' };
    onCurrencyChange(cycleMap[currency]);
  };

  return (
    <>
      <header
        ref={headerRef}
        aria-hidden={!isHeaderVisible}
        className={`fixed top-0 left-0 right-0 z-50 w-full bg-[#07070d]/95 backdrop-blur-xl border-b border-white/10 px-4 sm:px-6 lg:px-8 py-2.5 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform ${
          isHeaderVisible ? 'translate-y-0 shadow-lg' : '-translate-y-full pointer-events-none'
        }`}
      >
        <div className="max-w-[1680px] w-full mx-auto flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Brand & Navigation Links grouped together */}
        <div className="flex items-center gap-2 sm:gap-3 xl:gap-4 min-w-0">
          {/* Hamburger & Brand */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation"
              className="xl:hidden min-w-[44px] min-h-[44px] flex items-center justify-center p-2 text-gray-300 hover:text-white rounded-lg transition-colors cursor-pointer hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
            >
              {mobileMenuOpen ? <X className="w-5 h-5 text-fuchsia-400" /> : <Menu className="w-5 h-5" />}
            </button>

            {/* 3D Metallic VIB Logo */}
            <div
              onClick={() => handleNav('home')}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleNav('home')}
              role="button"
              tabIndex={0}
              aria-label="VIB Home"
              className="flex items-center gap-2.5 cursor-pointer group select-none shrink-0 min-w-[72px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 rounded-lg p-1"
            >
              <div className="relative flex items-center justify-center h-8 sm:h-9 min-w-[64px] shrink-0">
                <div className="absolute inset-0 bg-purple-600/30 blur-md rounded-full pointer-events-none scale-125" />
                <img
                  src="/assets/hires/vib_logo_metallic_hires.png"
                  alt="VIB Logo"
                  className="h-8 sm:h-9 w-auto max-w-[80px] object-contain relative z-10 drop-shadow-[0_0_12px_rgba(168,85,247,0.7)] group-hover:scale-105 transition-transform shrink-0"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/assets/client/vib-logo.png';
                  }}
                />
              </div>
            </div>
          </div>

          {/* Navigation Links positioned close to the logo */}
          <nav aria-label="Main Navigation" className="hidden xl:flex items-center gap-1 xl:gap-1.5 text-[12.5px] font-medium text-gray-300 shrink-0">
            <button
              type="button"
              onClick={() => handleNav('home')}
              className={`px-3 py-1.5 rounded-full transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 ${
                currentPage === 'home'
                  ? 'bg-[#8a2be2]/30 text-white font-semibold border border-[#9333ea]/50 shadow-[0_0_10px_rgba(147,51,234,0.3)]'
                  : 'hover:text-white hover:bg-white/5'
              }`}
            >
              Home
            </button>

            <button
              type="button"
              onClick={() => handleNav('profiles')}
              className={`px-3 py-1.5 rounded-full transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 whitespace-nowrap ${
                currentPage === 'profiles'
                  ? 'bg-[#8a2be2]/30 text-white font-semibold border border-[#9333ea]/50 shadow-[0_0_10px_rgba(147,51,234,0.3)]'
                  : 'hover:text-white hover:bg-white/5'
              }`}
            >
              Profiles
            </button>

            <button
              type="button"
              onClick={() => handleNav('vp')}
              className={`px-3 py-1.5 rounded-full transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 whitespace-nowrap ${
                currentPage === 'vp' || currentPage === 'vp-catalog'
                  ? 'bg-[#8a2be2]/30 text-white font-semibold border border-[#9333ea]/50 shadow-[0_0_10px_rgba(147,51,234,0.3)]'
                  : 'hover:text-white hover:bg-white/5'
              }`}
            >
              VP Points
            </button>

            <button
              type="button"
              onClick={() => handleNav('rankup')}
              className={`px-3 py-1.5 rounded-full transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 whitespace-nowrap ${
                currentPage === 'rankup'
                  ? 'bg-[#8a2be2]/30 text-white font-semibold border border-[#9333ea]/50 shadow-[0_0_10px_rgba(147,51,234,0.3)]'
                  : 'hover:text-white hover:bg-white/5'
              }`}
            >
              Rankup
            </button>

            <button
              type="button"
              onClick={() => handleNav('coaching')}
              className={`px-3 py-1.5 rounded-full transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 whitespace-nowrap ${
                currentPage === 'coaching'
                  ? 'bg-[#8a2be2]/30 text-white font-semibold border border-[#9333ea]/50 shadow-[0_0_10px_rgba(147,51,234,0.3)]'
                  : 'hover:text-white hover:bg-white/5'
              }`}
            >
              Coaching
            </button>

            <button
              type="button"
              onClick={() => handleNav('auctions')}
              className={`px-3 py-1.5 rounded-full transition-all cursor-pointer flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 whitespace-nowrap ${
                currentPage === 'auctions'
                  ? 'bg-gradient-to-r from-fuchsia-600/30 to-pink-600/30 text-white font-semibold border border-fuchsia-500/50 shadow-[0_0_10px_rgba(217,70,239,0.4)]'
                  : 'hover:text-white hover:bg-white/5'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
              <span>Auctions</span>
            </button>

            {/* More Services Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setMoreOpen((prev) => !prev)}
                aria-expanded={moreOpen}
                aria-haspopup="true"
                className={`px-3 py-1.5 rounded-full transition-all cursor-pointer flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 ${
                  currentPage === 'services' || currentPage === 'region-change' || currentPage === 'fresh-php' || currentPage === 'skins-exchange' || currentPage === 'urgent-sale' || moreOpen
                    ? 'bg-[#8a2be2]/30 text-white font-semibold border border-[#9333ea]/50'
                    : 'hover:text-white hover:bg-white/5'
                }`}
              >
                <span>More</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${moreOpen ? 'rotate-180 text-fuchsia-400' : ''}`} />
              </button>

              {moreOpen && (
                <div
                  role="menu"
                  className="absolute top-full left-0 mt-2.5 w-80 max-h-[calc(100vh-90px)] overflow-y-auto rounded-2xl bg-[#0b0c16]/98 border border-purple-500/30 p-2 shadow-[0_16px_50px_rgba(0,0,0,0.85),0_0_25px_rgba(168,85,247,0.15)] backdrop-blur-2xl z-50 divide-y divide-white/[0.08]"
                >
                  {/* Top: Specialized Services */}
                  <div className="space-y-0.5 pb-2">
                    <div className="px-2.5 py-1 text-[10px] font-mono tracking-widest text-fuchsia-400 uppercase font-bold flex items-center justify-between">
                      <span>Services &amp; Marketplace</span>
                    </div>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleNav('rentals')}
                      className="w-full text-left p-2 rounded-xl hover:bg-white/[0.06] text-xs text-gray-200 hover:text-white transition-all flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 group cursor-pointer"
                    >
                      <div className="w-[38px] h-[38px] rounded-xl bg-purple-950/70 border border-purple-500/30 text-purple-400 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-all">
                        <Sparkles className="w-[18px] h-[18px]" strokeWidth={2} />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-bold truncate text-white group-hover:text-purple-300 transition-colors">Skin Rentals</span>
                        <span className="text-[11px] text-gray-400 truncate leading-tight">Play with premium skins on flexible rental</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleNav('skins-exchange')}
                      className="w-full text-left p-2 rounded-xl hover:bg-white/[0.06] text-xs text-gray-200 hover:text-white transition-all flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 group cursor-pointer"
                    >
                      <div className="w-[38px] h-[38px] rounded-xl bg-violet-950/70 border border-violet-500/30 text-violet-400 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-all">
                        <ArrowLeftRight className="w-[18px] h-[18px]" strokeWidth={2} />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-bold truncate text-white group-hover:text-violet-300 transition-colors">Trade &amp; Skins Exchange</span>
                        <span className="text-[11px] text-gray-400 truncate leading-tight">Swap verified profiles &amp; skins safely</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleNav('trading-club')}
                      className="w-full text-left p-2 rounded-xl hover:bg-white/[0.06] text-xs text-gray-200 hover:text-white transition-all flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 group cursor-pointer"
                    >
                      <div className="w-[38px] h-[38px] rounded-xl bg-violet-950/70 border border-violet-500/30 text-violet-400 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-all">
                        <Users className="w-[18px] h-[18px]" strokeWidth={2} />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-bold truncate text-white group-hover:text-violet-300 transition-colors">VIB Trading Club</span>
                        <span className="text-[11px] text-gray-400 truncate leading-tight">Peer-to-peer verified member trade hub</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleNav('advertise')}
                      className="w-full text-left p-2 rounded-xl hover:bg-white/[0.06] text-xs text-gray-200 hover:text-white transition-all flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 group cursor-pointer"
                    >
                      <div className="w-[38px] h-[38px] rounded-xl bg-amber-950/70 border border-amber-500/30 text-amber-400 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-all">
                        <Megaphone className="w-[18px] h-[18px]" strokeWidth={2} />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-bold truncate text-white group-hover:text-amber-300 transition-colors">Promotions &amp; Account Sale</span>
                        <span className="text-[11px] text-gray-400 truncate leading-tight">Sell your account or promote products</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleNav('rankup', 'derank-service')}
                      className="w-full text-left p-2 rounded-xl hover:bg-white/[0.06] text-xs text-gray-200 hover:text-white transition-all flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 group cursor-pointer"
                    >
                      <div className="w-[38px] h-[38px] rounded-xl bg-red-950/70 border border-red-500/30 text-red-400 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-all">
                        <Shield className="w-[18px] h-[18px]" strokeWidth={2} />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-bold truncate text-white group-hover:text-red-300 transition-colors">Derank Service</span>
                        <span className="text-[11px] text-gray-400 truncate leading-tight">Controlled competitive MMR derank</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleNav('region-change')}
                      className="w-full text-left p-2 rounded-xl hover:bg-white/[0.06] text-xs text-gray-200 hover:text-white transition-all flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 group cursor-pointer"
                    >
                      <div className="w-[38px] h-[38px] rounded-xl bg-indigo-950/70 border border-indigo-500/30 text-indigo-400 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-all">
                        <Globe className="w-[18px] h-[18px]" strokeWidth={2} />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-bold truncate text-white group-hover:text-indigo-300 transition-colors">Change Region / PHP Profile</span>
                        <span className="text-[11px] text-gray-400 truncate leading-tight">Unlock 40% cheaper VP rates</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleNav('fresh-php')}
                      className="w-full text-left p-2 rounded-xl hover:bg-white/[0.06] text-xs text-gray-200 hover:text-white transition-all flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 group cursor-pointer"
                    >
                      <div className="w-[38px] h-[38px] rounded-xl bg-cyan-950/70 border border-cyan-500/30 text-cyan-400 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-all">
                        <UserRoundPlus className="w-[18px] h-[18px]" strokeWidth={2} />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-bold truncate text-white group-hover:text-cyan-300 transition-colors">Fresh PHP Profile</span>
                        <span className="text-[11px] text-gray-400 truncate leading-tight">Clean unranked account for ₹499</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleNav('demand')}
                      className="w-full text-left p-2 rounded-xl hover:bg-white/[0.06] text-xs text-gray-200 hover:text-white transition-all flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 group cursor-pointer"
                    >
                      <div className="w-[38px] h-[38px] rounded-xl bg-purple-950/70 border border-purple-500/30 text-purple-400 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-all">
                        <Search className="w-[18px] h-[18px]" strokeWidth={2} />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-bold truncate text-white group-hover:text-purple-300 transition-colors">Custom Profile Request</span>
                        <span className="text-[11px] text-gray-400 truncate leading-tight">We scout your exact dream skins</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleNav('urgent-sale')}
                      className="w-full text-left p-2 rounded-xl hover:bg-white/[0.06] text-xs text-gray-200 hover:text-white transition-all flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 group cursor-pointer"
                    >
                      <div className="w-[38px] h-[38px] rounded-xl bg-amber-950/70 border border-amber-500/30 text-amber-400 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-all">
                        <Zap className="w-[18px] h-[18px]" strokeWidth={2} />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-bold truncate text-white group-hover:text-amber-300 transition-colors">Urgent Sale Offer</span>
                        <span className="text-[11px] text-gray-400 truncate leading-tight">Instant cash payout for your profile</span>
                      </div>
                    </button>
                  </div>

                  {/* Middle: Community & Vouches */}
                  <div className="space-y-0.5 py-2">
                    <div className="px-2.5 py-1 text-[10px] font-mono tracking-widest text-amber-400 uppercase font-bold">
                      Community &amp; Vouches
                    </div>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleNav('reviews')}
                      className="w-full text-left p-2 rounded-xl hover:bg-white/[0.06] text-xs text-gray-200 hover:text-white transition-all flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 group cursor-pointer"
                    >
                      <div className="w-[38px] h-[38px] rounded-xl bg-amber-950/70 border border-amber-500/30 text-amber-400 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-all">
                        <Award className="w-[18px] h-[18px]" strokeWidth={2} />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-bold truncate text-white group-hover:text-amber-300 transition-colors">Customer Reviews</span>
                        <span className="text-[11px] text-gray-400 truncate leading-tight">10,000+ verified customer vouches</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleNav('refer-earn')}
                      className="w-full text-left p-2 rounded-xl hover:bg-white/[0.06] text-xs text-gray-200 hover:text-white transition-all flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 group cursor-pointer"
                    >
                      <div className="w-[38px] h-[38px] rounded-xl bg-emerald-950/70 border border-emerald-500/30 text-emerald-400 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-all">
                        <Coins className="w-[18px] h-[18px]" strokeWidth={2} />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-bold truncate text-white group-hover:text-emerald-300 transition-colors">Refer &amp; Earn</span>
                        <span className="text-[11px] text-gray-400 truncate leading-tight">5% flat cash commission to your UPI</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleNav('community')}
                      className="w-full text-left p-2 rounded-xl hover:bg-white/[0.06] text-xs text-gray-200 hover:text-white transition-all flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 group cursor-pointer"
                    >
                      <div className="w-[38px] h-[38px] rounded-xl bg-blue-950/70 border border-blue-500/30 text-blue-400 flex items-center justify-center flex-shrink-0 shadow-[0_0_10px_rgba(59,130,246,0.15)] group-hover:scale-105 group-hover:border-blue-400 group-hover:text-blue-300 transition-all">
                        <MessagesSquare className="w-[18px] h-[18px]" strokeWidth={2} />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-bold truncate text-white group-hover:text-blue-300 transition-colors">Community &amp; Discord</span>
                        <span className="text-[11px] text-gray-400 truncate leading-tight">Join official Discord &amp; WhatsApp desk</span>
                      </div>
                    </button>
                  </div>

                  {/* Middle: Community & Tracking */}
                  <div className="space-y-0.5 py-2">
                    <div className="px-2.5 py-1 text-[10px] font-mono tracking-widest text-emerald-400 uppercase font-bold">
                      Escrow &amp; Live Support
                    </div>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMoreOpen(false);
                        if (onOpenTracking) onOpenTracking();
                      }}
                      className="w-full text-left p-2 rounded-xl hover:bg-white/[0.06] text-xs text-gray-200 hover:text-emerald-300 transition-all flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 group cursor-pointer"
                    >
                      <div className="w-[38px] h-[38px] rounded-xl bg-emerald-950/70 border border-emerald-500/30 text-emerald-400 flex items-center justify-center flex-shrink-0 shadow-[0_0_10px_rgba(16,185,129,0.15)] group-hover:scale-105 group-hover:border-emerald-400 group-hover:text-emerald-300 transition-all relative">
                        <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-[#0c0d18] animate-pulse" />
                        <PackageSearch className="w-[18px] h-[18px]" strokeWidth={2} />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-bold truncate text-emerald-400 group-hover:text-emerald-300 transition-colors flex items-center gap-1.5">
                          <span>Track Live Order</span>
                          <span className="text-[8px] font-mono px-1.5 py-0.2 rounded bg-emerald-950 text-emerald-300 font-bold border border-emerald-500/40">ESCROW</span>
                        </span>
                        <span className="text-[11px] text-gray-400 truncate leading-tight">Lookup escrow order PINs &amp; status</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleNav('about')}
                      className="w-full text-left p-2 rounded-xl hover:bg-white/[0.06] text-xs text-gray-200 hover:text-white transition-all flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 group cursor-pointer"
                    >
                      <div className="w-[38px] h-[38px] rounded-xl bg-purple-950/70 border border-purple-500/30 text-purple-400 flex items-center justify-center flex-shrink-0 shadow-[0_0_10px_rgba(168,85,247,0.15)] group-hover:scale-105 group-hover:border-purple-400 group-hover:text-purple-300 transition-all">
                        <Info className="w-[18px] h-[18px]" strokeWidth={2} />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-bold truncate text-white group-hover:text-purple-300 transition-colors">About VIB</span>
                        <span className="text-[11px] text-gray-400 truncate leading-tight">Operating history, trust figures &amp; compliance</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleNav('support')}
                      className="w-full text-left p-2 rounded-xl hover:bg-white/[0.06] text-xs text-gray-200 hover:text-white transition-all flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 group cursor-pointer"
                    >
                      <div className="w-[38px] h-[38px] rounded-xl bg-amber-950/70 border border-amber-500/30 text-amber-400 flex items-center justify-center flex-shrink-0 shadow-[0_0_10px_rgba(245,158,11,0.15)] group-hover:scale-105 group-hover:border-amber-400 group-hover:text-amber-300 transition-all relative">
                        <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-[#0c0d18] animate-pulse" />
                        <Headset className="w-[18px] h-[18px]" strokeWidth={2} />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-bold truncate text-white flex items-center gap-1.5 group-hover:text-amber-300 transition-colors">
                          <span>Dedicated Support</span>
                          <span className="text-[8px] font-mono px-1.5 py-0.2 rounded bg-amber-950 text-amber-300 font-bold border border-amber-500/40">24/7</span>
                        </span>
                        <span className="text-[11px] text-gray-400 truncate leading-tight">Live executive assistance &amp; ticketing</span>
                      </div>
                    </button>
                  </div>

                  {/* Bottom: All Services */}
                  <div className="pt-2">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleNav('services')}
                      className="w-full text-left p-2.5 rounded-xl bg-purple-950/40 hover:bg-purple-900/50 border border-purple-500/30 text-xs transition-all flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 group shadow-md cursor-pointer"
                    >
                      <div className="w-[38px] h-[38px] rounded-xl bg-purple-800/40 border border-purple-400/40 text-purple-200 flex items-center justify-center flex-shrink-0 shadow-[0_0_12px_rgba(168,85,247,0.3)] group-hover:scale-105 group-hover:border-purple-300 group-hover:text-white transition-all">
                        <LayoutGrid className="w-[18px] h-[18px]" strokeWidth={2} />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-bold text-white uppercase tracking-wider text-xs group-hover:text-fuchsia-300 transition-colors">All Services Directory</span>
                        <span className="text-[11px] text-purple-300/80 truncate leading-tight">Complete VIB ecosystem overview</span>
                      </div>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </nav>
        </div>

        {/* Right Controls: Search, Sound, Currency, Cart, Login, Sign Up */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Glass Search Input */}
          <form
            onSubmit={handleSearchSubmit}
            className="hidden md:flex items-center relative rounded-full border border-white/15 bg-black/40 hover:border-white/25 focus-within:border-purple-500/80 focus-within:shadow-[0_0_12px_rgba(168,85,247,0.3)] transition-all w-36 lg:w-44 xl:w-52 shrink-0"
          >
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search profiles, VP..."
              aria-label="Search profiles and services"
              className="w-full pl-8 pr-7 py-1.5 text-xs text-white placeholder-gray-500 bg-transparent focus:outline-none"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white p-0.5"
                title="Clear search"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </form>

          {/* Sound FX Toggle */}
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            title={soundEnabled ? 'SFX: On (click to mute)' : 'SFX: Off (click to enable)'}
            className="hidden sm:flex min-w-[44px] min-h-[44px] items-center justify-center rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-fuchsia-400" />
            ) : (
              <VolumeX className="w-4 h-4 text-gray-400" />
            )}
          </button>

          {/* Currency Switcher */}
          <button
            type="button"
            onClick={cycleCurrency}
            aria-label={`Currency: ${currency}. Click to switch.`}
            title="Switch Currency (INR / USD / EUR)"
            className="min-h-[44px] min-w-[44px] px-3 py-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 hover:border-purple-500/40 text-gray-200 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 flex items-center justify-center gap-1.5 text-xs font-mono font-bold"
          >
            <span className="text-purple-400 font-extrabold text-sm">
              {currency === 'INR' ? '₹' : currency === 'USD' ? '$' : '€'}
            </span>
            <span>{currency}</span>
          </button>

          {/* Shopping Cart Button */}
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Shopping cart, ${cartCount} items`}
            className="relative min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-gray-300 hover:text-white transition-all hover:bg-white/5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 group"
          >
            <ShoppingCart className="w-4 h-4 text-gray-300 group-hover:text-purple-300 transition-colors" />
            {cartCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[18px] h-[18px] flex items-center justify-center text-[10px] font-bold rounded-full bg-purple-600 text-white shadow-[0_0_8px_#9333ea] px-1 animate-in zoom-in-75">
                {cartCount}
              </span>
            )}
          </button>

          {/* User Authenticated Controls vs Login/Sign Up */}
          {user ? (
            <div className="hidden sm:flex items-center gap-2">
              {isStaff ? (
                <button
                  type="button"
                  onClick={() => handleNav('admin')}
                  className={`min-h-[44px] text-xs font-bold px-3.5 py-1.5 rounded-xl border transition-all cursor-pointer flex items-center gap-2 ${
                    currentPage === 'admin'
                      ? 'bg-amber-600 text-white border-amber-400 shadow-[0_0_15px_rgba(217,119,6,0.5)]'
                      : 'border-amber-500/40 bg-amber-950/60 text-amber-200 hover:bg-amber-900/80 hover:border-amber-400/60'
                  }`}
                  title="VIB Staff Administration Console"
                >
                  <div className="w-5 h-5 rounded-full overflow-hidden border border-amber-400/60 flex-shrink-0 bg-amber-600/30 flex items-center justify-center">
                    <Award className="w-3 h-3 text-amber-300" />
                  </div>
                  <span>Admin Console</span>
                  <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-amber-900/90 text-amber-300 uppercase">
                    {user.role}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleNav('dashboard')}
                  className={`min-h-[44px] text-xs font-bold px-3.5 py-1.5 rounded-lg border transition-all cursor-pointer flex items-center gap-2 ${
                    currentPage === 'dashboard'
                      ? 'bg-purple-600 text-white border-purple-400 shadow-[0_0_15px_rgba(147,51,234,0.5)]'
                      : 'border-purple-500/30 bg-[#120f26] text-purple-200 hover:bg-purple-950/70 hover:border-purple-500/60'
                  }`}
                >
                      <div className="w-5 h-5 rounded-full overflow-hidden border border-purple-400/40 flex-shrink-0 bg-purple-900/60 flex items-center justify-center text-[10px] font-bold text-purple-200">
                        {user.avatar ? (
                          <img
                            src={user.avatar}
                            alt={user.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span>{(user.name || 'U').charAt(0).toUpperCase()}</span>
                        )}
                      </div>
                  <span>{user.name.split(' ')[0]}</span>
                  <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-purple-900/80 text-purple-300 uppercase">
                    {user.role}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={logout}
                aria-label="Logout"
                title="Logout"
                className="hidden lg:flex min-h-[44px] min-w-[44px] p-2 rounded-lg text-gray-400 hover:text-rose-400 hover:bg-white/5 transition-colors cursor-pointer items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <>
              {/* Login Button */}
              <button
                type="button"
                onClick={() => openAuthModal('login')}
                className="min-h-[44px] text-xs font-semibold px-4 py-2 rounded-lg border border-white/15 bg-[#121020] hover:bg-[#1a172e] hover:border-white/25 text-gray-200 transition-colors cursor-pointer hidden sm:flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
              >
                Login
              </button>

              {/* Sign Up Button (solid purple pill matching reference) */}
              <button
                type="button"
                onClick={() => openAuthModal('signup')}
                className="min-h-[44px] text-xs font-bold px-4 py-2 rounded-lg text-white bg-[#8b5cf6] hover:bg-[#7c3aed] shadow-[0_0_15px_rgba(139,92,246,0.45)] transition-all transform hover:scale-[1.02] active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300"
              >
                <span>Sign Up</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div
          id="mobile-navigation"
          role="navigation"
          aria-label="Mobile Navigation"
          className="xl:hidden mt-3 pt-3 border-t border-white/10 space-y-3 pb-3 max-h-[calc(100dvh-75px)] overflow-y-auto pr-1 animate-in fade-in slide-in-from-top-2 duration-200"
        >
          {/* Mobile Search Bar - text-base prevents iOS Safari auto-zoom */}
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3 pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search profiles, VP, coaching..."
              aria-label="Search profiles and services"
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white/5 border border-white/15 text-base sm:text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-colors"
            />
          </form>

          {/* Navigation Grid (all items, 44px min height touch target) */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleNav('home')}
              className={`min-h-[44px] px-3 py-2.5 rounded-xl text-left text-xs font-medium flex items-center gap-2 transition-all cursor-pointer ${
                currentPage === 'home'
                  ? 'bg-purple-600/30 text-white font-bold border border-purple-500/40'
                  : 'text-gray-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Sparkles className="w-4 h-4 text-purple-400 flex-shrink-0" />
              <span>Home</span>
            </button>

            <button
              type="button"
              onClick={() => handleNav('profiles')}
              className={`min-h-[44px] px-3 py-2.5 rounded-xl text-left text-xs font-medium flex items-center gap-2 transition-all cursor-pointer ${
                currentPage === 'profiles'
                  ? 'bg-purple-600/30 text-white font-bold border border-purple-500/40'
                  : 'text-gray-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <User className="w-4 h-4 text-cyan-400 flex-shrink-0" />
              <span>Profiles</span>
            </button>

            <button
              type="button"
              onClick={() => handleNav('advertise')}
              className={`min-h-[44px] px-3 py-2.5 rounded-xl text-left text-xs font-medium flex items-center gap-2 transition-all cursor-pointer ${
                currentPage === 'advertise'
                  ? 'bg-purple-600/30 text-white font-bold border border-purple-500/40'
                  : 'text-gray-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Megaphone className="w-4 h-4 text-fuchsia-400 flex-shrink-0" />
              <span>Sell your account</span>
            </button>

            <button
              type="button"
              onClick={() => handleNav('vp')}
              className={`min-h-[44px] px-3 py-2.5 rounded-xl text-left text-xs font-medium flex items-center gap-2 transition-all cursor-pointer ${
                currentPage === 'vp' || currentPage === 'vp-catalog'
                  ? 'bg-purple-600/30 text-white font-bold border border-purple-500/40'
                  : 'text-gray-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Zap className="w-4 h-4 text-amber-400 flex-shrink-0" />
              <span>VP Packs</span>
            </button>

            <button
              type="button"
              onClick={() => handleNav('rankup')}
              className={`min-h-[44px] px-3 py-2.5 rounded-xl text-left text-xs font-medium flex items-center gap-2 transition-all cursor-pointer ${
                currentPage === 'rankup'
                  ? 'bg-purple-600/30 text-white font-bold border border-purple-500/40'
                  : 'text-gray-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Shield className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              <span>Rankup</span>
            </button>

            <button
              type="button"
              onClick={() => handleNav('rentals')}
              className={`min-h-[44px] px-3 py-2.5 rounded-xl text-left text-xs font-medium flex items-center gap-2 transition-all cursor-pointer ${
                currentPage === 'rentals'
                  ? 'bg-purple-600/30 text-white font-bold border border-purple-500/40'
                  : 'text-gray-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Sparkles className="w-4 h-4 text-blue-400 flex-shrink-0" />
              <span>Rentals</span>
            </button>

            <button
              type="button"
              onClick={() => handleNav('coaching')}
              className={`min-h-[44px] px-3 py-2.5 rounded-xl text-left text-xs font-medium flex items-center gap-2 transition-all cursor-pointer ${
                currentPage === 'coaching'
                  ? 'bg-purple-600/30 text-white font-bold border border-purple-500/40'
                  : 'text-gray-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Flame className="w-4 h-4 text-rose-400 flex-shrink-0" />
              <span>Coaching</span>
            </button>

            <button
              type="button"
              onClick={() => handleNav('reviews')}
              className={`min-h-[44px] px-3 py-2.5 rounded-xl text-left text-xs font-medium flex items-center gap-2 transition-all cursor-pointer ${
                currentPage === 'reviews'
                  ? 'bg-purple-600/30 text-white font-bold border border-purple-500/40'
                  : 'text-gray-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Award className="w-4 h-4 text-amber-400 flex-shrink-0" />
              <span>Reviews</span>
            </button>

            <button
              type="button"
              onClick={() => handleNav('trading-club')}
              className={`min-h-[44px] px-3 py-2.5 rounded-xl text-left text-xs font-medium flex items-center gap-2 transition-all cursor-pointer ${
                currentPage === 'trading-club'
                  ? 'bg-purple-600/30 text-white font-bold border border-purple-500/40'
                  : 'text-gray-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Users className="w-4 h-4 text-violet-400 flex-shrink-0" />
              <span>Trading Club</span>
            </button>

            <button
              type="button"
              onClick={() => handleNav('demand')}
              className={`min-h-[44px] px-3 py-2.5 rounded-xl text-left text-xs font-medium flex items-center gap-2 transition-all cursor-pointer ${
                currentPage === 'demand'
                  ? 'bg-purple-600/30 text-white font-bold border border-purple-500/40'
                  : 'text-gray-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Search className="w-4 h-4 text-pink-400 flex-shrink-0" />
              <span>Custom Demand</span>
            </button>

            <button
              type="button"
              onClick={() => handleNav('refer-earn')}
              className={`min-h-[44px] px-3 py-2.5 rounded-xl text-left text-xs font-medium flex items-center gap-2 transition-all cursor-pointer ${
                currentPage === 'refer-earn'
                  ? 'bg-purple-600/30 text-white font-bold border border-purple-500/40'
                  : 'text-gray-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Coins className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              <span>Refer &amp; Earn</span>
            </button>

            <button
              type="button"
              onClick={() => handleNav('auctions')}
              className={`min-h-[44px] px-3 py-2.5 rounded-xl text-left text-xs font-medium flex items-center gap-2 transition-all cursor-pointer col-span-2 ${
                currentPage === 'auctions'
                  ? 'bg-gradient-to-r from-fuchsia-600/30 to-pink-600/30 text-white font-bold border border-fuchsia-500/40'
                  : 'text-gray-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Radio className="w-4 h-4 text-red-500 animate-pulse flex-shrink-0" />
              <span>Live Auctions & Mystery Boxes</span>
            </button>

            {/* Top specialized services */}
            <button
              type="button"
              onClick={() => handleNav('region-change')}
              className="min-h-[44px] px-3 py-2 rounded-xl text-left text-xs font-medium flex items-center gap-3 text-gray-300 hover:text-white hover:bg-white/5 transition-all cursor-pointer"
            >
              <div className="w-[38px] h-[38px] rounded-xl bg-indigo-950/70 border border-indigo-500/30 text-indigo-400 flex items-center justify-center flex-shrink-0 shadow-[0_0_10px_rgba(99,102,241,0.15)]">
                <Globe className="w-[18px] h-[18px]" strokeWidth={2} />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-bold text-white">Change Region (IND → PHP)</span>
                <span className="text-[10px] text-gray-400 truncate">Unlock 40% cheaper VP rates</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleNav('urgent-sale')}
              className="min-h-[44px] px-3 py-2 rounded-xl text-left text-xs font-medium flex items-center gap-3 text-gray-300 hover:text-white hover:bg-white/5 transition-all cursor-pointer"
            >
              <div className="w-[38px] h-[38px] rounded-xl bg-amber-950/70 border border-amber-500/30 text-amber-400 flex items-center justify-center flex-shrink-0 shadow-[0_0_10px_rgba(245,158,11,0.15)]">
                <Zap className="w-[18px] h-[18px]" strokeWidth={2} />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-bold text-white">Urgent Sale Offer</span>
                <span className="text-[10px] text-gray-400 truncate">Instant cash payout for your profile</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleNav('skins-exchange')}
              className="min-h-[44px] px-3 py-2 rounded-xl text-left text-xs font-medium flex items-center gap-3 text-gray-300 hover:text-white hover:bg-white/5 transition-all cursor-pointer"
            >
              <div className="w-[38px] h-[38px] rounded-xl bg-purple-950/70 border border-purple-500/30 text-purple-400 flex items-center justify-center flex-shrink-0 shadow-[0_0_10px_rgba(168,85,247,0.15)]">
                <ArrowLeftRight className="w-[18px] h-[18px]" strokeWidth={2} />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-bold text-white">Valo Skins Exchange</span>
                <span className="text-[10px] text-gray-400 truncate">P2P weapon trade &amp; swap escrow</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleNav('fresh-php')}
              className="min-h-[44px] px-3 py-2 rounded-xl text-left text-xs font-medium flex items-center gap-3 text-gray-300 hover:text-white hover:bg-white/5 transition-all cursor-pointer"
            >
              <div className="w-[38px] h-[38px] rounded-xl bg-cyan-950/70 border border-cyan-500/30 text-cyan-400 flex items-center justify-center flex-shrink-0 shadow-[0_0_10px_rgba(6,182,212,0.15)]">
                <UserRoundPlus className="w-[18px] h-[18px]" strokeWidth={2} />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-bold text-white">Fresh PHP Profile</span>
                <span className="text-[10px] text-gray-400 truncate">Clean unranked account for ₹499</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleNav('advertise')}
              className="min-h-[44px] px-3 py-2 rounded-xl text-left text-xs font-medium flex items-center gap-3 text-gray-300 hover:text-white hover:bg-white/5 transition-all cursor-pointer"
            >
              <div className="w-[38px] h-[38px] rounded-xl bg-fuchsia-950/70 border border-fuchsia-500/30 text-fuchsia-400 flex items-center justify-center flex-shrink-0 shadow-[0_0_10px_rgba(217,70,239,0.15)]">
                <Megaphone className="w-[18px] h-[18px]" strokeWidth={2} />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-bold text-white flex items-center gap-1.5">
                  <span>Advertise Profile Plans</span>
                  <span className="text-[8px] font-mono px-1.5 py-0.2 rounded bg-purple-900/80 text-purple-200 font-bold border border-purple-500/40">12 PLANS</span>
                </span>
                <span className="text-[10px] text-gray-400 truncate">WhatsApp Status, Channel &amp; Web promo</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleNav('advertise', 'trade-exchange-plans')}
              className="min-h-[44px] px-3 py-2 rounded-xl text-left text-xs font-medium flex items-center gap-3 text-gray-300 hover:text-white hover:bg-white/5 transition-all cursor-pointer"
            >
              <div className="w-[38px] h-[38px] rounded-xl bg-emerald-950/70 border border-emerald-500/30 text-emerald-400 flex items-center justify-center flex-shrink-0 shadow-[0_0_10px_rgba(16,185,129,0.15)]">
                <Repeat className="w-[18px] h-[18px]" strokeWidth={2} />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-bold text-white flex items-center gap-1.5">
                  <span>Trade / Exchange Plans</span>
                  <span className="text-[8px] font-mono px-1.5 py-0.2 rounded bg-emerald-950 text-emerald-300 font-bold border border-emerald-500/30">₹55 / ₹105</span>
                </span>
                <span className="text-[10px] text-gray-400 truncate">Story 24HR &amp; highlight promotion packages</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleNav('flexible-payment-plans')}
              className={`min-h-[44px] px-3 py-2 rounded-xl text-left text-xs font-medium flex items-center gap-3 transition-all cursor-pointer col-span-2 ${
                currentPage === 'flexible-payment-plans'
                  ? 'bg-purple-600/30 text-white font-bold border border-purple-500/40'
                  : 'text-gray-300 hover:text-white hover:bg-white/5 border border-purple-500/20'
              }`}
            >
              <div className="w-[38px] h-[38px] rounded-xl bg-violet-950/70 border border-violet-500/30 text-violet-400 flex items-center justify-center flex-shrink-0 shadow-[0_0_10px_rgba(139,92,246,0.15)]">
                <CalendarCheck className="w-[18px] h-[18px]" strokeWidth={2} />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-bold text-white">Flexible Payment Plans</span>
                <span className="text-[10px] text-gray-400 truncate">VP &amp; Guaranteed Profiles on easy EMI</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                if (onOpenTracking) onOpenTracking();
              }}
              className="min-h-[44px] px-3 py-2 rounded-xl text-left text-xs font-medium flex items-center gap-3 text-emerald-300 hover:text-white hover:bg-white/5 transition-all cursor-pointer col-span-2 border border-emerald-500/20 bg-emerald-950/20"
            >
              <div className="w-[38px] h-[38px] rounded-xl bg-emerald-950/70 border border-emerald-500/30 text-emerald-400 flex items-center justify-center flex-shrink-0 shadow-[0_0_10px_rgba(16,185,129,0.15)] relative">
                <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <PackageSearch className="w-[18px] h-[18px]" strokeWidth={2} />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-bold text-emerald-400 flex items-center gap-1.5">
                  <span>Track Live Order</span>
                  <span className="text-[8px] font-mono px-1.5 py-0.2 rounded bg-emerald-950 text-emerald-300 font-bold border border-emerald-500/40">ESCROW</span>
                </span>
                <span className="text-[10px] text-gray-400 truncate leading-tight">Lookup escrow order PINs &amp; status</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleNav('community')}
              className="min-h-[44px] px-3 py-2 rounded-xl text-left text-xs font-medium flex items-center gap-3 text-gray-300 hover:text-white hover:bg-white/5 transition-all cursor-pointer"
            >
              <div className="w-[38px] h-[38px] rounded-xl bg-blue-950/70 border border-blue-500/30 text-blue-400 flex items-center justify-center flex-shrink-0 shadow-[0_0_10px_rgba(59,130,246,0.15)]">
                <MessagesSquare className="w-[18px] h-[18px]" strokeWidth={2} />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-bold text-white">Community &amp; Discord</span>
                <span className="text-[10px] text-gray-400 truncate">Join official Discord &amp; WhatsApp desk</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleNav('support')}
              className="min-h-[44px] px-3 py-2 rounded-xl text-left text-xs font-medium flex items-center gap-3 text-gray-300 hover:text-white hover:bg-white/5 transition-all cursor-pointer"
            >
              <div className="w-[38px] h-[38px] rounded-xl bg-amber-950/70 border border-amber-500/30 text-amber-400 flex items-center justify-center flex-shrink-0 shadow-[0_0_10px_rgba(245,158,11,0.15)] relative">
                <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <Headset className="w-[18px] h-[18px]" strokeWidth={2} />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-bold text-white flex items-center gap-1.5">
                  <span>Dedicated Support</span>
                  <span className="text-[8px] font-mono px-1.5 py-0.2 rounded bg-amber-950 text-amber-300 font-bold border border-amber-500/40">24/7</span>
                </span>
                <span className="text-[10px] text-gray-400 truncate">Live executive assistance &amp; ticketing</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleNav('about')}
              className={`min-h-[44px] px-3 py-2 rounded-xl text-left text-xs font-medium flex items-center gap-3 transition-all cursor-pointer col-span-2 ${
                currentPage === 'about'
                  ? 'bg-purple-600/30 text-white font-bold border border-purple-500/40'
                  : 'text-gray-300 hover:text-white hover:bg-white/5 border border-purple-500/20'
              }`}
            >
              <div className="w-[38px] h-[38px] rounded-xl bg-purple-950/70 border border-purple-500/30 text-purple-400 flex items-center justify-center flex-shrink-0 shadow-[0_0_10px_rgba(168,85,247,0.15)]">
                <Info className="w-[18px] h-[18px]" strokeWidth={2} />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-bold text-white">About VIB</span>
                <span className="text-[10px] text-gray-400 truncate">Operating history, trust figures &amp; compliance</span>
              </div>
            </button>

            {/* All Services Directory at bottom */}
            <button
              type="button"
              onClick={() => handleNav('services')}
              className={`min-h-[44px] px-3 py-2.5 rounded-xl text-left text-xs font-medium flex items-center gap-3 transition-all cursor-pointer col-span-2 ${
                currentPage === 'services'
                  ? 'bg-purple-600/30 text-white font-bold border border-purple-500/40'
                  : 'text-purple-300 hover:text-white hover:bg-white/5 border border-purple-500/20'
              }`}
            >
              <div className="w-[38px] h-[38px] rounded-xl bg-purple-900/40 border border-purple-400/40 text-purple-300 flex items-center justify-center flex-shrink-0 shadow-[0_0_10px_rgba(168,85,247,0.15)]">
                <LayoutGrid className="w-[18px] h-[18px]" strokeWidth={2} />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-bold text-white">All Services Directory</span>
                <span className="text-[10px] text-gray-400 truncate">Complete VIB digital ecosystem overview</span>
              </div>
            </button>
          </div>

          {/* Mobile Auth & Settings Footer */}
          <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleSound}
                className="min-h-[44px] px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-xs text-gray-300 hover:text-white flex items-center gap-1.5"
              >
                {soundEnabled ? (
                  <>
                    <Volume2 className="w-4 h-4 text-fuchsia-400" />
                    <span>SFX On</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="w-4 h-4 text-gray-500" />
                    <span>SFX Off</span>
                  </>
                )}
              </button>
            </div>

            {user ? (
              <div className="flex items-center gap-1.5 flex-wrap">
                {isStaff ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      handleNav('admin');
                    }}
                    className="min-h-[44px] px-3 py-1.5 rounded-lg bg-amber-950/80 border border-amber-500/40 text-amber-300 text-xs font-bold font-rajdhani uppercase flex items-center gap-1.5"
                  >
                    <Award className="w-3.5 h-3.5" />
                    <span>Admin Console</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      handleNav('dashboard');
                    }}
                    className="min-h-[44px] px-3 py-1.5 rounded-lg bg-purple-950/80 border border-purple-500/40 text-purple-200 text-xs font-bold font-rajdhani uppercase flex items-center gap-1.5"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5" />
                    <span>Dashboard</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    logout();
                  }}
                  className="min-h-[44px] px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10 text-rose-300 text-xs font-bold font-rajdhani uppercase"
                >
                  Logout
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openAuthModal('login');
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-lg bg-white/5 border border-white/15 text-xs font-semibold text-gray-200"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openAuthModal('signup');
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-lg bg-[#8b5cf6] text-xs font-bold text-white shadow-[0_0_12px_rgba(139,92,246,0.4)]"
                >
                  Sign Up
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
    {/* Flow spacer so page content never jumps or shifts during auto-hide transitions */}
    <div
      style={{ height: closedHeaderHeight }}
      aria-hidden="true"
      className="w-full flex-shrink-0 pointer-events-none"
    />
  </>
  );
};
