import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  CheckCircle2,
  Minus,
  Plus,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { formatNumber } from '../../lib/exporters';
import { requestAppNotificationPermission, updateUserNotificationPref } from '../../lib/firebase';
import { createBookingRecord } from '../../lib/firestoreService';
import { HotelOption, Program, SiteConfig, UserProfile, Visitor } from '../../types';

interface BookingWizardModalProps {
  open: boolean;
  onClose: () => void;
  programs: Program[];
  hotels: HotelOption[];
  initialProgram?: Program | null;
  initialHotel?: HotelOption | null;
  siteConfig: SiteConfig;
  userProfile: UserProfile | null;
  onRequestAuth: () => void;
  onBookingCreated: (bookingId: string) => void;
  onOpenClientPortal: () => void;
}

const ROOM_CAPS = [
  { key: '5', label: 'غرفة خماسية (5 أشخاص)', seats: 5 },
  { key: '4', label: 'غرفة رباعية (4 أشخاص)', seats: 4 },
  { key: '3', label: 'غرفة ثلاثية (3 أشخاص)', seats: 3 },
  { key: '2', label: 'غرفة ثنائية (شخصان)', seats: 2 },
  { key: '1', label: 'غرفة فردية (شخص واحد)', seats: 1 },
];

export const BookingWizardModal: React.FC<BookingWizardModalProps> = ({
  open,
  onClose,
  programs,
  hotels,
  initialProgram,
  initialHotel,
  siteConfig,
  userProfile,
  onRequestAuth,
  onBookingCreated,
  onOpenClientPortal,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [category, setCategory] = useState<'trip' | 'hotel'>('trip');
  const [selectedProgramId, setSelectedProgramId] = useState('');
  const [selectedHotelId, setSelectedHotelId] = useState('');
  const [transportOnly, setTransportOnly] = useState(false);
  const [transportCount, setTransportCount] = useState(1);
  const [rooms, setRooms] = useState<Record<string, number>>({ '5': 0, '4': 0, '3': 0, '2': 1, '1': 0 });
  const [extraSeats, setExtraSeats] = useState(0);
  const [nights, setNights] = useState(3);
  const [phone, setPhone] = useState('');
  const [visitors, setVisitors] = useState<Visitor[]>([]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdBookingId, setCreatedBookingId] = useState('');
  const [notifDone, setNotifDone] = useState(false);

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setError('');
    setSubmitting(false);
    setCreatedBookingId('');
    setNotifDone(typeof Notification !== 'undefined' && Notification.permission === 'granted');
    if (initialHotel) {
      setCategory('hotel');
      setSelectedHotelId(initialHotel.id);
      setTransportOnly(false);
    } else {
      setCategory('trip');
      const target = initialProgram || programs.find((p) => !p.soldOut) || programs[0];
      setSelectedProgramId(target?.id || '');
      setTransportOnly(false);
    }
    setRooms({ '5': 0, '4': 0, '3': 0, '2': 1, '1': 0 });
    setExtraSeats(0);
    setTransportCount(1);
    setNights(3);
    if (userProfile?.phone) setPhone(userProfile.phone);
  }, [open, initialProgram, initialHotel, programs, userProfile]);

  const activeProgram = useMemo(
    () => programs.find((p) => p.id === selectedProgramId) || programs[0],
    [programs, selectedProgramId]
  );

  const activeHotel = useMemo(
    () => hotels.find((h) => h.id === selectedHotelId) || hotels[0],
    [hotels, selectedHotelId]
  );

  const totalPeople = useMemo(() => {
    if (category === 'trip' && transportOnly) {
      return Math.max(1, transportCount);
    }
    const roomBeds = ROOM_CAPS.reduce((sum, r) => sum + (rooms[r.key] || 0) * r.seats, 0);
    return roomBeds + extraSeats;
  }, [category, transportOnly, transportCount, rooms, extraSeats]);

  // Synchronize visitor cards array length with totalPeople
  useEffect(() => {
    if (totalPeople <= 0) return;
    setVisitors((prev) => {
      const next = [...prev];
      while (next.length < totalPeople) {
        next.push({
          name: next.length === 0 && userProfile?.displayName ? userProfile.displayName : '',
          idNum: '',
          dob: '',
          nationality: 'سعودي',
          busSeat: '',
          meal: '',
          gender: 'm',
        });
      }
      return next.slice(0, totalPeople);
    });
  }, [totalPeople, userProfile]);

  const { totalAmount, extraMealsCount } = useMemo(() => {
    if (category === 'hotel' && activeHotel) {
      const nightly = ROOM_CAPS.reduce(
        (sum, r) => sum + (rooms[r.key] || 0) * Number(activeHotel.prices?.[r.key] || 0),
        0
      );
      return { totalAmount: nightly * Math.max(1, nights), extraMealsCount: 0 };
    }
    if (!activeProgram) return { totalAmount: 0, extraMealsCount: 0 };
    if (transportOnly) {
      const unit = Number(activeProgram.transportOnlyPrice || 0);
      const meals =
        activeProgram.mealOption === 'ondemand'
          ? visitors.filter((v) => v.meal === 'yes').length
          : 0;
      const mealCost = meals * Number(activeProgram.mealPrice || 0);
      return { totalAmount: unit * Math.max(1, transportCount) + mealCost, extraMealsCount: meals };
    }

    const roomsCost = ROOM_CAPS.reduce(
      (sum, r) => sum + (rooms[r.key] || 0) * r.seats * Number(activeProgram.prices?.[r.key] || 0),
      0
    );
    const seatsCost = extraSeats * Number(activeProgram.extraSeatPrice || 0);
    const meals =
      activeProgram.mealOption === 'ondemand'
        ? visitors.filter((v) => v.meal === 'yes').length
        : 0;
    const mealCost = meals * Number(activeProgram.mealPrice || 0);
    return { totalAmount: roomsCost + seatsCost + mealCost, extraMealsCount: meals };
  }, [category, activeHotel, activeProgram, rooms, nights, transportOnly, transportCount, extraSeats, visitors]);

  if (!open) return null;

  const updateRoomCount = (key: string, delta: number) => {
    setRooms((prev) => ({
      ...prev,
      [key]: Math.max(0, Math.min(10, (prev[key] || 0) + delta)),
    }));
  };

  const updateVisitorField = (idx: number, field: keyof Visitor, value: string) => {
    setVisitors((prev) => prev.map((v, i) => (i === idx ? { ...v, [field]: value } : v)));
  };

  const goToStep2 = () => {
    setError('');
    if (totalPeople < 1) {
      setError('يرجى اختيار غرفة واحدة على الأقل أو تحديد عدد المقاعد.');
      return;
    }
    setStep(2);
  };

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (phone.replace(/\D/g, '').length < 9) {
      setError('يرجى إدخال رقم جوال تواصل صحيح (مثال: 05xxxxxxxx).');
      return;
    }

    for (let i = 0; i < visitors.length; i++) {
      if (!visitors[i].name.trim()) {
        setError(`يرجى كتابة الاسم الكامل للزائر رقم ${i + 1}.`);
        return;
      }
      if (!visitors[i].idNum.trim()) {
        setError(`يرجى كتابة رقم الهوية / الإقامة للزائر رقم ${i + 1}.`);
        return;
      }
    }

    if (!userProfile) {
      onRequestAuth();
      return;
    }

    setSubmitting(true);
    try {
      const bookingId = await createBookingRecord({
        userId: userProfile.uid,
        bookingCategory: category,
        tripKey: category === 'trip' ? activeProgram?.key || '' : '',
        tripTitle:
          category === 'trip'
            ? activeProgram?.title || 'رحلة'
            : activeHotel?.title || 'سكن فندقي',
        hotelId: category === 'hotel' ? activeHotel?.id || '' : '',
        hotelTitle: category === 'hotel' ? activeHotel?.title || '' : activeProgram?.hotel || '',
        goDate: category === 'trip' ? activeProgram?.goHijri || activeProgram?.goGreg || '' : '',
        retDate: category === 'trip' ? activeProgram?.retHijri || activeProgram?.retGreg || '' : '',
        nights: category === 'hotel' ? nights : 0,
        phone: phone.trim(),
        transportOnly: category === 'trip' && transportOnly,
        extraSeats: category === 'trip' && !transportOnly ? extraSeats : 0,
        extraMeals: extraMealsCount,
        rooms: category === 'trip' && transportOnly ? {} : rooms,
        visitors,
        total: totalAmount,
        approved: false,
        status: 'pending',
        busNumber: '',
        roomNos: {},
        mealAdj: {},
        adminNotes: '',
      });
      setCreatedBookingId(bookingId);
      onBookingCreated(bookingId);
      setStep(3);
    } catch {
      setError('حدث خطأ أثناء حفظ الطلب. يرجى المحاولة مرة أخرى.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEnableNotif = async () => {
    const perm = await requestAppNotificationPermission();
    const granted = perm === 'granted';
    setNotifDone(granted);
    if (userProfile) {
      await updateUserNotificationPref(userProfile.uid, granted);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="animate-modal bg-white border border-slate-200 rounded-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden shadow-xl">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 bg-[#0B3F3A] text-white flex items-center justify-between gap-3 shrink-0">
          <div>
            <h3 className="font-bold text-base sm:text-lg">{siteConfig.wizardTitle}</h3>
            <p className="text-xs text-emerald-100/80">
              {step === 1
                ? 'الخطوة 1 من 2: اختيار الغرف والمقاعد'
                : step === 2
                ? 'الخطوة 2 من 2: بيانات الزوار وتأكيد الطلب'
                : 'تم تسجيل طلب الحجز بنجاح'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-white/75 hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-5">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
              {error}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5">
              {/* Program / Hotel Selector */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {hotels.length > 0 && (
                  <div className="sm:col-span-2 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setCategory('trip')}
                      className={`flex-1 py-2.5 rounded-xl text-xs font-bold border cursor-pointer ${
                        category === 'trip'
                          ? 'bg-[#146C64] text-white border-[#146C64]'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      رحلة متكاملة
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCategory('hotel');
                        setTransportOnly(false);
                      }}
                      className={`flex-1 py-2.5 rounded-xl text-xs font-bold border cursor-pointer ${
                        category === 'hotel'
                          ? 'bg-[#146C64] text-white border-[#146C64]'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      سكن فندق فقط
                    </button>
                  </div>
                )}

                {category === 'trip' ? (
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      الرحلة المختارة
                    </label>
                    <select
                      value={selectedProgramId}
                      onChange={(e) => {
                        setSelectedProgramId(e.target.value);
                        setTransportOnly(false);
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-[#146C64]"
                    >
                      {programs.map((p) => (
                        <option key={p.id} value={p.id} disabled={p.soldOut}>
                          {p.title} {p.soldOut ? '(مكتمل)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        الفندق المختار
                      </label>
                      <select
                        value={selectedHotelId}
                        onChange={(e) => setSelectedHotelId(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                      >
                        {hotels.map((h) => (
                          <option key={h.id} value={h.id}>
                            {h.title} ({h.city})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        عدد الليالي
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={60}
                        value={nights}
                        onChange={(e) => setNights(Math.max(1, Number(e.target.value || 1)))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm tabular-nums"
                      />
                    </div>
                  </>
                )}
              </div>

              {/* Transport-only option */}
              {category === 'trip' && activeProgram?.transportOnly && activeProgram.transportOnlyPrice > 0 && (
                <div className="p-4 rounded-xl bg-[#F6F9F8] border border-slate-200 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-sm text-[#112A28]">حجز مواصلات فقط (بدون سكن)</div>
                    <div className="text-xs text-slate-600">
                      سعر المقعد الواحد: {formatNumber(activeProgram.transportOnlyPrice)} ر.س
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={transportOnly}
                      onChange={(e) => setTransportOnly(e.target.checked)}
                      className="w-4 h-4 accent-[#146C64]"
                    />
                    <span className="text-xs font-bold text-[#146C64]">تفعيل</span>
                  </label>
                </div>
              )}

              {category === 'trip' && transportOnly ? (
                <div className="p-4 rounded-xl border border-slate-200 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-sm">عدد مقاعد المواصلات</div>
                    <div className="text-xs text-slate-500">
                      {formatNumber(activeProgram?.transportOnlyPrice)} ر.س للمقعد
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setTransportCount((c) => Math.max(1, c - 1))}
                      className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-50 cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="font-bold text-base w-6 text-center tabular-nums">
                      {transportCount}
                    </span>
                    <button
                      type="button"
                      onClick={() => setTransportCount((c) => Math.min(40, c + 1))}
                      className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-50 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="text-xs font-bold text-slate-700">توزيع الغرف المطلوبة</div>
                  {ROOM_CAPS.map((room) => {
                    const price =
                      category === 'trip'
                        ? Number(activeProgram?.prices?.[room.key] || 0)
                        : Number(activeHotel?.prices?.[room.key] || 0);
                    return (
                      <div
                        key={room.key}
                        className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-white"
                      >
                        <div>
                          <div className="font-bold text-sm text-[#112A28]">{room.label}</div>
                          <div className="text-xs text-slate-500 tabular-nums">
                            {category === 'trip'
                              ? `${formatNumber(price)} ر.س للشخص`
                              : `${formatNumber(price)} ر.س للغرفة / الليلة`}
                          </div>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => updateRoomCount(room.key, -1)}
                            className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-50 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-6 text-center font-bold text-sm tabular-nums">
                            {rooms[room.key] || 0}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateRoomCount(room.key, 1)}
                            className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-50 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {category === 'trip' && Number(activeProgram?.extraSeatPrice || 0) > 0 && (
                    <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-[#F6F9F8]">
                      <div>
                        <div className="font-bold text-sm text-[#112A28]">مقاعد باص إضافية (طفل بدون سرير)</div>
                        <div className="text-xs text-slate-500 tabular-nums">
                          {formatNumber(activeProgram?.extraSeatPrice)} ر.س للمقعد
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => setExtraSeats((s) => Math.max(0, s - 1))}
                          className="w-8 h-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-6 text-center font-bold text-sm tabular-nums">
                          {extraSeats}
                        </span>
                        <button
                          type="button"
                          onClick={() => setExtraSeats((s) => Math.min(20, s + 1))}
                          className="w-8 h-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Summary Strip */}
              <div className="p-4 rounded-2xl bg-[#0B3F3A] text-white flex items-center justify-between">
                <div>
                  <div className="text-xs text-emerald-100/80">عدد المسافرين: {totalPeople}</div>
                  <div className="text-xl font-extrabold tabular-nums">
                    {formatNumber(totalAmount)} ر.س
                  </div>
                </div>
                <button
                  type="button"
                  onClick={goToStep2}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C89D46] hover:bg-[#B88D38] text-[#092C29] text-sm font-extrabold cursor-pointer"
                >
                  <span>متابعة لبيانات الزوار</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <form onSubmit={handleSubmitBooking} className="space-y-5">
              {/* Contact Phone */}
              <div className="p-4 rounded-xl bg-[#F6F9F8] border border-slate-200">
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  رقم الجوال للتواصل واستلام الإشعارات *
                </label>
                <input
                  type="tel"
                  dir="ltr"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="05xxxxxxxx"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-left focus:outline-none focus:border-[#146C64]"
                />
              </div>

              {/* Visitors Cards */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-[#112A28]">
                    بيانات الزوار ({visitors.length} زائر)
                  </h4>
                  <span className="text-xs text-slate-500">يرجى إدخال الاسم الثلاثي ورقم الهوية</span>
                </div>

                {visitors.map((visitor, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl border border-slate-200 bg-white space-y-3"
                  >
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <span className="font-bold text-xs text-[#146C64]">
                        الزائر رقم {idx + 1}
                      </span>
                      <select
                        value={visitor.gender || 'm'}
                        onChange={(e) => updateVisitorField(idx, 'gender', e.target.value)}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs bg-white"
                      >
                        <option value="m">ذكر</option>
                        <option value="f">أنثى</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          الاسم الكامل *
                        </label>
                        <input
                          type="text"
                          required
                          value={visitor.name}
                          onChange={(e) => updateVisitorField(idx, 'name', e.target.value)}
                          placeholder="الاسم الثلاثي كما في الهوية"
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          رقم الهوية / الإقامة *
                        </label>
                        <input
                          type="text"
                          dir="ltr"
                          required
                          value={visitor.idNum}
                          onChange={(e) => updateVisitorField(idx, 'idNum', e.target.value)}
                          placeholder="10xxxxxxxx"
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs text-left tabular-nums"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          تاريخ الميلاد
                        </label>
                        <input
                          type="date"
                          value={visitor.dob}
                          onChange={(e) => updateVisitorField(idx, 'dob', e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          الجنسية
                        </label>
                        <input
                          type="text"
                          value={visitor.nationality}
                          onChange={(e) => updateVisitorField(idx, 'nationality', e.target.value)}
                          placeholder="سعودي"
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          ملاحظة المقعد بالباص (اختياري)
                        </label>
                        <input
                          type="text"
                          value={visitor.busSeat}
                          onChange={(e) => updateVisitorField(idx, 'busSeat', e.target.value)}
                          placeholder="مثال: مقاعد أمامية"
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                        />
                      </div>

                      {category === 'trip' && activeProgram?.mealOption === 'ondemand' && (
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            وجبة إضافية ({formatNumber(activeProgram.mealPrice)} ر.س)
                          </label>
                          <select
                            value={visitor.meal}
                            onChange={(e) => updateVisitorField(idx, 'meal', e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                          >
                            <option value="">بدون وجبة إضافية</option>
                            <option value="yes">إضافة وجبة (+{formatNumber(activeProgram.mealPrice)} ر.س)</option>
                          </select>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Account Required Notice if Guest */}
              {!userProfile && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <ShieldCheck className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                    <div className="text-xs text-amber-900 leading-relaxed">
                      <strong>خطوة لحفظ طلبك واستلام الإشعارات:</strong> سجّل دخولك عبر حساب جوجل ليتم حفظ الحجز وإرسال تنبيهات حالة الطلب لك.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onRequestAuth}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#146C64] text-white text-xs font-bold shrink-0 cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>تسجيل الدخول الآن</span>
                  </button>
                </div>
              )}

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  <ArrowRight className="w-4 h-4" />
                  <span>السابق</span>
                </button>

                <div className="flex items-center gap-4">
                  <div className="text-left">
                    <div className="text-[11px] text-slate-500">الإجمالي النهائي</div>
                    <div className="font-extrabold text-base text-[#0B3F3A] tabular-nums">
                      {formatNumber(totalAmount)} ر.س
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-3 rounded-xl bg-[#146C64] hover:bg-[#0F524C] text-white text-sm font-bold cursor-pointer disabled:opacity-60"
                  >
                    {submitting
                      ? 'جاري تأكيد الطلب...'
                      : userProfile
                      ? 'تأكيد وإرسال الحجز'
                      : 'الدخول وتأكيد الحجز'}
                  </button>
                </div>
              </div>
            </form>
          )}

          {step === 3 && (
            <div className="text-center py-4 space-y-5">
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <div>
                <h4 className="text-xl font-extrabold text-[#0B3F3A]">تم استلام طلب حجزكم بنجاح</h4>
                <p className="text-sm text-slate-600 mt-1.5 max-w-md mx-auto">
                  {siteConfig.wizardNote}
                </p>
                <div className="mt-3 inline-block px-4 py-1.5 rounded-lg bg-slate-100 text-xs font-bold text-slate-700 tabular-nums">
                  رقم المرجع: {createdBookingId}
                </div>
              </div>

              {!notifDone && (
                <div className="max-w-md mx-auto p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-2.5">
                  <div className="text-xs font-bold text-amber-900">
                    فعّل الإشعارات ليصلك تنبيه فوري عند اعتماد الطلب أو إرسال رسالة من الإدارة
                  </div>
                  <button
                    type="button"
                    onClick={handleEnableNotif}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#146C64] text-white text-xs font-bold cursor-pointer"
                  >
                    <Bell className="w-4 h-4" />
                    <span>تفعيل إشعارات الحالة</span>
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenClientPortal();
                  }}
                  className="px-6 py-2.5 rounded-xl bg-[#146C64] hover:bg-[#0F524C] text-white text-sm font-bold cursor-pointer"
                >
                  متابعة طلباتي والإشعارات
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-bold text-[#112A28] cursor-pointer"
                >
                  إغلاق
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
