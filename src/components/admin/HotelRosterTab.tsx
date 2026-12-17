import React, { useMemo, useRef, useState } from 'react';
import { Download, FileText, Printer, Utensils } from 'lucide-react';
import { CAMPAIGN_LOGO_URL } from '../../lib/defaults';
import { exportElementAsPdf, exportElementAsPng } from '../../lib/exporters';
import { updateBookingFields } from '../../lib/firestoreService';
import { Booking, Program } from '../../types';

interface HotelRosterTabProps {
  bookings: Booking[];
  programs: Program[];
  onRefresh: () => Promise<void>;
}

export const HotelRosterTab: React.FC<HotelRosterTabProps> = ({
  bookings,
  programs,
  onRefresh,
}) => {
  const [viewMode, setViewMode] = useState<'roster' | 'meals' | 'stickers'>('roster');
  const [tripFilter, setTripFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'approved' | 'all'>('approved');
  const printRef = useRef<HTMLDivElement>(null);

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (b.status === 'cancelled' || b.transportOnly) return false;
      if (statusFilter === 'approved' && !b.approved) return false;
      if (tripFilter !== 'all' && b.tripKey !== tripFilter) return false;
      return true;
    });
  }, [bookings, tripFilter, statusFilter]);

  const roomStats = useMemo(() => {
    const counts: Record<string, number> = { '5': 0, '4': 0, '3': 0, '2': 0, '1': 0 };
    filteredBookings.forEach((b) => {
      Object.entries(b.rooms || {}).forEach(([cap, cnt]) => {
        counts[cap] = (counts[cap] || 0) + Number(cnt || 0);
      });
    });
    return counts;
  }, [filteredBookings]);

  const mealRows = useMemo(() => {
    const list: { bookingId: string; name: string; phone: string; roomNo: string; mealType: string }[] = [];
    filteredBookings.forEach((b) => {
      const prog = programs.find((p) => p.key === b.tripKey);
      b.visitors.forEach((v, idx) => {
        const hasMeal = prog?.mealOption === 'free' || v.meal === 'yes' || b.mealAdj?.[String(idx)] === 'yes';
        if (hasMeal) {
          list.push({
            bookingId: b.id,
            name: v.name,
            phone: b.phone,
            roomNo: b.roomNos?.[String(idx)] || '—',
            mealType: prog?.mealDesc || 'وجبة الحملة',
          });
        }
      });
    });
    return list;
  }, [filteredBookings, programs]);

  const handleRoomNoBlur = async (booking: Booking, idx: number, val: string) => {
    const current = booking.roomNos?.[String(idx)] || '';
    if (current === val) return;
    await updateBookingFields(booking.id, {
      roomNos: { ...(booking.roomNos || {}), [String(idx)]: val },
    });
    await onRefresh();
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="no-print bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-xl bg-[#F6F9F8] border border-slate-200">
            <button
              type="button"
              onClick={() => setViewMode('roster')}
              className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                viewMode === 'roster' ? 'bg-[#146C64] text-white' : 'text-slate-600'
              }`}
            >
              تسكين الفندق
            </button>
            <button
              type="button"
              onClick={() => setViewMode('meals')}
              className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                viewMode === 'meals' ? 'bg-[#146C64] text-white' : 'text-slate-600'
              }`}
            >
              كشف الوجبات ({mealRows.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('stickers')}
              className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                viewMode === 'stickers' ? 'bg-[#146C64] text-white' : 'text-slate-600'
              }`}
            >
              ملصقات الوجبات
            </button>
          </div>

          <select
            value={tripFilter}
            onChange={(e) => setTripFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white"
          >
            <option value="all">جميع الرحلات</option>
            {programs.map((p) => (
              <option key={p.id} value={p.key}>
                {p.title}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'approved' | 'all')}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white"
          >
            <option value="approved">المعتمدين فقط</option>
            <option value="all">كل الحجوزات</option>
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => printRef.current && exportElementAsPng(printRef.current, `كشف-${viewMode}`)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>PNG</span>
          </button>
          <button
            type="button"
            onClick={() => printRef.current && exportElementAsPdf(printRef.current, `كشف-${viewMode}`)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 font-semibold cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>PDF</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 font-semibold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>طباعة</span>
          </button>
        </div>
      </div>

      {/* Room Distribution Summary */}
      {viewMode === 'roster' && (
        <div className="grid grid-cols-5 gap-3">
          {(['5', '4', '3', '2', '1'] as const).map((cap) => (
            <div key={cap} className="bg-white border border-slate-200 rounded-xl p-3 text-center">
              <div className="text-[11px] text-slate-500">غرف {cap} أسرّة</div>
              <div className="text-lg font-extrabold text-[#0B3F3A] tabular-nums">
                {roomStats[cap] || 0}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Printable Body */}
      <div
        ref={printRef}
        dir="rtl"
        className="print-only-sheet bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
      >
        <div className="flex items-center justify-between border-b-2 border-[#146C64] pb-3">
          <div className="flex items-center gap-3">
            <img src={CAMPAIGN_LOGO_URL} alt="الشعار" className="w-12 h-12 rounded-lg object-cover" />
            <div>
              <h3 className="font-bold text-base text-[#0B3F3A]">حملة سفراء العليوات بالقطيف</h3>
              <p className="text-xs text-slate-500">
                {viewMode === 'roster'
                  ? 'كشف التسكين الفندقي وتوزيع الغرف'
                  : viewMode === 'meals'
                  ? 'كشف مستحقي الوجبات اليومية'
                  : 'ملصقات توزيع الوجبات'}
              </p>
            </div>
          </div>
          <div className="text-xs text-slate-500">{new Date().toLocaleDateString('ar-SA')}</div>
        </div>

        {viewMode === 'roster' && (
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-[#146C64] text-white">
                <th className="border border-slate-300 p-2">#</th>
                <th className="border border-slate-300 p-2">الاسم</th>
                <th className="border border-slate-300 p-2">الهوية</th>
                <th className="border border-slate-300 p-2">الرحلة / الفندق</th>
                <th className="border border-slate-300 p-2">الجوال</th>
                <th className="border border-slate-300 p-2 w-28">رقم الغرفة</th>
              </tr>
            </thead>
            <tbody>
              {filteredBookings.flatMap((b) =>
                b.visitors.map((v, idx) => (
                  <tr key={`${b.id}_${idx}`}>
                    <td className="border border-slate-300 p-1.5 text-center tabular-nums">
                      {b.id.slice(-4)}-{idx + 1}
                    </td>
                    <td className="border border-slate-300 p-1.5 font-semibold">{v.name}</td>
                    <td className="border border-slate-300 p-1.5 text-left tabular-nums" dir="ltr">
                      {v.idNum}
                    </td>
                    <td className="border border-slate-300 p-1.5">{b.hotelTitle || b.tripTitle}</td>
                    <td className="border border-slate-300 p-1.5 text-left tabular-nums" dir="ltr">
                      {b.phone}
                    </td>
                    <td className="border border-slate-300 p-1">
                      <input
                        type="text"
                        defaultValue={b.roomNos?.[String(idx)] || ''}
                        onBlur={(e) => handleRoomNoBlur(b, idx, e.target.value)}
                        placeholder="—"
                        className="w-full text-center font-bold bg-transparent focus:bg-emerald-50 py-1 focus:outline-none"
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}

        {viewMode === 'meals' && (
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-[#146C64] text-white">
                <th className="border border-slate-300 p-2">م</th>
                <th className="border border-slate-300 p-2">اسم الزائر</th>
                <th className="border border-slate-300 p-2">رقم الغرفة</th>
                <th className="border border-slate-300 p-2">الجوال</th>
                <th className="border border-slate-300 p-2">الوجبة</th>
              </tr>
            </thead>
            <tbody>
              {mealRows.map((m, i) => (
                <tr key={i}>
                  <td className="border border-slate-300 p-2 text-center tabular-nums">{i + 1}</td>
                  <td className="border border-slate-300 p-2 font-semibold">{m.name}</td>
                  <td className="border border-slate-300 p-2 text-center font-bold">{m.roomNo}</td>
                  <td className="border border-slate-300 p-2 text-left tabular-nums" dir="ltr">
                    {m.phone}
                  </td>
                  <td className="border border-slate-300 p-2">{m.mealType}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {viewMode === 'stickers' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {mealRows.map((m, i) => (
              <div
                key={i}
                className="border-2 border-dashed border-[#146C64]/60 rounded-xl p-3 space-y-1 text-xs"
              >
                <div className="flex items-center justify-between text-[11px] font-bold text-[#146C64]">
                  <span>حملة سفراء العليوات</span>
                  <Utensils className="w-3.5 h-3.5" />
                </div>
                <div className="font-bold text-sm text-[#0B3F3A]">{m.name}</div>
                <div className="flex justify-between text-[11px] text-slate-600">
                  <span>غرفة: {m.roomNo}</span>
                  <span>{m.mealType}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
