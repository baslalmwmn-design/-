import React from 'react';
import {
  ArrowLeft,
  Bell,
  Calendar,
  Compass,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { formatNumber } from '../../lib/exporters';
import { Program, SiteConfig } from '../../types';

interface HomeViewProps {
  siteConfig: SiteConfig;
  programs: Program[];
  onBrowseTrips: () => void;
  onBookProgram: (program: Program) => void;
  onOpenClientPortal: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  siteConfig,
  programs,
  onBrowseTrips,
  onBookProgram,
  onOpenClientPortal,
}) => {
  const featuredPrograms = programs.slice(0, 3);

  return (
    <div className="bg-[#F6F9F8] text-[#112A28]">
      {/* Hero Section with 3-Panel Diagonal Collage */}
      <section className="relative overflow-hidden bg-[#0B3F3A] text-white">
        {/* Background 3-Panel Collage */}
        <div className="grid grid-cols-1 md:grid-cols-3 h-[540px] sm:h-[600px] w-full">
          <div className="relative h-full overflow-hidden hero-clip-right hidden md:block">
            <img
              src={siteConfig.heroImg1}
              alt="مكة المكرمة"
              className="w-full h-full object-cover scale-105"
            />
            <div className="absolute inset-0 bg-[#0B3F3A]/45" />
          </div>
          <div className="relative h-full overflow-hidden hero-clip-center">
            <img
              src={siteConfig.heroImg2}
              alt="المدينة المنورة"
              className="w-full h-full object-cover scale-105"
            />
            <div className="absolute inset-0 bg-[#0B3F3A]/55" />
          </div>
          <div className="relative h-full overflow-hidden hero-clip-left hidden md:block">
            <img
              src={siteConfig.heroImg3}
              alt="المسجد الحرام والمسجد النبوي"
              className="w-full h-full object-cover scale-105"
            />
            <div className="absolute inset-0 bg-[#0B3F3A]/45" />
          </div>
        </div>

        {/* Gradient Scrim + Hero Content */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#072926] via-[#0B3F3A]/55 to-[#072926]/65 flex items-center">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 w-full py-12">
            <div className="max-w-2xl">
              <div className="text-xs sm:text-sm font-semibold text-[#E8C87A] tracking-wide mb-3 flex items-center gap-2">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>{siteConfig.heroBadge}</span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight text-white mb-4">
                {siteConfig.heroTitle}
              </h1>

              <p className="text-sm sm:text-base text-slate-100/90 leading-relaxed mb-8 max-w-xl">
                {siteConfig.heroSubtitle}
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onBrowseTrips}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#C89D46] hover:bg-[#B88D38] text-[#092C29] font-extrabold text-sm sm:text-base transition-colors cursor-pointer"
                >
                  <span>استعرض الرحلات المتاحة</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={onOpenClientPortal}
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white/12 hover:bg-white/20 border border-white/25 text-white font-semibold text-sm transition-colors backdrop-blur-xs cursor-pointer"
                >
                  <Bell className="w-4 h-4 text-[#E8C87A]" />
                  <span>بوابة العميل والإشعارات</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Campaign Pillars */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 -mt-8 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-[#146C64]/10 text-[#146C64] flex items-center justify-center shrink-0">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-[#112A28]">حجز مرن متعدد الغرف</h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                اختر نوع الغرفة المناسب لعائلتك أو سجل كمقعد مواصلات فقط مع احتساب فوري للتكلفة.
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-[#C89D46]/15 text-[#8A671E] flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-[#112A28]">إشعارات مباشرة لحالة الطلب</h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                يصلك إشعار فوري عند اعتماد الحجز وتخصيص الباص والغرفة، بالإضافة لرسائل المشرفين.
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-[#112A28]">دخول محفوظ عبر حساب جوجل</h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                سجّل دخولك مرة واحدة لمتابعة جميع طلباتك وبيانات الزوار وإشعارات الرحلات القادمة.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Upcoming Trips */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold text-[#146C64] mb-1">برامج حملة سفراء العليوات بالقطيف</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0B3F3A]">
              الرحلات المميزة القادمة
            </h2>
          </div>
          <button
            type="button"
            onClick={onBrowseTrips}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#146C64] hover:text-[#0B3F3A] cursor-pointer"
          >
            <span>عرض جميع الرحلات</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {featuredPrograms.map((trip) => {
            const minPrice = Math.min(
              ...Object.values(trip.prices || {}).filter((n) => Number(n) > 0),
              0
            );
            const displayMin =
              Object.values(trip.prices || {}).filter((n) => Number(n) > 0).length > 0
                ? Math.min(...Object.values(trip.prices || {}).filter((n) => Number(n) > 0))
                : minPrice;

            return (
              <div
                key={trip.id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col hover:border-[#146C64]/50 transition-colors"
              >
                <div className="relative h-52 bg-slate-100 overflow-hidden">
                  <img
                    src={trip.imgUrl || siteConfig.heroImg1}
                    alt={trip.title}
                    className="w-full h-full object-cover"
                  />
                  {trip.soldOut && (
                    <div className="absolute inset-0 bg-slate-900/60 flex items-center justify-center">
                      <span className="px-4 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold">
                        اكتمل العدد
                      </span>
                    </div>
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  <div className="text-xs font-semibold text-[#146C64] mb-1.5">
                    {trip.destination} · {trip.tripType} · {trip.duration}
                  </div>
                  <h3 className="font-bold text-lg text-[#112A28] mb-2 leading-snug">
                    {trip.title}
                  </h3>
                  <div className="text-xs text-slate-600 flex items-center gap-1.5 mb-2">
                    <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>
                      الذهاب: {trip.goHijri || trip.goGreg || 'يحدد لاحقاً'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 line-clamp-2 mb-4 flex-1">
                    {trip.hotel || trip.notes}
                  </p>

                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[11px] text-slate-500 block">تبدأ من</span>
                      <span className="text-lg font-extrabold text-[#0B3F3A] tabular-nums">
                        {formatNumber(displayMin)} <span className="text-xs font-semibold">ر.س</span>
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={trip.soldOut}
                      onClick={() => onBookProgram(trip)}
                      className="px-4 py-2.5 rounded-xl bg-[#146C64] hover:bg-[#0F524C] text-white text-xs font-bold transition-colors cursor-pointer disabled:bg-slate-300 disabled:cursor-not-allowed"
                    >
                      {trip.soldOut ? 'مغلق' : 'احجز الآن'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Latest Trips Gallery */}
      <section className="bg-white border-y border-slate-200/80 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-8">
            <p className="text-xs font-bold text-[#C89D46] mb-1">رحلات الحرمين الشريفين</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0B3F3A]">
              برامج مكة المكرمة والمدينة المنورة
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {siteConfig.latestTrips.map((item) => (
              <div
                key={item.id}
                onClick={onBrowseTrips}
                className="group rounded-2xl overflow-hidden border border-slate-200 bg-[#F6F9F8] cursor-pointer"
              >
                <div className="h-44 overflow-hidden">
                  <img
                    src={item.imgUrl}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="p-4">
                  <div className="text-[11px] font-bold text-[#146C64] mb-1">{item.category}</div>
                  <h3 className="font-bold text-sm text-[#112A28] mb-1">{item.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.subtitle}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#0B3F3A] text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <div className="flex items-center gap-3 mb-3">
              <img
                src={siteConfig.logoUrl}
                alt={siteConfig.brandName}
                className="w-12 h-12 rounded-xl object-cover bg-white p-0.5"
              />
              <div>
                <div className="font-bold text-lg">{siteConfig.brandName}</div>
                <div className="text-xs text-emerald-200/80">{siteConfig.brandSub}</div>
              </div>
            </div>
            <p className="text-xs text-slate-200/80 leading-relaxed">{siteConfig.footerDesc}</p>
          </div>

          <div className="space-y-2.5 text-xs">
            <h4 className="font-bold text-sm text-[#E8C87A] mb-3">التواصل والاستفسار</h4>
            <div className="flex items-center gap-2 text-slate-100">
              <Phone className="w-4 h-4 text-[#E8C87A]" />
              <span dir="ltr">{siteConfig.phone1}</span>
              {siteConfig.phone2 && (
                <>
                  <span>·</span>
                  <span dir="ltr">{siteConfig.phone2}</span>
                </>
              )}
            </div>
            <div className="flex items-center gap-2 text-slate-100">
              <Mail className="w-4 h-4 text-[#E8C87A]" />
              <span dir="ltr">{siteConfig.email}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-100">
              <MapPin className="w-4 h-4 text-[#E8C87A]" />
              <span>{siteConfig.address}</span>
            </div>
          </div>

          <div className="space-y-3 text-xs">
            <h4 className="font-bold text-sm text-[#E8C87A]">روابط سريعة</h4>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onBrowseTrips}
                className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold cursor-pointer"
              >
                الرحلات المتاحة
              </button>
              <button
                type="button"
                onClick={onOpenClientPortal}
                className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold cursor-pointer"
              >
                حسابي وطلباتي
              </button>
            </div>
            <p className="text-[11px] text-slate-300/75 pt-2">
              © {new Date().getFullYear()} {siteConfig.brandName} — جميع الحقوق محفوظة.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};
