import React from 'react';
import { Bell, LayoutDashboard, LogIn, User } from 'lucide-react';
import { SiteConfig, UserProfile } from '../../types';

export type AppView = 'home' | 'trips' | 'client' | 'admin';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onOpenBooking: () => void;
  onOpenAuth: () => void;
  siteConfig: SiteConfig;
  userProfile: UserProfile | null;
  isAdmin: boolean;
  unreadCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeView,
  onNavigate,
  onOpenBooking,
  onOpenAuth,
  siteConfig,
  userProfile,
  isAdmin,
  unreadCount,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-18 flex items-center justify-between gap-4">
        {/* Zone 1: Brand Logo & Title */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex items-center gap-3 text-right shrink-0 cursor-pointer"
        >
          <img
            src={siteConfig.logoUrl}
            alt={siteConfig.brandName}
            className="w-11 h-11 rounded-xl object-cover border border-slate-200 bg-white shadow-xs"
          />
          <div className="leading-tight">
            <div className="font-extrabold text-sm sm:text-base text-[#0B3F3A] whitespace-nowrap">
              {siteConfig.brandName}
            </div>
            <div className="text-[11px] text-slate-500 hidden sm:block whitespace-nowrap">
              {siteConfig.brandSub}
            </div>
          </div>
        </button>

        {/* Zone 2: Navigation Links */}
        <nav className="hidden md:flex items-center gap-1">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className={`px-3.5 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeView === 'home'
                ? 'bg-[#146C64]/10 text-[#0F524C]'
                : 'text-slate-600 hover:text-[#0F524C] hover:bg-slate-50'
            }`}
          >
            الرئيسية
          </button>
          <button
            type="button"
            onClick={() => onNavigate('trips')}
            className={`px-3.5 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeView === 'trips'
                ? 'bg-[#146C64]/10 text-[#0F524C]'
                : 'text-slate-600 hover:text-[#0F524C] hover:bg-slate-50'
            }`}
          >
            الرحلات المتاحة
          </button>
          <button
            type="button"
            onClick={() => {
              if (userProfile) onNavigate('client');
              else onOpenAuth();
            }}
            className={`px-3.5 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeView === 'client'
                ? 'bg-[#146C64]/10 text-[#0F524C]'
                : 'text-slate-600 hover:text-[#0F524C] hover:bg-slate-50'
            }`}
          >
            <span>حسابي وطلباتي</span>
            {unreadCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-rose-600 text-white text-[11px] font-bold tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className={`px-3.5 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center gap-1.5 ${
                activeView === 'admin'
                  ? 'bg-[#C89D46]/15 text-[#8A671E]'
                  : 'text-slate-700 hover:bg-amber-50'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>لوحة الإدارة</span>
            </button>
          )}
        </nav>

        {/* Zone 3: Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {userProfile ? (
            <button
              type="button"
              onClick={() => onNavigate('client')}
              className="relative inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-[#112A28] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {unreadCount > 0 ? (
                <Bell className="w-4 h-4 text-rose-600" />
              ) : (
                <User className="w-4 h-4 text-[#146C64]" />
              )}
              <span className="max-w-24 truncate hidden sm:inline">{userProfile.displayName}</span>
              {unreadCount > 0 && (
                <span className="w-2 h-2 rounded-full bg-rose-600 sm:hidden" />
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-[#112A28] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="w-4 h-4 text-[#146C64]" />
              <span>دخول العميل</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenBooking}
            className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-[#146C64] hover:bg-[#0F524C] text-white text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            احجز رحلتك
          </button>
        </div>
      </div>

      {/* Mobile Compact Navigation Row */}
      <div className="md:hidden border-t border-slate-100 px-3 py-2 flex items-center justify-around gap-1 bg-white">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className={`flex-1 py-1.5 rounded-lg text-xs font-semibold ${
            activeView === 'home' ? 'bg-[#146C64]/10 text-[#0F524C]' : 'text-slate-600'
          }`}
        >
          الرئيسية
        </button>
        <button
          type="button"
          onClick={() => onNavigate('trips')}
          className={`flex-1 py-1.5 rounded-lg text-xs font-semibold ${
            activeView === 'trips' ? 'bg-[#146C64]/10 text-[#0F524C]' : 'text-slate-600'
          }`}
        >
          الرحلات
        </button>
        <button
          type="button"
          onClick={() => (userProfile ? onNavigate('client') : onOpenAuth())}
          className={`flex-1 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 ${
            activeView === 'client' ? 'bg-[#146C64]/10 text-[#0F524C]' : 'text-slate-600'
          }`}
        >
          <span>حسابي</span>
          {unreadCount > 0 && (
            <span className="px-1.5 rounded-full bg-rose-600 text-white text-[10px]">
              {unreadCount}
            </span>
          )}
        </button>
        {isAdmin && (
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold ${
              activeView === 'admin' ? 'bg-amber-100 text-amber-900' : 'text-amber-700'
            }`}
          >
            الإدارة
          </button>
        )}
      </div>
    </header>
  );
};
