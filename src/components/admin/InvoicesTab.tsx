import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, FileText, Printer, Save } from 'lucide-react';
import { DEFAULT_INVOICE_CONFIG } from '../../lib/defaults';
import {
  exportElementAsPdf,
  exportElementAsPng,
  formatNumber,
  generateQrDataUrl,
} from '../../lib/exporters';
import { fetchSettingDoc, saveSettingDoc, updateBookingFields } from '../../lib/firestoreService';
import { Booking, InvoiceConfig } from '../../types';

interface InvoicesTabProps {
  bookings: Booking[];
  initialBookingId?: string;
  onRefresh: () => Promise<void>;
}

export const InvoicesTab: React.FC<InvoicesTabProps> = ({
  bookings,
  initialBookingId,
  onRefresh,
}) => {
  const [config, setConfig] = useState<InvoiceConfig>(DEFAULT_INVOICE_CONFIG);
  const [selectedId, setSelectedId] = useState(initialBookingId || bookings[0]?.id || '');
  const [invoiceNo, setInvoiceNo] = useState('');
  const [receivedFrom, setReceivedFrom] = useState('');
  const [paidAmount, setPaidAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('تحويل بنكي');
  const [notes, setNotes] = useState('');
  const [qrUrl, setQrUrl] = useState('');
  const [toast, setToast] = useState('');
  const receiptRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchSettingDoc<InvoiceConfig>('invoiceConfig').then((d) => {
      if (d) setConfig({ ...DEFAULT_INVOICE_CONFIG, ...d });
    });
  }, []);

  useEffect(() => {
    if (initialBookingId) setSelectedId(initialBookingId);
  }, [initialBookingId]);

  const activeBooking = useMemo(
    () => bookings.find((b) => b.id === selectedId) || bookings[0] || null,
    [bookings, selectedId]
  );

  useEffect(() => {
    if (!activeBooking) return;
    const inv = activeBooking.invoiceData || {};
    const num = inv.invoiceNo || `INV-${config.nextNumber}`;
    setInvoiceNo(num);
    setReceivedFrom(inv.receivedFrom || activeBooking.visitors[0]?.name || '');
    setPaidAmount(inv.paidAmount ?? activeBooking.total);
    setPaymentMethod(inv.paymentMethod || 'تحويل بنكي');
    setNotes(inv.notes || config.note);

    generateQrDataUrl(
      `${config.campaignName} | فاتورة ${num} | المبلغ ${inv.paidAmount ?? activeBooking.total} ر.س`
    )
      .then(setQrUrl)
      .catch(() => {});
  }, [activeBooking, config]);

  const saveGlobalConfig = async () => {
    await saveSettingDoc('invoiceConfig', config as unknown as Record<string, unknown>);
    setToast('تم حفظ الإعدادات العامة للفواتير.');
    setTimeout(() => setToast(''), 3000);
  };

  const saveBookingInvoice = async () => {
    if (!activeBooking) return;
    await updateBookingFields(activeBooking.id, {
      invoiceData: {
        invoiceNo,
        receivedFrom,
        paidAmount,
        paymentMethod,
        notes,
        issuedAt: new Date().toISOString(),
      },
    });
    await onRefresh();
    setToast('تم حفظ بيانات الفاتورة لهذا الحجز.');
    setTimeout(() => setToast(''), 3000);
  };

  const remaining = Math.max(0, Number(activeBooking?.total || 0) - Number(paidAmount || 0));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Controls Left */}
      <div className="no-print lg:col-span-5 space-y-5">
        {toast && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
            {toast}
          </div>
        )}

        {/* Per Booking Invoice Form */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 text-xs">
          <h3 className="font-bold text-sm text-[#0B3F3A]">بيانات سند القبض / الفاتورة</h3>
          <div>
            <label className="block font-bold mb-1">اختر الحجز</label>
            <select
              value={activeBooking?.id || ''}
              onChange={(e) => setSelectedId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
            >
              {bookings.map((b) => (
                <option key={b.id} value={b.id}>
                  #{b.id.slice(-5)} — {b.visitors[0]?.name} ({formatNumber(b.total)} ر.س)
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold mb-1">رقم السند</label>
              <input
                type="text"
                dir="ltr"
                value={invoiceNo}
                onChange={(e) => setInvoiceNo(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-left"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">طريقة الدفع</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
              >
                <option value="تحويل بنكي">تحويل بنكي</option>
                <option value="شبكة / مدى">شبكة / مدى</option>
                <option value="نقداً">نقداً</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold mb-1">استلمنا من</label>
              <input
                type="text"
                value={receivedFrom}
                onChange={(e) => setReceivedFrom(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">المبلغ المدفوع (ر.س)</label>
              <input
                type="number"
                value={paidAmount}
                onChange={(e) => setPaidAmount(Number(e.target.value || 0))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 tabular-nums"
              />
            </div>
          </div>
          <div>
            <label className="block font-bold mb-1">ملاحظات الفاتورة</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              onClick={saveBookingInvoice}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#146C64] text-white font-bold cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>حفظ الفاتورة</span>
            </button>
            <button
              type="button"
              onClick={() => receiptRef.current && exportElementAsPng(receiptRef.current, invoiceNo)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>PNG</span>
            </button>
            <button
              type="button"
              onClick={() => receiptRef.current && exportElementAsPdf(receiptRef.current, invoiceNo)}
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

        {/* Global Invoice Settings */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 text-xs">
          <h4 className="font-bold text-sm text-[#0B3F3A]">الإعدادات العامة للسند</h4>
          <input
            type="text"
            value={config.campaignName}
            onChange={(e) => setConfig({ ...config, campaignName: e.target.value })}
            placeholder="اسم الحملة"
            className="w-full px-3 py-2 rounded-xl border border-slate-200"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={config.bankName}
              onChange={(e) => setConfig({ ...config, bankName: e.target.value })}
              placeholder="اسم البنك"
              className="px-3 py-2 rounded-xl border border-slate-200"
            />
            <input
              type="text"
              dir="ltr"
              value={config.phone}
              onChange={(e) => setConfig({ ...config, phone: e.target.value })}
              placeholder="رقم التواصل"
              className="px-3 py-2 rounded-xl border border-slate-200 text-left"
            />
          </div>
          <input
            type="text"
            dir="ltr"
            value={config.iban}
            onChange={(e) => setConfig({ ...config, iban: e.target.value })}
            placeholder="رقم الآيبان IBAN"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-left"
          />
          <button
            type="button"
            onClick={saveGlobalConfig}
            className="px-4 py-2 rounded-xl border border-[#146C64] text-[#146C64] font-bold hover:bg-[#146C64]/5 cursor-pointer"
          >
            حفظ الإعدادات العامة
          </button>
        </div>
      </div>

      {/* Live A4 Receipt Preview */}
      <div className="lg:col-span-7">
        <div
          ref={receiptRef}
          dir="rtl"
          className="print-only-sheet bg-white border-2 border-[#146C64] rounded-2xl p-8 space-y-6 shadow-xs"
        >
          <div className="flex items-center justify-between border-b-2 border-[#C89D46] pb-4">
            <div className="flex items-center gap-3">
              <img
                src={config.logoUrl}
                alt="شعار الحملة"
                className="w-16 h-16 rounded-xl object-cover border border-slate-200"
              />
              <div>
                <h2 className="font-extrabold text-xl text-[#0B3F3A]">{config.campaignName}</h2>
                <p className="text-xs text-slate-600">{config.subtitle}</p>
                <p className="text-[11px] text-slate-500">
                  {config.address} · <span dir="ltr">{config.phone}</span>
                </p>
              </div>
            </div>

            <div className="text-left space-y-1">
              <div className="text-xs font-bold text-[#146C64]">رقم السند: {invoiceNo}</div>
              <div className="text-xs text-slate-500">
                التاريخ: {new Date().toLocaleDateString('ar-SA')}
              </div>
              {qrUrl && <img src={qrUrl} alt="QR" className="w-16 h-16 mr-auto" />}
            </div>
          </div>

          {activeBooking ? (
            <>
              <div className="grid grid-cols-2 gap-4 text-xs bg-[#F6F9F8] p-4 rounded-xl border border-slate-200">
                <div>
                  <span className="text-slate-500 block">استلمنا من الفاضل / الفاضلة:</span>
                  <span className="font-bold text-sm text-[#112A28]">{receivedFrom}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">رقم الجوال:</span>
                  <span className="font-bold text-sm" dir="ltr">
                    {activeBooking.phone}
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="text-slate-500 block">وذلك مقابل حجز:</span>
                  <span className="font-bold text-sm text-[#0B3F3A]">
                    {activeBooking.tripTitle} ({activeBooking.visitors.length} زوار)
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-xl border border-slate-200">
                  <div className="text-[11px] text-slate-500">إجمالي قيمة الحجز</div>
                  <div className="font-extrabold text-base text-[#112A28] tabular-nums">
                    {formatNumber(activeBooking.total)} ر.س
                  </div>
                </div>
                <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50">
                  <div className="text-[11px] text-emerald-700">المبلغ المدفوع</div>
                  <div className="font-extrabold text-base text-emerald-800 tabular-nums">
                    {formatNumber(paidAmount)} ر.س
                  </div>
                </div>
                <div className="p-3 rounded-xl border border-amber-200 bg-amber-50">
                  <div className="text-[11px] text-amber-800">المبلغ المتبقي</div>
                  <div className="font-extrabold text-base text-amber-900 tabular-nums">
                    {formatNumber(remaining)} ر.س
                  </div>
                </div>
              </div>

              <div className="text-xs space-y-1 text-slate-600">
                <div>
                  <strong>طريقة الدفع:</strong> {paymentMethod}
                </div>
                <div>
                  <strong>الحساب البنكي:</strong> {config.bankName} — <span dir="ltr">{config.iban}</span>
                </div>
                <div>
                  <strong>الزوار المشمولون:</strong>{' '}
                  {activeBooking.visitors.map((v) => v.name).join('، ')}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                {notes}
              </div>

              <div className="pt-6 flex justify-between text-xs font-bold text-[#0B3F3A]">
                <div>توقيع المستلم</div>
                <div>ختم {config.campaignName}</div>
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-sm text-slate-500">
              لا توجد حجوزات لعرض فاتورة لها.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
