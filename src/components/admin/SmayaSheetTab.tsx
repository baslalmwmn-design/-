import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Eye, EyeOff, FileText, Printer, RotateCcw, Save } from 'lucide-react';
import { CAMPAIGN_LOGO_URL, DEFAULT_SHEET_CONFIG } from '../../lib/defaults';
import { exportElementAsPdf, exportElementAsPng, generateQrDataUrl } from '../../lib/exporters';
import { fetchSettingDoc, saveSettingDoc } from '../../lib/firestoreService';
import { Booking, Program, SheetConfig } from '../../types';

interface SmayaSheetTabProps {
  bookings: Booking[];
  programs: Program[];
}

interface SmayaRow {
  uid: string;
  bookingId: string;
  name: string;
  idNum: string;
  dob: string;
  nationality: string;
  phone: string;
  busNumber: string;
  tripTitle: string;
  notes: string;
}

export const SmayaSheetTab: React.FC<SmayaSheetTabProps> = ({ bookings, programs }) => {
  const [tripFilter, setTripFilter] = useState('all');
  const [busFilter, setBusFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'approved' | 'all'>('approved');
  const [config, setConfig] = useState<SheetConfig>(DEFAULT_SHEET_CONFIG);
  const [excludedIds, setExcludedIds] = useState<string[]>([]);
  const [edits, setEdits] = useState<Record<string, Partial<SmayaRow>>>({});
  const [qrUrl, setQrUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchSettingDoc<SheetConfig>('sheetConfig').then((docData) => {
      if (docData) setConfig({ ...DEFAULT_SHEET_CONFIG, ...docData });
    });
    fetchSettingDoc<{ ids?: string[] }>('sheetExcluded').then((docData) => {
      if (docData?.ids) setExcludedIds(docData.ids);
    });
    generateQrDataUrl(window.location.origin).then(setQrUrl).catch(() => {});
  }, []);

  const allRows = useMemo<SmayaRow[]>(() => {
    const rows: SmayaRow[] = [];
    bookings.forEach((b) => {
      if (b.status === 'cancelled') return;
      if (statusFilter === 'approved' && !b.approved) return;
      if (tripFilter !== 'all' && b.tripKey !== tripFilter) return;
      if (busFilter !== 'all' && (b.busNumber || '') !== busFilter) return;

      b.visitors.forEach((v, idx) => {
        const uid = `${b.id}_${idx}`;
        const override = edits[uid] || {};
        rows.push({
          uid,
          bookingId: b.id,
          name: override.name ?? v.name,
          idNum: override.idNum ?? v.idNum,
          dob: override.dob ?? v.dob,
          nationality: override.nationality ?? (v.nationality || 'سعودي'),
          phone: override.phone ?? b.phone,
          busNumber: override.busNumber ?? (b.busNumber || '—'),
          tripTitle: b.tripTitle,
          notes: override.notes ?? (v.busSeat || ''),
        });
      });
    });
    return rows;
  }, [bookings, statusFilter, tripFilter, busFilter, edits]);

  const activeRows = allRows.filter((r) => !excludedIds.includes(r.uid));
  const trashedRows = allRows.filter((r) => excludedIds.includes(r.uid));

  const toggleElement = (elId: string) => {
    const hidden = config.hiddenElements || [];
    const next = hidden.includes(elId) ? hidden.filter((x) => x !== elId) : [...hidden, elId];
    setConfig({ ...config, hiddenElements: next });
  };

  const handleSaveSettings = async () => {
    setSaving(true);
    try {
      await saveSettingDoc('sheetConfig', config as unknown as Record<string, unknown>);
      await saveSettingDoc('sheetExcluded', { ids: excludedIds });
      setToast('تم حفظ إعدادات كشف سمايا.');
      setTimeout(() => setToast(''), 3000);
    } finally {
      setSaving(false);
    }
  };

  const isHidden = (id: string) => (config.hiddenElements || []).includes(id);

  return (
    <div className="space-y-5">
      {toast && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
          {toast}
        </div>
      )}

      {/* Controls Bar */}
      <div className="no-print bg-white border border-slate-200 rounded-2xl p-4 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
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
            value={busFilter}
            onChange={(e) => setBusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white"
          >
            <option value="all">جميع الباصات</option>
            {['1', '2', '3', '4', '5', '6'].map((n) => (
              <option key={n} value={n}>
                باص {n}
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

          <input
            type="text"
            value={config.supervisorName}
            onChange={(e) => setConfig({ ...config, supervisorName: e.target.value })}
            placeholder="اسم المشرف"
            className="px-3 py-2 rounded-xl border border-slate-200"
          />

          <input
            type="text"
            dir="ltr"
            value={config.supervisorPhone}
            onChange={(e) => setConfig({ ...config, supervisorPhone: e.target.value })}
            placeholder="جوال المشرف"
            className="px-3 py-2 rounded-xl border border-slate-200 text-left"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => toggleElement('qr')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 cursor-pointer"
            >
              {isHidden('qr') ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>رمز QR</span>
            </button>
            <button
              type="button"
              onClick={() => toggleElement('supervisor')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 cursor-pointer"
            >
              {isHidden('supervisor') ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>بيانات المشرف</span>
            </button>
            <input
              type="color"
              value={config.headerBg}
              onChange={(e) => setConfig({ ...config, headerBg: e.target.value })}
              title="لون الترويسة"
              className="w-8 h-8 rounded cursor-pointer border border-slate-200"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleSaveSettings}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#146C64] text-white font-bold cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>حفظ التخطيط</span>
            </button>
            <button
              type="button"
              onClick={() => sheetRef.current && exportElementAsPng(sheetRef.current, 'كشف-سمايا')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>PNG</span>
            </button>
            <button
              type="button"
              onClick={() => sheetRef.current && exportElementAsPdf(sheetRef.current, 'كشف-سمايا')}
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
              <span>طباعة A4</span>
            </button>
          </div>
        </div>
      </div>

      {/* Trashed Rows Restore Tray */}
      {trashedRows.length > 0 && (
        <div className="no-print bg-amber-50 border border-amber-200 rounded-xl p-3 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold text-amber-900">أسماء مستبعدة ({trashedRows.length}):</span>
          {trashedRows.map((r) => (
            <button
              key={r.uid}
              type="button"
              onClick={() => setExcludedIds((prev) => prev.filter((id) => id !== r.uid))}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-amber-200 text-amber-900 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>{r.name}</span>
            </button>
          ))}
        </div>
      )}

      {/* A4 Printable Sheet */}
      <div className="overflow-x-auto">
        <div
          ref={sheetRef}
          dir="rtl"
          className="print-only-sheet bg-white border border-slate-200 rounded-2xl p-6 min-w-[780px] max-w-[960px] mx-auto shadow-xs space-y-4"
        >
          {/* Sheet Header */}
          <div
            className="rounded-xl p-4 text-white flex items-center justify-between gap-4"
            style={{ backgroundColor: config.headerBg || '#146C64' }}
          >
            <div className="flex items-center gap-3">
              <img
                src={CAMPAIGN_LOGO_URL}
                alt="شعار الحملة"
                className="w-14 h-14 rounded-xl bg-white p-0.5 object-cover"
              />
              <div>
                <input
                  type="text"
                  value={config.title}
                  onChange={(e) => setConfig({ ...config, title: e.target.value })}
                  className="bg-transparent font-extrabold text-lg text-white focus:outline-none w-80"
                />
                <input
                  type="text"
                  value={config.subtitle}
                  onChange={(e) => setConfig({ ...config, subtitle: e.target.value })}
                  className="bg-transparent text-xs text-emerald-100 focus:outline-none block w-72"
                />
              </div>
            </div>

            {!isHidden('supervisor') && (
              <div className="text-xs text-left space-y-0.5">
                <div className="font-bold">المشرف: {config.supervisorName}</div>
                <div dir="ltr">{config.supervisorPhone}</div>
                <div>العدد: {activeRows.length} زائر</div>
              </div>
            )}

            {!isHidden('qr') && qrUrl && (
              <img src={qrUrl} alt="QR" className="w-14 h-14 rounded-lg bg-white p-1" />
            )}
          </div>

          {/* Sheet Table */}
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 text-[#0B3F3A]">
                <th className="border border-slate-300 p-2 w-10">م</th>
                <th className="border border-slate-300 p-2">الاسم الكامل</th>
                <th className="border border-slate-300 p-2">رقم الهوية</th>
                <th className="border border-slate-300 p-2">الميلاد</th>
                <th className="border border-slate-300 p-2">الجنسية</th>
                <th className="border border-slate-300 p-2">الجوال</th>
                <th className="border border-slate-300 p-2">الباص</th>
                <th className="border border-slate-300 p-2">ملاحظات</th>
                <th className="border border-slate-300 p-2 no-print w-12">إخفاء</th>
              </tr>
            </thead>
            <tbody>
              {activeRows.map((row, idx) => (
                <tr key={row.uid} className="hover:bg-slate-50">
                  <td className="border border-slate-300 p-1.5 text-center tabular-nums font-bold">
                    {idx + 1}
                  </td>
                  <td className="border border-slate-300 p-1">
                    <input
                      type="text"
                      value={row.name}
                      onChange={(e) =>
                        setEdits((p) => ({ ...p, [row.uid]: { ...p[row.uid], name: e.target.value } }))
                      }
                      className="w-full px-1.5 py-1 bg-transparent focus:bg-emerald-50/40 focus:outline-none"
                    />
                  </td>
                  <td className="border border-slate-300 p-1">
                    <input
                      type="text"
                      dir="ltr"
                      value={row.idNum}
                      onChange={(e) =>
                        setEdits((p) => ({ ...p, [row.uid]: { ...p[row.uid], idNum: e.target.value } }))
                      }
                      className="w-full px-1.5 py-1 bg-transparent text-left tabular-nums focus:outline-none"
                    />
                  </td>
                  <td className="border border-slate-300 p-1.5 text-center tabular-nums">
                    {row.dob || '—'}
                  </td>
                  <td className="border border-slate-300 p-1.5 text-center">{row.nationality}</td>
                  <td className="border border-slate-300 p-1.5 text-left tabular-nums" dir="ltr">
                    {row.phone}
                  </td>
                  <td className="border border-slate-300 p-1.5 text-center font-bold">
                    {row.busNumber}
                  </td>
                  <td className="border border-slate-300 p-1">
                    <input
                      type="text"
                      value={row.notes}
                      onChange={(e) =>
                        setEdits((p) => ({ ...p, [row.uid]: { ...p[row.uid], notes: e.target.value } }))
                      }
                      className="w-full px-1.5 py-1 bg-transparent focus:outline-none"
                    />
                  </td>
                  <td className="border border-slate-300 p-1 text-center no-print">
                    <button
                      type="button"
                      onClick={() => setExcludedIds((prev) => [...prev, row.uid])}
                      className="text-rose-600 hover:underline text-[11px] cursor-pointer"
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
    </div>
  );
};
