import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Download,
  Edit3,
  Image as ImageIcon,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { CAMPAIGN_LOGO_URL } from '../../lib/defaults';
import { exportElementAsPng, formatNumber } from '../../lib/exporters';
import {
  deleteHotelOptionById,
  deleteProgramById,
  saveHotelOption,
  saveProgram,
} from '../../lib/firestoreService';
import { HotelOption, Program, SiteConfig, TripLeg } from '../../types';

interface TripsHotelsTabProps {
  programs: Program[];
  hotels: HotelOption[];
  siteConfig: SiteConfig;
  onRefresh: () => Promise<void>;
}

const EMPTY_PROGRAM: Program = {
  id: '',
  key: '',
  title: '',
  destination: 'مكة المكرمة',
  tripType: 'باص VIP',
  goHijri: '',
  goGreg: '',
  retHijri: '',
  retGreg: '',
  duration: '',
  hotel: '',
  airline: '',
  imgUrl: '/src/assets/images/hero_makkah_kaaba_1797528617137.jpg',
  notes: '',
  order: 10,
  soldOut: false,
  mealOption: 'none',
  mealDesc: '',
  mealPrice: 0,
  extraSeatPrice: 0,
  transportOnly: false,
  transportOnlyPrice: 0,
  prices: { '5': 0, '4': 0, '3': 0, '2': 0, '1': 0 },
  features: [],
  legs: [],
};

const EMPTY_HOTEL: HotelOption = {
  id: '',
  title: '',
  city: 'مكة المكرمة',
  imgUrl: '/src/assets/images/hero_madinah_nabawi_1797528617310.jpg',
  notes: '',
  order: 10,
  prices: { '5': 0, '4': 0, '3': 0, '2': 0, '1': 0 },
};

export const TripsHotelsTab: React.FC<TripsHotelsTabProps> = ({
  programs,
  hotels,
  siteConfig,
  onRefresh,
}) => {
  const [subTab, setSubTab] = useState<'programs' | 'hotels'>('programs');
  const [progModal, setProgModal] = useState<Program | null>(null);
  const [isNewProg, setIsNewProg] = useState(false);
  const [featuresText, setFeaturesText] = useState('');
  const [hotelModal, setHotelModal] = useState<HotelOption | null>(null);
  const [isNewHotel, setIsNewHotel] = useState(false);
  const [posterProg, setPosterProg] = useState<Program | null>(null);
  const [saving, setSaving] = useState(false);
  const posterRef = useRef<HTMLDivElement>(null);

  const openProgramModal = (prog?: Program) => {
    if (prog) {
      setProgModal({
        ...prog,
        prices: { ...prog.prices },
        features: [...(prog.features || [])],
        legs: [...(prog.legs || [])],
      });
      setFeaturesText((prog.features || []).join('\n'));
      setIsNewProg(false);
    } else {
      const nextOrder = programs.length + 1;
      const key = `prog_${Date.now().toString(36)}`;
      setProgModal({ ...EMPTY_PROGRAM, id: key, key, order: nextOrder });
      setFeaturesText('إرشاد ديني متواصل\nسكن قريب من الحرم\nباصات حديثة ومريحة');
      setIsNewProg(true);
    }
  };

  const handleSaveProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!progModal) return;
    setSaving(true);
    try {
      const features = featuresText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      await saveProgram({ ...progModal, features }, isNewProg);
      setProgModal(null);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async (prog: Program) => {
    const newKey = `prog_${Date.now().toString(36)}`;
    await saveProgram(
      {
        ...prog,
        id: newKey,
        key: newKey,
        title: `${prog.title} (نسخة)`,
        order: programs.length + 1,
      },
      true
    );
    await onRefresh();
  };

  const handleReorder = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= programs.length) return;
    const a = programs[idx];
    const b = programs[target];
    await saveProgram({ ...a, order: target + 1 }, false);
    await saveProgram({ ...b, order: idx + 1 }, false);
    await onRefresh();
  };

  const handleToggleSoldOut = async (prog: Program) => {
    await saveProgram({ ...prog, soldOut: !prog.soldOut }, false);
    await onRefresh();
  };

  const handleDeleteProg = async (id: string) => {
    await deleteProgramById(id);
    await onRefresh();
  };

  const openHotelModal = (hotel?: HotelOption) => {
    if (hotel) {
      setHotelModal({ ...hotel, prices: { ...hotel.prices } });
      setIsNewHotel(false);
    } else {
      const id = `hotel_${Date.now().toString(36)}`;
      setHotelModal({ ...EMPTY_HOTEL, id, order: hotels.length + 1 });
      setIsNewHotel(true);
    }
  };

  const handleSaveHotel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hotelModal) return;
    setSaving(true);
    try {
      await saveHotelOption(hotelModal, isNewHotel);
      setHotelModal(null);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const addLeg = () => {
    if (!progModal) return;
    const next: TripLeg[] = [...(progModal.legs || []), { country: '', hotel: '', nights: '' }];
    setProgModal({ ...progModal, legs: next });
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-white border border-slate-200">
          <button
            type="button"
            onClick={() => setSubTab('programs')}
            className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
              subTab === 'programs' ? 'bg-[#146C64] text-white' : 'text-slate-600'
            }`}
          >
            الرحلات والبرامج ({programs.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('hotels')}
            className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
              subTab === 'hotels' ? 'bg-[#146C64] text-white' : 'text-slate-600'
            }`}
          >
            باقات السكن فقط ({hotels.length})
          </button>
        </div>

        {subTab === 'programs' ? (
          <button
            type="button"
            onClick={() => openProgramModal()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#146C64] text-white text-xs font-bold hover:bg-[#0F524C] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة رحلة جديدة</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => openHotelModal()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#146C64] text-white text-xs font-bold hover:bg-[#0F524C] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة فندق جديد</span>
          </button>
        )}
      </div>

      {/* Programs List */}
      {subTab === 'programs' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {programs.map((p, idx) => (
            <div
              key={p.id}
              className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between gap-4"
            >
              <div className="flex gap-4">
                <img
                  src={p.imgUrl || siteConfig.heroImg1}
                  alt={p.title}
                  className="w-24 h-24 rounded-xl object-cover border border-slate-200 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-[11px] font-bold text-[#146C64]">
                    {p.destination} · {p.tripType} · ترتيب #{p.order}
                  </div>
                  <h4 className="font-bold text-sm text-[#112A28] mt-0.5">{p.title}</h4>
                  <div className="text-xs text-slate-500 mt-1">
                    {p.goHijri || p.goGreg || '—'} · {p.duration}
                  </div>
                  <div className="text-xs text-slate-600 mt-1 tabular-nums">
                    خماسي: {formatNumber(p.prices['5'])} · ثنائي: {formatNumber(p.prices['2'])} ر.س
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => openProgramModal(p)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" /> تعديل
                </button>
                <button
                  type="button"
                  onClick={() => setPosterProg(p)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#C89D46]/15 text-[#8A671E] text-xs font-bold hover:bg-[#C89D46]/25 cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5" /> إعلان
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleSoldOut(p)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                    p.soldOut
                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  }`}
                >
                  {p.soldOut ? 'مغلق (اكتمل)' : 'متاح للحجز'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDuplicate(p)}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                  title="نسخ الرحلة"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleReorder(idx, -1)}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                  title="تقديم للأعلى"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleReorder(idx, 1)}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                  title="تأخير للأسفل"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteProg(p.id)}
                  className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer mr-auto"
                  title="حذف"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Hotels List */}
      {subTab === 'hotels' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {hotels.map((h) => (
            <div key={h.id} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
              <div className="flex gap-3">
                <img
                  src={h.imgUrl || siteConfig.heroImg2}
                  alt={h.title}
                  className="w-16 h-16 rounded-xl object-cover shrink-0"
                />
                <div>
                  <div className="text-[11px] font-bold text-[#146C64]">{h.city}</div>
                  <h4 className="font-bold text-sm">{h.title}</h4>
                  <div className="text-xs text-slate-500 mt-1 tabular-nums">
                    من {formatNumber(h.prices['1'] || h.prices['2'])} ر.س / ليلة
                  </div>
                </div>
              </div>
              <div className="flex gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => openHotelModal(h)}
                  className="flex-1 py-1.5 rounded-lg border border-slate-200 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                >
                  تعديل
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteHotelOptionById(h.id);
                    await onRefresh();
                  }}
                  className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-700 text-xs font-bold hover:bg-rose-50 cursor-pointer"
                >
                  حذف
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit/Add Program Modal */}
      {progModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveProgram}
            className="bg-white rounded-2xl border border-slate-200 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-xl"
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h4 className="font-bold text-base text-[#0B3F3A]">
                {isNewProg ? 'إضافة رحلة جديدة' : `تعديل: ${progModal.title}`}
              </h4>
              <button type="button" onClick={() => setProgModal(null)} className="cursor-pointer">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-bold mb-1">اسم الرحلة *</label>
                  <input
                    type="text"
                    required
                    value={progModal.title}
                    onChange={(e) => setProgModal({ ...progModal, title: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">الوجهة</label>
                  <input
                    type="text"
                    value={progModal.destination}
                    onChange={(e) => setProgModal({ ...progModal, destination: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">وسيلة السفر</label>
                  <input
                    type="text"
                    value={progModal.tripType}
                    onChange={(e) => setProgModal({ ...progModal, tripType: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">تاريخ الذهاب (هجري)</label>
                  <input
                    type="text"
                    value={progModal.goHijri}
                    onChange={(e) => setProgModal({ ...progModal, goHijri: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">تاريخ العودة (هجري)</label>
                  <input
                    type="text"
                    value={progModal.retHijri}
                    onChange={(e) => setProgModal({ ...progModal, retHijri: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">المدة</label>
                  <input
                    type="text"
                    value={progModal.duration}
                    onChange={(e) => setProgModal({ ...progModal, duration: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">الفندق الرئيسي</label>
                  <input
                    type="text"
                    value={progModal.hotel}
                    onChange={(e) => setProgModal({ ...progModal, hotel: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-bold mb-1">رابط صورة الغلاف</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={progModal.imgUrl}
                    onChange={(e) => setProgModal({ ...progModal, imgUrl: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-left"
                  />
                </div>
              </div>

              {/* Room Prices */}
              <div>
                <div className="font-bold mb-2">أسعار الغرف للشخص الواحد (ر.س)</div>
                <div className="grid grid-cols-5 gap-2">
                  {(['5', '4', '3', '2', '1'] as const).map((cap) => (
                    <div key={cap}>
                      <label className="block text-[11px] text-slate-500 mb-1">{cap} أشخاص</label>
                      <input
                        type="number"
                        value={progModal.prices[cap] || 0}
                        onChange={(e) =>
                          setProgModal({
                            ...progModal,
                            prices: { ...progModal.prices, [cap]: Number(e.target.value || 0) },
                          })
                        }
                        className="w-full px-2 py-2 rounded-lg border border-slate-200 tabular-nums"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Transport & Meals */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-[#F6F9F8]">
                <div>
                  <label className="block font-bold mb-1">سعر المقعد الإضافي</label>
                  <input
                    type="number"
                    value={progModal.extraSeatPrice}
                    onChange={(e) =>
                      setProgModal({ ...progModal, extraSeatPrice: Number(e.target.value || 0) })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">نظام الوجبات</label>
                  <select
                    value={progModal.mealOption}
                    onChange={(e) =>
                      setProgModal({
                        ...progModal,
                        mealOption: e.target.value as Program['mealOption'],
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
                  >
                    <option value="none">بدون وجبات</option>
                    <option value="free">وجبات مجانية مشمولة</option>
                    <option value="ondemand">وجبات اختيارية مدفوعة</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">سعر الوجبة الاختيارية</label>
                  <input
                    type="number"
                    value={progModal.mealPrice}
                    onChange={(e) =>
                      setProgModal({ ...progModal, mealPrice: Number(e.target.value || 0) })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex items-center gap-2 font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={progModal.transportOnly}
                    onChange={(e) =>
                      setProgModal({ ...progModal, transportOnly: e.target.checked })
                    }
                    className="accent-[#146C64]"
                  />
                  <span>السماح بحجز مواصلات فقط</span>
                </label>
                {progModal.transportOnly && (
                  <input
                    type="number"
                    value={progModal.transportOnlyPrice}
                    onChange={(e) =>
                      setProgModal({
                        ...progModal,
                        transportOnlyPrice: Number(e.target.value || 0),
                      })
                    }
                    placeholder="سعر مقعد المواصلات فقط"
                    className="px-3 py-2 rounded-lg border border-slate-200"
                  />
                )}
              </div>

              {/* Multi-leg Destinations */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold">محطات الرحلة والفنادق المتعددة</span>
                  <button
                    type="button"
                    onClick={addLeg}
                    className="text-[#146C64] font-bold hover:underline cursor-pointer"
                  >
                    + إضافة محطة
                  </button>
                </div>
                {(progModal.legs || []).map((leg, i) => (
                  <div key={i} className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={leg.country}
                      onChange={(e) => {
                        const next = [...(progModal.legs || [])];
                        next[i] = { ...leg, country: e.target.value };
                        setProgModal({ ...progModal, legs: next });
                      }}
                      placeholder="المدينة"
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200"
                    />
                    <input
                      type="text"
                      value={leg.hotel}
                      onChange={(e) => {
                        const next = [...(progModal.legs || [])];
                        next[i] = { ...leg, hotel: e.target.value };
                        setProgModal({ ...progModal, legs: next });
                      }}
                      placeholder="الفندق"
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200"
                    />
                    <input
                      type="text"
                      value={leg.nights}
                      onChange={(e) => {
                        const next = [...(progModal.legs || [])];
                        next[i] = { ...leg, nights: e.target.value };
                        setProgModal({ ...progModal, legs: next });
                      }}
                      placeholder="عدد الليالي"
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200"
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="block font-bold mb-1">مميزات الرحلة (كل ميزة في سطر)</label>
                <textarea
                  rows={3}
                  value={featuresText}
                  onChange={(e) => setFeaturesText(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>

              <div>
                <label className="block font-bold mb-1">ملاحظات إضافية</label>
                <textarea
                  rows={2}
                  value={progModal.notes}
                  onChange={(e) => setProgModal({ ...progModal, notes: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setProgModal(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-[#146C64] text-white text-xs font-bold cursor-pointer"
              >
                {saving ? 'جاري الحفظ...' : 'حفظ الرحلة'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Hotel Modal */}
      {hotelModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveHotel}
            className="bg-white rounded-2xl border border-slate-200 w-full max-w-md p-6 space-y-4 shadow-xl text-xs"
          >
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-base text-[#0B3F3A]">بيانات الفندق</h4>
              <button type="button" onClick={() => setHotelModal(null)} className="cursor-pointer">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div>
              <label className="block font-bold mb-1">اسم الفندق *</label>
              <input
                type="text"
                required
                value={hotelModal.title}
                onChange={(e) => setHotelModal({ ...hotelModal, title: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">المدينة *</label>
              <input
                type="text"
                required
                value={hotelModal.city}
                onChange={(e) => setHotelModal({ ...hotelModal, city: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
            <div className="grid grid-cols-5 gap-2">
              {(['5', '4', '3', '2', '1'] as const).map((cap) => (
                <div key={cap}>
                  <label className="block text-[10px] text-slate-500 mb-1">{cap} أسرّة</label>
                  <input
                    type="number"
                    value={hotelModal.prices[cap] || 0}
                    onChange={(e) =>
                      setHotelModal({
                        ...hotelModal,
                        prices: { ...hotelModal.prices, [cap]: Number(e.target.value || 0) },
                      })
                    }
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-200"
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setHotelModal(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#146C64] text-white font-bold cursor-pointer"
              >
                حفظ الفندق
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Ad Poster Designer Modal */}
      {posterProg && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
            <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between">
              <h4 className="font-bold text-sm text-[#0B3F3A]">مصمم إعلان الرحلة الترويجي</h4>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => posterRef.current && exportElementAsPng(posterRef.current, `إعلان-${posterProg.key}`)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#146C64] text-white text-xs font-bold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>تنزيل PNG</span>
                </button>
                <button type="button" onClick={() => setPosterProg(null)} className="cursor-pointer">
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>
            </div>

            <div className="p-5 bg-slate-100 flex justify-center">
              <div
                ref={posterRef}
                dir="rtl"
                className="w-[380px] rounded-2xl overflow-hidden bg-[#0B3F3A] text-white border-4 border-[#C89D46]"
              >
                <div className="relative h-48">
                  <img
                    src={posterProg.imgUrl || siteConfig.heroImg1}
                    alt={posterProg.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B3F3A] via-transparent to-black/40" />
                  <div className="absolute top-3 right-3 flex items-center gap-2 bg-white/95 text-[#0B3F3A] px-2.5 py-1 rounded-xl shadow">
                    <img src={CAMPAIGN_LOGO_URL} alt="شعار" className="w-7 h-7 rounded-lg object-cover" />
                    <span className="font-extrabold text-[11px]">{siteConfig.brandName}</span>
                  </div>
                </div>
                <div className="p-5 space-y-3 text-center">
                  <div className="text-xs font-bold text-[#E8C87A]">
                    {posterProg.destination} · {posterProg.tripType} · {posterProg.duration}
                  </div>
                  <h3 className="font-display text-2xl font-bold leading-snug">{posterProg.title}</h3>
                  <div className="text-xs text-emerald-100">
                    الانطلاق: {posterProg.goHijri || posterProg.goGreg}
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 bg-white/10 rounded-xl p-2.5 text-xs">
                    {(['5', '4', '3', '2'] as const).map((c) => (
                      <div key={c}>
                        <div className="text-[10px] text-[#E8C87A]">{c} أسرّة</div>
                        <div className="font-extrabold tabular-nums">
                          {formatNumber(posterProg.prices[c])}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="text-[11px] text-slate-200 pt-1">
                    للحجز والاستفسار: <span dir="ltr">{siteConfig.phone1}</span> · {siteConfig.address}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
