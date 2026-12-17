import React, { useMemo, useState } from 'react';
import { Building2, Calendar, Check, MapPin, Plane, Search, Utensils } from 'lucide-react';
import { formatNumber } from '../../lib/exporters';
import { HotelOption, Program, SiteConfig } from '../../types';

interface TripsViewProps {
  programs: Program[];
  hotels: HotelOption[];
  siteConfig: SiteConfig;
  onBookProgram: (program: Program) => void;
  onBookHotel: (hotel: HotelOption) => void;
}

export const TripsView: React.FC<TripsViewProps> = ({
  programs,
  hotels,
  siteConfig,
  onBookProgram,
  onBookHotel,
}) => {
  const [mode, setMode] = useState<'trips' | 'hotels'>('trips');
  const [search, setSearch] = useState('');
  const [destFilter, setDestFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');

  const destinations = useMemo(
    () => Array.from(new Set(programs.map((p) => p.destination).filter(Boolean))),
    [programs]
  );

  const tripTypes = useMemo(
    () => Array.from(new Set(programs.map((p) => p.tripType).filter(Boolean))),
    [programs]
  );

  const filteredPrograms = useMemo(() => {
    const q = search.trim().toLowerCase();
    return programs.filter((p) => {
      if (destFilter !== 'all' && p.destination !== destFilter) return false;
      if (typeFilter !== 'all' && p.tripType !== typeFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.destination.toLowerCase().includes(q) ||
        p.hotel.toLowerCase().includes(q)
      );
    });
  }, [programs, search, destFilter, typeFilter]);

  const filteredHotels = useMemo(() => {
    const q = search.trim().toLowerCase();
    return hotels.filter((h) => {
      if (!q) return true;
      return h.title.toLowerCase().includes(q) || h.city.toLowerCase().includes(q);
    });
  }, [hotels, search]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-bold text-[#146C64] mb-1">{siteConfig.brandName}</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B3F3A]">
            الرحلات وبرامج السكن المتاحة
          </h1>
        </div>

        {hotels.length > 0 && (
          <div className="inline-flex p-1 rounded-xl bg-white border border-slate-200 self-start">
            <button
              type="button"
              onClick={() => setMode('trips')}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                mode === 'trips' ? 'bg-[#146C64] text-white' : 'text-slate-600 hover:text-[#112A28]'
              }`}
            >
              الرحلات المتكاملة ({programs.length})
            </button>
            <button
              type="button"
              onClick={() => setMode('hotels')}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                mode === 'hotels' ? 'bg-[#146C64] text-white' : 'text-slate-600 hover:text-[#112A28]'
              }`}
            >
              سكن فنادق فقط ({hotels.length})
            </button>
          </div>
        )}
      </div>

      {/* Filters Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 mb-8 grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="relative md:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              mode === 'trips' ? 'ابحث باسم الرحلة، الوجهة، أو الفندق...' : 'ابحث باسم الفندق أو المدينة...'
            }
            className="w-full pr-10 pl-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#146C64]"
          />
        </div>

        {mode === 'trips' && (
          <>
            <select
              value={destFilter}
              onChange={(e) => setDestFilter(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-[#146C64]"
            >
              <option value="all">جميع الوجهات</option>
              {destinations.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-[#146C64]"
            >
              <option value="all">جميع وسائل السفر</option>
              {tripTypes.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </>
        )}
      </div>

      {/* Trips Grid */}
      {mode === 'trips' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredPrograms.map((trip) => (
            <div
              key={trip.id}
              className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col sm:flex-row"
            >
              <div className="sm:w-56 h-56 sm:h-auto relative shrink-0 bg-slate-100">
                <img
                  src={trip.imgUrl || siteConfig.heroImg1}
                  alt={trip.title}
                  className="w-full h-full object-cover"
                />
                {trip.soldOut && (
                  <div className="absolute inset-0 bg-slate-900/65 flex items-center justify-center">
                    <span className="px-3.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold">
                      اكتمل العدد
                    </span>
                  </div>
                )}
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <div className="text-xs font-bold text-[#146C64] mb-1 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {trip.destination} · {trip.tripType} · {trip.duration}
                    </span>
                  </div>

                  <h3 className="font-bold text-lg text-[#112A28] mb-2">{trip.title}</h3>

                  <div className="space-y-1 text-xs text-slate-600 mb-3">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>
                        الذهاب: {trip.goHijri || trip.goGreg || '—'} · العودة:{' '}
                        {trip.retHijri || trip.retGreg || '—'}
                      </span>
                    </div>
                    {trip.hotel && (
                      <div className="flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{trip.hotel}</span>
                      </div>
                    )}
                    {trip.airline && (
                      <div className="flex items-center gap-1.5">
                        <Plane className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{trip.airline}</span>
                      </div>
                    )}
                    {trip.mealOption !== 'none' && (
                      <div className="flex items-center gap-1.5 text-emerald-700 font-semibold">
                        <Utensils className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {trip.mealOption === 'free'
                            ? `يشمل الوجبات: ${trip.mealDesc || 'مجاناً'}`
                            : `الوجبات اختيارية: ${trip.mealDesc || ''} (${formatNumber(trip.mealPrice)} ر.س)`}
                        </span>
                      </div>
                    )}
                  </div>

                  {trip.features && trip.features.length > 0 && (
                    <div className="grid grid-cols-2 gap-1.5 mb-3">
                      {trip.features.slice(0, 4).map((feat, i) => (
                        <div key={i} className="flex items-center gap-1 text-[11px] text-slate-600">
                          <Check className="w-3.5 h-3.5 text-[#146C64] shrink-0" />
                          <span className="truncate">{feat}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Room Tiers Compact Table */}
                  <div className="grid grid-cols-5 gap-1 bg-[#F6F9F8] border border-slate-200/80 rounded-xl p-2 text-center">
                    {(['5', '4', '3', '2', '1'] as const).map((cap) => {
                      const val = Number(trip.prices?.[cap] || 0);
                      const label =
                        cap === '5'
                          ? 'خماسي'
                          : cap === '4'
                          ? 'رباعي'
                          : cap === '3'
                          ? 'ثلاثي'
                          : cap === '2'
                          ? 'ثنائي'
                          : 'فردي';
                      return (
                        <div key={cap}>
                          <div className="text-[10px] text-slate-500">{label}</div>
                          <div className="text-xs font-bold text-[#0B3F3A] tabular-nums">
                            {val > 0 ? formatNumber(val) : '—'}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100">
                  <span className="text-xs text-slate-500">
                    {trip.transportOnly && trip.transportOnlyPrice > 0
                      ? `يتوفر مواصلات فقط: ${formatNumber(trip.transportOnlyPrice)} ر.س`
                      : 'الأسعار للشخص الواحد بالريال'}
                  </span>
                  <button
                    type="button"
                    disabled={trip.soldOut}
                    onClick={() => onBookProgram(trip)}
                    className="px-5 py-2.5 rounded-xl bg-[#146C64] hover:bg-[#0F524C] text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer disabled:bg-slate-300 disabled:cursor-not-allowed shrink-0"
                  >
                    {trip.soldOut ? 'اكتمل العدد' : 'احجز الآن'}
                  </button>
                </div>
              </div>
            </div>
          ))}

          {filteredPrograms.length === 0 && (
            <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-10 text-center text-slate-500 text-sm">
              لا توجد رحلات مطابقة لخيارات البحث الحالية.
            </div>
          )}
        </div>
      )}

      {/* Hotels Only Grid */}
      {mode === 'hotels' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredHotels.map((hotel) => (
            <div
              key={hotel.id}
              className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="h-48 bg-slate-100">
                  <img
                    src={hotel.imgUrl || siteConfig.heroImg2}
                    alt={hotel.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5">
                  <div className="text-xs font-bold text-[#146C64] mb-1">{hotel.city}</div>
                  <h3 className="font-bold text-lg text-[#112A28] mb-2">{hotel.title}</h3>
                  <p className="text-xs text-slate-600 mb-4 leading-relaxed">{hotel.notes}</p>
                  <div className="grid grid-cols-5 gap-1 bg-[#F6F9F8] border border-slate-200/80 rounded-xl p-2 text-center">
                    {(['5', '4', '3', '2', '1'] as const).map((cap) => (
                      <div key={cap}>
                        <div className="text-[10px] text-slate-500">{cap} أسرّة</div>
                        <div className="text-xs font-bold text-[#0B3F3A] tabular-nums">
                          {Number(hotel.prices?.[cap] || 0) > 0
                            ? formatNumber(hotel.prices[cap])
                            : '—'}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="p-5 pt-0">
                <button
                  type="button"
                  onClick={() => onBookHotel(hotel)}
                  className="w-full py-2.5 rounded-xl bg-[#146C64] hover:bg-[#0F524C] text-white text-sm font-bold transition-colors cursor-pointer"
                >
                  حجز سكن فقط
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
