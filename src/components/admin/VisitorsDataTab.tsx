import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, FileText, Printer, RotateCcw, Save } from 'lucide-react';
import { CAMPAIGN_LOGO_URL } from '../../lib/defaults';
import { exportElementAsPdf, exportElementAsPng } from '../../lib/exporters';
import { fetchSettingDoc, saveSettingDoc } from '../../lib/firestoreService';
import { Booking, Program } from '../../types';

interface VisitorsDataTabProps {
  bookings: Booking[];
  programs: Program[];
}

export const VisitorsDataTab: React.FC<VisitorsDataTabProps> = ({ bookings, programs }) => {
  const [tripFilter, setTripFilter] = useState('all');
  const [excluded, setExcluded] = useState<string[]>([]);
  const [sheetTitle, setSheetTitle] = useState('بيان أسماء زوار حملة سفراء العليوات بالقطيف');
  const [saving, setSaving] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchSettingDoc<{ ids?: string[]; title?: string }>('hvSheetExcluded').then((d) => {
      if (d?.ids) setExcluded(d.ids);
      if (d?.title) setSheetTitle(d.title);
    });
  }, []);

  const rows = useMemo(() => {
    const out: {
      uid: string;
      name: string;
      idNum: string;
      dob: string;
      nationality: string;
      phone: string;
      tripTitle: string;
    }[] = [];
    bookings.forEach((b) => {
      if (b.status === 'cancelled') return;
      if (tripFilter !== 'all' && b.tripKey !== tripFilter) return;
      b.visitors.forEach((v, idx) => {
        out.push({
          uid: `${b.id}_${idx}`,
          name: v.name,
          idNum: v.idNum,
          dob: v.dob,
          nationality: v.nationality || 'سعودي',
          phone: b.phone,
          tripTitle: b.tripTitle,
        });
      });
    });
    return out;
  }, [bookings, tripFilter]);

  const activeRows = rows.filter((r) => !excluded.includes(r.uid));
  const trashedRows = rows.filter((r) => excluded.includes(r.uid));

  const saveConfig = async () => {
    setSaving(true);
    try {
      await saveSettingDoc('hvSheetExcluded', { ids: excluded, title: sheetTitle });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="no-print bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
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
          <input
            type="text"
            value={sheetTitle}
            onChange={(e) => setSheetTitle(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 w-72"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={saveConfig}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#146C64] text-white font-bold cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>حفظ</span>
          </button>
          <button
            type="button"
            onClick={() => sheetRef.current && exportElementAsPng(sheetRef.current, 'بيانات-الزوار')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>PNG</span>
          </button>
          <button
            type="button"
            onClick={() => sheetRef.current && exportElementAsPdf(sheetRef.current, 'بيانات-الزوار')}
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

      {trashedRows.length > 0 && (
        <div className="no-print bg-amber-50 border border-amber-200 rounded-xl p-3 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold text-amber-900">مستبعدون ({trashedRows.length}):</span>
          {trashedRows.map((r) => (
            <button
              key={r.uid}
              type="button"
              onClick={() => setExcluded((prev) => prev.filter((id) => id !== r.uid))}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-amber-200 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>{r.name}</span>
            </button>
          ))}
        </div>
      )}

      <div
        ref={sheetRef}
        dir="rtl"
        className="print-only-sheet bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
      >
        <div className="flex items-center justify-between border-b-2 border-[#146C64] pb-3">
          <div className="flex items-center gap-3">
            <img src={CAMPAIGN_LOGO_URL} alt="الشعار" className="w-12 h-12 rounded-xl object-cover" />
            <div>
              <h3 className="font-bold text-base text-[#0B3F3A]">{sheetTitle}</h3>
              <p className="text-xs text-slate-500">عدد الزوار: {activeRows.length}</p>
            </div>
          </div>
          <div className="text-xs text-slate-500">{new Date().toLocaleDateString('ar-SA')}</div>
        </div>

        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="bg-[#146C64] text-white">
              <th className="border border-slate-300 p-2">#</th>
              <th className="border border-slate-300 p-2">الاسم</th>
              <th className="border border-slate-300 p-2">الهوية</th>
              <th className="border border-slate-300 p-2">الميلاد</th>
              <th className="border border-slate-300 p-2">الجنسية</th>
              <th className="border border-slate-300 p-2">الجوال</th>
              <th className="border border-slate-300 p-2">الرحلة</th>
              <th className="border border-slate-300 p-2 no-print">إخفاء</th>
            </tr>
          </thead>
          <tbody>
            {activeRows.map((r, i) => (
              <tr key={r.uid}>
                <td className="border border-slate-300 p-2 text-center tabular-nums">{i + 1}</td>
                <td className="border border-slate-300 p-2 font-semibold">{r.name}</td>
                <td className="border border-slate-300 p-2 text-left tabular-nums" dir="ltr">
                  {r.idNum}
                </td>
                <td className="border border-slate-300 p-2 text-center tabular-nums">{r.dob || '—'}</td>
                <td className="border border-slate-300 p-2 text-center">{r.nationality}</td>
                <td className="border border-slate-300 p-2 text-left tabular-nums" dir="ltr">
                  {r.phone}
                </td>
                <td className="border border-slate-300 p-2">{r.tripTitle}</td>
                <td className="border border-slate-300 p-2 text-center no-print">
                  <button
                    type="button"
                    onClick={() => setExcluded((prev) => [...prev, r.uid])}
                    className="text-rose-600 hover:underline cursor-pointer"
                  >
                    استبعاد
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
