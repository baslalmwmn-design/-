import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bus,
  Download,
  FileText,
  Printer,
  Save,
  Sparkles,
  Tag,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import { CAMPAIGN_LOGO_URL } from '../../lib/defaults';
import { exportElementAsPdf, exportElementAsPng } from '../../lib/exporters';
import { fetchSettingDoc, saveSettingDoc } from '../../lib/firestoreService';
import { Booking, BusData, BusSeatingStore, Program, SeatAssignment } from '../../types';

interface BusesTabProps {
  bookings: Booking[];
  programs: Program[];
}

const DEFAULT_BUS_STORE: BusSeatingStore = {
  byTrip: {},
  bgUrl: '',
  logoUrl: CAMPAIGN_LOGO_URL,
  labelWidthMm: 100,
  labelHeightMm: 50,
};

function buildBusRows(template: '1' | '2' | '3') {
  // 12 standard rows (4 seats per row: R1, R2, aisle, L1, L2 -> 48 seats) + back row (5 seats) = 53 or 49 seats
  const rows: { rowIndex: number; seats: string[]; hasDoor?: boolean; hasToilet?: boolean }[] = [];
  let seatNum = 1;
  for (let r = 1; r <= 12; r++) {
    const isMiddleDoor = (template === '1' && r === 7) || (template === '2' && r === 6);
    const isToilet = template === '3' && r === 7;
    if (isMiddleDoor || isToilet) {
      // 2 seats on one side + door/restroom on the other
      rows.push({
        rowIndex: r,
        seats: [String(seatNum++), String(seatNum++)],
        hasDoor: isMiddleDoor,
        hasToilet: isToilet,
      });
    } else {
      rows.push({
        rowIndex: r,
        seats: [String(seatNum++), String(seatNum++), String(seatNum++), String(seatNum++)],
      });
    }
  }
  // Back 5 seats to reach ~49-51 seats
  rows.push({
    rowIndex: 13,
    seats: [String(seatNum++), String(seatNum++), String(seatNum++), String(seatNum++), String(seatNum++)],
  });
  return rows;
}

export const BusesTab: React.FC<BusesTabProps> = ({ bookings, programs }) => {
  const [selectedTripKey, setSelectedTripKey] = useState(programs[0]?.key || 'all');
  const [store, setStore] = useState<BusSeatingStore>(DEFAULT_BUS_STORE);
  const [activeBusIdx, setActiveBusIdx] = useState(0);
  const [selectedSeatNo, setSelectedSeatNo] = useState<string | null>(null);
  const [viewLabels, setViewLabels] = useState(false);
  const [toast, setToast] = useState('');
  const [saving, setSaving] = useState(false);
  const busRef = useRef<HTMLDivElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchSettingDoc<BusSeatingStore>('busSeating').then((d) => {
      if (d) setStore({ ...DEFAULT_BUS_STORE, ...d });
    });
  }, []);

  const tripKey = selectedTripKey || programs[0]?.key || 'default';
  const buses: BusData[] = store.byTrip[tripKey]?.length
    ? store.byTrip[tripKey]
    : [{ busNumber: '1', template: '1', seats: {} }];
  const currentBus = buses[activeBusIdx] || buses[0];
  const busRows = useMemo(() => buildBusRows(currentBus.template || '1'), [currentBus.template]);

  const tripVisitors = useMemo(() => {
    const list: { bookingId: string; visitorIdx: number; name: string; phone: string; gender: 'm' | 'f' }[] = [];
    bookings.forEach((b) => {
      if (b.status === 'cancelled') return;
      if (tripKey !== 'all' && b.tripKey !== tripKey) return;
      b.visitors.forEach((v, idx) => {
        list.push({
          bookingId: b.id,
          visitorIdx: idx,
          name: v.name,
          phone: b.phone,
          gender: v.gender || 'm',
        });
      });
    });
    return list;
  }, [bookings, tripKey]);

  const assignedKeys = useMemo(() => {
    const set = new Set<string>();
    buses.forEach((b) => {
      Object.values(b.seats || {}).forEach((s) => {
        if (!s.blocked && s.bookingId) {
          set.add(`${s.bookingId}_${s.visitorIdx}`);
        }
      });
    });
    return set;
  }, [buses]);

  const unassignedVisitors = tripVisitors.filter(
    (v) => !assignedKeys.has(`${v.bookingId}_${v.visitorIdx}`)
  );

  const updateBusesForTrip = (nextBuses: BusData[]) => {
    setStore((prev) => ({
      ...prev,
      byTrip: { ...prev.byTrip, [tripKey]: nextBuses },
    }));
  };

  const assignSeat = (seatNo: string, assignment: SeatAssignment | null) => {
    const nextBuses = buses.map((b, i) => {
      if (i !== activeBusIdx) return b;
      const nextSeats = { ...b.seats };
      if (!assignment) delete nextSeats[seatNo];
      else nextSeats[seatNo] = assignment;
      return { ...b, seats: nextSeats };
    });
    updateBusesForTrip(nextBuses);
    setSelectedSeatNo(null);
  };

  const handleAddBus = () => {
    const nextNum = String(buses.length + 1);
    updateBusesForTrip([...buses, { busNumber: nextNum, template: currentBus.template, seats: {} }]);
    setActiveBusIdx(buses.length);
  };

  const handleAutoAssign = () => {
    // Men in front seats, women in back seats, keeping unassigned visitors placed cleanly
    const allSeatNos = busRows.flatMap((r) => r.seats);
    const nextSeats = { ...currentBus.seats };
    const freeFront = allSeatNos.filter((s) => !nextSeats[s]);
    const freeBack = [...freeFront].reverse();

    const men = unassignedVisitors.filter((v) => v.gender !== 'f');
    const women = unassignedVisitors.filter((v) => v.gender === 'f');

    let placed = 0;
    for (const m of men) {
      const seat = freeFront.find((s) => !nextSeats[s]);
      if (!seat) break;
      nextSeats[seat] = {
        bookingId: m.bookingId,
        visitorIdx: m.visitorIdx,
        name: m.name,
        phone: m.phone,
        gender: 'm',
      };
      placed++;
    }
    for (const w of women) {
      const seat = freeBack.find((s) => !nextSeats[s]);
      if (!seat) break;
      nextSeats[seat] = {
        bookingId: w.bookingId,
        visitorIdx: w.visitorIdx,
        name: w.name,
        phone: w.phone,
        gender: 'f',
      };
      placed++;
    }

    const nextBuses = buses.map((b, i) => (i === activeBusIdx ? { ...b, seats: nextSeats } : b));
    updateBusesForTrip(nextBuses);
    const remaining = unassignedVisitors.length - placed;
    if (remaining > 0) {
      setToast(`تم توزيع ${placed} زائر. الباص ممتلئ — أضف باصاً جديداً لـ ${remaining} زائر متبقين.`);
    } else {
      setToast(`تم التوزيع التلقائي لـ ${placed} زائر بنجاح (الرجال بالمقدمة والنساء بالخلف).`);
    }
    setTimeout(() => setToast(''), 4000);
  };

  const handleSaveBusStore = async () => {
    setSaving(true);
    try {
      await saveSettingDoc('busSeating', store as unknown as Record<string, unknown>);
      setToast('تم حفظ مخططات الباصات بنجاح.');
      setTimeout(() => setToast(''), 3000);
    } finally {
      setSaving(false);
    }
  };

  const allAssignedSeats = Object.entries(currentBus.seats || {}).filter(
    ([, s]) => !s.blocked && s.name
  );

  return (
    <div className="space-y-5">
      {toast && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
          {toast}
        </div>
      )}

      {/* Top Controls */}
      <div className="no-print bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedTripKey}
            onChange={(e) => {
              setSelectedTripKey(e.target.value);
              setActiveBusIdx(0);
            }}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
          >
            <option value="all">جميع الرحلات</option>
            {programs.map((p) => (
              <option key={p.id} value={p.key}>
                {p.title}
              </option>
            ))}
          </select>

          <div className="inline-flex items-center gap-1 bg-[#F6F9F8] p-1 rounded-xl border border-slate-200">
            {buses.map((b, i) => (
              <button
                key={b.busNumber}
                type="button"
                onClick={() => setActiveBusIdx(i)}
                className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                  activeBusIdx === i ? 'bg-[#146C64] text-white' : 'text-slate-600'
                }`}
              >
                باص {b.busNumber}
              </button>
            ))}
            <button
              type="button"
              onClick={handleAddBus}
              className="px-2.5 py-1.5 rounded-lg text-[#146C64] font-bold hover:bg-white cursor-pointer"
            >
              + باص
            </button>
          </div>

          <select
            value={currentBus.template}
            onChange={(e) => {
              const tpl = e.target.value as '1' | '2' | '3';
              updateBusesForTrip(
                buses.map((b, i) => (i === activeBusIdx ? { ...b, template: tpl } : b))
              );
            }}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white"
          >
            <option value="1">نموذج 1 (باب وسط صف 7)</option>
            <option value="2">نموذج 2 (باب وسط صف 6)</option>
            <option value="3">نموذج 3 (دورة مياه وسط)</option>
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleAutoAssign}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#C89D46] text-[#092C29] font-extrabold cursor-pointer"
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>توزيع تلقائي ({unassignedVisitors.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setViewLabels(!viewLabels)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 font-bold cursor-pointer"
          >
            <Tag className="w-3.5 h-3.5" />
            <span>{viewLabels ? 'مخطط الباص' : 'ملصقات المقاعد'}</span>
          </button>

          <button
            type="button"
            onClick={handleSaveBusStore}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#146C64] text-white font-bold cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>حفظ</span>
          </button>
        </div>
      </div>

      {!viewLabels ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Interactive Coach Map */}
          <div className="lg:col-span-8 space-y-3">
            <div className="no-print flex justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => busRef.current && exportElementAsPng(busRef.current, `مخطط-باص-${currentBus.busNumber}`)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> PNG
              </button>
              <button
                type="button"
                onClick={() => busRef.current && exportElementAsPdf(busRef.current, `مخطط-باص-${currentBus.busNumber}`)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" /> PDF
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> طباعة
              </button>
            </div>

            <div
              ref={busRef}
              dir="rtl"
              className="print-only-sheet bg-white border-2 border-[#146C64] rounded-3xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div className="flex items-center gap-3">
                  <img src={store.logoUrl || CAMPAIGN_LOGO_URL} alt="شعار" className="w-11 h-11 rounded-xl object-cover" />
                  <div>
                    <h3 className="font-bold text-base text-[#0B3F3A]">
                      حملة سفراء العليوات بالقطيف — باص رقم {currentBus.busNumber}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      مقاعد مشغولة: {allAssignedSeats.length} · (+ ذكر / * أنثى)
                    </p>
                  </div>
                </div>
                <div className="px-3 py-1 rounded-lg bg-[#0B3F3A] text-white text-xs font-bold flex items-center gap-1.5">
                  <Bus className="w-4 h-4" /> السائق والباب الأمامي
                </div>
              </div>

              <div className="space-y-2">
                {busRows.map((row) => (
                  <div key={row.rowIndex} className="flex items-center justify-between gap-2">
                    {row.seats.length === 5 ? (
                      <div className="grid grid-cols-5 gap-2 w-full">
                        {row.seats.map((seatNo) => {
                          const s = currentBus.seats?.[seatNo];
                          return (
                            <button
                              key={seatNo}
                              type="button"
                              onClick={() => setSelectedSeatNo(seatNo)}
                              className={`p-2 rounded-xl border text-center text-[11px] min-h-13 transition-colors cursor-pointer ${
                                s?.blocked
                                  ? 'bg-slate-200 border-slate-300 text-slate-500'
                                  : s?.name
                                  ? s.gender === 'f'
                                    ? 'bg-rose-50 border-rose-300 text-rose-900'
                                    : 'bg-emerald-50 border-emerald-300 text-emerald-900'
                                  : 'bg-[#F6F9F8] border-slate-200 hover:border-[#146C64]'
                              }`}
                            >
                              <div className="font-extrabold tabular-nums">
                                {seatNo} {s?.name ? (s.gender === 'f' ? '*' : '+') : ''}
                              </div>
                              <div className="truncate text-[10px]">
                                {s?.blocked ? 'محجوب' : s?.name || 'شاغر'}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <>
                        {/* Right side 2 seats */}
                        <div className="grid grid-cols-2 gap-2 flex-1">
                          {row.seats.slice(0, 2).map((seatNo) => {
                            const s = currentBus.seats?.[seatNo];
                            return (
                              <button
                                key={seatNo}
                                type="button"
                                onClick={() => setSelectedSeatNo(seatNo)}
                                className={`p-2 rounded-xl border text-center text-[11px] min-h-13 cursor-pointer ${
                                  s?.blocked
                                    ? 'bg-slate-200 border-slate-300 text-slate-500'
                                    : s?.name
                                    ? s.gender === 'f'
                                      ? 'bg-rose-50 border-rose-300 text-rose-900'
                                      : 'bg-emerald-50 border-emerald-300 text-emerald-900'
                                    : 'bg-[#F6F9F8] border-slate-200 hover:border-[#146C64]'
                                }`}
                              >
                                <div className="font-extrabold tabular-nums">
                                  {seatNo} {s?.name ? (s.gender === 'f' ? '*' : '+') : ''}
                                </div>
                                <div className="truncate text-[10px]">
                                  {s?.blocked ? 'محجوب' : s?.name || 'شاغر'}
                                </div>
                              </button>
                            );
                          })}
                        </div>

                        <div className="w-8 text-center text-[10px] text-slate-300 font-bold">
                          ممر
                        </div>

                        {/* Left side 2 seats or Door/Restroom */}
                        <div className="grid grid-cols-2 gap-2 flex-1">
                          {row.hasDoor ? (
                            <div className="col-span-2 rounded-xl border border-dashed border-amber-300 bg-amber-50 flex items-center justify-center text-[11px] font-bold text-amber-800 min-h-13">
                              الباب الأوسط والدرج
                            </div>
                          ) : row.hasToilet ? (
                            <div className="col-span-2 rounded-xl border border-dashed border-slate-300 bg-slate-100 flex items-center justify-center text-[11px] font-bold text-slate-600 min-h-13">
                              دورة المياه / الخدمة
                            </div>
                          ) : (
                            row.seats.slice(2, 4).map((seatNo) => {
                              const s = currentBus.seats?.[seatNo];
                              return (
                                <button
                                  key={seatNo}
                                  type="button"
                                  onClick={() => setSelectedSeatNo(seatNo)}
                                  className={`p-2 rounded-xl border text-center text-[11px] min-h-13 cursor-pointer ${
                                    s?.blocked
                                      ? 'bg-slate-200 border-slate-300 text-slate-500'
                                      : s?.name
                                      ? s.gender === 'f'
                                        ? 'bg-rose-50 border-rose-300 text-rose-900'
                                        : 'bg-emerald-50 border-emerald-300 text-emerald-900'
                                      : 'bg-[#F6F9F8] border-slate-200 hover:border-[#146C64]'
                                  }`}
                                >
                                  <div className="font-extrabold tabular-nums">
                                    {seatNo} {s?.name ? (s.gender === 'f' ? '*' : '+') : ''}
                                  </div>
                                  <div className="truncate text-[10px]">
                                    {s?.blocked ? 'محجوب' : s?.name || 'شاغر'}
                                  </div>
                                </button>
                              );
                            })
                          )}
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Unassigned Queue */}
          <div className="no-print lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-4 space-y-3 h-fit">
            <h4 className="font-bold text-sm text-[#0B3F3A]">
              الزوار غير المسكّنين بالباص ({unassignedVisitors.length})
            </h4>
            <p className="text-[11px] text-slate-500">
              اضغط على أي مقعد في المخطط لتعيين زائر يدوياً أو استخدم التوزيع التلقائي.
            </p>
            <div className="space-y-1.5 max-h-[500px] overflow-y-auto">
              {unassignedVisitors.map((v) => (
                <div
                  key={`${v.bookingId}_${v.visitorIdx}`}
                  className="p-2.5 rounded-xl bg-[#F6F9F8] border border-slate-200/70 flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-bold text-[#112A28]">{v.name}</div>
                    <div className="text-[10px] text-slate-500">
                      {v.gender === 'f' ? 'أنثى (*)' : 'ذكر (+)'} · {v.phone}
                    </div>
                  </div>
                  <Sparkles className="w-3.5 h-3.5 text-[#146C64]" />
                </div>
              ))}
              {unassignedVisitors.length === 0 && (
                <div className="py-6 text-center text-xs text-emerald-700 font-semibold">
                  تم تسكين جميع الزوار في المقاعد!
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Seat Labels Designer (100x50mm style) */
        <div className="space-y-4">
          <div className="no-print flex justify-between items-center bg-white border border-slate-200 rounded-2xl p-4 text-xs">
            <span className="font-bold text-[#0B3F3A]">
              ملصقات المقاعد ({allAssignedSeats.length} ملصق جاهز للطباعة)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  labelsRef.current && exportElementAsPdf(labelsRef.current, `ملصقات-باص-${currentBus.busNumber}`)
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#146C64] text-white font-bold cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" /> تنزيل PDF
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 font-semibold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> طباعة
              </button>
            </div>
          </div>

          <div
            ref={labelsRef}
            dir="rtl"
            className="print-only-sheet grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            {allAssignedSeats.map(([seatNo, seat]) => (
              <div
                key={seatNo}
                className="bg-white border-2 border-[#146C64] rounded-2xl p-4 flex items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <img src={CAMPAIGN_LOGO_URL} alt="شعار" className="w-7 h-7 rounded-md object-cover" />
                    <span className="text-[11px] font-bold text-[#146C64]">
                      حملة سفراء العليوات بالقطيف
                    </span>
                  </div>
                  <div className="font-extrabold text-sm text-[#0B3F3A]">{seat.name}</div>
                  <div className="text-[11px] text-slate-500">باص رقم {currentBus.busNumber}</div>
                </div>
                <div className="w-14 h-14 rounded-xl bg-[#0B3F3A] text-white flex flex-col items-center justify-center shrink-0">
                  <span className="text-[9px]">مقعد</span>
                  <span className="text-xl font-extrabold tabular-nums">{seatNo}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Seat Assignment Modal */}
      {selectedSeatNo && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-md p-5 space-y-4 shadow-xl text-xs">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-base text-[#0B3F3A]">مقعد رقم {selectedSeatNo}</h4>
              <button type="button" onClick={() => setSelectedSeatNo(null)} className="cursor-pointer">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  assignSeat(selectedSeatNo, {
                    bookingId: '',
                    visitorIdx: -1,
                    name: 'محجوب',
                    phone: '',
                    blocked: true,
                  })
                }
                className="flex-1 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold cursor-pointer"
              >
                حجب المقعد
              </button>
              <button
                type="button"
                onClick={() => assignSeat(selectedSeatNo, null)}
                className="inline-flex items-center justify-center gap-1 px-4 py-2 rounded-xl border border-rose-200 text-rose-700 font-bold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> تفريغ
              </button>
            </div>

            <div className="space-y-1.5 max-h-64 overflow-y-auto">
              <div className="font-bold text-slate-600">تعيين زائر للمقعد:</div>
              {unassignedVisitors.map((v) => (
                <button
                  key={`${v.bookingId}_${v.visitorIdx}`}
                  type="button"
                  onClick={() =>
                    assignSeat(selectedSeatNo, {
                      bookingId: v.bookingId,
                      visitorIdx: v.visitorIdx,
                      name: v.name,
                      phone: v.phone,
                      gender: v.gender,
                    })
                  }
                  className="w-full text-right p-2.5 rounded-xl border border-slate-200 hover:border-[#146C64] hover:bg-emerald-50/40 cursor-pointer flex justify-between"
                >
                  <span className="font-bold">{v.name}</span>
                  <span className="text-slate-500">{v.gender === 'f' ? 'أنثى' : 'ذكر'}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
